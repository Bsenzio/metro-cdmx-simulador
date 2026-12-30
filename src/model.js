import {speedProfile} from './speed.js'
import {red} from '../datos/red.js'
export {red}
export const clamp = (v,a,b)=> Math.max(a,Math.min(b,v))
export function random(seed){
  return ()=> ((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
export const transfers = name=>red.filter(l=>l.stations.some(s=>s.n===name)).map(l=>l.id)
export const levelNames = {S:'Superficie',E:'Elevada',U:'Subterránea'}
export const pad = n=>String(Math.floor(n)).padStart(2,'0')
export function clock(s,seconds=true) {
  return pad(s/3600%24)+':'+pad(s/60%60)+(seconds?':'+pad(s%60):'')
}
export const km=m=>(m/1000).toFixed(1)+' km'
export function intensity(hour){
  const curve=(t,width)=>Math.exp(-0.5*((hour-t)/width)**2)
  return 0.18+1.42*curve(7.85,1.28)+0.55*curve(13.9,3.3)+1.04*curve(18.65,1.62)
}
export function itinerary(line, from, to){
  const dir=to>from?1:-1, start=line.stations[from]
  return Array.from({length:Math.abs(to-from)+1},(_,i)=>{
    const index=from+i*dir, st=line.stations[index]
    return {...st,index,links:transfers(st.n).filter(x=>x!==line.id),
      at:dir*(st.s-start.s), due:dir*(st.t-start.t)}
  })
}
// El total diario de accesos no incluye todos los transbordos. El reparto por
// sentido y la distribución horaria son un modelo de día hábil.
export function demand(line,st,time,dir=1){
  const h=(time/3600)%24
  const total=line.stations.length-1, progress=dir===1?st.index/total:1-st.index/total
  const terminal=progress===0||progress===1
  const share=terminal?1:clamp(0.51+(0.5-progress)*(h<12?0.68:0.30),0.14,0.86)
  const incoming=st.links.length*(st.p*0.46+10500)
  const hourly=(st.p+incoming)*intensity(h)/15.15
  return Math.max(2,Math.round(hourly*share*line.headway/3600))
}
export const carCount=id=>id==='12'?7:['4','6'].includes(id)?6:9
// Distancias entre enganches en m. Coches extremos un metro más largos en las series clásicas.
export const formation=id=>{
  const count=carCount(id),classic=count===6||!['1','2','12'].includes(id)
  const length=count===6?99.09:count===7?140.27:classic?147.62:id==='1'?150.9:150
  const [seated,standing]=count===6?[240,780]:count===7?[336,1139]:[360,1170]
  return {length,count,seated,standing,capacity:seated+standing,extra:classic?1:0}
}
export function lengthOf(id,i){
  const {length,count,extra}=formation(id)
  if(i==null)return length/count
  return (length-2*extra)/count+((i===0||i===count-1)?extra:0)
}
export function carCenter(id,i){
  const {length,count,extra}=formation(id)
  return i*(length-2*extra)/count+(i>0?extra:0)+lengthOf(id,i)/2
}
export function doorOffset(id,i,j){
  return carCenter(id,i)+(j-1.5)*(lengthOf(id,i)-1.26)/4+.21
}
// El mismo plano posiciona las conchas rígidas y las caderas de sus ocupantes.
export function seatPlan(id,i){
  const len=lengthOf(id,i),span=(len-1.26)/4,wide=id==='12',rows=[]
  for(let j=-2;j<=2;j++){
    const count=Math.abs(j)===2?(j===-2||wide?3:2):(wide?6:5)
    const z=j*span+.21,fit=clamp(z,-len*.5+.34+.233*(count-1),len*.5-.34-.233*(count-1))
    rows.push(Array.from({length:count},(_,k)=>fit+(k-(count-1)/2)*.466))
  }
  return rows
}
export const steel=id=>id==='12'||id==='A'
export class Service {
  constructor(line,from,to,start,auto=false,cab=false){
    this.line=line
    this.from=from
    this.to=to
    this.dir=Math.sign(to-from)
    this.route=itinerary(line,from,to)
    this.start=start
    this.clock=start
    this.rand=random((red.indexOf(line)+1)*4099+from*314+start)
    this.formation=formation(line.id)
    this.capacity=this.formation.capacity
    this.dest=Array(this.route.length).fill(0)
    this.auto=auto
    this.usedAuto=auto
    this.cab=cab
    this.notch=0
    this.brakeLock=false
    this.speed=0
    this.x=0
    this.accel=0
    this.done=0
    this.load=0
    this.served=0
    this.left=0
    this.i=0
    this.door=0
    this.points=0
    this.faults=0
    this.scores=[]
    this.elapsed=0
    this.delay=0
    this.phase='ready'
    this.prepare()
    this.event=()=>{}
    this.notice=''
    this.flash=0
    this.arm=false
    this.emergency=0
    this.profile=speedProfile(this,steel(line.id)?80:75)
  }
  get manual(){return this.cab&&!this.auto}
  get lever(){return this.brakeLock?'EB':this.notch>0?'P'+this.notch:this.notch<0?'B'+(-this.notch):'N'}
  setNotch(n){
    if(!this.manual||this.phase!=='run')return
    if(this.brakeLock&&n===0&&this.speed<.01&&this.emergency<=0)this.brakeLock=false
    if(this.brakeLock)return
    this.notch=clamp(Math.round(n),-7,5)
    this.event('lever')
  }
  confirm(){
    if(this.phase==='verify'){
      if(this.stage<1.4){this.alert('Espera la señal verde',1);return}
      this.next();this.event('confirm')
    }else if(this.phase==='miss'){
      this.phase='align';this.stage=0
    }
  }
  get current(){return this.route[this.i]}
  get last(){return this.i===this.route.length-1}
  get distance(){return this.current.at-this.x}
  get v(){return this.speed*3.6}
  get limit(){
    if(this.phase!=='run') return 0
    const n=Math.floor(this.x/10)
    if(this.distance<42)return 32
    return this.profile.limits[n]
  }
  get guidance(){
    const n=Math.floor(this.x/10)
    return Math.min(this.limit,this.profile.advice[n+4]??this.limit)
  }
  get hintSpeed(){
    const d=Math.max(0,this.distance-0.1)
    return Math.min(this.guidance,Math.sqrt(2*0.88*d)*3.6)
  }
  get scheduled(){return this.start+this.current.due}
  get eta(){return this.scheduled-this.clock}
  alert(msg,seconds=3){this.notice=msg;this.flash=seconds}
  prepare(){
    this.waiting=this.last?0:demand(this.line,this.current,this.clock,this.dir)
    this.out=this.dest[this.i]
    this.board=Math.min(this.capacity-(this.load-this.out),this.waiting)
    this.boarded=0
    this.exited=0
    this.duration=clamp(6+Math.max(this.out,this.board)/(carCount(this.line.id)*2.75)+(this.current.links.length?2:0),8,33)
    this.stage=0
    this.error=0
    this.penalty=0
  }
  get subeVendedor(){return !this.last&&this.board>0&&this.i%4===0}
  assign(){
    if(this.subeVendedor){
      this.vendor={at:this.i,time:this.elapsed+(this.out?this.duration*.25:0),car:1+(this.i/4*3)%this.formation.count}
      this.dest[this.i+1]++
    }else if(this.vendor?.at<this.i-1)this.vendor=null
    // Cada nuevo viajero tiene una estación de destino dentro del servicio.
    let sum=0
    const weights=this.route.slice(this.i+1).map((s,j)=>{
      const attracted=Math.pow(s.p+18000*s.links.length,0.74)*(1+0.32*s.links.length)
      sum+=attracted*Math.min(1,(j+1)*0.42)*(s===this.route.at(-1)?1.32:1)
      return sum
    })
    for(let j=this.subeVendedor?1:0;j<this.board;j++) {
      const ticket=this.rand()*sum
      this.dest[this.i+1+weights.findIndex(w=>w>=ticket)]++
    }
  }
  operate(){
    if(this.phase==='ready'){
      this.phase='opening'
      this.stage=0
      this.event('open')
    }else if(this.phase==='clear'){
      this.phase='closing'
      this.stage=0
      this.event('close')
    }else if(this.phase==='run'){
      this.alert('Puertas bloqueadas hasta detenerte en el andén')
    }else if(this.phase==='exchange'){
      this.alert('Espera a que termine el intercambio')
    }
  }
  next(){
    this.i++
    this.prepare()
    this.phase='run'
    this.notch=0
    this.brakeLock=false
    this.stage=0
    this.arm=false
    this.event('depart')
  }
  arrive(){
    this.error=this.distance
    this.speed=this.accel=0
    this.delay=this.clock-this.scheduled
    this.phase='ready'
    this.brakeLock=false;this.notch=0
    this.stage=0
    this.arm=false
    this.event('arrive')
  }
  brake(){
    if(this.phase==='run'&&this.speed>0.1&&this.emergency===0){
      this.auto=false
      this.emergency=2
      this.brakeLock=this.cab
      this.notch=0
      this.faults++
      this.penalty+=18
      this.event('brake')
      this.alert('Freno de emergencia')
    }
  }
  rate(){
    const accuracy=clamp(35-Math.abs(this.error)*8,0,35)
    const punctuality=clamp(40-Math.max(0,Math.abs(this.delay)-8)*0.72,0,40)
    const score=Math.max(0,Math.round(accuracy+punctuality+25-this.penalty))
    this.points+=score
    this.scores.push({name:this.current.n,score,delay:this.delay,error:this.error,out:this.out})
    this.done++
    return score
  }
  advance(dt,input={}){
    if(this.phase==='end')return
    if(this.phase!=='run')this.emergency=0
    // Al esperar la primera orden todavía no corre el turno.
    if(this.i||this.phase!=='ready')this.clock+=dt
    this.elapsed+=dt
    this.stage+=dt
    this.flash-=dt
    if(this.phase==='ready'){
      if(this.auto&&this.stage>0.85)this.operate()
    }else if(this.phase==='opening'){
      this.door=clamp(this.stage/1.75,0,1)
      if(this.door===1){this.phase='exchange';this.stage=0;this.assign()}
    }else if(this.phase==='exchange'){
      const q=clamp(this.stage/this.duration,0,1)
      const exited=Math.floor(this.out*Math.min(q*1.6,1))
      const boarded=Math.floor(this.board*(this.out?clamp((q-0.25)/0.75,0,1):q))
      this.load+=boarded-this.boarded-(exited-this.exited)
      this.served+=exited-this.exited
      this.boarded=boarded
      this.exited=exited
      if(q>=1){
        this.phase='clear'
        this.stage=0
        this.left+=this.waiting-this.board
        if(this.i>0) this.alert('Parada completada  +'+this.rate()+' pts')
        this.event('clear')
      }
    }else if(this.phase==='clear'){
      if(this.auto&&this.stage>0.8)this.operate()
    }else if(this.phase==='closing'){
      this.door=clamp(1-(this.stage-1.35)/1.9,0,1)
      if(!this.door){
        this.event('lock')
        if(this.last){
          this.phase='end'
          this.event('end')
        }else if(this.manual){
          this.phase='verify'
          this.stage=0
        }else this.next()
      }
    }else if(this.phase==='verify'){
      if(this.auto&&this.stage>=1.4)this.confirm()
    }else if(this.phase==='miss'){
      if(this.auto)this.confirm()
    }else if(this.phase==='align'){
      this.x=Math.max(this.current.at,this.x-.92*dt)
      if(this.distance>=0)this.arrive()
    }else if(this.phase==='run'){
      this.move(dt,input)
    }
  }
  move(dt,input){
    const d=this.distance
    const limit=this.guidance/3.6
    const manualBrake=this.manual?this.notch<0:input.brake, traction=this.manual?this.notch>0:input.go
    const zone=this.climate?.tipo==='lluvia'&&this.profile.track.area(this.x)
    const wet=zone&&!zone.tunnel&&!zone.platform
    const safe=Math.sqrt(Math.max(0,2*(wet?.95:1.06)*(d-0.16)))
    let a=manualBrake?-1.19:traction?1.15:-0.043-this.speed*0.0016
    if(this.manual){
      if(this.notch>0)a=1.15*this.notch/5
      if(this.notch<0)a=1.25*this.notch/7
      if(this.brakeLock)a=-1.55
    }
    if(this.auto){
      this.brakeLock=false
      // Elegir crucero para la hora programada y reservar tiempo para frenar.
      const rem=Math.max(1,this.eta)
      const extra=Math.max(0,(limit-this.speed)/1.1)
      const cruise=clamp(d/Math.max(1,rem-0.41*extra-0.35*limit),6,limit)
      const target=Math.min(cruise,Math.sqrt(1.74*Math.max(0,d-0.12)))
      a=clamp((target-this.speed)*1.95,-1.16,1.14)
      if(d<1.3)a=-1.03
      if(d<3.3&&this.speed<0.25){this.arrive();return}
    }
    if(wet&&!this.brakeLock)a*=a>0?.86:.92
    if(this.emergency>0){a=-1.55; this.emergency=Math.max(0,this.emergency-dt)}
    if(this.speed>=limit&&a>0)a=0
    if(this.speed>limit+.15&&d>=42)a=Math.min(a,-.95)
    // Resguardo de aproximación. El freno del jugador conserva prioridad.
    if(!this.manual&&this.speed>safe-0.65&&this.speed>1.25&&d>0&&!manualBrake){
      const r=this.speed**2/(2*Math.max(.1,d))
      if(r>1.02 && !this.arm && !this.auto){
        this.penalty+=12;this.faults++;this.arm=true
        this.alert('Protección de andén · frenado asistido',4)
      }
      a=Math.min(a,-Math.min(1.48,Math.max(.38,r*1.015)))
    }
    if(this.manual&&d>0&&this.speed>Math.sqrt(2*1.31*(d+1.5))&&!this.brakeLock){
      this.brake();a=-1.55
      this.alert('Protección de parada · Freno de emergencia',3)
    }
    if(!this.auto&&d<12&&traction&&this.speed>Math.max(1.35,safe*0.9)) a=Math.min(a,-0.7)
    this.accel+=clamp(a-this.accel,-dt*2.35,dt*1.82)
    if(this.emergency>0)this.accel=a
    const v0=this.speed
    this.speed=clamp(this.speed+this.accel*dt,0,22.22)
    if(!this.speed&&this.accel<0)this.accel=0
    this.x+=dt*(v0+this.speed)*0.5
    if(!this.auto&&!this.arm&&this.v>this.limit+3){this.arm=true;this.faults++;this.penalty+=8;this.alert('Exceso de velocidad')}
    if(this.manual){
      if(this.distance< -6.5 || (this.distance< -1.5&&this.speed<.09)){
        this.x=Math.min(this.x,this.current.at+6.5)
        this.speed=this.accel=this.notch=0
        this.brakeLock=false;this.faults++;this.penalty+=23
        this.phase='miss';this.stage=0
        return
      }
      if(Math.abs(this.distance)<=1.5&&this.speed<.09&&this.notch<=0)this.arrive()
      return
    }
    if(this.distance<=3.25&&this.speed<0.18){this.arrive()}
    else if(this.distance<=0){
      if(this.speed>1.6){this.penalty+=28;this.faults++;this.alert('Parada de protección')}
      this.x=this.current.at
      this.arrive()
    }
  }
}
