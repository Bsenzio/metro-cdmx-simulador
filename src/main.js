import { $,icon,drawIcons,setLine,strip,popup,help,credits,mapDialog,trip } from './ui.js'
import { Service,red,km,clock,pad,intensity,clamp } from './model.js'
import { World,cameras } from './world.js'
import {preparePeople} from './people.js'
import { AudioTrain } from './audio.js'
const audio=new AudioTrain()
let world,sim,line=red[1],rate=1,paused=false,prior=0
const input={brake:false,go:false}
const keys={KeyW:'go',ArrowUp:'go',KeyS:'brake',ArrowDown:'brake'}
const text=(id,value)=>{if($(id).textContent!==String(value))$(id).textContent=value}
const fmt=n=>n.toLocaleString('es-MX')
drawIcons()
let high=matchMedia('(min-width: 800px)').matches
function graphics(){
  popup('Calidad gráfica',`
    <p>Elige según la potencia de tu dispositivo. Puedes cambiar de perfil en el menú de pausa.</p>
    <button class="option" id="high">Alta ${high?' · Activa':''}</button>
    <p>Mapas de sombras, reflejos e iluminación indirecta en pantalla, nubes volumétricas, partículas y resplandor HDR.</p>
    <button class="option" id="light">Ligera ${!high?' · Activa':''}</button>
    <p>Geometría instanciada, materiales PBR e iluminación directa. Reduce resolución y posprocesado.</p>`)
  for(const id of ['high','light'])$(id).onclick=()=>{
    high=id==='high'
    if(world)high=world.quality(high)
    if(sim)preparePeople(high)
    text('qualityTag',high?'Alta':'Ligera')
    $('modal').close()
  }
}
text('qualityTag',high?'Alta':'Ligera')
$('graphics').onclick=graphics
$('scale').innerHTML=Array.from({length:13},(_,j)=>'<span>'+(j===7?'N':j<7?'B'+(7-j):'P'+(j-7))+'</span>').join('')
function updateSetup(){
  const a=line.stations[+$('from').value],b=line.stations[+$('to').value]
  text('stCount',(Math.abs(+$('from').value-+$('to').value)+1)+' estaciones')
  text('km',km(Math.abs(a.s-b.s)))
  text('duration','≈ '+Math.max(1,Math.round(Math.abs(a.t-b.t)/60))+' min')
  const t=intensity(+$('time').value/3600)
  $('density').innerHTML=icon('users')+(t>1.15?'Hora pico':t>.64?'Media':'Baja')
}
function choose(l,first=0){
  line=l
  setLine(l)
  strip('lines',l,b=>choose(b))
  for(const id of ['from','to'])$(id).innerHTML=l.stations.map((s,i)=>`<option value="${i}">${s.n}</option>`).join('')
  $('from').value=first
  $('to').value=first===l.stations.length-1?0:l.stations.length-1
  updateSetup()
}
$('time').innerHTML=Array.from({length:37},(_,i)=>{
  const t=18000+i*1800
  return '<option value="'+t+'">'+clock(t,false)+'</option>'
}).join('')
$('time').value=8*3600
choose(line)
for(const id of ['from','to'])$(id).onchange=()=>{
  if($('from').value===$('to').value)$(id==='from'?'to':'from').value=+$(id).value===0?line.stations.length-1:0
  updateSetup()
}
$('time').onchange=updateSetup
$('swap').onclick=()=>{
  const a=$('from').value
  $('from').value=$('to').value
  $('to').value=a
  updateSetup()
}
$('mapOpen').onclick=()=>mapDialog(line,choose)
$('credits').onclick=credits
document.querySelector('.help').onclick=help
function audioState(){
  document.querySelectorAll('.audio').forEach(b=>{
    b.innerHTML=icon(audio.enabled?'audio':'mute')
    b.setAttribute('aria-label',audio.enabled?'Silenciar sonido':'Activar sonido')
    b.title=b.getAttribute('aria-label')
    b.onclick=()=>{audio.enabled=!audio.enabled;audio.volume();audioState()}
  })
}
audioState()
async function full(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{if(sim)sim.alert('Pantalla completa no disponible')}
}
document.querySelector('.expand').onclick=full
function release(){
  input.go=input.brake=false
  $('go').classList.remove('on');$('brake').classList.remove('on')
}
function freeze(){
  release();paused=true;audio.active=false;audio.volume()
}
function resume(){
  if(!sim||sim.phase==='end')return
  paused=false;prior=performance.now()
  audio.active=true;audio.volume()
}
$('modal').addEventListener('close',()=>{if(!$('modal').open&&sim)resume()})
$('modal').addEventListener('cancel',e=>{if(sim?.phase==='end')e.preventDefault()})
function menu(){
  freeze()
  sim=null
  world?.clear()
  $('modal').close()
  $('game').hidden=true;$('home').hidden=false
  $('start').disabled=false
}
function pause(){
  if(!sim||paused)return
  freeze()
  popup('En pausa',`
    <div class="minor"><b>L${line.id}</b>${sim.route[0].n} → ${sim.route.at(-1).n}</div>
    <p>${fmt(sim.served)} pasajeros en destino · ${sim.points} puntos</p>
    <button class="primary" id="resume">${icon('play')} Continuar</button>
    <button class="option" id="help">${icon('book')} Cómo jugar</button>
    <button class="option" id="follow">${icon('camera')} ${world.follow?'Fijar vista actual':'Alternar entre andén y cabina'}</button>
    <button class="option" id="sound">${icon(audio.enabled?'audio':'mute')} ${audio.enabled?'Silenciar':'Activar sonido'}</button>
    <button class="option" id="quality">${icon('settings')} Gráficos · ${high?'Alta':'Ligera'}</button>
    <button class="option" id="fullscreen">${icon('full')} Pantalla completa</button>
    <button class="option" id="quit">Terminar y volver al menú</button>`)
  $('resume').onclick=()=>$('modal').close()
  $('help').onclick=help
  $('follow').onclick=()=>{world.follow=!world.follow;$('modal').close()}
  $('sound').onclick=()=>{document.querySelector('.audio').click();$('modal').close()}
  $('fullscreen').onclick=full
  $('quality').onclick=graphics
  $('quit').onclick=menu
}
function finish(){
  freeze()
  const s=sim,percent=Math.round(s.points/s.done)
  let best=s.points
  const key='metro-v1/'+[line.id,s.from,s.to,s.start,s.usedAuto?'auto':s.cab?'cab':'asistida'].join('-')
  try{
    best=Math.max(s.points,Number(localStorage.getItem(key))||0)
    localStorage.setItem(key,best)
  }catch{}
  popup('Recorrido completo',`
    <div class="minor"><b>L${line.id}</b> ${s.route[0].n} → ${s.current.n}</div>
    <div class="resultGrid">
      <span><small>Pasajeros en destino</small><strong>${fmt(s.served)}</strong></span>
      <span><small>Calificación</small><strong>${percent} / 100</strong></span>
      <span><small>Puntos</small><strong>${fmt(s.points)}</strong></span>
      <span><small>Mejor marca</small><strong>${fmt(best)}</strong></span>
    </div>
    <p>${km(s.x)} en ${clock(s.clock-s.start)} · ${s.faults} incidencias · ${s.left} sin cupo</p>
    <div class="mapList">${s.scores.map(r=>`<div class="tripRow"><span>${r.name}<small>${r.delay>0?'+':''}${Math.round(r.delay)} s · ${Math.abs(r.error).toFixed(1)} m de la marca · ↓ ${r.out}</small></span><time>${r.score} pts</time></div>`).join('')}</div>
    <button id="return" class="primary">Hacer viaje de regreso ${icon('arrow')}</button>
    <button id="quit" class="option">Elegir otro recorrido</button>`)
  $('dismiss').onclick=menu
  $('quit').onclick=menu
  $('return').onclick=()=>{
    const t=sim.clock%86400
    menu();$('swap').click()
    if(t>18000&&t<82801)$('time').value=Math.min(82800,Math.ceil(t/1800)*1800)
    updateSetup();start()
  }
}
function camera(){
  if(!sim||paused)return
  world.change((world.mode+1)%cameras.length)
}
function timetable(){if(sim&&!paused){freeze();trip(sim)}}
function toggleAuto(){
  if(!sim||paused)return
  sim.auto=!sim.auto
  if(sim.auto)sim.usedAuto=true
  sim.notch=0
  release()
  sim.alert(sim.auto?'Conducción automática':'Control manual',2)
}
function changeRate(){
  if(!sim||paused)return
  rate=rate===8?1:rate*2
  text('speedup',rate+'×')
}
function emergency(){
  if(!sim||paused)return
  release();sim.brake()
}
function door(){
  if(!sim||paused)return
  sim.operate()
}
function neutral(){if(sim&&!paused)sim.setNotch(0)}
function confirm(){if(sim&&!paused)sim.confirm()}
function horn(){if(sim&&!paused)audio.event('horn',sim)}
$('horn').onclick=$('horn2').onclick=horn
$('neutral').onclick=neutral
$('confirm').onclick=confirm
$('notches').oninput=e=>{if(sim&&!paused)sim.setNotch(+e.target.value)}
$('pause').onclick=pause
$('camera').onclick=camera
$('auto').onclick=toggleAuto
$('speedup').onclick=changeRate
$('tripOpen').onclick=timetable
$('emergency').onclick=emergency
$('door').onclick=door
function drive(action,held){
  if(!sim||paused||sim.phase!=='run')return
  if(held&&sim.auto)toggleAuto()
  if(sim.manual){
    if(held)sim.setNotch(sim.notch+(action==='go'?1:-1))
    return
  }
  input[action]=held
  $('go').classList.toggle('on',input.go)
  $('brake').classList.toggle('on',input.brake)
}
for(const key of ['go','brake']){
  const button=$(key)
  button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);drive(key,true)}
  button.onlostpointercapture=()=>drive(key,false)
  button.onpointerup=button.onpointercancel=()=>drive(key,false)
}
window.addEventListener('keydown',e=>{
  if($('modal').open||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='KeyF'){if(!e.repeat)full();return}
  if(!sim||paused)return
  if(keys[e.code]){
    e.preventDefault()
    if(!e.repeat)drive(keys[e.code],true)
  }else{
    const act={KeyQ:confirm,KeyH:horn,KeyN:neutral,KeyE:door,KeyA:toggleAuto,KeyM:timetable,KeyC:camera,KeyT:changeRate,Escape:pause,KeyP:pause,Space:emergency}[e.code]
    if(act){e.preventDefault();if(!e.repeat)act()}
  }
})
window.addEventListener('keyup',e=>{if(keys[e.code])drive(keys[e.code],false)})
window.addEventListener('blur',release)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&sim&&!paused)pause()})
let drag
$('world').onpointerdown=e=>{
  drag=[e.clientX,e.clientY,world.offset,world.lift]
  $('world').setPointerCapture(e.pointerId)
}
$('world').onpointermove=e=>{
  if(!drag||!world)return
  world.offset=clamp(drag[2]+(e.clientX-drag[0])*.003,-.95,.95)
  world.lift=clamp(drag[3]+(e.clientY-drag[1])*.0025,-.5,.51)
}
$('world').onlostpointercapture=()=>drag=null
$('world').ondblclick=()=>{world.offset=0;world.lift=0}
function hud(s){
  const rolling=s.phase==='run',d=s.distance
  text('where',rolling?'Siguiente estación':s.last?'Fin de recorrido':'En el andén')
  text('stopName',s.current.n)
  text('watch',clock(s.clock));text('timing',rolling?'Llegada':'Horario')
  text('schedule',clock(s.scheduled))
  $('schedule').style.color=s.eta< -15&&rolling?'#ffae76':''
  text('score',fmt(s.points));text('passengers',fmt(s.load))
  $('railProgress').style.width=(100*s.x/s.route.at(-1).at)+'%'
  const dots=$('dots').children
  if(!dots[s.i].classList.contains('active'))for(let i=0;i<dots.length;i++)dots[i].className=i===s.i?'active':''
  text('speed',Math.round(s.v))
  $('gauge').style.strokeDasharray=(s.v/85*100)+' 100'
  text('limit',s.limit);text('recommended',Math.round(s.hintSpeed))
  const check=['verify','miss','align'].includes(s.phase)
  const green=s.phase==='verify'&&s.stage>=1.4
  const platform={
    verify:['Confirmar salida',green?'Verde':'Rojo',green?'Pulsa Q para confirmar la señal y liberar la tracción.':'Puertas aseguradas. Espera la señal verde.',s.stage/1.4],
    miss:['Fuera de la marca',Math.abs(d).toFixed(1)+' m','Pulsa Q para corregir la posición del tren.',1],
    align:['Alineando tren',Math.abs(d).toFixed(1)+' m','Corrección automática a velocidad reducida.',1-Math.abs(d)/6.5],
    ready:['Abrir puertas',s.last?'Terminal':s.waiting+' en espera','Pulsa E para iniciar el servicio de andén.',0],
    opening:['Abriendo puertas','', 'Espera a que se abran por completo.',s.door],
    exchange:['Intercambio',Math.ceil(s.duration-s.stage)+' s','Suben '+s.boarded+' de '+s.board+'   ·   Bajan '+s.exited+' de '+s.out,s.stage/s.duration],
    clear:['Cerrar puertas',s.last?'Terminal':'Vía libre','Pulsa E para '+(s.last?'terminar el recorrido.':'cerrar y salir.'),1],
    closing:['Cierre de puertas','',s.last?'Fin del servicio.':'Espera a que se encienda la señal verde.',s.door],
    end:['Servicio terminado','','',1]
  }
  const target=s.hintSpeed
  let advice='Mantén W para acelerar. S para frenar.'
  if(s.v>5)advice='Suelta W para rodar por inercia.'
  if(s.guidance<s.limit-2&&d>100)advice='Curva próxima. Reduce la velocidad con S.'
  if(d<250&&s.v>target-6)advice='Frena con S. Sigue la velocidad objetivo.'
  if(d<30&&s.speed<1)advice='Avanza con toques de W hasta la marca.'
  if(s.emergency>0)advice='Freno de emergencia activado.'
  let [phase,remaining,tip,p]=rolling?[
    d<150?'Aproximación':s.limit<70?'Curva':s.v>target-5&&d<320?'Frenado':input.go?'Tracción':input.brake?'Frenando':'En marcha',
    d>=1000?km(d):d>=10?Math.ceil(d)+' m':Math.max(0,d).toFixed(1)+' m',
    advice,1-d/(s.current.at-s.route[s.i-1].at)
  ]:platform[s.phase]
  if(s.manual&&rolling){
    phase=s.notch>0?'Tracción':s.notch<0?'Frenado':s.speed>.02?'Inercia':'Tren detenido'
    tip='W sube un punto · S baja · N pone en neutro.'
    if(s.speed>.3)tip='Usa N para avanzar por inercia. S para frenar.'
    if(d<290||s.guidance<s.limit-1){
      const brake=Math.round(clamp(s.speed*s.speed/(2*Math.max(.5,d-1))*7/1.25,1,7))
      tip=s.v<2?'Avanza en P1 hasta la marca. Frena con S.':s.v>target-3?
        (d<290?'Frena en B'+brake+'. Detente a ±1.5 m de la marca.':'Hay una curva próxima. Reduce la velocidad.'):'Vigila la velocidad objetivo y la marca de parada.'
    }
    if(d<60)phase='Marca de parada'
    if(s.brakeLock)tip=s.speed>.01||s.emergency>0?'Freno de emergencia. Espera a detenerte.':'Pulsa N para rearmar el mando.'
    if(d<0)remaining='+'+Math.abs(d).toFixed(1)+' m'
  }
  if(s.auto&&s.phase!=='exchange')tip='Piloto automático · Pulsa A para tomar el control.'
  text('phase',phase);text('remaining',remaining);text('tip',tip)
  $('progress').style.width=clamp(p*100,0,100)+'%'
  text('message',s.flash>0?s.notice:'')
  for(const name of ['brake','go'])$(name).disabled=!rolling
  $('console').hidden=!s.manual
  $('neutral').hidden=!s.manual
  $('neutral').disabled=!rolling
  $('horn2').hidden=s.manual
  $('confirm').hidden=!check
  $('confirm').disabled=!green&&s.phase!=='miss'
  $('confirm').lastElementChild.textContent=s.phase==='verify'?'Salida':'Alinear'
  $('confirm').classList.toggle('on',green||s.phase==='miss')
  $('door').hidden=check
  if(s.manual){
    text('lever',s.lever)
    if(+$('notches').value!==s.notch)$('notches').value=s.notch
    $('notches').disabled=!rolling||s.brakeLock
    $('lever').style.color=s.brakeLock||s.notch<0?'#ff9d77':s.notch>0?'#75ebae':'#f6f3dc'
    $('signal').classList.toggle('green',green||rolling)
    $('locked').classList.toggle('green',s.door===0)
    $('brake').classList.toggle('on',s.notch<0)
    $('go').classList.toggle('on',s.notch>0)
  }
  $('door').disabled=!['ready','clear'].includes(s.phase)
  $('door').classList.toggle('on',!$('door').disabled)
  $('door').lastElementChild.textContent=s.phase==='clear'?'Cerrar':s.phase==='ready'?'Abrir':'Puertas'
  $('auto').classList.toggle('on',s.auto)
  $('auto').setAttribute('aria-pressed',s.auto)
  $('emergency').disabled=!rolling
  $('cab').hidden=world.mode!==0
  text('viewName',cameras[world.mode]+' · C')
}
let frame=0
function loop(now){
  if(!sim)return
  frame=requestAnimationFrame(loop)
  if(paused)return
  let elapsed=clamp((now-prior)/1000,0,.25)*rate
  prior=now
  while(elapsed>0&&sim.phase!=='end'){
    const dt=Math.min(1/50,elapsed)
    sim.advance(dt,input)
    elapsed-=dt
  }
  audio.update(sim)
  world.render();hud(sim)
  if(sim.phase==='end')finish()
}
async function start(){
  cancelAnimationFrame(frame)
  $('start').disabled=true
  $('loading').hidden=false
  text('loadingName','Línea '+line.id+' · '+line.stations[+$('from').value].n)
  try{audio.start()}catch{audio.enabled=false;audioState()}
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  try{
    const s=new Service(line,+$('from').value,+$('to').value,+$('time').value,$('drive').value==='auto',$('drive').value==='cab')
    paused=false;release()
    rate=1
    text('speedup','1×')
    text('lineNum',line.id)
    $('dots').innerHTML=s.route.map(()=>'<b></b>').join('')
    s.event=name=>{
      if(name==='arrive'||name==='depart'){
        release();world.offset=world.lift=0
      }
      audio.event(name,s)
    }
    world??=new World($('world'))
    high=world.quality(high)
    text('qualityTag',high?'Alta':'Ligera')
    text('loadingName','Preparando pasajeros y texturas · Línea '+line.id)
    await preparePeople(high)
    world.start(s)
    $('game').hidden=false
    $('home').hidden=true
    world.resize()
    world.render()
    sim=s
    hud(s)
    prior=performance.now()
    frame=requestAnimationFrame(loop)
  }catch(error){
    console.error(error)
    menu()
    popup('No se pudo iniciar', '<p>Comprueba la conexión y la aceleración gráfica de WebGL 2. Prueba el perfil Ligera si tu equipo tiene poca memoria gráfica.</p>')
  }finally{
    $('loading').hidden=true
    $('start').disabled=false
  }
}
$('start').onclick=start
