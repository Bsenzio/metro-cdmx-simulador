"""Convertir personajes CC0 en Blender 3.3. Usar desde la raíz del repositorio."""
import bpy, bmesh, struct, pathlib, json
from mathutils import Vector
from math import pi
root=pathlib.Path.cwd()
out=root/'assets/gente'
out.mkdir(parents=True,exist_ok=True)
names=['realistic-young-man','realistic-young-woman','realistic-young-man-in-hoodie','realistic-middle-aged-woman','filipino-woman-in-casual-clothes','man-in-casual-clothes','middle-aged-man','realistic-young-woman-in-hoodie','woman-in-casual-clothes','woman-with-shopping-bags','young-man-in-leather-jacket','young-man-in-white-t-shirt','young-woman-in-white-t-shirt','walking-pedestrian-man','walking-pedestrian-woman','korean-man-in-casual-clothes']
bpy.ops.wm.read_factory_settings(use_empty=True)
def pack_mesh(me,fp):
    me.calc_loop_triangles()
    verts={}
    indices=[]
    uvs=me.uv_layers.active.data
    for tri in me.loop_triangles:
        for loop in tri.loops:
            idx=me.loops[loop].vertex_index
            v=me.vertices[idx]
            u,t=uvs[loop].uv
            p=v.co
            n=v.normal
            entry=(round(p.x*14000),round(p.z*14000),round(-p.y*14000),
                   round(n.x*127),round(n.z*127),round(-n.y*127),
                   max(0,min(65535,round(u*65535))),max(0,min(65535,round(t*65535))))
            indices.append(verts.setdefault(entry,len(verts)))
    fp.write(struct.pack('<II',len(verts),len(indices)))
    for v in verts:fp.write(struct.pack('<hhhbbbBHH',*v[:6],0,*v[6:]))
    fp.write(struct.pack('<'+'H'*len(indices),*indices))
def reduce(obj,target):
    mod=obj.modifiers.new('Adaptar para WebGL','DECIMATE')
    mod.ratio=min(1,target/len(obj.data.polygons))
    mod.use_collapse_triangulate=True
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    for f in obj.data.polygons:f.use_smooth=True
    obj.data.update()
def convert(name,idx):
    path=root/'work/modelos'/(name+'.glb')
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.import_scene.gltf(filepath=str(path))
    obj=next(i for i in bpy.context.selected_objects if i.type=='MESH')
    obj.name=name
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    mesh=obj.data
    low=min(v.co.z for v in mesh.vertices)
    scale=1.72/(max(v.co.z for v in mesh.vertices)-low)
    for v in mesh.vertices:v.co=(v.co-Vector((0,0,low)))*scale
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00013)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    if mesh.has_custom_normals:bpy.ops.mesh.customdata_custom_splitnormals_clear()
    data=path.read_bytes()
    size=struct.unpack_from('<I',data,12)[0]
    h=json.loads(data[20:20+size])
    tex=h['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
    img=h['images'][h['textures'][tex]['source']]
    assert img['mimeType']=='image/jpeg'
    view=h['bufferViews'][img['bufferView']]
    offset=28+size+view.get('byteOffset',0)
    (out/(str(idx)+'.jpg')).write_bytes(data[offset:offset+view['byteLength']])
    for suffix,tex in [('n',h['materials'][0]['normalTexture']['index']),('r',h['materials'][0]['pbrMetallicRoughness']['metallicRoughnessTexture']['index'])]:
        img=h['images'][h['textures'][tex]['source']]
        view=h['bufferViews'][img['bufferView']]
        offset=28+size+view.get('byteOffset',0)
        (out/(str(idx)+suffix+'.jpg')).write_bytes(data[offset:offset+view['byteLength']])
    reduce(obj,6100)
    print('Preparado',name,len(mesh.polygons),tuple(round(z,2) for z in obj.dimensions))
    with (out/(str(idx)+'.bin')).open('wb') as fp:
        pack_mesh(obj.data,fp)
        lod=obj.copy()
        lod.data=obj.data.copy()
        bpy.context.collection.objects.link(lod)
        reduce(lod,1150)
        pack_mesh(lod.data,fp)
        bpy.data.objects.remove(lod,do_unlink=True)
    obj.location.x=(idx%8)*1.15
    obj.location.y=(idx//8)*2.5
for i,name in enumerate(names):convert(name,i)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'work/Pasajeros.blend'),compress=True)
