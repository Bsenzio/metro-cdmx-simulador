import { $,icon,drawIcons,setLine,strip,popup,help,credits,mapDialog,trip } from './ui.js'
import {newsAt,stories,temas} from './tv.js'
import {central} from './central.js'
import {album} from './album.js'
import {prepareArt} from './arte.js'
import {clima,estado} from './clima.js'
import {pictogram} from './simbolos.js'
import { Service,red,km,clock,pad,intensity,clamp,carCount } from './model.js'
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
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City'}).format(new Date())
let fecha=today,weather='auto'
$('dispatch').onclick=()=>central(line,+$('time').value,audio)
$('album').onclick=()=>album(line,+$('from').value)
function showSky(){
  const actual=clima(fecha,weather)
  text('skyTag',(actual.tipo==='lluvia'?'☂ ':actual.tipo==='sol'?'☀ ':'☁ ')+estado[actual.tipo]+' · '+fecha.split('-').reverse().join('/')+(weather==='auto'?' · Auto':''))
}
showSky()
$('weather').onclick=()=>{
  popup('Cielo chilango',`<p>El sol y la noche siguen el reloj del recorrido. El clima automático se simula según la fecha y la temporada de lluvia.</p>
  <div class="settings"><label>Día del recorrido<input id="day" type="date" min="1900-01-01" max="2200-12-31" value="${fecha}"></label><label>Clima<select id="forecast"><option value="auto">Automático</option><option value="sol">Soleado</option><option value="nubes">Nublado</option><option value="lluvia">Lluvia</option></select></label></div>
  <button class="primary" id="acceptSky">Listo</button>`)
  $('forecast').value=weather
  $('acceptSky').onclick=()=>{
    if(!$('day').value||!$('day').reportValidity())return
    fecha=$('day').value;weather=$('forecast').value
    showSky();$('modal').close()
  }
}
$('paSetup').onclick=()=>{
  popup('Voz y avisos',`<p>El juego prefiere una voz femenina en español de México entre las que ofrece tu navegador. Puedes usar grabaciones propias en esta sesión.</p>
  <label><input type="checkbox" style="display:inline;width:auto;accent-color:#fba934" id="banterSetup" ${audio.atmosphere?'checked':''}> Voces de vendedores, pasajeros y TV Andén</label>
  <p>Selecciona un archivo llamado <b>aviso.mp3</b> para el tono. Para sustituir la locución usa el nombre de la estación, por ejemplo <b>Bellas Artes.mp3</b>. También admite WAV. Los archivos se quedan en este dispositivo.</p>
  <input type="file" id="samples" accept="audio/*" multiple>
  <p id="sampleInfo" aria-live="polite"></p><button class="option" id="previewPA">Escuchar un ejemplo</button>
  <p><b>Bocina del vendedor</b> · Puedes elegir un audio tuyo. Suenan hasta ocho segundos al subir, empezando en el carro 1 en el origen. Se conserva solo en esta sesión.</p>
  <input type="file" id="vendorSample" accept="audio/*" aria-label="Audio para la bocina">
  <p id="vendorFile" aria-live="polite"></p>
  <div class="settings"><button class="option" id="vendorTest">Probar bocina</button><button class="option" id="vendorClear">Quitar audio</button></div>
  <button class="primary" id="savePA">Listo</button>`)
  $('banterSetup').onchange=()=>{audio.atmosphere=$('banterSetup').checked}
  $('samples').onchange=async e=>{
    try{
      const n=await audio.addSounds(e.target.files)
      text('sampleInfo',n+' de '+e.target.files.length+' audios leídos.')
    }catch{text('sampleInfo','No se pudo leer el audio. Prueba con MP3 o WAV.')}
  }
  const updateVendor=()=>{
    text('vendorFile',audio.clipName||'Pregón del vendedor')
    $('vendorClear').disabled=!audio.clip
    $('vendorTest').disabled=!audio.clip
  }
  updateVendor()
  $('vendorSample').onchange=async e=>{
    const file=e.target.files?.[0]
    if(!file)return
    text('vendorFile','Preparando bocina…')
    try{
      await audio.setVendor(file)
      updateVendor()
    }catch{updateVendor();text('vendorFile','No pude leer ese archivo. Prueba MP3 o WAV.')}
  }
  $('vendorClear').onclick=()=>{
    audio.stopSpeech();audio.clip=null;audio.clipName='';$('vendorSample').value='';updateVendor()
  }
  $('vendorTest').onclick=()=>{
    if(!audio.enabled){text('vendorFile','Activa el sonido en la portada para probarlo.');return}
    audio.start();audio.speaker(.68)
  }
  $('previewPA').onclick=()=>{
    if(!audio.enabled){text('sampleInfo','Activa el sonido en la portada para escuchar.');return}
    audio.start()
    audio.announce({current:{n:'Bellas Artes',links:['8']},last:false})
  }
  $('modal').addEventListener('close',()=>{audio.active=false;audio.volume()},{once:true})
  $('savePA').onclick=()=>$('modal').close()
}
$('cafe').onclick=()=>{
  try{audio.tip()}catch{}
  popup('¡Échame la mano!',`<p>Ahí lo que guste cooperar, marchante. Tu cafecito ayuda a seguir construyendo el simulador.</p>
    <form id="donar" action="https://www.paypal.com/cgi-bin/webscr" target="_blank" rel="noopener noreferrer" method="post">
      <input type="hidden" name="cmd" value="_donations">
      <input type="hidden" name="business" value="b.senzio@senzio-tek.com">
      <input type="hidden" name="currency_code" value="MXN">
      <input type="hidden" name="item_name" value="Apoyo voluntario a Metro Ciudad de México · Simulador independiente">
      <div class="coins">${[20,40,100,200].map(n=>'<button type="button" data-amount="'+n+'">$'+n+'</button>').join('')}</div>
      <label>Tu aportación en pesos mexicanos (MXN)<input name="amount" id="amount" type="number" min="1" step="1" required inputmode="numeric" placeholder="Otra cantidad en pesos"></label>
      <p>Destinatario en PayPal<br><b>b.senzio@senzio-tek.com</b></p>
      <p>El juego es gratis. La aportación es para el desarrollador independiente. Revisa el destinatario y el monto antes de confirmar en PayPal.</p>
      <button class="primary" type="submit">Continuar en PayPal ↗</button>
    </form>`)
  const buttons=[...$('donar').querySelectorAll('[data-amount]')]
  const paint=()=>buttons.forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.amount)===Number($('amount').value)))
  for(const b of buttons)b.onclick=()=>{$('amount').value=b.dataset.amount;paint()}
  $('amount').oninput=paint
}
const enabled=cameras.map(()=>true)
function hudToggle(){
  $('hud').hidden=!$('hud').hidden
  $('restore').hidden=!$('hud').hidden
}
$('restore').onclick=hudToggle
function zoom(d){if(world){world.orbit=clamp(world.orbit+d,4.6,27)}}
function selectCar(d){if(world&&sim)world.selectCar(world.car+d)}
$('prevCar').onclick=()=>selectCar(-1)
$('nextCar').onclick=()=>selectCar(1)
$('farther').onclick=()=>zoom(1.4)
$('closer').onclick=()=>zoom(-1.4)
$('world').onwheel=e=>{if(world?.mode===8){e.preventDefault();zoom(Math.sign(e.deltaY))}}
function views(){
  if(!sim||paused&&!$('modal').classList.contains('pause-menu'))return
  if(!paused)freeze()
  popup('Cámaras',`<p>Elige una vista o marca las que quieres alternar con C. Arrastra la escena para mirar alrededor.</p>
    <div class="cams">${cameras.map((label,i)=>'<div><button class="pickCam" data-cam="'+i+'" aria-pressed="'+(world.mode===i)+'"><img alt="" src="capturas/camara-'+i+'.webp"><span>'+label+'</span></button><input type="checkbox" aria-label="Incluir '+label+' en el ciclo" '+(enabled[i]?'checked':'')+'></div>').join('')}</div>
    <div class="settings"><label>Carro<select id="pickCar">${Array.from({length:carCount(sim.line.id)},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+'</option>').join('')}</select></label>
    <label>Seguimiento<select id="followCamera"><option value="fixed">Vista fija</option><option value="auto">Cabina y andén</option></select></label></div>
    <button class="option" id="clearHUD">Pantalla limpia · I</button>
    <button class="primary" id="applyView">Volver al tren</button>`,'camera-menu')
  $('pickCar').value=world.car
  $('pickCar').onchange=()=>world.selectCar(+$('pickCar').value)
  $('followCamera').value=world.follow?'auto':'fixed'
  $('followCamera').onchange=()=>{world.follow=$('followCamera').value==='auto'}
  $('dialogBody').querySelectorAll('.pickCam').forEach((el,i)=>{
    el.onclick=()=>{world.change(i);$('modal').close();resume()}
    const check=el.nextElementSibling
    check.onchange=()=>{
      if(!check.checked&&enabled.filter(Boolean).length===1)check.checked=true
      enabled[i]=check.checked
    }
  })
  $('clearHUD').onclick=()=>{if(!$('hud').hidden)hudToggle();$('modal').close()}
  $('applyView').onclick=()=>{$('modal').close();resume()}
}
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
  $('fromPic').innerHTML=pictogram(a,line)
  $('toPic').innerHTML=pictogram(b,line)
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
const query=new URLSearchParams(location.search)
line=red.find(l=>l.id===query.get('linea')?.toUpperCase())||line
const startAt=line.stations.findIndex(s=>s.n===query.get('estacion'))
choose(line,Math.max(0,startAt))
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
document.addEventListener('fullscreenchange',()=>{
  const subtitle=document.querySelector('.pause-menu #fullscreen small')
  if(subtitle)subtitle.textContent=document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa'
})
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
$('modal').addEventListener('close',()=>{if(!$('modal').open&&sim&&paused)resume()})
$('modal').addEventListener('cancel',e=>{if(sim?.phase==='end')e.preventDefault()})
function menu(){
  freeze()
  sim=null
  world?.clear()
  $('modal').close()
  $('game').hidden=true;$('home').hidden=false
  $('start').disabled=false
}
function tvReader(){
  if(!sim||sim.phase==='end')return
  if(!paused)freeze()
  let n=0
  popup('TV Andén',`<div class="air-panel">
    <div class="air-brand"><b>★ NOTICIAS</b><span id="airIndex"></span></div>
    <div class="air-story" aria-live="polite">
      <img id="airMovie" alt="" width="256" height="256">
      <div><h3 id="airHeadline"></h3><p id="airCopy"></p></div>
    </div>
    <div class="air-ribbon">L${sim.line.id} &nbsp; • &nbsp; ${sim.current.n} &nbsp; • &nbsp; ${clock(sim.clock,false)}</div>
    </div>
    <div class="album-nav"><button class="option" id="airBack">‹ Anterior</button><button class="option" id="airNext">Otra noticia ›</button></div>
    <button class="primary" id="airClose">Volver al tren</button>`)
  function display(){
    const [headline,copy,channel]=newsAt(sim,n)
    $('airMovie').src='assets/tv/'+temas[channel]+'.gif'
    text('airHeadline',headline);text('airCopy',copy)
    text('airIndex',n===0?'EN PANTALLA':(n+1)+' / '+stories.length)
    $('airBack').disabled=n===0;$('airNext').disabled=n===stories.length-1
  }
  $('airNext').onclick=()=>{n++;display()}
  $('airBack').onclick=()=>{n--;display()}
  $('airClose').onclick=()=>$('modal').close()
  display()
}
function pause(){
  if(!sim||paused)return
  freeze()
  const current=(line.id==='2'?'assets/l2/':'assets/red/'+line.id+'/')+String(sim.current.index).padStart(2,'0')+'.webp'
  const tile=(id,src,title,detail)=>`<button class="pause-tile" id="${id}">
    <img alt="" src="${src}"><span>${title}<small>${detail}</small></span></button>`
  popup('En pausa',`
    <div class="minor"><b>L${line.id}</b>${sim.route[0].n} → ${sim.route.at(-1).n}</div>
    <div class="pause-grid">
      ${tile('resume','capturas/camara-0.webp','Continuar','Seguir el viaje')}
      ${tile('inAlbum',current,'Historia',sim.current.n)}
      ${tile('airOpen','assets/pcc/press.webp','TV Andén','Ver noticias · B')}
      ${tile('help','assets/pcc/atlas.webp','Cómo jugar','Guía de manejo')}
      ${tile('follow','capturas/camara-8.webp','Cámaras','Elegir vista y carro')}
      ${tile('banter','capturas/agarres.jpg','Voces y TV',audio.atmosphere?'Activadas':'Desactivadas')}
      ${tile('sound','capturas/camara-5.webp','Sonido',audio.enabled?'Silenciar':'Activar sonido')}
      ${tile('quality','capturas/linea1-cuauhtemoc.jpg','Gráficos',high?'Calidad alta':'Calidad ligera')}
      ${tile('fullscreen','assets/pcc/sur.webp','Pantalla',document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa')}
      ${tile('quit','assets/portada-mexa.png','Terminar','Volver al menú')}
    </div>
    <p class="pause-summary">${fmt(sim.served)} pasajeros en destino · ${sim.points} puntos<br>${sim.formation.count} carros · ${sim.formation.length.toFixed(2)} m · ${sim.formation.seated} asientos · ${fmt(sim.capacity)} plazas</p>`,'pause-menu')
  $('resume').focus({preventScroll:true})
  $('airOpen').onclick=tvReader
  $('inAlbum').onclick=()=>album(line,sim.current.index)
  $('resume').onclick=()=>$('modal').close()
  $('help').onclick=help
  $('follow').onclick=views
  $('banter').onclick=()=>{audio.atmosphere=!audio.atmosphere;$('banter').querySelector('small').textContent=audio.atmosphere?'Activadas':'Desactivadas'}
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
  let idx=world.mode
  do{idx=(idx+1)%cameras.length}while(!enabled[idx])
  world.change(idx)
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
$('camera').onclick=views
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
    const act={KeyB:tvReader,KeyQ:confirm,KeyH:horn,KeyN:neutral,KeyE:door,KeyA:toggleAuto,KeyM:timetable,KeyC:camera,KeyV:views,KeyI:hudToggle,KeyJ:()=>selectCar(-1),KeyK:()=>selectCar(1),KeyT:changeRate,Escape:pause,KeyP:pause,Space:emergency}[e.code]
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
  world.offset=world.mode===8?drag[2]+(e.clientX-drag[0])*.012:clamp(drag[2]+(e.clientX-drag[0])*.003,-.95,.95)
  world.lift=clamp(drag[3]+(e.clientY-drag[1])*.003,-.5,world.mode===8?1.7:.51)
}
$('world').onlostpointercapture=()=>drag=null
$('world').ondblclick=()=>{world.offset=0;world.lift=0}
function hud(s){
  const rolling=s.phase==='run',d=s.distance
  text('where',rolling?'Siguiente estación':s.last?'Fin de recorrido':'En el andén')
  if($('stopName').textContent!==s.current.n||!$('hudPic').firstChild)$('hudPic').innerHTML=pictogram(s.current,s.line)
  text('stopName',s.current.n)
  text('watch',clock(s.clock));text('timing',rolling?'Llegada':'Horario')
  text('schedule',clock(s.scheduled))
  $('schedule').style.color=s.eta< -15&&rolling?'#ffae76':''
  text('score',fmt(s.points));text('passengers',fmt(s.load))
  text('loadLabel','A bordo · '+Math.round(s.load*100/s.capacity)+'%')
  $('passengers').title=fmt(s.load)+' de '+fmt(s.capacity)+' pasajeros · '+s.formation.seated+' asientos'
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
    ready:['Abrir puertas',s.last?'Terminal':s.waiting+' en espera','Pulsa E para abrir del lado '+(s.profile.track.island(s.current)?'izquierdo.':'derecho.'),0],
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
  $('glass').hidden=world.mode!==0||world.climate.tipo!=='lluvia'||world.track.area(s.x).tunnel||world.track.area(s.x).platform
  $('camTools').hidden=![4,5,6,8].includes(world.mode)
  $('prevCar').disabled=world.car===1;$('nextCar').disabled=world.car===carCount(s.line.id)
  text('carNum','Carro '+world.car)
  $('farther').hidden=$('closer').hidden=world.mode!==8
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
  audio.update(sim,world.mode,world.car)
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
    s.climate=clima(fecha,weather)
    $('hudPic').innerHTML=pictogram(s.current,s.line)
    $('hud').hidden=false;$('restore').hidden=true
    await Promise.all([preparePeople(high),prepareArt(s)])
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
