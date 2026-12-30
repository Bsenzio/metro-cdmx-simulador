import {GLTFLoader} from '../vendor/gltf.js'
import {T,pi} from './materials.js'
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
// Los cinco nodos de cada GLB son carrocería y cuatro ruedas independientes.
// Cada vehículo conserva las texturas de su modelo en UBRAction3D.
const autos=[]
let fleetTask
export function prepareTraffic(){
  if(fleetTask)return fleetTask
  const loader=new GLTFLoader(),kinds=['sedan_a','sedan_b','suv','taxi','combi','hatch','pickup','micro']
  fleetTask=Promise.all([0,1,2].map(async k=>{
    for(let i=k;i<kinds.length;i+=3){
      try{
        const file=await loader.loadAsync('assets/autos/veh_'+kinds[i]+'.glb')
        const parts=[]
        file.scene.updateMatrixWorld(true)
        const bounds=new T.Box3().setFromObject(file.scene)
        file.scene.traverse(o=>{
          if(!o.isMesh)return
          const wheel=o.name.startsWith('wheel')
          o.geometry.computeBoundingBox()
          const radius=o.geometry.boundingBox.getSize(new T.Vector3()).y*.5
          parts.push({source:o,base:o.matrixWorld.clone(),wheel,radius})
        })
        autos[i]={parts,ground:bounds.min.y}
      }catch(e){console.warn('Vehículo',kinds[i],e.message)}
    }
  }))
  return fleetTask
}
export function trafico(){
  const group=new T.Group(),cars=[],rng=random(174),models=autos.filter(Boolean)
  const colors=[0xffffff,0xe4e5e4,0xe6eaee,0xffdbcc,0xb9c6de,0xffefbb]
  const bins=models.map(({parts})=>parts.map(part=>{
    const mesh=new T.InstancedMesh(part.source.geometry,part.source.material,120)
    mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.count=0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    return {...part,mesh}
  }))
  const matrix=new T.Matrix4(),spin=new T.Matrix4(),car=new T.Object3D()
  if(models.length)for(const side of [-1,1])for(let lane=0;lane<3;lane++){
    for(let n=0;n<20;n++)cars.push({side,lane,kind:Math.floor(rng()*models.length),pos:n*29+rng()*9,rate:6.3+lane*2.71,scale:.93+rng()*.08,tint:new T.Color(colors[Math.floor(rng()*colors.length)])})
  }
  return {group,move(track,sim){
    group.visible=!!models.length&&!track.area(sim.x).tunnel
    if(!group.visible)return
    for(const list of bins)for(const p of list)p.mesh.count=0
    for(const {side,lane,kind,rate,pos,scale,tint} of cars){
      const m=side*sim.elapsed*rate
      const d=sim.x+((pos+m-sim.x+65536*580)%580)-290
      if(Math.abs(d-sim.x)>182||track.area(d).tunnel)continue
      const f=track.frame(d)
      const x=-2+side*(21+(lane-1)*3.16)
      car.position.set(f.x+f.c*x,-.34-models[kind].ground*scale,f.z-f.h*x)
      car.rotation.y=f.yaw+side*pi/2
      car.scale.setScalar(scale);car.updateMatrix()
      for(const {mesh,base,wheel,radius} of bins[kind]){
        matrix.multiplyMatrices(car.matrix,base)
        if(wheel)matrix.multiply(spin.makeRotationZ(-rate*sim.elapsed/Math.max(.21,radius*scale)))
        mesh.setMatrixAt(mesh.count,matrix)
        if(!wheel)mesh.setColorAt(mesh.count,tint)
        mesh.count++
      }
    }
    for(const list of bins)for(const {mesh} of list){
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }}
}
