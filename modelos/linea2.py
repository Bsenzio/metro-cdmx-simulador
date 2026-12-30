"""Elementos modulares originales para la Línea 2 y el puesto de conducción.
Desde la raíz del juego, ejecutar en Blender 3.3 en segundo plano con -P modelos/linea2.py
Coordenadas en metros. X transversal, Y longitudinal y Z vertical.
"""
import bpy, math, random, json
from pathlib import Path
from mathutils import Vector, Matrix
from math import sin,cos,pi
base=Path(__file__).resolve().parents[1]
dest=base/'assets'/'l2'
dest.mkdir(exist_ok=True)
save=base/'work'/'Metro-L2.blend'
save.parent.mkdir(exist_ok=True)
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
    bpy.ops.export_scene.gltf(filepath=str(dest/(name+'.glb')),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_texcoords=False,export_animations=False,export_cameras=False,export_lights=False)
# El módulo de 10 m se repite 17 veces a lo largo de los dos andenes.
stations=['Cuatro Caminos','Panteones','Tacuba','Cuitláhuac','Popotla','Colegio Militar','Normal','San Cosme','Revolución','Hidalgo','Bellas Artes','Allende','Zócalo/Tenochtitlan','Pino Suárez','San Antonio Abad','Chabacano','Viaducto','Xola','Villa de Cortés','Nativitas','Portales','Ermita','General Anaya','Tasqueña']
roofs=[6.16,5.48,8.52,6.12,5.83,6.32,6.08,5.81,6.14,5.73,7.38,5.57,5.85,5.73,6.14,8.32,6.17,6.19,6.11,6.35,6.31,6.72,6.28,7.86]
(dest/'alturas.json').write_text(json.dumps(roofs))
def module(i,H):
    rng=random.Random(63+i)
    cap=[blue,white,cement,blue,teal,red,white,tile,metal,white,gold,tile,wood,metal,steel,steel,metal,orange,orange,red,white,orange,green,white][i]
    finish=[cement,white,white,tile,cement,tile,cement,tile,cement,white,tile,tile,tile,tile,steel,steel,metal,steel,steel,steel,white,steel,steel,white][i]
    if i in (2,15,23):
        box(cement if i!=15 else steel,-2,0,H-.66,18.7,.3,.35)
        if i==15:
            for j in range(24):
                def node(k):return (-11.3+k*.775,0,H-1.61+(k%2)*.84)
                beam(metal,node(j),node(j+1),.076)
            box(steel,-2,0,H-1.64,18.6,.08,.15)
            for x in (-7,-2,3):
                cylinder(steel,x,0,H-2,.29,.16)
                cylinder(lamp,x,0,H-2.1,.24,.06)
    for side in [-1,1]:
        X=lambda u:-2+side*(3.45+u)
        x=X(3.91)
        if i not in (2,9,10,11,12,13,15,23):
            # Pilares con zócalo, capitel, fuste y juntas de revestimiento.
            w=.74 if i in (0,1,8,20) else .48
            box(finish,x,0,(H+1.1)*.5,w,.65,H-1.1)
            box(black,x,0,1.24,w+.065,.72,.26)
            box(cap,x,0,H-.91,w+.25,.91,.57)
            if i in (3,4,5,6,7,8):
                for z in [1.48,2.15,2.82,3.49,4.16]:box(metal,x,0,z,w+.01,.67,.017)
                box(cap,x,0,3.73,w+.04,.69,.21)
        if i<14:
            spacing=[2.5,2,2.5,1.25,2,2.5,1,2,1.25,1,2,1,1,1][i]
            for a in range(round(10/spacing)):
                y=(a+.5)*spacing-5
                box(finish,X(5.54),y,2.43,.045,spacing-.012,2.14)
                box(metal,X(5.512),y-spacing*.5,2.43,.029,.012,2.14)
            box(black,X(5.457),0,1.222,.11,10,.2)
            if i in [1,9,11,12,13]:
                for j in range(10):box(white,X(1.78),j-4.5,H-.39,7.94,.165,.37)
                for j in range(3):box(steel,X(4.57+j*.14),0,H-.65,.079,10,.089)
            if i in (4,5,6,8,12):
                for k in range(7):box(cap,X(5.32),-3.82+.158*k,2.42,.13,.092,2.09)
            if i in (2,10):
                box(finish,X(4.89),0,(H+1)/2,.71,.82,H-1)
                beam(finish,(X(4.91),0,H-3.28),(X(3),0,H-.51),.39,.82)
                box(cap,X(4.9),0,1.47,.87,1,.72)
                for j in range(3):box(cap,X(4.9),0,H-2.79+j*.129,.88+j*.18,.91+.15*j,.092)
                box(finish,X(4.31),0,H-2.94,.68,10,.48)
                box(metal,X(3.95),0,H-2.37,.056,10,.065)
                for a in range(-10,10):box(metal,X(3.95),a*.5,H-2.59,.038,.038,.45)
            if i==10:
                for j in range(3):
                    box(gold,X(4.528),-.16+j*.16,3.05,.036,.046,2.51)
                    box(gold,X(4.21),0,H-3.22-j*.066,.13,10,.038)
                # Luminarias escalonadas de opalina y latón.
                for y in (-2.5,2.5):
                    cx=X(1.18)
                    cylinder(gold,cx,y,H-1.26,.04,2.18,8)
                    for j in range(4):
                        z=H-2.13-j*.193
                        cylinder(lamp,cx,y,z,.45-.075*j,.18,8)
                        cylinder(gold,cx,y,z+.091,.484-.075*j,.037,8)
                    cylinder(gold,cx,y,H-2.98,.054,.245,8)
            if i==12:
                for j in range(16):
                    xj=X(2.86+j*.12)
                    box(wood,xj,0,H-.64,.076,10,.33)
                for h in range(4):
                    box(gold,X(5.42),-2.9,1.67+h*.17,.08,1.94-h*.32,.136)
            if i==13:
                box(red,X(5.35),-.97,2.34,.29,1.17,.85)
                box(black,X(5.194),-.97,2.34,.026,1,.68)
                for a in [0,1]:
                    y=-1.18+.43*a
                    for j in range(12):
                        def p(n):return (X(5.16),y+.184*cos(pi*n/6),2.35+.184*sin(pi*n/6))
                        beam(white,p(j),p(j+1),.035)
        else:
            # Mampara abierta hacia Calzada de Tlalpan.
            for j in range(5):
                y=j*2-5
                box(steel,X(5.54),y,3.05,.144,.118,3.95)
            for z in [1.58,2.04,3.34,4.45]:box(steel,X(5.52),0,z,.15,10,.094)
            if i not in (15,23):
                for a in range(12):box(steel,X(5.59),a*.84-4.81,2.7,.035,.027,1.3)
            box(red if i in (19,22) else steel,X(5.58),0,H-.58,.32,10,.77)
            if i==22:
                for j in range(8):
                    for k in range(5):
                        y=-4.91+j*.21;z=1.71+.29*k
                        box(rng.choice([green,green,sage]),X(5.31),y,z,.33,.26,.29,Matrix.Rotation(rng.random(),3,'X'))
            if i in (15,19,20,21,23):
                for a in range(9):
                    box(wood if i==20 else metal,X(3+a*.14),0,H-.51,.072,10,.26)
        # Remates de lámparas de andén, nervaduras y canaletas.
        for j in range([2,4,5,5,2,4,5,5,4,2,2,2,2,2,4,5,4,5,4,5,5,5,5,4][i]):
            n=[2,4,5,5,2,4,5,5,4,2,2,2,2,2,4,5,4,5,4,5,5,5,5,4][i]
            box(finish,X(1.49),-5+j*10/n,H-.413,8.38,.15,.315)
        box(cap,X(5.17),0,4.316,.06,10,.062)

