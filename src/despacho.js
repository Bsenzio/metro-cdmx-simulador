import {red,random,clamp,intensity,itinerary,demand,formation} from './model.js'

// Reglas de juego de la sala de Delicias. Cada segundo de partida representa
// veinte segundos en el reloj de servicio. Las incidencias son ficticias.
export const escala=20
// Reporte, orden, confirmación, duración en segundos de juego, mesa de apoyo.
export const averias=[
  ['Puertas sin confirmar','Revisar puertas','Puertas verificadas. Confirma la salida.',4,'Taller'],
  ['Falla de tracción','Solicitar relevo','Relevo listo. Despacha la reserva.',7,'Taller'],
  ['Andén saturado','Enviar apoyo al andén','El pasillo ya está libre.',5,'Estación'],
  ['Señal sin lectura','Pedir revisión de señal','Señal verificada por la cuadrilla.',6,'Vías'],
  ['Pasajero indispuesto','Pedir atención médica','El pasajero ya recibe atención.',7,'Salud'],
  ['Objeto en la vía','Solicitar retiro del objeto','Personal de vía confirma el tramo libre.',6,'Vías'],
  ['Falla de alumbrado en el andén','Reportar alumbrado','Alumbrado restablecido.',5,'Estación'],
  ['Radio de cabina sin enlace','Restablecer enlace','Radio en servicio. Recibido, central.',4,'Taller'],
  ['Escalera detenida en hora de afluencia','Desviar el acceso','El acceso alterno ya está abierto.',4,'Estación'],
  ['Alarma de freno','Solicitar inspección del tren','Inspección terminada. Tren disponible.',7,'Taller'],
  ['Calor excesivo en el vagón','Solicitar ventilación','El sistema de ventilación ya responde.',5,'Taller'],
  ['Persona extraviada en el andén','Pedir apoyo de seguridad','La persona ya está con su familia.',5,'Seguridad'],
  ['Encharcamiento en superficie','Pedir desagüe','La cuadrilla reporta el tramo despejado.',7,'Vías'],
  ['Riña en el vagón','Llamar a seguridad','Seguridad atendió el reporte.',6,'Seguridad'],
  ['Caída al abordar','Pedir paramédicos','El equipo médico ya está en el andén.',6,'Salud'],
  ['Bulto sin identificar','Solicitar revisión de seguridad','El equipo de seguridad liberó el andén.',6,'Seguridad']
]
export const mesas=[...new Set(averias.map(a=>a[4]))]
export const lineasPCC=principal=>[red.find(l=>l.id===principal?.id)||red[1],...red].filter((l,i,a)=>a.indexOf(l)===i)
export function destino(t,p=t.pos){
  const m=t.line.stations.length-1
  p=(p+2*m)%(2*m)
  return p<=m?p:2*m-p
}
export const nombre=(t,a=0)=>t.line.stations[destino(t,t.pos+a)].n
export const rumbo=t=>t.pos<t.line.stations.length-1?1:-1
export const terminal=t=>t.line.stations.at(rumbo(t)>0?-1:0).n
const operadores=['Lupita','Beto','Marisol','Toño','Rebeca','Chuy','Carla','Isaías','Dalia','Diego','Omar','Luz','José','Alma','Nacho','Juana','Paco','Adriana','Berenice','Hugo','Paty','Rafa','Cruz','Eli']
// Estimación de trenes en circulación a partir del recorrido de ida y vuelta,
// el intervalo del juego y la demanda. Se reserva espacio para regular tráfico.
export function flota(line,hour){
  const m=line.stations.length-1
  const ciclo=2*(line.stations[m].t-line.stations[0].t)
  const factor=clamp(.53+.29*intensity(hour/3600),.54,1)
  return clamp(Math.round(ciclo*factor/line.headway),4,m)
}
export class Turno {
  constructor(line=red[1],seed=11,{hour=28800,weather='sol',mode='red'}={}){
    this.rng=random(seed)
    this.lines=lineasPCC(line)
    this.hour=hour;this.weather=weather;this.mode=mode
    this.time=0;this.score=0;this.late=0;this.fixed=0;this.logs=[];this.journal=[]
    this.end='';this.visited=new Set();this.boarded=0;this.reported=0
    this.expert=mode==='pico'
    this.duration=this.expert?160:mode==='libre'?Infinity:140
    this.window=this.expert?19:22
    this.schedule=this.expert?[2,13,23,32,40,48,55,62,68,73,78,83,89,94,99,104,109,113,117,121,125,129,133,137]:[2,17,30,42,53,63,73,82,91,99,107,115]
    this.routeQueue=[];this.faultQueue=[]
    this.groups=this.lines.map((l,i)=>{
      const m=l.stations.length-1,n=flota(l,hour)
      const stops=itinerary(l,0,m),{capacity,count}=formation(l.id)
      const list=Array.from({length:n},(_,j)=>{
        const pos=Math.floor(j*2*m/n),idx=pos<=m?pos:2*m-pos
        const load=Math.round(capacity*clamp((.19+.38*Math.sin(Math.PI*idx/m))*intensity(hour/3600),.05,.97))
        return {line:l,id:l.id+'-'+String(j+1).padStart(2,'0'),pos,due:1+(j*2+i)%3,hold:false,
          fault:null,goal:null,priority:false,agent:operadores[(i*5+j)%operadores.length],
          load,capacity,count,stops,delay:0,last:0}
      })
      return {line:l,list,stops,fixed:0,late:0,arrivals:0}
    })
    this.trains=this.groups.flatMap(g=>g.list)
    this.byLine=new Map(this.groups.map(g=>[g.line.id,g]))
    this.log('Delicias al habla. Las 12 líneas están en frecuencia.')
  }
  get clock(){return this.hour+this.time*escala}
  get alerts(){return this.trains.filter(t=>t.fault).sort((a,b)=>a.fault.expiry-b.fault.expiry)}
  log(message){
    this.logs.unshift(message);this.logs.length=Math.min(this.logs.length,2)
    this.journal.unshift({time:this.clock,message})
    if(this.journal.length>40)this.journal.pop()
  }
  blocker(t){
    const next=(t.pos+1)%(2*(t.line.stations.length-1))
    return this.byLine.get(t.line.id).list.find(u=>u!==t&&u.pos===next)
  }
  blocked(t){return !!this.blocker(t)}
  shuffle(list){
    const out=list.slice()
    for(let i=out.length-1;i>0;i--){
      const j=Math.floor(this.rng()*(i+1)),a=out[i]
      out[i]=out[j];out[j]=a
    }
    return out
  }
  issue(){
    // Cada ronda atiende las doce líneas una vez antes de repetir una.
    if(!this.routeQueue.length){
      this.routeQueue=this.reported?this.shuffle(this.groups):[this.groups[0],...this.shuffle(this.groups.slice(1))]
    }
    const group=this.routeQueue.shift()
    const active=group.list.filter(t=>!t.fault)
    if(!active.length)return
    let available=active.filter(t=>!t.hold&&!this.blocked(t)&&t.goal==null)
    if(!available.length)available=active
    let t=this.reported===0?group.list[0]:available[Math.floor(this.rng()*available.length)]
    if(!this.faultQueue.length){
      this.faultQueue=this.shuffle(averias.map((_,i)=>i).filter(i=>i!==12&&(i!==0||this.reported)))
      if(!this.reported)this.faultQueue.unshift(0)
      this.wetIncident=this.weather==='lluvia'
    }
    let kind=this.faultQueue.shift()
    if(this.wetIncident&&this.reported>0){
      const exposed=available.find(u=>u.stops[destino(u)].h!=='U')
      if(exposed){this.faultQueue.push(kind);kind=12;t=exposed;this.wetIncident=false}
    }
    if([2,8].includes(kind))t=available.reduce((a,b)=>a.stops[destino(a)].p>b.stops[destino(b)].p?a:b)
    t.fault={kind,expiry:this.time+this.window,ready:0,retry:0}
    t.hold=true;t.goal=null;t.priority=false
    this.reported++;this.visited.add(t.line.id)
    this.log(t.id+' · '+averias[kind][0]+' en '+nombre(t))
    return t
  }
  move(t){
    if(this.blocked(t))return false
    t.pos=(t.pos+1)%(2*(t.line.stations.length-1))
    t.last=this.time
    const index=destino(t),st=t.stops[index],next=t.stops[destino(t,t.pos+1)]
    const group=this.byLine.get(t.line.id)
    group.arrivals++
    const end=index===0||index===t.stops.length-1
    const out=end?t.load:Math.ceil(t.load*(.08+.055*st.links.length))
    const entering=Math.min(t.capacity-t.load+out,demand(t.line,st,this.clock,rumbo(t)))
    t.load+=entering-out
    this.boarded+=entering
    if(t.goal===index){
      t.hold=true;t.goal=null;t.priority=false
      this.log(t.id+' espera instrucciones en '+nombre(t))
    }
    const lluvia=this.weather==='lluvia'&&(st.h!=='U'||next.h!=='U')
    const nominal=Math.abs(next.t-st.t)+(end?35:0)
    const extra=(lluvia?24:0)+(entering>160?16:0)
    t.due=this.time+(t.priority?Math.max(2,Math.round(nominal/escala)-2):Math.max(2,Math.round((nominal+extra)/escala)))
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
      if(!f||f.ready||f.retry>this.time)return false
      const kind=averias[f.kind]
      if(this.expert&&goal!==kind[4]){
        f.retry=this.time+2;this.score=Math.max(0,this.score-12)
        this.log(t.id+' · Mesa incorrecta. Pide apoyo a '+kind[4]+'.')
        return false
      }
      f.ready=this.time+kind[3]
      this.log(t.id+' · '+kind[1]+' en '+nombre(t))
    }else if(cmd==='send'||cmd==='go'){
      if(this.blocked(t)||f&&(!f.ready||this.time<f.ready))return false
      if(cmd==='go'&&!t.hold&&t.goal==null)return false
      if(cmd==='send'){
        if(f||!Number.isInteger(goal)||goal<0||goal>=t.line.stations.length||(goal-destino(t))*rumbo(t)<=0)return false
        t.priority=true;t.goal=goal
      }else{t.priority=false;t.goal=null}
      if(f){
        this.fixed++;this.byLine.get(t.line.id).fixed++
        this.score+=100+f.expiry-this.time;t.fault=null
      }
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
        this.late++;this.byLine.get(t.line.id).late++
        this.score=Math.max(0,this.score-45)
        if(this.late===2){this.end='interrumpido';return}
      }
      if(this.time<t.due)continue
      if(t.hold||!this.move(t))t.delay+=escala
      else t.delay=Math.max(0,t.delay-5)
    }
    if(this.time>=this.duration){this.end='completo';return}
    if(this.schedule.includes(this.time)){
      if(this.mode==='libre'&&this.time===this.schedule.at(-1))this.schedule=[this.time+7+Math.floor(this.rng()*8)]
      return this.issue()
    }
  }
}
