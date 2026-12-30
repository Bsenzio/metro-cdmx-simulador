import {roles,citizen} from './ubr.js'
import {T,pi,position} from './materials.js'
import {carCount,lengthOf,random,clamp} from './model.js'

const catalog=[]
let task,detailTask
function geometry(data,at){
  const n=data.getUint32(at,true),indices=data.getUint32(at+4,true)
  at+=8
  const vertices=new Float32Array(3*n),normals=new Float32Array(3*n),uv=new Float32Array(2*n)
  for(let j=0;j<n;j++,at+=14){
    for(let k=0;k<3;k++){
      vertices[j*3+k]=data.getInt16(at+2*k,true)/14000
      normals[j*3+k]=data.getInt8(at+6+k)/127
    }
    uv[j*2]=data.getUint16(at+10,true)/65535
    uv[j*2+1]=data.getUint16(at+12,true)/65535
  }
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.BufferAttribute(vertices,3))
  mesh.setAttribute('normal',new T.BufferAttribute(normals,3))
  mesh.setAttribute('uv',new T.BufferAttribute(uv,2))
  mesh.setIndex(new T.BufferAttribute(new Uint16Array(data.buffer,at,indices),1))
  return [mesh,at+indices*2]
}
const vertex=`
  #include <begin_vertex>
  float limb=sign(position.x);
  float leg=1.-smoothstep(.52,.91,position.y);
  float phase=motion.x;
  float stride=motion.y;
  float swing=sin(phase)*limb*stride;
  float knee=clamp((.51-position.y)/.45,0.,1.);
  float reach=swing*.31;
  float lift=max(0.,cos(phase)*limb)*stride;
  transformed.z+=leg*(reach*(1.-.45*(1.-knee))-knee*lift*.105);
  transformed.y+=knee*lift*.115;
  float sleeve=smoothstep(.13,.24,abs(position.x))*smoothstep(.82,.95,position.y)*(1.-smoothstep(1.,1.48,position.y));
  transformed.z-=sleeve*swing*.196;
  transformed.y+=sleeve*swing*swing*.052;
  transformed.y+=motion.z*smoothstep(.89,1.52,position.y);
  transformed.x+=.011*swing*smoothstep(.3,.99,position.y);
  float turn=motion.w*smoothstep(1.42,1.59,position.y);
  transformed.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*transformed.xz;
  vShirt=smoothstep(.82,.98,position.y)*(1.-smoothstep(1.37,1.52,position.y));
`
function fabric(map){
  const mat=new T.MeshStandardMaterial({map,roughness:.9,metalness:0,normalScale:new T.Vector2(.65,.65)})
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec4 motion; varying float vShirt;\n'+shader.vertexShader.replace('#include <begin_vertex>',vertex)
    shader.fragmentShader='varying float vShirt;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #ifdef USE_INSTANCING_COLOR
      float skin=step(diffuseColor.b*1.28,diffuseColor.r)*step(diffuseColor.g*1.06,diffuseColor.r);
      float strength=.78*vShirt*(1.-skin*.88);
      vec3 cloth=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.54,.16))),.65);
      diffuseColor.rgb=mix(diffuseColor.rgb,cloth*vColor.rgb,strength);
      #endif`)
  }
  return mat
}
const loader=new T.TextureLoader()
async function person(i){
  const path='assets/gente/'+i
  const [ab,map]=await Promise.all([fetch(path+'.bin').then(r=>{if(!r.ok)throw Error('Malla '+i);return r.arrayBuffer()}),loader.loadAsync(path+'.jpg')])
  map.colorSpace=T.SRGBColorSpace
  const view=new DataView(ab),[near,at]=geometry(view,0),[far]=geometry(view,at)
  const material=fabric(map)
  catalog[i]={near,far,material}
}
export async function preparePeople(high){
  task??=Promise.all(Array.from({length:3},async(_,k)=>{
    for(let i=k;i<16+roles.length;i+=3){
      const one=async()=>{
        if(i<roles.length)catalog[i+16]=await citizen(roles[i])
        else await person(i-roles.length)
      }
      try{await one()}catch{try{await one()}catch(e){console.warn('Personaje no disponible',i,e.message)}}
    }
  }))
  await task
  if(!catalog.some(Boolean)){task=null;throw Error('Sin modelos de pasajeros')}
  if(high)detailTask??=details()
}
async function details(){
  for(const i of catalog.keys()){
    const obj=catalog[i]
    if(!obj||obj.rigged)continue
    try{
      const path='assets/gente/'+i
      const [n,r]=await Promise.all([loader.loadAsync(path+'n.jpg'),loader.loadAsync(path+'r.jpg')])
      obj.material.normalMap=n
      obj.material.roughnessMap=r
      obj.material.needsUpdate=true
    }catch{continue}
  }
}
function instances(proto,mat,num){
  const geo=new T.BufferGeometry()
  geo.index=proto.index
  for(const key in proto.attributes)geo.setAttribute(key,proto.attributes[key])
  const motion=new T.InstancedBufferAttribute(new Float32Array(num*4),4)
  geo.setAttribute('motion',motion)
  const mesh=new T.InstancedMesh(geo,mat,num)
  mesh.frustumCulled=false;mesh.count=0
  mesh.userData.unique=true
  mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}