def endpoint(i,H):
    for s in [-1,1]:
        y=s*89.08
        if i in (0,2,23,8,10,15,12):
            mat={0:blue,2:red,8:blue,10:tile,12:tile,15:steel,23:white}[i]
            box(mat,-2,y,(H+4.59)*.5,18.93,.46,H-4.59)
            if i==23:
                for j in range(19):
                    x=-10.55+j*.95
                    box(steel,x,y-s*.32,(H+4.52)*.5,.095,.18,H-4.44)
                    for a in range(3):
                        box(rng.choice([red,white,blue,orange,tile,steel]),x+.435,y-s*.34,5.26+a*.927,.82,.063,.886)
            if i==2:
                box(gold,-2,y-s*.364,6.55,3.96,.24,1.11)
                for k in range(8):
                    beam(steel,(-3.76+k*.44,y-s*.52,6.32+.54*(k%2)),(-3.32+k*.44,y-s*.52,6.32+.54*(1-k%2)),.099)
        if i>=14:
            box(steel,-2,s*65,H+.11,32,4,.29)
            box(red if i in (19,22) else blue,-2,s*65,H+3.31,32,4.34,.33)
            for d in [-1,1]:
                box(steel,-2,s*65+d*1.9,H+.61,32,.11,.97)
                for x in range(-17,15,2):
                    box(steel,x,s*65+d*1.9,H+1.67,.13,.14,3.04)
                    beam(metal,(x,s*65+d*1.9,H+1.06),(x+2,s*65+d*1.9,H+3.19),.082)
        for side in [-1,1]:
            x=-2+side*6.4
            box(metal,x,y,2.36,2.17,.32,2.52)
            box(steel,x,y-s*.21,2.31,2,.15,2.34)
            box(black,x,y-s*.305,2.7,1.8,.12,1.15)
            box(lamp,x,y-s*.381,3.77,2.1,.09,.072)
            for u in [-.88,.88]:beam(metal,(x+u,y-s*.3,2.18),(x+u,y-s*.3,2.69),.056)
