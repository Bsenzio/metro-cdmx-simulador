import * as T from '../vendor/three.module.min.js'
import {GLTFLoader} from '../vendor/gltf.js'

// Traslaciones en metros de los seis subconjuntos rígidos.
const apertura={
  Base:[0,-.65,0],Asiento:[-1.37,0,.64],Carroceria:[.41,0,-.39],
  Pupitre:[.43,.12,1.49],Pantallas:[-.84,.54,.85],Marquesina:[.01,1,0]
}
export async function abrir(host,perdida){
  const {scene:obj}=await new GLTFLoader().loadAsync(new URL('cabina-l2.glb',import.meta.url).href)
  const render=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
  const canvas=render.domElement
  canvas.tabIndex=0
  canvas.hidden=true
  host.append(canvas)
  render.setPixelRatio(Math.min(devicePixelRatio||1,2))
  render.toneMapping=T.NeutralToneMapping??T.ACESFilmicToneMapping
  render.toneMappingExposure=1.09
  render.shadowMap.enabled=true
  render.shadowMap.type=T.PCFSoftShadowMap
  render.shadowMap.autoUpdate=false
  const world=new T.Scene(),camera=new T.PerspectiveCamera(31,1,.018,26)
  world.add(obj)
  obj.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
  const mascota=obj.getObjectByName('Ajolin')
  const partes=Object.entries(apertura).map(([name,vector])=>[obj.children.find(o=>o.name===name),new T.Vector3(...vector)])
  const refs=partes.map(([o],i)=>{
    const spot=document.createElement('span')
    spot.className='ref'
    spot.setAttribute('aria-hidden','true')
    spot.textContent=String(i+1)
    spot.hidden=true
    host.append(spot)
    return [spot,o,new T.Box3().setFromObject(o).getCenter(new T.Vector3())]
  })
  const hemi=new T.HemisphereLight(0xfff4ef,0x88bada,1.65)
  world.add(hemi)
  function sol(x,y,z,color,k){
    const light=new T.DirectionalLight(color,k)
    light.position.set(x,y,z)
    light.target.position.y=1
    world.add(light,light.target)
    return light
  }
  const luz=sol(2,5.1,3.5,0xffe6cb,2.05)
  luz.castShadow=true
  luz.shadow.mapSize.set(1024,1024)
  luz.shadow.normalBias=.003
  luz.shadow.bias=-.00018
  Object.assign(luz.shadow.camera,{left:-2.45,right:2.45,top:2.45,bottom:-2.45,near:.5,far:10})
  sol(-3.1,3.25,-1,0x6bdcff,2.35)
  sol(-4,2,3.25,0xf7f6ff,.59)
  sol(2.6,3,-4.7,0xffad5f,1.23)
  const target=new T.Vector3()
  let vista=0,yaw=0,pitch=0,zoom=1,dist=0,sep=0,frame=0,disposed=false
  const movimiento=matchMedia('(prefers-reduced-motion: reduce)')
  const clamp=T.MathUtils.clamp
  function darVista(){
    const factor=vista===2?1:zoom
    const r=dist/factor
    const pos=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    camera.position.copy(target).addScaledVector(pos,r)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    render.render(world,camera)
    for(const [label,part,center] of refs){
      label.hidden=vista!==3||sep<.9
      if(!label.hidden){
        const v=center.clone().add(part.position).project(camera)
        label.style.left=(50+50*v.x)+'%'
        label.style.top=(50-50*v.y)+'%'
      }
    }
  }
  function moverPiezas(t){
    sep=t
    for(const [p,d] of partes)p.position.copy(d).multiplyScalar(t)
    render.shadowMap.needsUpdate=true
  }
  function dibujar(){
    if(disposed||canvas.hidden)return
    const detalle=vista===2
    if(detalle){
      target.set(0,1.155,.058)
      dist=1.51
      camera.fov=55
    }else{
      camera.fov=31
      // Ajusta el encuadre al girar para conservar todo el contorno.
      const giro=Math.abs(Math.sin(yaw*2))
      target.set(-.08*sep,.915+.21*sep,.218+.19*sep)
      dist=(5.19+.47*giro+.65*Math.max(0,Math.abs(pitch)-.3))*(1+.71*sep)
    }
    darVista()
  }
  function size(){
    const w=host.clientWidth,h=host.clientHeight
    if(!w||!h)return
    render.setSize(w,h,false)
    camera.aspect=w/h
    dibujar()
  }
  const ro=new ResizeObserver(size)
  ro.observe(host)
  function cambiar(n){
    vista=n
    cancelAnimationFrame(frame)
    zoom=1
    pitch=n===2?.46:n===3?.24:.29
    yaw=n===2?0:n===1?-.53:n===3?.62:.666
    mascota.visible=n===0
    obj.getObjectByName('Asiento').visible=n!==2
    const a=sep,b=n===3?1:0
    if(a===b||n===2||movimiento.matches){
      moverPiezas(b);size();return
    }
    const start=performance.now()
    const anim=now=>{
      const t=clamp((now-start)/660,0,1)
      moverPiezas(a+(b-a)*t*t*(3-2*t))
      dibujar()
      if(t<1&&!canvas.hidden)frame=requestAnimationFrame(anim)
    }
    frame=requestAnimationFrame(anim)
  }
  function orbita(x,y){
    yaw+=x
    pitch=clamp(pitch+y,.01,1.07)
    if(vista===2){
      yaw=clamp(yaw,-.36,.36)
      pitch=clamp(pitch,.17,.62)
    }
    dibujar()
  }
  let last
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return
    canvas.setPointerCapture(e.pointerId)
    last=[e.clientX,e.clientY]
  })
  canvas.addEventListener('pointermove',e=>{
    if(!last||!canvas.hasPointerCapture(e.pointerId))return
    const dx=e.clientX-last[0],dy=e.clientY-last[1]
    last=[e.clientX,e.clientY]
    orbita(-dx*5/host.clientWidth,dy*2/host.clientHeight)
  })
  canvas.addEventListener('lostpointercapture',()=>last=null)
  canvas.addEventListener('keydown',e=>{
    const teclas={ArrowLeft:[.14,0],ArrowRight:[-.14,0],ArrowUp:[0,.075],ArrowDown:[0,-.075]}
    if(e.key==='Home')cambiar(vista)
    else if(teclas[e.key])orbita(...teclas[e.key])
    else if(e.key==='+'||e.key==='-'){
      zoom=clamp(zoom+(e.key==='+'?.125:-.125),.75,1.5);dibujar()
    }else return
    e.preventDefault()
  })
  canvas.addEventListener('webglcontextlost',()=>{
    refs.forEach(([el])=>el.remove())
    disposed=true;cancelAnimationFrame(frame);ro.disconnect();canvas.remove();perdida()
  },{once:true})
  return {canvas,cambiar,pausar(){cancelAnimationFrame(frame);refs.forEach(([el])=>el.hidden=true)}}
}
