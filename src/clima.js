import {T,molded,pi} from './materials.js'
import {random,clamp} from './model.js'
export const estado={sol:'Soleado',lluvia:'Lluvia',nubes:'Nublado'}
export function clima(fecha,modo){
  const dia=new Date(fecha+'T12:00:00Z')
  const mes=dia.getUTCMonth()+1
  const seed=Number(fecha.replaceAll('-',''))
  const azar=random(seed*7919)()
  const rango=mes>=5&&mes<=10?.39:.09
  const tipo=modo==='auto'?(azar<rango?'lluvia':azar<rango+.19?'nubes':'sol'):modo
  // Ciclo estacional aproximado. El reloj del servicio usa hora civil de CDMX.
  const n=(dia-Date.UTC(dia.getUTCFullYear(),0,1))/86400000
  const semidia=6+.57*Math.cos(2*pi*(n-172)/365)
  return {tipo,fecha,amanecer:12.55-semidia,ocaso:12.55+semidia}
}
export function lluvia(){
  const rng=random(3442),a=[]
  for(let i=0;i<3400;i++){
    const x=rng()*40-20,y=rng()*15,z=rng()*42-21
    a.push(x,y,z,x+.025,y-.23,z+.014)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(a,3))
  const mat=new T.LineBasicMaterial({color:0xd2e6f2,transparent:true,opacity:.42,depthWrite:false})
  const lines=new T.LineSegments(g,mat);lines.frustumCulled=false;lines.visible=false
  return {lines,move(cam,t){
    lines.position.copy(cam.position)
    const p=g.attributes.position
    for(let i=0;i<p.count;i+=2){
      const y=((a[i*3+1]-t*12)%15+15)%15-6
      p.setY(i,y);p.setY(i+1,y-.23)
    }
    p.needsUpdate=true
  }}
}
export function trafico(){
  const group=new T.Group(),n=204,car=new T.Object3D(),rng=random(174)
  const pieces=[],cars=[],color=[0xe4e4df,0x9ba6ab,0x71212a,0x383e47,0x194f7d,0xc4c8c5,0xe7277d]
  for(let j=0;j<n;j++){
    const bus=j%16===0
    cars.push({s:j%2?1:-1,lane:Math.floor(j/2)%6,pos:Math.floor(j/12)*39+rng()*10,hue:bus?0x6e202c:color[Math.floor(rng()*color.length)],bus})
  }
  function part(geo,x,y,z,sx,sy,sz,tint,light=false){
    const m=light?new T.MeshBasicMaterial({color:tint}):new T.MeshStandardMaterial({color:tint||0xffffff,metalness:.36,roughness:.34})
    const inst=new T.InstancedMesh(geo,m,n)
    inst.frustumCulled=false;inst.userData.unique=true;inst.userData.materials=[m]
    if(!tint)cars.forEach((c,i)=>inst.setColorAt(i,new T.Color(c.hue)))
    pieces.push({inst,x,y,z,sx,sy,sz});group.add(inst)
  }
  const box=(...args)=>part(molded(.145),...args)
  box(0,.61,0,1.83,.67,4.32)
  box(0,1.146,.16,1.651,.48,2.56,0x1b2833)
  box(0,1.423,.19,1.58,.09,2.48,0xe1dfd6)
  for(const s of [-1,1]){
    box(s*.62,.67,-2.175,.41,.16,.082,0xffefb2,true)
    box(s*.62,.67,2.175,.45,.17,.082,0xe1280b,true)
    const geo=new T.CylinderGeometry(.324,.324,1.96,12);geo.rotateZ(pi/2)
    part(geo,0,.321,s*1.39,1,1,1,0x13151a)
  }
  return {group,move(track,sim){
    group.visible=sim.line.id==='2'&&!track.area(sim.x).tunnel
    if(!group.visible)return

    let k=0
    for(const {s,lane,pos,bus} of cars){
      const d=sim.x+((pos+s*sim.elapsed*(8+lane*2)-sim.x+65536*668)%668)-334
      const frame=track.frame(d),x=-2+s*(lane<3?6+lane*3:18+(lane-3)*3)
      if(lane<3&&track.area(d).platform){for(const {inst} of pieces)inst.setMatrixAt(k,new T.Matrix4().makeScale(0,0,0));k++;continue}
      const yaw=frame.yaw+(s===1?0:pi),size=bus?2.09:1,h=bus?1.84:1
      for(const {inst,x:dx,y,z,sx,sy,sz} of pieces){
        car.position.set(frame.x+x*frame.c+s*(dx*frame.c+z*size*frame.h),-.351+y*h,frame.z-x*frame.h+s*(z*size*frame.c-dx*frame.h))
        car.rotation.y=yaw;car.scale.set(sx,sy*h,sz*size);car.updateMatrix();inst.setMatrixAt(k,car.matrix)
      }
      k++
    }
    for(const {inst} of pieces)inst.instanceMatrix.needsUpdate=true
  }}
}
