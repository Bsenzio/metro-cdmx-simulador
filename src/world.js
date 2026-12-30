import {Effects,markReflectors,clouds,motes} from './effects.js'
import {T,palette,environment,position,dispose,pi} from './materials.js'
import {demand,clamp,carCount,lengthOf,carCenter} from './model.js'
import {wayside,cityWindows,foliage} from './scenery.js'
import {station} from './station.js'
import {train} from './train.js'
import {television,stock} from './tv.js'
import {cockpit,saloon} from './arte.js'
import {lluvia,trafico} from './clima.js'
import {crowd,riders} from './people.js'
export const cameras=['Cabina','Andén','Exterior','Vía libre','Vagón','Ventanilla','Andén lateral','Estación','Tercera persona']
const vec=(f,x,y)=>new T.Vector3(f.x+f.c*x,f.y+y,f.z-f.h*x)
export class World{
  constructor(canvas){
    this.canvas=canvas
    const renderer=this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=1.14
    const scene=this.scene=new T.Scene()
    scene.environment=environment()
    scene.fog=new T.FogExp2(0x151b22,.015)
    scene.background=new T.Color(0x151b22)
    this.camera=new T.PerspectiveCamera(64,1,.07,540)
    scene.add(this.camera)
    this.rain=lluvia()
    scene.add(this.rain.lines)
    this.mat=palette()
    this.tv=television();this.mat.tv=this.tv.material
    this.dry=this.mat.floor.roughness
    this.mat.leaves=foliage()
    markReflectors(this.mat)
    this.clouds=clouds()
    this.motes=motes(this.mat.glow.map)
    scene.add(this.clouds,this.motes)
    this.canHDR=renderer.extensions.has('EXT_color_buffer_float')
    this.high=false
    this.ambient=new T.HemisphereLight(0xfff3e2,0x8093ac,1.6)
    this.sun=new T.DirectionalLight(0xfff1d6,2.4)
    this.sun.position.set(17,18,11)
    scene.add(this.ambient,this.sun,this.sun.target)
    this.sun.shadow.mapSize.set(2048,2048)
    Object.assign(this.sun.shadow.camera,{left:-17,right:17,bottom:-17,top:17,near:1,far:95})
    this.sun.shadow.camera.updateProjectionMatrix()
    this.sun.shadow.bias=-.00032
    this.sun.shadow.normalBias=.025
    this.sun.shadow.radius=2
    renderer.shadowMap.type=T.PCFSoftShadowMap
    this.spots=[]
    for(let j=0;j<6;j++){
      const light=new T.PointLight(0xfff0cf,47,22,1.77)
      this.spots.push(light)
      scene.add(light)
    }
    this.head=new T.SpotLight(0xffe8cb,550,95,.48,.85,1.5)
    scene.add(this.head,this.head.target)
    this.frameCount=0
    this.resize()
    window.addEventListener('resize',()=>this.resize())
  }
  quality(on){
    this.high=on&&this.canHDR
    this.sun.castShadow=this.high
    this.renderer.shadowMap.enabled=this.high
    if(this.high)this.post??=new Effects(this.renderer,this.camera)
    this.mat.lamp.color.setScalar(this.high?4.23:1)
    this.resize()
    return this.high
  }
  resize(){
    const width=innerWidth,height=innerHeight
    this.camera.aspect=width/height
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6,Math.sqrt((this.high?2160000:1190000)/(width*height))))
    this.renderer.setSize(width,height,false)
  }
  start(sim){
    this.clear()
    this.sim=sim
    this.root=new T.Group()
    this.scene.add(this.root)
    this.track=sim.profile.track
    this.car=1
    this.orbit=9
    this.cab=cockpit()
    this.camera.add(this.cab.group)
    this.climate=sim.climate||{tipo:'sol',amanecer:6.1,ocaso:19.4}
    this.traffic=trafico()
    this.root.add(this.traffic.group)
    this.makeRoom()
    this.train=train(sim.line,sim.route.at(-1).n,this.mat)
    this.other=train(sim.line,sim.route[0].n,this.mat,true)
    this.exteriorPeople=new Map()
    this.root.add(this.train.group,this.other.group)
    this.windows=cityWindows(32)
    this.windows.userData.special=false
    this.passing=sim.line.headway*8+198
    this.chunks=new Map()
    this.platforms=new Map()
    this.mode=1
    this.follow=true
    this.offset=0
    this.lift=0
    this.frameCount=0
    this.sync()
  }
  makeRoom(){
    if(this.room)dispose(this.room.group)
    this.room=saloon(this.sim.line,this.mat,this.car)
    this.riders=riders(this.room.group,this.sim,this.mat,this.car)
    this.root.add(this.room.group)
  }
  selectCar(n){
    this.car=clamp(n,1,carCount(this.sim.line.id))
    this.makeRoom()
  }
  clear(){
    if(!this.root)return
    dispose(this.root)
    dispose(this.cab.group);this.room=null
    this.windows.map.dispose()
    this.windows.dispose()
    this.root=null
    this.sim=null
    this.track=null
  }
  change(n){
    this.mode=n
    this.offset=0;this.lift=0
    this.follow=false
  }
  sync(){
    const {sim,track}=this
    this.night=sim.clock/3600<this.climate.amanecer||sim.clock/3600>this.climate.ocaso
    const x=sim.x
    for(const [key,obj] of this.chunks)if(key<x-322||key>x+465){
      dispose(obj);this.chunks.delete(key)
    }
    for(let j=-5;j<10;j++){
      const start=(Math.floor(x/48)+j)*48
      if(this.chunks.has(start))continue
      const group=wayside(track,start,this.mat,this.windows,this.night)
      this.root.add(group);this.chunks.set(start,group)
    }
    for(let i=0;i<sim.route.length;i++){
      const st=sim.route[i], d=st.at-x
      if(d< -310||d>535){
        if(this.platforms.has(i)){
          const obj=this.platforms.get(i)
          dispose(obj.group);dispose(obj.people.group)
          this.platforms.delete(i)
        }
      }else if(!this.platforms.has(i)){
        const group=station(track,st,this.mat)
        const wait=i===sim.route.length-1?0:demand(sim.line,st,sim.start+st.due,sim.dir)
        const people=crowd(track,st,this.mat,wait+(i===0?0:(sim.dest[i]||0)))
        this.root.add(group,people.group)
        this.platforms.set(i,{group,people})
      }
    }
  }
  render(){
    const {sim,track,scene,camera,renderer}=this
    const x=sim.x
    this.sync()
    const open=!['run','miss','align','verify'].includes(sim.phase)
    const {tunnel,platform,island,st:near}=track.area(x)
    const faceSide=island&&Math.abs(x-near.at)<149?-1:1
    if(this.follow)this.mode=open?1:0
    const ride=this.mode===0||this.mode===3
    const inside=this.mode===4||this.mode===5
    this.cab.group.visible=this.mode===0
    if(stock(sim.line.id)!=='clásico')this.tv.draw(sim)
    this.cab.group.position.y=0
    if(this.cab.group.visible)this.cab.update(sim)
    this.traffic.move(track,sim)
    this.room.group.visible=inside
    this.train.group.visible=!ride&&!inside
    if(!ride&&!inside){
      this.train.update(track,x,sim.door)
      const active=this.mode===6||this.mode===7?this.car-1:0
      for(const [i,obj] of this.exteriorPeople){
        if(Math.abs(i-active)>1){
          dispose(obj.group)
          this.exteriorPeople.delete(i)
        }
      }
      for(let i=Math.max(0,active-1);i<=Math.min(active+1,this.train.cars.length-1);i++){
        if(!this.exteriorPeople.has(i)){
          const group=new T.Group()
          this.train.cars[i].car.add(group)
          this.exteriorPeople.set(i,{group,update:riders(group,sim,this.mat,i+1)})
        }
        this.exteriorPeople.get(i).update()
      }
    }
    const opposite=this.passing-sim.elapsed*14
    if(opposite<x-435)this.passing=x+sim.elapsed*14+sim.line.headway*13
    this.other.group.visible=opposite>x-419&&opposite<x+366
    if(this.other.group.visible)this.other.update(track,opposite,0)
    for(const [i,obj] of this.platforms){
      const st=sim.route[i],signal=obj.group.userData.signal
      const free=sim.i>i||(sim.i===i&&!sim.last&&(sim.phase==='verify'&&sim.stage>=1.4||sim.phase==='closing'&&sim.door<.12&&!sim.manual))
      signal.position.y=free?2.94:3.56
      signal.material.color.setHex(free?0x4aff81:0xff3232)
      signal.children[0].material.color.copy(signal.material.color)
      obj.people.group.visible=Math.abs(st.at-x)<197
      if(obj.people.group.visible){
        const progress=i<sim.i||i===sim.i&&['clear','closing','verify','end'].includes(sim.phase)?1:
          i===sim.i&&sim.phase==='exchange'?clamp(sim.stage/sim.duration,0,1):0
        const out=sim.dest[i]||0
        const wait=i===sim.route.length-1?0:demand(sim.line,st,sim.start+st.due,sim.dir)
        obj.people.update(sim.elapsed,progress,out/Math.max(1,out+wait),i===sim.i?sim.error:0)
      }
    }
    const jitter=sim.speed*.00075*Math.sin(x*.44)
    if(ride){
      const f=track.frame(x)
      camera.position.copy(vec(f,this.mode===0?.39:0,(this.mode===0?2.73:1.91)+jitter))
      camera.rotation.set(f.pitch-(this.mode===0?.062:.02)+this.lift,f.yaw+this.offset,-jitter*.18,'YXZ')
      camera.fov=camera.aspect<1?81:68
    }else if(inside){
      const mid=x-carCenter(sim.line.id,this.car-1)
      const f=track.frame(mid)
      position(this.room.group,f)
      this.room.doors(sim.door,island);this.riders()
      const side=this.mode===5
      const forward=new T.Vector3(side?.13*faceSide:0,side?2.439:2.661,(side?.21:2.46))
      camera.position.copy(forward.applyEuler(this.room.group.rotation).add(this.room.group.position))
      camera.rotation.set(f.pitch+(side?-.013:-.096)+this.lift,f.yaw+(side?-pi/2*faceSide:0)+this.offset,0,'YXZ')
      camera.fov=side?68:79
    }else if(this.mode===6||this.mode===7){
      const station=sim.route.reduce((a,b)=>Math.abs(b.at-x)<Math.abs(a.at-x)?b:a)
      const fixed=this.mode===7&&Math.abs(station.at-x)<163
      const at=fixed?station.at-8:x-carCenter(sim.line.id,this.car-1)
      const zone=track.area(at)
      const side=zone.platform?4.78:zone.tunnel?1.94:5.75
      camera.position.copy(vec(track.frame(at),(fixed?3.34:side)*(zone.island&&zone.platform?-1:1),(fixed?3.86:2.47)+this.lift*2))
      camera.lookAt(vec(track.frame(at+(fixed?-15:0)+this.offset*11),0,2.32))
      camera.fov=fixed?59:72
    }else if(this.mode===8){
      const angle=this.offset+.55
      let side=clamp(Math.sin(angle)*this.orbit,tunnel?(platform?-6.48:-6):-11,tunnel?(platform?4.38:1.89):11)
      if(Math.cos(angle)<0&&Math.abs(side)<1.65)side=side<0?-1.68:1.68
      const high=clamp(3.06+this.lift*6,1.65,tunnel?4.22:platform?4.51:14)
      const mid=x-carCenter(sim.line.id,this.car-1)+lengthOf(sim.line.id,this.car-1)/2
      camera.position.copy(vec(track.frame(mid+Math.cos(angle)*this.orbit),side,high))
      camera.lookAt(vec(track.frame(mid-3.48),0,2.13))
      camera.fov=61
    }else if(this.mode===1){
      const a=clamp(this.offset,-.53,1.02)
      const f=track.frame(x+5.61+1.85*Math.sin(a))
      camera.position.copy(vec(f,faceSide*((platform?3.41:1.79)-Math.sin(a)*1.55),(platform?2.58:2.4)+this.lift*2))
      const look=track.frame(x-(camera.aspect<1?.71:3.79))
      camera.lookAt(vec(look,.46*faceSide,2.11))
      camera.fov=camera.aspect<1?64:47
    }else{
      const f=track.frame(x-17)
      camera.position.copy(vec(f,faceSide*((platform?2.61:1.79)+this.offset*.47),(platform||tunnel?3.27:5.17)+this.lift))
      camera.lookAt(vec(track.frame(x+8),.91,2.38))
      camera.fov=63
    }
    this.shot?.(camera,track,sim)
    camera.updateProjectionMatrix()
    const underground=tunnel&&!platform
    const h=sim.clock/3600
    const {tipo,amanecer,ocaso}=this.climate
    const wet=tipo==='lluvia',cloudy=tipo!=='sol'
    const sun=clamp(Math.min((h-amanecer+.49)/1.47,(ocaso+.49-h)/1.47),0,1)
    this.sun.castShadow=this.high
    this.rain.lines.visible=wet&&!tunnel&&!platform
    if(this.rain.lines.visible)this.rain.move(camera,sim.elapsed)
    this.mat.floor.roughness=wet&&!tunnel?.15:this.dry
    const dusk=1-Math.min(1,Math.abs(sun-.41)*1.9)
    this.sun.target.position.copy(camera.position)
    this.sun.position.copy(this.sun.target.position).add(new T.Vector3(30*Math.cos((h-6)*pi/13),6+sun*26,14))
    this.sun.intensity=tunnel?(platform?.48:.095):.17+(cloudy?.41:2.74)*sun
    this.sun.color.setHex(0xfff1e0).lerp(new T.Color(0xff9760),dusk)
    this.ambient.intensity=underground?.39:platform?1.45:.52+sun*(wet?.72:1.4)
    this.ambient.color.setHex(tunnel?0xfff4e2:0xc7e0fe)
    scene.environmentIntensity=underground?.4:platform?1.12:.45+sun*.77
    const sky=new T.Color(0x111c30).lerp(new T.Color(0xbad9ee),sun).lerp(new T.Color(0xf9bb83),dusk*.66)
    if(cloudy)sky.lerp(new T.Color(wet?0x647587:0xadb5ba),.81*sun)
    scene.background.copy(tunnel?new T.Color(0x090e15):sky)
    scene.fog.color.copy(tunnel?new T.Color(underground?0x0b1016:0x171d23):sky)
    scene.fog.density=tunnel?(underground?.015:.009):wet?.017:.0058
    for(let i=0;i<this.spots.length;i++){
      const l=this.spots[i]
      const p=12*Math.round(x/12)+12*(i-2)
      const zone=track.area(p)
      const gx=zone.platform?(zone.island?(i%2===0?-2.91:-11.65):i%2===0?2.91:-2.4):(i%2===0?1.62:-5.45)
      const y=zone.platform?4.67:2.75
      l.position.copy(vec(track.frame(p),gx,y))
      l.color.setHex(i%2?0xc2e7ff:0xffe2b6)
      l.intensity=zone.platform?48:zone.tunnel?16:this.night?23:1.7
      l.distance=zone.platform?19:14
    }
    this.head.position.copy(vec(track.frame(x+.13),0,1.61))
    this.head.target.position.copy(vec(track.frame(x+26),0,.85))
    this.head.intensity=underground?780:platform?156:55
    this.clouds.visible=this.high&&!tunnel&&!wet
    this.clouds.position.copy(camera.position)
    const u=this.clouds.material.uniforms
    u.time.value=sim.elapsed
    u.horizon.value.copy(sky)
    u.day.value=sun
    this.motes.visible=this.high&&!wet
    this.motes.tick(camera,sim.elapsed)
    if(this.high)this.post.render(scene)
    else renderer.render(scene,camera)
    this.frameCount++
  }
}
