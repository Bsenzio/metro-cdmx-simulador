import {roles,citizen} from './ubr.js'
import {T,pi,position,Batch} from './materials.js'
import {carCount,lengthOf,seatPlan,doorOffset,random,clamp} from './model.js'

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
  const cars=carCount(track.sim.line.id)
  const count=Math.min(178,Math.max(0,amount))
  const rng=random(st.index*41107+17),group=new T.Group(),people=[]
  const variants=[]
  for(let n=0;n<16;n++){if(catalog[16+n])variants.push(catalog[16+n]);if(catalog[n]&&![13,14].includes(n))variants.push(catalog[n])}
  if(!variants.length)variants.push(...catalog.filter(Boolean))
  const buckets=new Map()
  const tones=[0x93a5bf,0xd7a690,0x8888ab,0xc0ddcf,0xd16c59,0x5e8492,0xe2cdb2,0x6687bd,0xe7ccab,0xf6f5f3,0x585a68]
  const shades=new T.InstancedMesh(new T.PlaneGeometry(1,1),m.shadow,count)
  shades.userData.unique=true;shades.frustumCulled=false
  group.add(shades)
  const island=track.island(st)
  if(island)group.scale.x=-1
  position(group,track.frame(st.at-track.offset))
  const base=Math.floor(rng()*variants.length)
  for(let j=0;j<count;j++){
    const k=j%(cars*4),row=Math.floor(j/(cars*4))
    const door=-track.offset+doorOffset(track.sim.line.id,Math.floor(k/4),k%4)
    const id=(base+j+Math.floor(j/variants.length)*3)%variants.length
    const xs=[2.32,2.66,2.97,3.29,3.68,3.96,4.32,4.59]
    const zs=[-.54,.66,-.83,.47,1.24,-.61,.36,-1.03]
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
      const total=track.sim.duration||10
      const d=Math.hypot(p.x-.78,p.door+stop-p.z)
      const duration=Math.min(.39,(out?4.18:d)/(total*1.29))
      const delay=out?p.rank*.24:(exit?.285:0)+p.rank*((exit?.70:.99)-duration)
      const percent=clamp((progress-delay)/duration,0,1)
      if(out?(percent<=0||percent>=1):percent>=1)continue
      const q=out?1-percent:percent
      const x=out?.79+percent*4.18:p.x*(1-q)+.78*q
      const blend=clamp(q*1.29,0,1)
      const z=out?p.door+stop+percent*p.angle*2:p.z*(1-blend)+(p.door+stop)*blend
      const dist=Math.abs(st.at-track.offset-z-xTrain)
      if(dist>150)continue
      const near=dist<30
      const mesh=buckets.get(p.id)[near?0:1],idx=mesh.count++
      const stride=clamp(Math.min(percent*9,(1-percent)*10),0,1)
      const travelled=percent*(out?Math.hypot(4.18,p.angle*2):d)/p.width
      const gait=travelled*5.7+p.phase
      const sway=.004*Math.sin(time*1.87+p.phase)
      const turn=clamp(percent*9,0,1)
      const angle=out?Math.atan2(4.18,p.angle*2):-pi/2+p.angle*(1-turn)+Math.atan2(p.door+stop-p.z,p.x-.78)*turn*clamp((1-q)*4,0,1)
      obj.position.set(x,1.115,z)
      const variant=variants[p.id]
      obj.scale.set(p.width,p.height,p.width).multiplyScalar(variant.scale||1)
      obj.rotation.set(0,angle,0)
      obj.updateMatrix();mesh.setMatrixAt(idx,obj.matrix);mesh.setColorAt(idx,p.tint)
      if(variant.rigged){
        const idle=(.25*time+p.phase)%1
        mesh.geometry.attributes.motion.setXYZW(idx,stride>0?travelled/1.47+p.phase:idle,stride,idle*32,0)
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
  const local=passers(group,st,m,island)
  update(0)
  return {group,update(...args){update(...args);local(args[0])}}
}
// Caminantes en escaleras y pasillos, vendedores y pasajeros dentro del vagón.
function actors(group,n,m,seed){
  const list=catalog.slice(16).filter(Boolean),rng=random(seed+87)
  if(!list.length)return ()=>{}
  const meshes=new Map(),slots=[],body=new T.Object3D()
  const shades=new T.InstancedMesh(new T.PlaneGeometry(1,1),m.shadow,n)
  shades.userData.unique=true;shades.frustumCulled=false;group.add(shades)
  for(let j=0;j<n;j++){
    const model=list[(j+seed)%list.length]
    if(!meshes.has(model)){
      const mesh=instances(model.near,model.material,Math.ceil(n/list.length))
      mesh.customDepthMaterial=model.depth;mesh.castShadow=true
      group.add(mesh);meshes.set(model,mesh)
    }
    const mesh=meshes.get(model),id=mesh.count++
    mesh.setColorAt(id,new T.Color().setHSL(rng(),.42,.58))
    slots.push({mesh,id,scale:model.scale*(.94+rng()*.1),phase:rng()})
  }
  return (time,fn)=>{
    const put=(j,x,y,z,angle,travel=0,walk=0,on=true,seated=false)=>{
      const {mesh,id,scale,phase}=slots[j]
      body.position.set(x,y,z);body.scale.setScalar(on?scale:0)
      body.rotation.set(0,angle,0);body.updateMatrix();mesh.setMatrixAt(id,body.matrix)
      const idle=(time*.25+phase)%1
      mesh.geometry.attributes.motion.setXYZW(id,walk?travel/1.47+phase:idle,walk,idle*32,seated?1:0)
      body.position.y=y+.01;body.rotation.set(-pi/2,0,0);body.scale.setScalar(on?1.05:0);body.updateMatrix();shades.setMatrixAt(j,body.matrix)
    }
    fn(put)
    for(const mesh of meshes.values()){mesh.instanceMatrix.needsUpdate=true;mesh.geometry.attributes.motion.needsUpdate=true}
    shades.instanceMatrix.needsUpdate=true
  }
}
function passers(group,st,m,island){
  const carts=[-64.7,-24.7,35.3,65.3]
  const show=actors(group,34,m,st.index*11)
  return t=>show(t,put=>{
    carts.forEach((z,j)=>put(j,5.99,1.115,z,-pi/2+.2*Math.sin(t*.4+j)))
    for(let k=0;k<10;k++){
      const side=k<5?1:-1,z0=(k%5-2)*30+2.8
      for(let j=0;j<3;j++){
        const idx=k*3+j+4,a=((t*1.19+10*j+k*4.9+st.index)%30)
        const entering=j!==1,d=entering?a:30-a
        const bend=clamp((d-2.7)/1.2,0,1)
        const x=6.45-Math.min(3.25,d)
        const y=1.115+Math.max(0,1.06-.68*d)
        const z=z0+(j===1?.65:-.55)+Math.max(0,d-3.25)*(j===1?-1:1)
        const dir=-(1-bend)*pi/2*side+(j===1?pi*bend:0)
        put(idx,island?7.28+(x-7.28)*side:-2+(x+2)*side,y,z,dir+(entering?0:pi),a,1,Math.abs(z)<87)
      }
    }
  })
}
// Una plaza real del conteo se destina al vendedor. Entra por la segunda puerta,
// avanza por el pasillo y baja por la primera en la estación siguiente.
function vendedor(group,sim,m,car){
  const pack=new Batch(),actor=actors(group,1,m,117)
  pack.soft(m.matt,0x332d29,0,.97,-.216,.37,.435,.178)
  pack.rim(m.paint,0xcc4e21,0,.97,-.309,.334,.398,.031)
  for(const [y,d] of [[.91,.196],[1.094,.087]]){
    pack.tube(m.rail,0x6d6864,0,y,-.335,d+.03,.03,d+.03,pi/2)
    pack.tube(m.matt,0x121924,0,y,-.355,d,.033,d,pi/2)
  }
  for(const side of [-1,1])pack.soft(m.matt,0x4a3430,side*.137,1.246,-.142,.048,.338,.046,.32)
  const speaker=pack.finish()
  group.add(speaker)
  const span=(lengthOf(sim.line.id,car-1)-1.26)/4
  return ()=>{
    let v=sim.vendor
    const off=sim.i===v?.at+1&&sim.phase==='exchange'
    const time=off?sim.stage:sim.elapsed-(v?.time??0)
    const show=v?.car===car&&time>=0&&(sim.i===v.at||sim.i===v.at+1&&(['run','ready','opening','align','miss'].includes(sim.phase)||off&&time<2.5))
    const travel=off?Math.min(2.8,time*1.24):Math.min(2.55+span,time*1.28)
    const side=sim.profile.track.area(sim.x).island?-1:1
    const x=side*(off?travel:Math.max(0,2.55-travel))
    const z=.21-span*.5-(off?span:clamp(travel-2.55,0,span))
    const stride=off?1:clamp((2.55+span-travel)*2,0,1)
    const angle=side*(off?pi/2:-pi/2-pi/2*clamp((travel-2.27)*2.45,0,1)+.08*Math.sin(time*2)*(1-stride))
    actor(sim.elapsed,put=>put(0,x,1.125,z,angle,travel,stride,!!show))
    speaker.visible=!!show
    speaker.position.set(x,1.125+.017*stride*Math.cos(travel*8.54),z)
    speaker.rotation.y=angle
    return show
  }
}
export function riders(group,sim,m,car){
  const rows=seatPlan(sim.line.id,car-1).flat(),rng=random(6893+car)
  const sit=[],stand=[]
  for(const side of [-1,1]){
    for(const z of rows)sit.push({side,z,order:rng()})
    for(let j=0;j<14;j++){
      const z=-6.61+j*1.005+side*.19
      if(Math.abs(z-2.46)<.98||Math.abs(z-.21)<.64)continue
      stand.push({side,z,order:rng()})
    }
  }
  for(const records of [sit,stand])records.sort((a,b)=>a.order-b.order)
  const display=actors(group,sit.length+stand.length,m,41+car*13),vendor=vendedor(group,sim,m,car)
  return ()=>display(sim.elapsed,put=>{
    const {count,standing}=sim.formation
    const load=Math.max(0,Math.floor((sim.load+count-car)/count)-(vendor()?1:0))
    const sitting=Math.min(sit.length,Math.round(load*.79))
    const density=Math.min(1,(load-sitting)*count/standing)
    const num=Math.min(load-sitting,Math.ceil(stand.length*Math.sqrt(density)))
    for(const [j,{side,z}] of sit.entries()){
      put(j,side*1.045,1.125,z,-side*pi/2,0,0,j<sitting,true)
    }
    for(const [j,{side,z}] of stand.entries()){
      put(sit.length+j,side*.365,1.125,z,-side*1.35+.31*Math.sin(j*12),0,0,j<num)
    }
  })
}
