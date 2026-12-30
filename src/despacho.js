import {red,random} from './model.js'

// Turno de juego acelerado. Los dos sentidos ocupan carriles distintos del tablero.
export const averias=[
  ['Puertas sin confirmar','Revisar puertas','Puertas verificadas. Ya puedes autorizar la salida.'],
  ['Falla de tracción','Pedir relevo','Relevo listo. Despacha el tren de reserva.'],
  ['Andén saturado','Enviar apoyo','Andén despejado. Confirma la salida.'],
  ['Señal sin lectura','Verificar señal','Señal verificada. Autoriza la marcha.']
]
export const lineasPCC=principal=>[principal,...red.filter(l=>l!==principal)].slice(0,3)
export function destino(t,p=t.pos){
  const m=t.line.stations.length-1
  p=(p+2*m)%(2*m)
  return p<=m?p:2*m-p
}
export const nombre=(t,a=0)=>t.line.stations[destino(t,t.pos+a)].n
export const rumbo=t=>t.pos<t.line.stations.length-1?1:-1
export class Turno {
  constructor(line=red[1],seed=11){
    this.rng=random(seed)
    this.lines=lineasPCC(line)
    this.time=0;this.score=0;this.late=0;this.fixed=0;this.logs=[]
    this.end='';this.duration=112
    this.schedule=[2,20,37,53,66,78,88]
    this.trains=this.lines.flatMap((l,i)=>Array.from({length:4},(_,j)=>({
      line:l,id:l.id+'-'+(j+1).toString().padStart(2,'0'),
      pos:Math.floor((j+.12)*(l.stations.length-1)/2),due:3+i+j%2*2,hold:false,
      fault:null,goal:null,priority:false,agent:['Lupita','Beto','Marisol','Toño'][(i+j)%4]
    })))
  }
  log(message){this.logs.unshift(message);this.logs.length=Math.min(this.logs.length,4)}
  blocked(t){
    const next=(t.pos+1)%(2*(t.line.stations.length-1))
    return this.trains.some(u=>u!==t&&u.line===t.line&&u.pos===next)
  }
  get alerts(){return this.trains.filter(t=>t.fault)}
  issue(){
    const candidates=this.trains.filter(t=>!t.fault&&!this.blocked(t))
    const t=this.time===2?this.trains[0]:candidates[Math.floor(this.rng()*candidates.length)]
    if(!t)return
    const kind=this.time===2?0:Math.floor(this.rng()*averias.length)
    t.fault={kind,expiry:this.time+22,ready:0};t.hold=true
    this.log(t.id+' · '+averias[kind][0]+' en '+nombre(t))
    return t
  }
  move(t){
    if(this.blocked(t))return false
    t.pos=(t.pos+1)%(2*(t.line.stations.length-1))
    if(t.goal===destino(t)){
      t.hold=true;t.goal=null;t.priority=false
      this.log(t.id+' espera instrucciones en '+nombre(t))
    }
    t.due=this.time+(t.priority?3:5)
    return true
  }
  action(t,cmd,goal){
    if(this.end||!this.trains.includes(t))return false
    const f=t.fault
    if(cmd==='stop'){
      if(f||t.hold)return false
      t.hold=true;t.goal=null;t.priority=false
      this.log(t.id+' retenido en '+nombre(t))
    }else if(cmd==='assist'){
      if(!f||f.ready)return false
      f.ready=this.time+4
      this.log(t.id+' · '+averias[f.kind][1]+' en '+nombre(t))
    }else if(cmd==='send'||cmd==='go'){
      if(this.blocked(t)||f&&(!f.ready||this.time<f.ready))return false
      if(cmd==='go'&&!t.hold&&t.goal==null)return false
      if(cmd==='send'){
        if(f||!Number.isInteger(goal)||goal<0||goal>=t.line.stations.length||(goal-destino(t))*rumbo(t)<=0)return false
        t.priority=true;t.goal=goal
      }else{t.priority=false;t.goal=null}
      if(f){this.fixed++;this.score+=100+f.expiry-this.time;t.fault=null}
      t.hold=false
      this.log(t.agent+' · '+t.id+' sale a '+(cmd==='send'?t.line.stations[goal].n:nombre(t,1)))
      this.move(t)
    }else return false
    return true
  }
  step(){
    if(this.end)return
    this.time++
    for(const t of this.trains){
      if(t.fault&&t.fault.expiry<=this.time){
        this.log(t.id+' · Tiempo agotado en '+nombre(t))
        t.fault=null;t.hold=false;t.goal=null;t.priority=false
        this.late++;this.score=Math.max(0,this.score-45)
        if(this.late===2){this.end='interrumpido';return}
      }
      if(!t.hold&&this.time>=t.due&&this.move(t))this.score++
    }
    if(this.time>=this.duration){this.end='completo';return}
    if(this.schedule.includes(this.time))return this.issue()
  }
}