def preview(i,H):
    box(steel,-2,0,-.196,9,180,.33)
    for x in [-4,0]:
        for side in [-1,1]:
            box(metal,x+side*.72,0,.051,.104,180,.149)
            box(steel,x+side*1.02,0,.057,.29,180,.117)
            box(metal,x+side*1.301,0,.32,.082,180,.11)
        for j in range(-119,120):
            box(black,x,j*.75,-.035,2.59,.17,.074)
    for s in [-1,1]:
        x=-2+6.35*s
        box(cement,x,0,.526,5.8,180,1.12)
        box(metal,x,0,1.09,5.78,180,.04)
        box(gold,x-2.56*s,0,1.13,.3,180,.028)
        if i<14:box(tile,x+2.9*s,0,3.03,.39,180,4.45)
        box(blue,x+2.62*s,0,3.92,.14,180,.69)
        for j in range(-7,8,2):
            box(metal,x+.43*s,j*10-2,1.58,.56,2.69,.12)
            box(steel,x+.69*s,j*10-2,1.88,.11,2.69,.63)
            for u in [-1,1]:box(steel,x+.43*s,j*10-2+u,1.34,.16,.12,.5)
        for j in range(-6,7,3):
            for k in range(8):box(cement,x+(.54+k*.232)*s,j*10+2.8,1.14+.08*k,.24,2.61,.19+k*.16)
        for j in range(-22,23):box(lamp,x-2.62*s,j*4,H-1.27,.21,3.74,.076)
    box(cement if i<14 else red,-2,0,H,19.45,180,.41)