export function crowd(track,st,m,amount){
  const len=lengthOf(track.sim.line.id),cars=carCount(track.sim.line.id)
  const count=Math.min(178,Math.max(0,amount))
  const rng=random(st.index*41107+17),group=new T.Group(),people=[]
  const variants=[]
  for(let n=0;n<16;n++){if(catalog[16+n])variants.push(catalog[16+n]);if(catalog[n])variants.push(catalog[n])}
  const buckets=new Map()
  const tones=[0x93a5bf,0xd7a690,0x8888ab,0xc0ddcf,0xd16c59,0x5e8492,0xe2cdb2,0x6687bd,0xe7ccab,0xf6f5f3,0x585a68]
  const shades=new T.InstancedMesh(new T.PlaneGeometry(1,1),m.shadow,count)
  shades.userData.unique=true;shades.frustumCulled=false
  group.add(shades)
  position(group,track.frame(st.at-track.offset))
  const base=Math.floor(rng()*variants.length)
  for(let j=0;j<count;j++){
    const k=j%(cars*4),row=Math.floor(j/(cars*4))
    const door=-track.offset+(Math.floor(k/4)+.5)*len+((k%4)-1.5)*(len-1.26)/4+.21
    const id=(base+j+Math.floor(j/variants.length)*3)%variants.length
    const xs=[2.39,2.69,3.18,3.42,4.12]
    const zs=[-.54,.66,-.83,.47,1.24]
    people.push({door,x:xs[row]+rng()*.25,z:door+zs[row]+(rng()-.5)*.51,
      height:.917+rng()*.18,width:.92+rng()*.16,angle:rng()*.86-.43,
      tint:new T.Color(tones[Math.floor(rng()*tones.length)]).multiplyScalar(1.37),
      id,phase:rng()*pi*2,rank:(row+rng()*.85)/Math.ceil(count/(cars*4)),exitRank:rng()})
  }
  for(const {id} of people){
    if(buckets.has(id))continue
    const {near,far,material}=variants[id]
    const num=people.filter(p=>p.id===id).length
    const hi=instances(near,material,num),lo=instances(far,material,num)
    if(variants[id].depth)hi.customDepthMaterial=variants[id].depth
    hi.castShadow=true
    buckets.set(id,[hi,lo]);group.add(hi,lo)
  }
  const obj=new T.Object3D()
  let last=-2,prev=-1
  function update(time,progress=0,exit=0,stop=0,xTrain=track.sim.x){
    if(time-last<.041&&progress===prev)return
    last=time;prev=progress
    let si=0
    for(const pair of buckets.values())for(const o of pair)o.count=0
    for(const p of people){
      const out=p.exitRank<exit
      const percent=out?clamp((progress-p.rank*.34)*2.08,0,1):clamp((progress-(exit?.18:0)-p.rank*(exit?.53:.7))/.29,0,1)
      if(out?(percent<=0||percent>=1):percent>=1)continue
      const q=out?1-percent:percent
      const x=out?.91+percent*4.05:p.x*(1-q)+.98*q
      const z=p.z*(1-q)+(p.door+stop)*q
      const dist=Math.abs(st.at-track.offset-z-xTrain)
      if(dist>150)continue
      const near=dist<30
      const mesh=buckets.get(p.id)[near?0:1],idx=mesh.count++
      const stride=clamp(Math.min(percent*9,(1-percent)*10),0,1)
      const travelled=percent*(out?4.05:p.x-.98)
      const gait=travelled*5.7+p.phase
      const sway=.004*Math.sin(time*1.87+p.phase)
      const angle=out?pi/2-.12*p.angle:-pi/2+p.angle*(1-q)
      obj.position.set(x,1.125+stride*.028*Math.abs(Math.sin(gait)),z)
      const variant=variants[p.id]
      obj.scale.set(p.width,p.height,p.width).multiplyScalar(variant.scale||1)
      obj.rotation.set(0,angle,0)
      obj.updateMatrix();mesh.setMatrixAt(idx,obj.matrix);mesh.setColorAt(idx,p.tint)
      if(variant.rigged){
        const idle=(.25*time+p.phase)%1
        mesh.geometry.attributes.motion.setXYZW(idx,stride>0?travelled*.84+p.phase:idle,stride,idle*32,0)
      }else mesh.geometry.attributes.motion.setXYZW(idx,gait,stride,sway,.16*Math.sin(time*.66+p.phase)*(1-stride))
      obj.position.set(x,1.124,z);obj.rotation.set(-pi/2,0,0);obj.scale.set(1.09,.84,1);obj.updateMatrix()
      shades.setMatrixAt(si++,obj.matrix)
    }
    shades.count=si;shades.instanceMatrix.needsUpdate=true
    for(const pair of buckets.values())for(const o of pair){
      o.visible=o.count>0
      o.geometry.attributes.motion.needsUpdate=true
      o.instanceMatrix.needsUpdate=true
      if(o.instanceColor)o.instanceColor.needsUpdate=true
    }
  }
  update(0)
  return {group,update}
}
