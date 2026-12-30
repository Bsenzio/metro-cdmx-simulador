import * as T from '../vendor/three.module.min.js'
import {clamp} from './model.js'
const box=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,10,8)
const tube=new T.CylinderGeometry(.5,.5,1,12), disc=new T.PlaneGeometry()
export const pi=Math.PI
// Caja con aristas curvas compartida por la carrocería y los accesorios.
export function molded(radius=.12){
  const geom=new T.BoxGeometry(1,1,1,5,5,5)
  const pos=geom.attributes.position,norm=geom.attributes.normal
  const inner=.5-radius,v=new T.Vector3(),d=new T.Vector3(),base=new T.Vector3()
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i)
    base.set(Math.sign(v.x)*inner,Math.sign(v.y)*inner,Math.sign(v.z)*inner)
    d.set(Math.sign(v.x)*Math.max(0,Math.abs(v.x)-.1),Math.sign(v.y)*Math.max(0,Math.abs(v.y)-.1),Math.sign(v.z)*Math.max(0,Math.abs(v.z)-.1)).normalize()
    norm.setXYZ(i,d.x,d.y,d.z)
    v.copy(base).addScaledVector(d,radius)
    pos.setXYZ(i,v.x,v.y,v.z)
  }
  return geom
}
const soft=molded(.087),rim=molded(.194)
const stamp=new T.Object3D(),colour=new T.Color()
export function texture(w,h,draw){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  return map
}
export function environment(){
  const env=texture(512,256,g=>{
    g.fillStyle='#333d45';g.fillRect(0,0,512,256)
    g.fillStyle='#777f84';g.fillRect(0,0,512,86)
    g.fillStyle='#11161a';g.fillRect(0,146,512,110)
    for(let x=0;x<512;x+=64){
      g.fillStyle='#fff9e5';g.fillRect(x+4,66,57,9)
      g.fillStyle='#deeaff';g.fillRect(x,96,34,5)
      g.fillStyle='#98887b';g.fillRect(x+5,133,13,6)
    }
  })
  env.mapping=T.EquirectangularReflectionMapping
  return env
}
export function palette(){
  const loader=new T.TextureLoader()
  const tex=(name,kind)=>{
    const map=loader.load('assets/'+name+'-'+kind+'.jpg')
    if(kind==='Diffuse')map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
    return map
  }
  const pbr=(name,scale,roughness=1,metalness=0,strength=1)=>{
    const material=new T.MeshStandardMaterial({map:tex(name,'Diffuse'),roughnessMap:tex(name,'Rough'),normalMap:tex(name,'nor_gl'),roughness,metalness,normalScale:new T.Vector2(strength,strength)})
    // Escalar las UV en metros para evitar estirar las texturas en las vigas.
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        #ifdef USE_INSTANCING
        vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec2 scaleUV=(abs(normal.x)>.5?dims.zy:(abs(normal.y)>.5?dims.xz:dims.xy))/${scale.toFixed(2)};
        vMapUv *= scaleUV;
        vNormalMapUv *= scaleUV;
        vRoughnessMapUv *= scaleUV;
        #endif`)
    }
    material.customProgramCacheKey=()=>name
    return material
  }
  const mat=(roughness,metalness)=>new T.MeshStandardMaterial({roughness,metalness})
  const basic=new T.MeshBasicMaterial({toneMapped:false})
  const halo=texture(96,96,g=>{
    const grad=g.createRadialGradient(48,48,0,48,48,48)
    for(const [p,a] of [[0,.72],[.08,.44],[.21,.16],[.52,.041],[1,0]])grad.addColorStop(p,'rgba(255,255,255,'+a+')')
    g.fillStyle=grad;g.fillRect(0,0,96,96)
  })
  const shadow=texture(128,128,g=>{
    const grad=g.createRadialGradient(64,64,1,64,64,64)
    grad.addColorStop(0,'rgba(0,0,0,0.94)');grad.addColorStop(.46,'rgba(0,0,0,0.62)');grad.addColorStop(1,'rgba(0,0,0,0)')
    g.fillStyle=grad;g.fillRect(0,0,128,128)
  })
  return {
    wall:pbr('concrete_slab_wall',3.8,1,0,1.35),gravel:pbr('gravel_stones',2.7,1,0,1.25),
    floor:pbr('large_grey_tiles',3.4,.49,.16,.48),worn:pbr('concrete_floor_worn_02',4),
    metal:pbr('metal_plate',2.4,.75,.65,.4),
    matt:mat(.77,.08),paint:mat(.28,.37),rail:mat(.18,.78),glass:mat(.16,.65),
    pane:new T.MeshPhysicalMaterial({transparent:true,opacity:.217,depthWrite:false,side:T.DoubleSide,
      metalness:.13,roughness:.104,clearcoat:1,clearcoatRoughness:.055,envMapIntensity:1.34}),
    lamp:basic,glow:new T.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,side:T.DoubleSide}),
    shadow:new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),
    cloth:new T.MeshStandardMaterial({roughness:.94,metalness:0})
  }
}
export function sign(draw,w=1024,h=128,gloss=false){
  const map=texture(w,h,draw)
  const mat=gloss?new T.MeshStandardMaterial({map,roughness:.27,metalness:.13,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.38}):
    new T.MeshBasicMaterial({map,toneMapped:false})
  mat.userData.special=true
  return mat
}
export class Batch{
  constructor(){
    this.parts=new Map()
    this.group=new T.Group()
    this.group.userData.materials=new Set()
  }
  add(geo,m,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    stamp.position.set(x,y,z)
    stamp.rotation.set(rx,ry,rz,'YXZ')
    stamp.scale.set(w,h,d)
    stamp.updateMatrix()
    const key=m.uuid+geo.id
    if(!this.parts.has(key))this.parts.set(key,{geo,m,data:[]})
    this.parts.get(key).data.push([stamp.matrix.clone(),c])
  }
  box(...args){this.add(box,...args)}
  soft(...args){this.add(soft,...args)}
  rim(...args){this.add(rim,...args)}
  ball(...args){this.add(ball,...args)}
  tube(...args){this.add(tube,...args)}
  face(m,c,x,y,z,w,h,ry=0,rx=0){this.add(disc,m,c,x,y,z,w,h,1,rx,ry)}
  finish(){
    for(const {geo,m,data} of this.parts.values()){
      const mesh=new T.InstancedMesh(geo,m,data.length)
      for(let i=0;i<data.length;i++){
        mesh.setMatrixAt(i,data[i][0])
        mesh.setColorAt(i,colour.set(data[i][1]))
      }
      if(m.userData.special)this.group.userData.materials.add(m)
      mesh.receiveShadow=m.isMeshStandardMaterial
      mesh.castShadow=!!m.userData.foliage||(mesh.receiveShadow&&geo!==disc&&data.length<480)
      this.group.add(mesh)
    }
    this.parts.clear()
    return this.group
  }
}
export function dispose(group){
  group.removeFromParent()
  group.traverse(obj=>{
    if(obj.isInstancedMesh)obj.dispose()
    if(obj.userData.unique)obj.geometry.dispose()
    for(const m of obj.userData.materials||[]){m.map?.dispose();m.dispose()}
  })
}
export function position(object,f,lateral=0,y=0,angle=0){
  object.position.set(f.x+f.c*lateral,f.y+y,f.z-f.h*lateral)
  object.rotation.set(f.pitch,f.yaw+angle,0,'YXZ')
}
export function colorScale(hex,scale){
  return new T.Color(hex).multiplyScalar(clamp(scale,0,2))
}
export {T}
