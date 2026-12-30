"""Conversión del modelo de SolidCraft y variante de asiento sin ventilas.
Primero ejecutar solidcraft-cli run modelos/Butaca.sc --out work/asiento.obj --chord 0.45
y generar el archivo base con linea2.py. Después ejecutar este archivo en Blender 3.3.
"""
import bpy,bmesh,math
from pathlib import Path
base=Path(__file__).resolve().parents[1]
work=base/'work'
bpy.ops.wm.open_mainfile(filepath=str(work/'Metro-L2.blend'))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.object.select_all(action='DESELECT')
collection=bpy.data.collections.new('Butacas · SolidCraft')
bpy.context.scene.collection.children.link(collection)
v=[]
faces=[[],[]]
for line in (work/'asiento.obj').read_text(encoding='utf8').splitlines():
    if line.startswith('o '): k=0 if 'Concha' in line else 1
    if line.startswith('v '): v.append(tuple(.001*float(x) for x in line.split()[1:]))
    if line.startswith('f '): faces[k].append([int(a.split('/')[0])-1 for a in line.split()[1:]])
obs=[]
for k,n in enumerate(['Concha','Bastidor']):
    mesh=bpy.data.meshes.new(n)
    mesh.from_pydata(v,[],faces[k]);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.delete(bm,geom=[p for p in bm.verts if not p.link_faces],context='VERTS')
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00002)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free()
    mat=bpy.data.materials.new('Butaca '+n);mat.use_nodes=True
    color=(.84,.135,.018,1) if k==0 else (.30,.34,.39,1)
    node=mat.node_tree.nodes['Principled BSDF']
    node.inputs['Base Color'].default_value=color
    node.inputs['Roughness'].default_value=.37
    node.inputs['Metallic'].default_value=.035 if k==0 else .75
    mat.diffuse_color=color
    mesh.materials.append(mat)
    ob=bpy.data.objects.new(n,mesh)
    collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    mod=ob.modifiers.new('Detalle para tiempo real','DECIMATE')
    mod.ratio=min(1,[2750,490][k]/len(mesh.polygons))
    if k==0:
        bevel=ob.modifiers.new('Borde moldeado','BEVEL')
        bevel.width=.003;bevel.segments=2;bevel.angle_limit=.85
    for f in mesh.polygons:f.use_smooth=True
    mesh.use_auto_smooth=True;mesh.auto_smooth_angle=.79
    obs.append(ob)
    print('Dimensiones',n,list(ob.dimensions))
bpy.ops.export_scene.gltf(filepath=str(base/'assets/l2/butaca.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_texcoords=False,export_animations=False,export_cameras=False,export_lights=False)
for s in [-1,1]:
    for n in range(5):
        for o in obs:
            ob=o if s==-1 and n==0 else o.copy()
            if ob is not o:collection.objects.link(ob)
            ob.location=(-2+s*.753,-102+n*.475,1.12)
            ob.rotation_euler[2]=-s*math.pi/2
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(work/'Metro-L2.blend'),compress=True)
