"""Andenes en metros. X transversal, Y longitudinal y Z vertical.
blender -b --factory-startup --python-exit-code 1 -P modelos/red.py -- 1
Las piezas se agrupan por acabado. Una crujía de diez metros se repite 17 veces.
"""
import bpy, math, random, json
from pathlib import Path
from mathutils import Vector, Matrix
from math import sin,cos,pi
base=Path(__file__).resolve().parents[1]
import sys
line=sys.argv[sys.argv.index('--')+1]
network=json.loads((base/'modelos/fichas.json').read_text(encoding='utf8'))
stations=network[line]
dest=base/'assets'/'red'/line
dest.mkdir(exist_ok=True,parents=True)
save=base/'work'/'lineas'/('Metro-L'+line+'.blend')
save.parent.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
bpy.context.preferences.edit.use_global_undo=False
bpy.context.preferences.filepaths.save_version=0
colors={}
def material(name,hex,metal=0.0,rough=.58,light=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    col=tuple(((int(hex[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1,)
    p=m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value=col
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    if light:
        p.inputs['Emission'].default_value=col
        p.inputs['Emission Strength'].default_value=light
    m.diffuse_color=col
    colors[name]=m
    return name
metal=material('Acero satinado','aab3b7',.78,.29)
black=material('Hule','15191b',.04,.48)
steel=material('Perfil de acero','424d54',.55,.42)
white=material('Marfil','e9e4d8',.11,.29)
cement=material('Concreto','b3b5b0',.03,.83)
gold=material('Latón','ca913f',.72,.28)
blue=material('Azul esmalte','084887',.25,.29)
lamp=material('Opalina','ffe9be',.1,.21,1.8)
teal=material('Pátina','236668',.39,.45)
red=material('Rojo óxido','a9301b',.15,.57)
orange=material('Naranja','f46522',.2,.35)
green=material('Vegetación','3c643d',0,.78)
sage=material('Hoja','81a540',0,.68)
wood=material('Nogal','966343',0,.48)
tile=material('Mármol','ded5c1',.1,.29)
def collect(n,parent=None):
    c=bpy.data.collections.new(n)
    (parent or scene.collection).children.link(c)
    return c
geo={}
def put(mat,points,faces):
    vs,fs=geo.setdefault(mat,([],[]))
    k=len(vs)
    vs.extend(points)
    fs.extend([tuple(i+k for i in face) for face in faces])
def box(mat,x,y,z,w,d,h,R=None):
    o=Vector((x,y,z))
    p=[Vector((u*w*.5,v*d*.5,s*h*.5)) for s in [-1,1] for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    put(mat,[o+(R@q if R else q) for q in p],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
def beam(mat,a,b,r=.04,t=None):
    a,b=Vector(a),Vector(b)
    c=(a+b)*.5
    box(mat,*c,r,t or r,(b-a).length,(b-a).to_track_quat('Z','Y').to_matrix())
def cylinder(mat,x,y,z,r,h,n=16,front=False):
    pts=[]
    for end in [-1,1]:
        for i in range(n):
            a=2*pi*i/n
            u,v,w=r*cos(a),r*sin(a),h/2*end
            pts.append((x+u,y-w,z+v) if front else (x+u,y+v,z+w))
    put(mat,pts,[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])
def emit(coll,prefix,bevel=0,place=(0,0,0)):
    obs=[]
    for mat,(v,f) in geo.items():
        mesh=bpy.data.meshes.new(prefix+' · '+mat)
        mesh.from_pydata(v,[],f);mesh.update()
        # Proyección métrica por cara. En el navegador los mapas de relieve
        # son compartidos con las otras superficies civiles.
        uv=mesh.uv_layers.new(name='Metros')
        for p in mesh.polygons:
            axis=max(range(3),key=lambda j:abs(p.normal[j]))
            for k in p.loop_indices:
                a,b,c=v[mesh.loops[k].vertex_index]
                uv.data[k].uv=((b,c),(a,c),(a,b))[axis]
        mesh.materials.append(colors[mat])
        ob=bpy.data.objects.new(mesh.name,mesh)
        coll.objects.link(ob)
        ob.location=place
        if bevel:
            mod=ob.modifiers.new('Cantos','BEVEL');mod.width=bevel;mod.segments=2;mod.limit_method='ANGLE'
            mod.harden_normals=True
            mesh.use_auto_smooth=True
            ob.modifiers.new('Normales','WEIGHTED_NORMAL')
        obs.append(ob)
    geo.clear()
    return obs
def saveGLB(obs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]
    bpy.ops.export_scene.gltf(filepath=str(dest/(name+'.glb')),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_texcoords=True,export_animations=False,export_cameras=False,export_lights=False)

line_colors={"1":"FC5895","2":"0979CE","3":"AF9E22","4":"78C6B9","5":"F7D529","6":"E3342C","7":"F47B26","8":"119C63","9":"84463C","12":"C8A646","A":"B24AA8","B":"229971"}
stripe=material('Línea '+line,line_colors[line],.1,.29)
basalt=material('Basalto','383634',0,.74)
zinc=material('Aluminio','c8cacf',.47,.31)
lamp=material('Luz difusa','fff7e4',0,.3,2.6)
sky=material('Luz de día','d7f0ff',.08,.19,1.5)
violet=material('Iluminación de bóveda','825aff',.12,.22,.77)
yellow=material('Guía táctil','f9c031',0,.69)
glass=material('Cristal','678590',.39,.17)
hues={'perla':'edece5','crema':'e2d7bc','arena':'c3b195','salmon':'ca907e','humo':'899399','rosa':'c7948d',
      'jade':'719c8d','gris':'bab9b4','ocre':'c0975d','rojo':'b9533b','mar':'628796','azul':'506479','cobre':'996649',
      'olivo':'999747','pizarra':'4c5151','ladrillo':'ab6952','verde':'39806a','acero':'acb6ba','ámbar':'dcb55e','violeta':'9871a8'}
pavements={'grafito':'717479','granito':'908d89','plata':'b6b7b4','cafe':'896f60','maiz':'c2ad8e','negro':'545553','blanco':'d5d3c9'}
walls={k:material('Piedra '+k,v,.03,.38 if k in ['perla','crema'] else .64) for k,v in hues.items()}
floors={k:material('Pavimento '+k,v,.06,.28) for k,v in pavements.items()}

def publish():
    palette={}
    for key,ls in network.items():
        palette[key]=[dict(nombre=s['n'],techo=s['techo'],altura=s['altura'],muro='#'+hues[s['acabado']],
                           piso='#'+pavements[s['piso']],motivo=s['motivo'],columna=s['soporte'],isla=s.get('isla',False)) for s in ls]
    js='// Generado por modelos/red.py a partir de modelos/fichas.json\nexport const arquitectura={\n'
    js+=',\n'.join('  "'+k+'": [\n    '+',\n    '.join(json.dumps(st,ensure_ascii=False) for st in v)+'\n  ]' for k,v in palette.items())
    (base/'datos/arquitectura.js').write_bytes((js+'\n}\n').encode('utf8'))
publish()

def ribbon(mat,pts,length,t,y=0):
    # Piel continua. La extrusión comparte aristas en las juntas de la bóveda.
    vv=[];ff=[]
    for i,(x,z) in enumerate(pts):
        vv.extend([(x,y-length/2,z),(x,y+length/2,z),(x,y+length/2,z+t),(x,y-length/2,z+t)])
        if i:
            k=4*i
            for j in range(4):
                q=(j+1)%4
                ff.append((k-4+j,k-4+q,k+q,k+j))
    ff.extend([(3,2,1,0),tuple(range(len(vv)-4,len(vv)))])
    put(mat,vv,ff)

def perfil(x,y,z,h,w,sides,slope=0):
    # Fuste poligonal ensanchado en el capitel
    vertices=[]
    for i in range(sides):
        a=2*pi*(i+.5)/sides
        for j in range(2):
            r=w+slope*j
            vertices.append((x+r*cos(a),y+r*sin(a),z+j*h))
    faces=[(i,(i+2)%(sides*2),(i+3)%(sides*2),i+1) for i in range(0,sides*2,2)]
    faces+=[tuple(reversed(range(0,2*sides,2))),tuple(range(1,2*sides,2))]
    return vertices,faces

def column(x,top):
    c=P['soporte']
    if c=='libre':return
    z=1.12;h=top-z
    if c in ('tubo','octavo','hongo','cono'):
        r={'tubo':.207,'octavo':.32,'hongo':.41,'cono':.32}[c]
        n={'tubo':24,'octavo':8,'hongo':8,'cono':16}[c]
        mm=metal if c=='tubo' else stone
        put(mm,*perfil(x,0,z,h,r,n))
        put(steel,*perfil(x,0,z,.21,r+.024,n))
        put(mm,*perfil(x,0,top-.73,.73,r,n,.65 if c in ('hongo','cono') else .09))
        cylinder(zinc,x,0,top-.77,r+.015,.076,n)
        if c=='octavo':cylinder(stripe,x,0,2.67,r+.005,.145,n)
    elif c=='cruz':
        for a in [-1,1]:
            box(steel,x+a*.185,0,z+h/2,.046,.39,h)
            beam(zinc,(x,0,top-1.61),(x+a*1.51,0,top),.117,.18)
        box(steel,x,0,z+h/2,.342,.062,h)
        box(steel,x,0,z+.04,.49,.48,.08)
    elif c=='uve':
        box(stone,x,0,z+.45,.58,.63,.9)
        for a in [-1,1]:
            beam(stone,(x,0,z+.65),(x+a*1.42,0,top),.4,.52)
            beam(steel,(x,0,z+.75),(x,1.56*a,top),.14)
    else:
        w,d=(.79,.89) if c=='macizo' else (.56,.59)
        finish=zinc if c=='chapa' else stone
        box(finish,x,0,z+h/2,w,d,h)
        box(basalt,x,0,1.27,w+.047,d+.047,.34)
        if c=='macizo':
            box(stone,x,0,top-.34,1.36,1.42,.68)
            for a in [-1,1]:box(stripe,x+a*w/2,0,2.85,.017,d,.24)
        else:
            for j in range(2,round(top)):
                box(metal,x,0,j+.11,w+.008,d+.008,.012)
            for a in [-1,1]:
                for b in [-1,1]:box(metal,x+a*(w/2-.008),b*(d/2-.008),z+h/2,.034,.034,h)
    box(steel,x,0,top-.07,.86,.86,.14)

def canopy():
    H=ht;span=9.82
    if roof in ('boveda','tunel','doble','arco','curva'):
        count=2 if roof=='doble' else 1
        r=span/count
        for j in range(count):
            origin=-2-span+r*(1+2*j)
            rise={'boveda':2.23,'tunel':4.69,'doble':1.53,'arco':2.9,'curva':2.46}[roof]
            low=H-.66 if roof!='tunel' else 4.37
            pts=[(origin-r*cos(i*pi/28),low+rise*sin(i*pi/28)) for i in range(29)]
            body=steel if line=='A' else stone if roof in ('tunel','arco') else white
            ribbon(body,pts,10,.19)
            inner=[(x,z-.24) for x,z in pts]
            for y in (-3.75,1.25):
                ribbon((gold if P['n']=='Miguel Ángel de Quevedo' else steel) if roof in ('tunel','arco') else cement,inner,.14,.26,y)
                if P['n']=='Barranca del Muerto':
                    ribbon(violet,[(x,z-.055) for x,z in inner],.058,.053,y)
            for x,z in pts[2:-2:4]:
                box(metal,x,0,z-.074,.071,10,.14)
            if roof in ('boveda','arco','doble'):
                box(sky,origin,0,low+rise-.29,1.12,10,.13)
                for k in range(10):box(zinc,origin,k-4.5,low+rise-.38,1.16,.056,.08)
    elif roof=='paraguas':
        # Paraboloides hiperbólicos sobre los dos apoyos, con canal de luz central.
        for a in [-1,1]:
            for b in [-1,1]:
                for q in [-1,1]:
                    def point(i,j):
                        u=i/8;v=j/6
                        return (-2+a*(7.33+u*(2.5 if b==1 else -7.33)),q*5*v,H-.34+1.84*(u+v-u*v*1.34))
                    vv=[point(i,j) for i in range(9) for j in range(7)]
                    ff=[(i*7+j,i*7+j+1,i*7+j+8,i*7+j+7) for i in range(8) for j in range(6)]
                    put(white,vv,ff if a*b*q>0 else [f[::-1] for f in ff])
                    beam(zinc,point(0,0),point(8,0),.13,.21)
                    beam(zinc,point(0,0),point(0,6),.13,.21)
        box(sky,-2,0,H+.8,.77,10,.09)
    elif roof in ('nave','diente','ala','mariposa','faldon','cercha'):
        rise={'nave':1.13,'diente':1.78,'ala':2.19,'mariposa':-1.45,'faldon':1.29,'cercha':.39}[roof]
        top=[(-2-9.9,H+.37),(-2,H+.37+rise),(-2+9.9,H+.37)]
        if roof=='diente':top=[(x-2,H+.4+(i%2)*rise) for i,x in enumerate([-9.9,-3.1,-2.95,3.7,3.86,9.9])]
        if roof=='faldon':top=[(-11.9,H),(-10.2,H+rise),(6.2,H+rise),(7.9,H)]
        ribbon(white,top,10,.16)
        baseZ=H+min(rise,0)-.74
        for y in (-3.34,1.66):
            box(steel,-2,y,baseZ,19.65,.12,.15)
            for (x0,z0),(x1,z1) in zip(top,top[1:]):
                n=max(1,round(x1-x0))
                for j in range(n):
                    x=x0+(x1-x0)*j/n
                    z=z0+(z1-z0)*(j+.5)/n
                    beam(metal,(x,y,baseZ),(x+(x1-x0)/n/2,y,z),.078)
                    beam(metal,(x+(x1-x0)/n,y,baseZ),(x+(x1-x0)/n/2,y,z),.078)
                    if y<0:box(zinc,x+(x1-x0)/n/2,0,z-.095,.098,10,.176)
        if roof!='mariposa':box(sky,-2,0,H+rise+.11,1.65,10,.09)
    else:
        body={'lamas':zinc,'tablero':white,'nervios':cement,'vigas':basalt,'losa':stone,'caseton':cement}[roof]
        box(body,-2,0,H,19.66,10,.31)
        if roof=='lamas':
            for j in range(-31,32):
                box(steel if abs(j)<10 else zinc,-2+j*.307,0,H-.267,.092,10,.205)
                if j%3==0:box(metal,-2+j*.307+.066,0,H-.28,.015,10,.139)
        if roof in ('tablero','caseton'):
            for j in range(-9,10):box(steel if roof=='tablero' else stone,-2+j*1.02,0,H-.233,.024 if roof=='tablero' else .127,10,.19)
        if roof=='vigas':
            for j in range(-9,10):
                box(steel,-2+j*1.03,0,H-.414,.105,10,.54)
                box(metal,-2+j*1.03,0,H-.69,.25,10,.034)
        n={'losa':2,'caseton':9,'nervios':16,'vigas':4,'lamas':1,'tablero':10}[roof]
        for i in range(n):
            y=(i/n-.5)*10
            box(zinc if roof in ('tablero','lamas') else stone,-2,y,H-.30,19.57,.023 if roof=='tablero' else .133,.296)
        box(body,-2,0,H-.55,19.67,.37,.47)
    for side in [-1,1]:
        # Canalizaciones y bordes de las luminarias
        for dx in [1.13,1.31,1.44]:
            box(metal if dx<1.4 else steel,-2+dx*side,0,H-.88,.068,10,.094)
        for dx in [3.53,3.94,6.16,6.48]:
            box(steel,-2+dx*side,0,H-1.14,.045,10,.13)
        axis=1.95 if island else 7.33
        box(steel,-2+side*axis,0,H-.58,.59,10,.41)
        column(-2+side*axis,H-.61)
        if P['h']!='U' or roof in ('boveda','doble','tunel','arco','curva','paraguas','nave','diente','ala','mariposa','faldon','cercha'):
            z=H-.63
            box(metal,-2+side*9.66,0,z,.32,10,.34)
        # Perfiles de junta del lambrín y guardapolvo
        X=lambda d:-2+side*(3.45+d)
        if island:
            for i in [-4,-2,0,2,4]:box(steel,X(5.71),i,H/2,.094,.141,H)
            for z in [.44,1.19,1.48,H-.4]:box(zinc,X(5.71),0,z,.136,10,.091)
            if P['motivo'] in ('cruces','celosia','ventana','mural'):
                for s in [-1,1]:
                    beam(zinc,(X(5.74),s*4,1.48),(X(5.74),-s*4,H-.51),.109)
            if line=='A':
                for dx in [-.16,.16]:
                    box(red,-2+side*axis+dx,0,H*.5+.22,.078,.28,H-1.77)
                    beam(red,(-2+side*axis,0,H-1.34),(-2+side*(axis+1.11),0,H-.16),.104,.15)
            X=lambda d:-2+side*(5.83-d)
        elif P['h']=='U':
            for k in range(6):box(metal,X(5.537),-5+k*10/6,2.407,.059,.021,2.39)
            box(steel,X(5.517),0,1.483,.085,10,.102)
            for a in [2.17,2.94]:box(zinc,X(5.534),0,a,.052,10,.019)
            box(stone,X(5.72),0,(4.26+H)/2,.30,10,H-4.26)
        else:
            # Ventanales abiertos: no cerrar con opaco la vista desde la estación.
            for i in range(5):box(steel,X(5.59),-5+2*i,(1.61+H)/2,.1,.125,H-1.61)
            for i in range(5):box(zinc,X(5.56),0,H-.3-.17*i,.177,10,.067)
            for z in [1.61,2.06,2.43,4.23]:box(metal,X(5.54),0,z,.163,10,.077)
            if P['motivo'] in ('cruces','celosia','ventana','lucerna','puente'):
                for a in [-1,1]:beam(metal,(X(5.66),4*a,2.17),(X(5.66),-4*a,H-.6),.086)
        if P['n']=='Lindavista':
            # Guía ancha de losetas y letrero de canto oscuro fuera del gálibo.
            box(tile,X(.671),0,1.117,.571,10,.015)
            for m in range(-5,5):
                box(gold,X(.773),m+.5,1.126,.271,.946,.009)
            box(black,X(2.17),2.31,4.38,2.49,.143,.43)
            box(stripe,X(2.17),2.31,4.33,2.32,.154,.112)
            for s in [-1,1]:box(metal,X(2.17+s*.97),2.31,(H+4.53)/2,.043,.04,H-4.53)
        if P['n']=='Buenavista':
            # Revestimiento modular vertical con tres bandas de contraste.
            for k in range(15):
                box(zinc,X(5.493),-5+k*2/3,2.437,.033,.018,2.272)
            for h in [1.72,3.15,4.304]:
                box(black,X(5.469),0,h,.07,10,.135)
            box(stripe,X(5.45),0,3.272,.092,10,.062)
        for dz in range(-4,6):
            box(metal,X(.64),dz,1.121,.55,.014,.012)
        # Araña de suspensión y apoyos de la superestructura
        beam(metal,(X(.26),0,H-1.26),(X(.26),0,H-.35),.061)
        box(metal,X(2.45),0,H-.924,6.29,.154,.193)
    if not island and P['motivo'] in ('doble','centro','arcos','bastidor','lineal','galeria','puente'):
        cylinder(stone,-2,0,(H-.68)/2,.241,H-.68,12)
        cylinder(steel,-2,0,.95,.299,1.9,12)
        box(stripe,-2,0,2.42,.51,.55,.172)
        if P['motivo']=='arcos':
            for a in [-1,1]:beam(stone,(-2,0,H-1.5),(-2+1.13*a,0,H-.53),.24)

def feature():
    f=P['motivo']
    H=ht
    if island:
        for y in [-62.8,-2.8,57.2]:
            for a in [-1,1]:
                box(stone,-2+a*.51,y,2.364,.231,3.92,2.51)
                for b in [-1,1]:
                    box(metal,-2+a*.86,y+1.89*b,2.41,.618,.117,2.51)
                    box(lamp,-2+a*1.19,y+1.89*b,2.41,.03,.08,1.94)
            box(steel,-2,y,3.68,2.58,4.21,.191)
            box(lamp,-2,y,3.54,2.63,3.98,.063)
        if f=='puente':
            for y in [-61,57]:
                box(cement,-2,y,5.14,19.23,4,.411)
                for b in [-1,1]:box(zinc,-2,y+b*2,5.79,19.21,.1,1.15)
        return
    if f in ('altillo','puente'):
        z=max(5.06,H-2.94)
        for side in [-1,1]:
            xx=-2+side*6.93
            box(stone,xx,0,z,4.74,170,.34)
            box(steel,xx-side*2.4,0,z,.146,170,.409)
            box(stripe,xx-side*2.48,0,z,.031,170,.183)
            box(metal,xx-side*2.38,0,z+1.49,.141,170,.094)
            for j in range(-21,22):
                box(zinc,xx-side*2.39,j*4,z+.74,.081,.079,1.48)
                if f=='altillo':box(glass,xx-side*2.34,j*4,z+.62,.043,3.96,.97)
        if f=='puente':
            for y in [-58,36]:
                box(steel,-2,y,z,9.61,4.32,.34)
                for a in [-1,1]:
                    box(glass,-2,y+2.09*a,z+.69,9.55,.06,1.11)
                    box(zinc,-2,y+2.09*a,z+1.28,9.55,.112,.079)
                    for i in range(-4,5):box(metal,-2+i*1.11,y+2.11*a,z+1.03,.084,.084,1.98)
    for a in [-1,1]:
        X=lambda d:-2+a*(3.45+d)
        # Tres vestíbulos o pasajes laterales. El último tramo de
        # escalera se completa con las piezas del simulador.
        for y in (-62.8,-2.8,57.2):
            for s in [-1,1]:
                box(stone,X(5.18),y+1.93*s,2.42,.617,.283,2.62)
                box(metal,X(4.87),y+1.93*s,2.42,.035,.213,2.54)
                box(lamp,X(4.841),y+1.93*s,2.53,.024,.063,1.79)
            box(zinc,X(5.12),y,3.723,.61,4.18,.126)
            box(lamp,X(4.822),y,3.663,.122,3.77,.059)
            if f in ('marco','mercado','remate','rejilla'):
                box(red,X(5.35),y+4.26,2.37,.285,.64,1.13)
                box(black,X(5.195),y+4.26,2.368,.027,.53,.82)
                cylinder(red,X(5.155),y+4.26,2.29,.112,.58,12)
                box(white,X(5.177),y+4.26,2.38,.2,.218,.112)
                if f=='rejilla':
                    for i in range(6):box(zinc,X(5.168),y+4.26,2.71+.044*i,.059,.56,.026)
        if f=='espiga':
            for j in range(-8,9):
                yy=10*j
                for d in [-1,1]:beam(basalt,(X(1),yy,1.118),(X(2.5),yy+d*1.5,1.118),.236,.012)
        if f in ('doble','lineal','marco','remate','espiga','lucerna'):
            box(metal,X(5.442),0,4.29,.134,170,.059)
            box(stripe if f=='doble' else zinc,X(5.418),0,3.39,.068,170,.069)
            box(basalt,X(.864),0,1.115,.183,170,.012)
        if f in ('vitral','relieve','jardin','mamut','mural','espacio','mosaico','galeria'):
            # Composiciones geométricas propias, sin incorporar pinturas ajenas.
            for pos in [-45.6,14.4,74.4]:
                y=pos+1.81
                box(basalt,X(5.367),y,2.391,.14,4.31,1.91)
                for i in range(12):
                    k=y-1.87+i*.34
                    h=.57+.38*sin(i*.67+index)
                    palette=[blue,teal,orange,sky,gold,white] if f in ['vitral','galeria','mosaico','mural'] else [stone,cement,white,basalt] if f=='relieve' else [blue,steel,sky] if f=='espacio' else [teal,green,sage]
                    box(rng.choice(palette),X(5.273),k,2.399,.08,.307,1.73)
                    box(rng.choice(palette),X(5.213),k,1.53+h*.5,.054,.305,h)
                if f=='mamut':
                    box(basalt,X(5.167),y,2.33,.031,4.18,1.82)
                    # Esquema esquelético en relieve junto a la vitrina de Talismán.
                    for j in range(9):
                        yup=y+(j-4)*.233
                        z=2.88-.012*(j-4)**2
                        beam(tile,(X(5.13),yup,z),(X(5.13),yup+.265,z-.024*(j-4)),.074)
                        beam(tile,(X(5.13),yup,z),(X(5.13),yup-.124,z-.64+.018*(j-4)**2),.05)
                    for yy in (y-.71,y+.63):
                        beam(tile,(X(5.13),yy,2.65),(X(5.12),yy+.071,1.62),.103)
                    box(tile,X(5.116),y-1.16,2.63,.076,.39,.37)
                    for k in range(9):
                        pt=lambda t:(X(5.11),y-1.11-.803*t,2.44+.58*(2*t-1)*t)
                        beam(tile,pt(k/9),pt((k+1)/9),.064-.004*k)
                if f=='jardin':
                    box(stone,X(4.92),y,1.329,.67,4.22,.466)
                    for j in range(19):
                        beam(rng.choice([teal,sage,green]),(X(4.91),y-1.93+.211*j,1.51),(X(4.74+rng.random()*.34),y-1.93+.211*j,1.8+rng.random()*.55),.14,.074)
        if f in ('celosia','cruces','rejilla','ventana','bastidor','mercado'):
            for j in [-7,-4,-1,2,5,8]:
                y=10*j+2.56
                box(steel,X(5.43),y,2.42,.128,3.21,1.63)
                for k in range(8):
                    for s in [-1,1]:beam(metal if f!='mercado' else stripe,(X(5.339),y-1.47+k*.36,1.678),(X(5.339),y-1.47+k*.36+s*.46,3.14),.035)
        if f=='arcos':
            for y in [-62.8,-2.8,57.2]:
                for j in range(16):
                    pt=lambda n:(X(4.888),y+2.09*cos(n*pi/16),2.53+1.86*sin(n*pi/16))
                    beam(stripe,pt(j),pt(j+1),.19,.24)
        if f in ('centro','lucerna','lineal','bastidor','arcos'):
            for zz in [2.21,2.38,2.55]:
                box(metal,X(-1.39),-85,zz,.15,7,.091)
        if f in ('centro','ventana','mamut','espacio'):
            for y in [-78,72]:
                for s in [-1,1]:
                    beam(steel,(X(5.26),y+2*s,1.22),(X(5.26),y-2*s,3.46),.116)
                box(stone,X(5.39),y,1.45,.241,4.49,.62)

def setting(coll):
    # Obra civil propia de la maqueta. En la simulación se sustituye
    # por vías continuas que siguen la alineación de la línea.
    box(basalt,-2,0,-.216,18.12 if island else 7.01,180,.299)
    for x in ([5.28,-9.28] if island else [0,-4]):
        for dx in [-.748,.748]:
            box(steel,x+dx,0,.012,.144,180,.134)
            box(metal,x+dx,0,.097,.088,180,.057)
        for i in range(-112,113):box(steel,x,i*.8,-.046,2.49,.203,.129)
    for a in [-1,1]:
        X=(lambda d:-2+a*(d-5.83)) if island else (lambda d:-2+a*(3.45+d))
        box(cement,X(2.925),0,.454,5.85,180,1.19)
        box(floors[P['piso']],X(2.925),0,1.061,5.85,180,.095)
        box(yellow,X(.368),0,1.115,.331,180,.018)
        box(basalt,X(.081),0,1.114,.156,180,.016)
        h=ht if P['h']=='U' else 1.89
        if not island:box(stone,X(5.76),0,h/2,.39,180,h)
        box(stripe,X(5.487),0,3.901,.138,180,.721)
        for d in [.265,2.87]:
            box(steel,X(d),0,ht-1.19,.287,170,.128)
            for j in range(-21,22):box(lamp,X(d),j*4,ht-1.303,.23,3.85,.094)
        for y in [-62.8,-2.8,57.2]:
            box(black,X(5.2),y,2.41,.56,3.57,2.57)
            for j in range(7):box(cement,X(3.51+.22*j),y,1.15+j*.16,.22,2.72,.22)
            for b in [-1,1]:beam(metal,(X(3.42),y+1.33*b,2.02),(X(4.88),y+1.33*b,3.09),.065)
        for j in range(-7,8,2):
            sign=bpy.data.curves.new('Rótulo '+P['n'],'FONT')
            sign.body=P['n'].upper()
            sign.size=min(.477,8.62/len(P['n']))
            sign.align_x='CENTER';sign.align_y='CENTER'
            sign.materials.append(colors[black if line in ('3','4','5','12') else white])
            ob=bpy.data.objects.new('Rótulo de andén',sign)
            coll.objects.link(ob)
            ob.rotation_euler=(pi/2,0,-a*pi/2)
            ob.location=(X(5.399),j*10,3.89)
            yy=j*10+3
            for k in range(-2,3):
                box(orange if line in ('1','3','4','5','6','7','9') else teal,X(3.61),yy+.51*k,1.557,.492,.479,.113)
                box(orange if line in ('1','3','4','5','6','7','9') else teal,X(3.83),yy+.51*k,1.82,.071,.478,.491)
            for k in [-1,1]:box(metal,X(3.69),yy+.8*k,1.31,.46,.127,.42)
    emit(coll,'Obra civil')
    for yy in [-64,-36,0,36,64]:
        light=bpy.data.lights.new('Luz de andén','AREA')
        light.shape='RECTANGLE';light.size=14;light.size_y=19
        light.energy=1880
        ob=bpy.data.objects.new('Luz de andén',light);coll.objects.link(ob)
        ob.location=(-2,yy,ht-1.41)
    cam=bpy.data.cameras.new('Andén '+P['n']);cam.lens=23
    camera=bpy.data.objects.new('Vista '+P['n'],cam);coll.objects.link(camera)
    camera.location=(1.78 if island else 3.81,-78,2.77)
    camera.rotation_euler=(Vector((4.3 if island else .5,-56,3.49))-camera.location).to_track_quat('-Z','Y').to_euler()
    return camera

scene.world=bpy.data.worlds.new('Luz urbana')
scene.world.color=(.41,.47,.49)
scene.render.engine='CYCLES'
scene.cycles.samples=16;scene.cycles.use_denoising=True
scene.render.resolution_x=1400;scene.render.resolution_y=780
scene.render.resolution_percentage=100
for index,P in enumerate(stations):
    rng=random.Random(line+P['n'])
    island=P.get('isla',False)
    ht=P['altura'];stone=walls[P['acabado']];roof=P['techo']
    tag=str(index).zfill(2)
    coll=collect(tag+' · '+P['n'])
    canopy()
    bay=emit(collect('Crujías · '+P['n'],coll),'Tramo '+tag)
    feature()
    foyer=emit(collect('Detalles · '+P['n'],coll),'Acceso '+tag)
    saveGLB(bay+foyer,tag)
    for ob in bay:
        mod=ob.modifiers.new('Diecisiete crujías','ARRAY')
        mod.use_relative_offset=False;mod.use_constant_offset=True
        mod.constant_offset_displace=(0,10,0);mod.count=17
        ob.location.y=-80
    camera=setting(collect('Vías y equipamiento · '+P['n'],coll))
    for ob in coll.all_objects:ob.location.x+=index*32
    camera['Referencia']=P['nota'];camera['Estación']=P['n']
    marker=scene.timeline_markers.new(P['n'],frame=index+1);marker.camera=camera
    if index==0:scene.camera=camera
for mat in [*walls.values(),*floors.values(),cement,basalt]:
    nt=colors[mat].node_tree
    noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=32
    bump=nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.27;bump.inputs['Distance'].default_value=.009
    coords=nt.nodes.new('ShaderNodeTexCoord')
    nt.links.new(coords.outputs['Object'],noise.inputs['Vector'])
    nt.links.new(noise.outputs['Fac'],bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'],nt.nodes['Principled BSDF'].inputs['Normal'])
scene.frame_end=len(stations);scene.frame_set(1)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.overlay.show_overlays=False
        area.spaces.active.shading.color_type='MATERIAL'
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(save),compress=True)
