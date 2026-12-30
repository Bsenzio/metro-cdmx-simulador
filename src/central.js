import {Turno,averias,nombre,rumbo,destino} from './despacho.js'
import {clock} from './model.js'
import {$,popup,icon} from './ui.js'

export function central(line,hour,audio){
  const room=$('pcc')
  const shift=new Turno(line,Math.floor(Math.random()*1e7))
  let current=shift.trains[0],paused=true,timer,active=true
  let animate=!window.matchMedia('(prefers-reduced-motion: reduce)').matches
  function updateSala(){
    const video=$('salaVideo')
    if(!video)return
    video.hidden=!animate
    $('verSala').textContent=animate?'Ver ilustración':'Ver animación'
    $('dutyMap').querySelector('small').textContent=$('verSala').textContent
    if(!animate||paused||!active)video.pause()
    else video.play().catch(()=>{if(!paused&&active&&animate){animate=false;updateSala()}})
  }
  const voice=(message)=>{
    if(!audio.enabled||!audio.atmosphere||!window.speechSynthesis)return
    audio.stopSpeech()
    const msg=new SpeechSynthesisUtterance(message)
    const voices=speechSynthesis.getVoices().filter(v=>/^es/i.test(v.lang))
    const v=voices.find(v=>/Raúl|Pablo|Jorge|Diego|Carlos|Alvaro|Rafael/i.test(v.name))||voices.find(v=>/MX/.test(v.lang))
    if(v)msg.voice=v
    msg.lang=v?.lang||'es-MX';msg.volume=.74
    msg.onend=msg.onerror=()=>audio.talking=false
    audio.talking=true;speechSynthesis.speak(msg)
  }
  function leave(){
    active=false;updateSala();clearInterval(timer);audio.stopSpeech()
    document.removeEventListener('visibilitychange',onVisibility)
    window.removeEventListener('keydown',onKey)
    room.hidden=true;room.replaceChildren()
    $('home').hidden=false;$('dispatch').focus()
  }
  function preview(){
    popup('Control Central',`
      <div class="central-cover" role="img" aria-label="Recreación artística del Puesto Central de Control de Delicias"></div>
      <p><strong>Delicias · Sala de regulación</strong><br>Coordina 12 trenes en las líneas ${shift.lines.map(l=>l.id).join(', ')}. El tablero se inspira en la antigua central afectada por el incendio de 2021.</p>
      <p>Elige un tren en rojo, solicita la intervención y <b>autoriza su salida</b> en cuanto quede listo. Tienes 22 segundos por aviso. Dos avisos vencidos cierran tu turno.</p>
      <button class="primary" id="beginDuty">Tomar el turno · 1 min 52 s ${icon('arrow')}</button>
      <p class="pcc-note">Simulación libre. Tiempos, personal, incidencias y órdenes ficticias.</p>`)
    $('beginDuty').onclick=()=>{
      $('modal').close();$('home').hidden=true;room.hidden=false
      paused=false;build()
      timer=setInterval(tick,1000)
      document.addEventListener('visibilitychange',onVisibility)
      window.addEventListener('keydown',onKey)
      voice('Buenas, control. Recibimos el turno de la línea '+line.id)
    }
  }
  function onKey(e){
    if(e.code==='Escape'&&!$('modal').open&&!shift.end)pause()
  }
  function onVisibility(){if(document.hidden&&!paused&&!shift.end)pause()}
  function pause(){
    paused=!paused;updateSala()
    if(paused)audio.stopSpeech()
    $('pccPause').textContent=paused?'Continuar':'Pausa'
    $('pccMenu').hidden=!paused
    $('pccWork').inert=paused
    $('pccWork').classList.toggle('asleep',paused)
  }
  function build(){
    room.innerHTML=`<div class="central-inner">
      <div class="pcc-head"><img src="assets/metro.svg" alt="" width="40" height="40"><div><small>DELICIAS · TURNO DE REGULACIÓN</small><h2>Control Central</h2></div>
      <div class="pcc-head-keys"><button id="pccPause">Pausa</button><button id="pccQuit">Menú</button></div></div>
      <div id="pccStats"></div>
      <div class="pause-grid" id="pccMenu" hidden>
        <button class="pause-tile" id="dutyResume"><img alt="" src="assets/pcc/control.webp"><span>Continuar<small>Reanudar turno</small></span></button>
        <button class="pause-tile" id="dutyHelp"><img alt="" src="capturas/camara-7.webp"><span>Órdenes<small>Cómo dar instrucciones</small></span></button>
        <button class="pause-tile" id="dutyMap"><img alt="" src="capturas/operadores.jpg"><span>Sala<small>Ver ilustración</small></span></button>
        <button class="pause-tile" id="dutyExit"><img alt="" src="assets/portada-mexa.png"><span>Terminar<small>Volver al menú</small></span></button>
      </div>
      <div id="pccWork"><div class="pcc-map"><div class="pcc-photo">
      <video id="salaVideo" src="assets/pcc/sala.mp4" muted playsinline loop preload="none" poster="assets/pcc/control.webp" aria-label="Operadores frente a las pantallas de regulación"></video>
      <span>✦ Sala de operaciones</span><button id="verSala"></button></div>
      <div id="pccTracks">${shift.lines.map(l=>`<div class="pcc-lane" style="--route:${l.color}"><div><b>L${l.id}</b><span>${l.stations[0].n}</span><span>${l.stations.at(-1).n}</span></div><div class="pcc-track">${l.stations.map((s,i)=>`<i title="${s.n}" style="left:${100*i/(l.stations.length-1)}%"></i>`).join('')}${shift.trains.filter(t=>t.line===l).map(t=>`<button id="unit-${t.id}"></button>`).join('')}</div></div>`).join('')}</div></div>
      <div class="pcc-desk">
        <div id="pccAlarms" aria-live="polite"></div>
        <select id="pccFleet" aria-label="Contactar tren"></select>
        <div id="pccUnit"></div>
        <div id="pccOrders">
          <button id="assistDuty"></button><button id="releaseDuty">Autorizar salida</button>
          <button id="holdDuty">Retener</button>
          <div><label for="pccGoal">Darle prioridad hasta</label><select id="pccGoal"></select><button id="sendDuty">Enviar y retener ahí</button></div>
        </div>
        <div id="pccRadio"></div>
        <button id="pccHelp">Cómo dar órdenes</button>
      </div></div></div>`
    $('verSala').onclick=()=>{animate=!animate;updateSala()}
    updateSala()
    $('pccQuit').onclick=leave;$('pccPause').onclick=pause
    $('dutyResume').onclick=pause;$('dutyExit').onclick=leave
    $('dutyHelp').onclick=()=>$('pccHelp').onclick()
    $('dutyMap').onclick=()=>{animate=!animate;updateSala()}
    for(const t of shift.trains)$('unit-'+t.id).onclick=()=>select(t)
    $('pccFleet').innerHTML=shift.trains.map((u,i)=>'<option value="'+i+'"></option>').join('')
    $('pccFleet').onchange=()=>select(shift.trains[+$('pccFleet').value])
    for(const [key,cmd] of Object.entries({assistDuty:'assist',releaseDuty:'go',holdDuty:'stop',sendDuty:'send'})){
      $(key).onclick=()=>{
        if(!paused&&shift.action(current,cmd,+$('pccGoal').value)){
          voice(shift.logs[0].replace(current.id,'Unidad '+current.id.replace('-',' ')))
          render()
        }
      }
    }
    $('pccHelp').onclick=()=>{
      if(!paused)pause()
      popup('Órdenes por radio','<p>Toca una ficha o un aviso para comunicarte con ese tren. El color verde indica marcha automática y el amarillo, una retención. El rojo requiere tu intervención.</p><p><b>Atiende la alerta</b> y espera cuatro segundos. Autoriza la salida con el siguiente tramo libre. Si hay un bloqueo, selecciona el tren que va adelante y libera su retención.</p><p>Para acercar un tren de apoyo, elige una estación a favor de su marcha y pulsa <b>Enviar y retener ahí</b>. Se detiene en el destino hasta que le autorices la salida.</p><p>Las unidades avanzan solas. Dos avisos sin atender terminan tu turno. Cierra y pulsa Continuar para volver.</p>')
    }
    render();room.scrollTop=0
  }
  function select(t){current=t;render()}
  function render(){
    const s=shift,t=current,f=t.fault,left=s.duration-s.time
    $('pccStats').innerHTML=`<span>Reloj <b>${clock(hour+s.time*20,false)}</b></span><span>Restan <b>${clock(left).slice(3)}</b></span><span>Atendidos <b>${s.fixed}</b></span><span>Vencidos <b>${s.late}/2</b></span><span>Puntos <b>${s.score}</b></span>`
    for(const u of s.trains){
      const b=$('unit-'+u.id)
      b.style.left=(100*destino(u)/(u.line.stations.length-1))+'%'
      b.className='unit '+(rumbo(u)>0?'outbound':'inbound')+(u.fault?' red':u.hold?' yellow':'')
      b.setAttribute('aria-pressed',u===t?'true':'false')
      b.title=u.agent+' · '+nombre(u)+' → '+nombre(u,1)
      const option=$('pccFleet').options[s.trains.indexOf(u)]
      const label=(u.fault?'⚠ ':u.hold?'Ⅱ ':'')+u.id+' · '+nombre(u)+' → '+nombre(u,1)
      if(option.text!==label)option.text=label
      b.textContent=(rumbo(u)>0?'':'‹ ')+u.id+(rumbo(u)>0?' ›':'')
    }
    $('pccFleet').value=s.trains.indexOf(t)
    const alarms=$('pccAlarms')
    const ids=s.alerts.map(u=>u.id).join(',')
    if(ids!==alarms.dataset.ids){
      alarms.dataset.ids=ids
      alarms.innerHTML=ids?s.alerts.map(u=>`<button id="alert-${u.id}">⚠ ${u.id} · ${nombre(u)} <b></b></button>`).join(''):'<span>● &nbsp;Sin avisos pendientes</span>'
      for(const u of s.alerts)$('alert-'+u.id).onclick=()=>select(u)
    }
    for(const u of s.alerts)$('alert-'+u.id).lastElementChild.textContent=u.fault.expiry-s.time+' s'
    const ready=f&&f.ready&&s.time>=f.ready,blocked=s.blocked(t)
    const reason=blocked?'Tramo ocupado. Espera a que avance el tren de adelante.':f?ready?averias[f.kind][2]:averias[f.kind][0]:t.hold?'Tren retenido. Autoriza su salida.':t.goal!=null?'Con prioridad hasta '+t.line.stations[t.goal].n:'En marcha automática'
    $('pccUnit').innerHTML=`<small>UNIDAD ${t.id} · ${t.agent.toUpperCase()}</small><h3>${nombre(t)}</h3><div>→ ${nombre(t,1)}</div><p>${reason}</p>`
    $('assistDuty').hidden=!f
    if(f){
      $('assistDuty').disabled=!!f.ready
      $('assistDuty').textContent=ready?'Intervención completada':f.ready?'En revisión · '+(f.ready-s.time)+' s':averias[f.kind][1]
    }
    $('releaseDuty').disabled=blocked||(f?!ready:!t.hold&&t.goal==null)
    $('holdDuty').disabled=t.hold
    $('holdDuty').hidden=!!f
    $('sendDuty').parentElement.hidden=!!f
    const selector=$('pccGoal'),stamp=t.id+'/'+t.pos
    if(selector.dataset.pos!==stamp){
      const previous=selector.dataset.pos?.startsWith(t.id+'/')?selector.value:''
      selector.dataset.pos=stamp
      const targets=t.line.stations.map((st,i)=>[st.n,i]).filter(([,i])=>(i-destino(t))*rumbo(t)>0)
      if(rumbo(t)<0)targets.reverse()
      selector.innerHTML=targets.map(([n,i])=>`<option value="${i}">${n}</option>`).join('')
      if(previous&&targets.some(([,i])=>i===+previous))selector.value=previous
    }
    $('sendDuty').disabled=blocked
    $('pccRadio').innerHTML='<small>ÚLTIMOS MENSAJES</small>'+(s.logs.length?s.logs.slice(0,2).map(x=>'<p>'+x+'</p>').join(''):'<p>Radio lista. Elige una unidad en el tablero.</p>')
  }
  function tick(){
    if(!active||paused)return
    const issue=shift.step()
    if(issue){
      if(!current.fault)current=issue
      voice(issue.agent+' reporta '+averias[issue.fault.kind][0]+' en '+nombre(issue))
    }
    render()
    if(!shift.end)return
    clearInterval(timer);$('salaVideo').pause()
    const fail=shift.end==='interrumpido'
    const speech=fail?'Tenemos dos avisos vencidos. Ya mandamos apoyo. Al compañero que reportó un tren varado en la fila de los tamales, le pedimos que vuelva a su puesto.':'Se atendieron '+shift.fixed+' avisos. Las líneas siguen en servicio. Ahora sí, que pase el señor de los tamales, que ya se nos hizo tarde.'
    room.innerHTML=`<div class="pcc-final"><div class="tv-frame"><img src="assets/pcc/press.webp" alt="Personaje ficticio ante los micrófonos"><span>TV ANDÉN ✦ EN VIVO</span><strong>Lic. Beto Barragán · Vocero del juego</strong></div>
      <h2>${fail?'Servicio interrumpido':'¡Turno completo!'}</h2><b>${shift.score} puntos · ${shift.fixed} atendidos · ${shift.late} vencidos</b>
      <p>«${speech}»</p><button id="pccRetry">Otro turno</button><button id="pccExit">Volver al menú</button></div>`
    room.scrollTop=0
    $('pccRetry').onclick=()=>{leave();central(line,hour,audio)}
    $('pccExit').onclick=leave
    voice('Estas son las noticias. Conferencia de Beto Barragán. '+speech)
  }
  preview()
}