rng=random.Random(28)
line=collect('02  Cuatro Caminos — Tasqueña')
for i,n in enumerate(stations):
    H=roofs[i]
    group=collect('%02d  %s'%(i+1,n),line)
    ref=collect('Estructura  '+n,group)
    module(i,H)
    mods=emit(ref,'Anden')
    endpoint(i,H)
    ends=emit(ref,'Acceso')
    saveGLB(mods+ends,'%02d'%i)
    x0=(i%6)*31
    y0=(i//6)*214
    obs=collect('Secciones enlazadas  '+n,group)
    for ob in mods+ends:ob.location=(x0,y0,0)
    for k in range(-8,9):
        if k==0:continue
        for ob in mods:
            dup=ob.copy();dup.location=(x0,y0+10*k,0);obs.objects.link(dup)
    preview(i,H)
    emit(collect('Obra civil  '+n,group),'Base',place=(x0,y0,0))
    txt=bpy.data.curves.new(n,'FONT')
    txt.body=n.upper();txt.align_x='CENTER';txt.align_y='CENTER'
    txt.size=min(.51,6.7/len(n));txt.extrude=.002
    txt.materials.append(colors[white])
    for s in [-1,1]:
        for j in range(-8,9):
            t=bpy.data.objects.new('Rótulo '+n,txt)
            t.location=(x0-2+8.876*s,y0+10*j+1,3.91)
            t.rotation_euler=(pi/2,0,-s*pi/2)
            obs.objects.link(t)
# Pupitre, geometría en relación al punto de vista. Paneles construidos a escala de cabina.
cab=collect('Cabina · puesto de conducción')
edge=material('Panel grafito','222930',.25,.37)
trim=material('Bisel','3c454b',.54,.34)
screen=material('Cristal oscuro','111d22',.31,.17)
yellow=material('Ámbar','fcba2b',.21,.32,.49)
go=material('Testigo verde','6cee99',.1,.24,.64)
stop=material('Alarma','ea3431',.13,.31,.46)
led=material('Testigo azul','30a1f5',.13,.29,.51)
def button(x,z,c,large=False):
    r=.033 if large else .0175
    cylinder(black,x,.926,z,r*1.49,.026,20,True)
    cylinder(metal,x,.909,z,r*1.21,.016,20,True)
    cylinder(c,x,.894,z,r,.027,20,True)
box(edge,0,1.027,-.448,2.69,.18,.451)
box(black,0,.985,-.242,2.62,.182,.038)
box(trim,0,.897,-.243,2.57,.008,.011)
box(black,0,.823,-.561,2.7,.61,.142)
box(steel,0,.743,-.492,2.57,.43,.027)
for x,w in [(-1.07,.369),(-.725,.304),(-.355,.391),(.068,.416),(.482,.353),(.784,.222),(1.063,.296)]:
    box(trim,x,.936,-.365,w,.033,.236)
    box(edge,x,.919,-.365,w-.006,.013,.228)
    for u in [-1,1]:
        for v in [-1,1]:cylinder(metal,x+u*(w*.5-.013),.908,-.365+v*.099,.0045,.006,8,True)
for x,w in [(-.355,.334),(.068,.352),(.482,.285)]:
    box(black,x,.906,-.356,w+.023,.027,.18)
    box(screen,x,.892,-.356,w,.004,.159)
    for j in range(6):
        box(go if j==2 else steel,x+(j-2.5)*.036,.898,-.463,.027,.012,.012)
for x in [-1.066,.783]:
    for y in range(6):
        for j in range(7):box(black,x+(j-3)*.019,.906,-.318+y*.009,.013,.016,.004)
    for j in range(3):
        for k in range(2):button(x+(j-1)*.06,-.382-.061*k,[white,go,black,led,yellow,stop][k*3+j])
for x in [-.8,-.65]:
    cylinder(metal,x,.9,-.35,.068,.035,32,True)
    cylinder(black,x,.879,-.35,.061,.022,32,True)
    for n in range(17):
        a=(n-8)*.275
        beam(white,(x+.046*sin(a),.865,-.35+.046*cos(a)),(x+.055*sin(a),.865,-.35+.055*cos(a)),.003)
    beam(stop,(x,.859,-.35),(x+.029,.859,-.316),.004)
    cylinder(metal,x,.854,-.35,.008,.009,14,True)
for x in [-.821,-.758,-.692,-.63]:button(x,-.45,white if x<-.7 else led)
button(1.063,-.363,stop,True)
box(black,1.063,.913,-.43,.119,.02,.023)
for s in [-1,1]:
    for j in range(4):
        x=s*(.278+.063*j)
        cylinder(black,x,.786,-.464,.03,.031)
        cylinder(metal,x,.786,-.451,.026,.018)
        cylinder([yellow,led,go,white][j],x,.786,-.431,.021,.029)
    box(white,s*1.175,1.063,.251,.227,.215,1.25)
    box(black,s*1.066,.955,.263,.065,.06,1.24)
    box(steel,s*1.098,.929,.281,.027,.048,1.18)
    for j in range(5):cylinder(metal,s*1.098,.896,-.173+.19*j,.007,.018,12,True)
    beam(black,(s*.992,1.071,-.253),(s*.823,1.071,.061),.015)
    beam(black,(s*.83,1.07,.284),(s*.81,1.07,-.162),.019)
box(white,0,.981,.715,2.6,.215,.237)
box(black,0,.977,.59,2.29,.14,.048)
box(black,.589,.783,-.458,.183,.247,.061)
box(metal,.589,.781,-.429,.139,.22,.022)
box(black,.589,.781,-.412,.044,.196,.016)
for j in range(13):box(white,.547,.694+j*.014,-.415,.017,.003,.005)
fixed=emit(cab,'Cabina',.0022)
cylinder(steel,.589,.79,-.353,.018,.144,16)
box(black,.589,.79,-.286,.135,.065,.053)
box(trim,.589,.79,-.255,.118,.058,.011)
box(stop,.532,.79,-.288,.027,.029,.028)
handle=emit(cab,'Palanca',.004)
saveGLB(fixed+handle,'cabina')
for ob in fixed+handle:ob.location=(-2,-108,2.73)
bpy.ops.object.select_all(action='DESELECT')
cam=bpy.data.cameras.new('Vista cabina')
camera=bpy.data.objects.new('Vista cabina',cam);cab.objects.link(camera)
camera.location=(-2,-108,2.73);camera.rotation_euler=(pi/2,0,0);cam.lens=16
scene.camera=camera
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.shading.color_type='MATERIAL'
        space.clip_end=2400
        space.region_3d.view_location=Vector((-2,-74,2.2))
        space.region_3d.view_distance=16
bpy.ops.wm.save_as_mainfile(filepath=str(save),compress=True)
