import {Turno,averias,nombre,rumbo,destino,mesas,terminal} from './despacho.js?v=412'
import {clock,red} from './model.js'
import {$,popup,icon} from './ui.js'

export function central(line,hour,audio,weather='sol',preferred='red'){
  const room=$('pcc')
  const seed=Math.floor(Math.random()*1e7)
  let shift=new Turno(line,seed,{hour,weather})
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
      <div class="central-cover" role="img" aria-label="Sala de Delicias"></div>
      <div class="pcc-lineas">${red.map(l=>ficha(l)).join('')}</div>
      <p><strong>Delicias · ${shift.trains.length} trenes en las 12 líneas</strong><br>Te toca el radio. Abre un aviso en rojo, pide apoyo y autoriza la salida cuando el tramo esté libre. Dos avisos vencidos cierran tu turno.</p>
      <label for="pccMode">Elige tu turno</label>
      <select id="pccMode">
        <option value="red">Toda la red · 12 reportes · 2 min 20 s</option>
        <option value="pico">Turno intenso · 24 reportes · 2 min 40 s</option>
        <option value="libre">Guardia continua · Sin límite de tiempo</option>
      </select>
      <p id="pccBrief"></p>
      <button class="primary" id="beginDuty">Tomar el turno ${icon('arrow')}</button>
      <p class="pcc-note">Simulación de juego. La flota es estimada. Los reportes, órdenes y tiempos están adaptados a la partida.</p>`,'pcc-preview')
    $('pccMode').value=preferred
    const briefs={red:'Llega un reporte de cada línea. Tienes 22 s para resolver cada uno.',pico:'Se juntan avisos. Elige la mesa de apoyo correcta y despacha en 19 s.',libre:'Releva a la central todo el tiempo que quieras. Cierra la guardia desde la pausa.'}
    $('pccMode').onchange=()=>$('pccBrief').textContent=briefs[$('pccMode').value]
    $('pccMode').onchange()
    $('beginDuty').onclick=()=>{
      shift=new Turno(line,seed,{hour,weather,mode:$('pccMode').value})
      current=shift.trains[0]
      $('modal').close();$('home').hidden=true;room.hidden=false
      paused=false;build()
      timer=setInterval(tick,1000)
      document.addEventListener('visibilitychange',onVisibility)
      window.addEventListener('keydown',onKey)
      voice('Delicias a todas las líneas. Recibimos el turno. Comenzamos por la línea '+line.id)
    }
  }
  function ficha(l){
    const ink=['3','4','5','7','12'].includes(l.id)?'#041e34':'#fff'
    return `<b class="pcc-badge" style="background:${l.color};color:${ink}">${l.id}</b>`
  }

  function onKey(e){
    if(e.code==='Escape'&&!e.repeat&&!$('modal').open&&!shift.end)pause()
  }
  function onVisibility(){if(document.hidden&&!paused&&!shift.end)pause()}
  function pause(){
    paused=!paused;updateSala()
    if(paused)audio.stopSpeech()
    $('pccPause').textContent=paused?'Continuar':'Pausa'
    $('pccMenu').hidden=!paused
    if($('dutyFinish'))$('dutyFinish').hidden=!paused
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
      ${shift.mode==='libre'?'<button id="dutyFinish" hidden>Cerrar guardia y ver resultados</button>':''}
      <div id="pccWork"><div class="pcc-map"><div class="pcc-photo">
      <video id="salaVideo" src="assets/pcc/sala.mp4" muted playsinline loop preload="none" poster="assets/pcc/control.webp" aria-label="Operadores frente a las pantallas de regulación"></video>
      <span>✦ Sala de operaciones</span><button id="verSala"></button></div>
      <div class="redHead"><strong>Red completa</strong><small id="pccRed"></small></div>
      <div id="pccRoutes">${red.map(l=>`<button class="pcc-route" id="route-${l.id}" style="--route:${l.color}">
        ${ficha(l)}<span></span><i></i></button>`).join('')}</div>
      <div id="pccTracks"></div>
      <div id="pccKey"><span>● En marcha</span><span>Ⅱ Retenido</span><span>! Aviso</span><span>➜ Prioridad</span></div>
      </div>
      <div class="pcc-desk">
        <div id="pccAlarms" aria-live="polite"></div>
        <div class="selectorUnidad"><label for="pccFleet">Unidad</label><select id="pccFleet" aria-label="Contactar tren"></select></div>
        <div id="pccUnit"></div>
        <div id="pccOrders">
          <div id="pccMesas" hidden><label for="mesa">Mesa de apoyo</label>
            <select id="mesa"><option value="">Elegir mesa</option>${mesas.map(m=>`<option>${m}</option>`).join('')}</select>
          </div>
          <button id="assistDuty"></button><button id="releaseDuty">Autorizar salida</button>
          <button id="holdDuty">Retener</button>
          <button id="blockDuty" hidden></button>
          <div id="pccDestino"><label for="pccGoal">Darle prioridad hasta</label><select id="pccGoal"></select><button id="sendDuty">Enviar y retener ahí</button></div>
        </div>
        <div id="pccRadio"></div>
        <div class="pcc-foot"><button id="abrirBitacora">Bitácora</button><button id="pccHelp">Cómo dar órdenes</button></div>
      </div></div></div>`
    $('verSala').onclick=()=>{animate=!animate;updateSala()}
    updateSala()
    $('pccQuit').onclick=leave;$('pccPause').onclick=pause
    $('dutyResume').onclick=pause;$('dutyExit').onclick=leave
    $('dutyHelp').onclick=()=>$('pccHelp').onclick()
    $('dutyMap').onclick=()=>{animate=!animate;updateSala()}
    if(shift.mode==='libre')$('dutyFinish').onclick=()=>{shift.end='completo';finish()}
    for(const {line:l,list} of shift.groups){
      $('route-'+l.id).onclick=()=>select(list.find(t=>t.fault)||list.find(t=>t.hold)||list.find(t=>t.goal!=null)||list[0])
    }
    $('pccFleet').onchange=()=>select(shift.byLine.get(current.line.id).list[+$('pccFleet').value])
    $('mesa').onchange=()=>render()
    $('blockDuty').onclick=()=>{const next=shift.blocker(current);if(next)select(next)}
    for(const [key,cmd] of Object.entries({assistDuty:'assist',releaseDuty:'go',holdDuty:'stop',sendDuty:'send'})){
      $(key).onclick=()=>{
        if(paused)return
        const done=shift.action(current,cmd,cmd==='assist'?$('mesa').value:+$('pccGoal').value)
        if(done||cmd==='assist')voice(shift.logs[0].replace(current.id,'Unidad '+current.id.replace('-',' ')))
        render()
      }
    }
    $('abrirBitacora').onclick=bitacora
    $('pccHelp').onclick=()=>{
      if(!paused)pause()
      popup('Órdenes por radio','<p>Las 12 líneas avanzan a la vez. Selecciona una línea y toca un tren en el diagrama o elígelo en la lista. La fila superior va hacia la derecha y la inferior regresa.</p><p><b>En rojo hay un reporte.</b> Toca el aviso, pide la intervención y espera la confirmación. En turno intenso elige la mesa que atiende esa falla. Consulta la bitácora para localizar trenes con órdenes pendientes. Una mesa equivocada cuesta 12 puntos y dos segundos.</p><p><b>Autoriza la salida</b> cuando se libere el tramo. Si hay un tren retenido adelante, usa el botón para localizarlo. El amarillo indica retención. El azul indica prioridad.</p><p>Elige una estación a favor de la marcha y pulsa <b>Enviar y retener ahí</b>. Al llegar, la unidad espera hasta que la liberes. Con lluvia, los tramos al aire libre toman más tiempo.</p><p>Dos avisos vencidos cierran el turno. Cierra esta ventana y pulsa Continuar para reanudar.</p>')
    }
    render();room.scrollTop=0
  }
  function select(t){if(!paused){current=t;render()}}
  function bitacora(){
    if(paused||shift.end)return
    pause()
    const held=shift.trains.filter(t=>t.hold||t.goal!=null)
    const watch=[...shift.alerts,...held.filter(t=>!t.fault)]
    popup('Bitácora de turno',`
      <p class="estadoTurno">Reloj en pausa · ${clock(shift.clock,false)} · ${shift.boarded.toLocaleString('es-MX')} abordajes</p>
      <div class="lineasTurno">${red.map(l=>{
        const g=shift.byLine.get(l.id)
        const issues=g.list.filter(t=>t.fault).length
        return `<div>${ficha(l)}<span>${g.list.length} trenes<br><small>${g.fixed} resuelto${g.fixed===1?'':'s'} · ${g.late} vencido${g.late===1?'':'s'}${issues?' · '+issues+' en curso':''}</small></span></div>`
      }).join('')}</div>
      <h3>Unidades bajo tu mando</h3><div id="pccWatch">${watch.length?watch.map((u,i)=>{
        const state=u.fault?averias[u.fault.kind][0]:u.hold?'En espera':'Prioridad hasta '+u.line.stations[u.goal].n
        return `<button data-unit="${i}">${ficha(u.line)}<span>${u.id} · ${nombre(u)}<small>${state}</small></span> ↗</button>`
      }).join(''):'<p>No hay avisos, retenciones ni órdenes pendientes.</p>'}</div>
      <h3>Radio de Delicias</h3>
      <ol id="registroRadio">${shift.journal.map(r=>`<li><time>${clock(r.time)}</time><span>${r.message}</span></li>`).join('')}</ol>
      <button id="volverRed" class="primary">Volver al tablero</button>`,'pcc-journal')
    const modal=$('modal')
    modal.addEventListener('close',()=>{
      if(active&&!shift.end&&paused&&!document.hidden)pause()
    },{once:true})
    $('volverRed').onclick=()=>modal.close()
    for(const b of $('pccWatch').querySelectorAll('button')){
      b.onclick=()=>{current=watch[+b.dataset.unit];modal.close();render();$('pccUnit').scrollIntoView({block:'nearest'})}
    }
  }

  function track(g){
    const l=g.line,stops=l.stations,n=stops.length-1
    const element=$('pccTracks')
    if(element.dataset.line===l.id)return
    element.dataset.line=l.id
    element.innerHTML=`<div class="pcc-lane" style="--route:${l.color}"><div>${ficha(l)}<span>${stops[0].n}</span><span>${stops[n].n}</span></div>
      <div class="pcc-track">${stops.map((st,i)=>`<i title="${st.n}" style="left:${100*i/n}%"></i>`).join('')}${g.list.map(u=>`<button id="unit-${u.id}"></button>`).join('')}</div></div>`
    $('pccFleet').innerHTML=g.list.map((u,i)=>'<option value="'+i+'"></option>').join('')
    for(const u of g.list)$('unit-'+u.id).onclick=()=>select(u)
  }
  function showNetwork(){
    const s=shift,selected=s.byLine.get(current.line.id)
    $('pccRed').textContent=s.trains.length+' trenes · '+s.visited.size+'/12 con reporte'
    for(const {line:l,list} of s.groups){
      const b=$('route-'+l.id),count=list.filter(u=>u.fault).length,holds=list.filter(u=>u.hold&&!u.fault).length
      const state=count?count+' aviso'+(count>1?'s':''):holds?holds+' en espera':list.length+' trenes'
      b.classList.toggle('conAviso',count>0)
      b.classList.toggle('reten',!count&&holds>0)
      b.setAttribute('aria-pressed',String(l===current.line))
      b.setAttribute('aria-label','Línea '+l.id+', '+state)
      if(b.children[1].textContent!==state)b.children[1].textContent=state
      b.lastElementChild.textContent=count?'!':holds?'Ⅱ':''
    }
    track(selected)
    for(const [i,u] of selected.list.entries()){
      const b=$('unit-'+u.id),dir=rumbo(u)>0
      b.style.left=100*destino(u)/(u.line.stations.length-1)+'%'
      b.className='unit '+(dir?'outbound':'inbound')+(u.fault?' red':u.hold?' yellow':u.priority?' blue':'')
      b.setAttribute('aria-pressed',String(u===current))
      b.title=u.agent+' · '+u.id+' · '+nombre(u)+' → '+nombre(u,1)
      b.setAttribute('aria-label',b.title)
      const label=(u.fault?'⚠ ':u.hold?'Ⅱ ':u.priority?'➜ ':'')+u.id+' · '+nombre(u)+' → '+nombre(u,1)
      const option=$('pccFleet').options[i]
      if(option.text!==label)option.text=label
      b.textContent=u.id.slice(-2)
    }
    $('pccFleet').value=selected.list.indexOf(current)
  }
  function render(){
    const s=shift,t=current,f=t.fault,left=s.duration-s.time
    $('pccStats').innerHTML=`<span>${s.weather==='lluvia'?'Lluvia':s.weather==='sol'?(s.clock%86400<21600||s.clock%86400>=68400?'Despejado':'Sol'):'Nublado'} <b>${clock(s.clock,false)}</b></span><span>${s.mode==='libre'?'Turno':'Restan'} <b>${s.mode==='libre'?clock(s.time):clock(left).slice(3)}</b></span><span>Atendidos <b>${s.fixed}</b></span><span>Vencidos <b>${s.late}/2</b></span><span>Puntos <b>${s.score}</b></span>`
    showNetwork()

    const alarms=$('pccAlarms'),alerts=s.alerts
    const ids=alerts.map(u=>u.id).join(',')
    if(ids!==alarms.dataset.ids){
      alarms.dataset.ids=ids
      alarms.innerHTML=ids?alerts.map(u=>`<button id="alert-${u.id}">${ficha(u.line)}<span></span><b></b></button>`).join(''):'<span>● &nbsp;Sin avisos pendientes</span>'
      for(const u of alerts)$('alert-'+u.id).onclick=()=>select(u)
    }
    for(const u of alerts){
      const alert=$('alert-'+u.id),fault=u.fault,ready=fault.ready&&s.time>=fault.ready
      const label=(ready?'Autorizar':fault.ready?'En revisión':averias[fault.kind][0])+' · '+u.id+' · '+nombre(u)
      if(alert.children[1].textContent!==label)alert.children[1].textContent=label
      alert.lastElementChild.textContent=fault.expiry-s.time+' s'
      alert.classList.toggle('ready',!!ready)
      alert.setAttribute('aria-pressed',String(t===u))
    }
    const ready=f&&f.ready&&s.time>=f.ready,block=s.blocker(t),a=f&&averias[f.kind]
    const reason=f&&!ready?(f.retry>s.time?'Pide apoyo a '+a[4]+' · Vuelve a llamar en '+(f.retry-s.time)+' s':a[0]):block?'Tramo ocupado por '+block.id+'. '+(block.hold?'Comprueba su retención.':'Espera su avance.'):f?a[2]:t.hold?'Tren retenido. Autoriza su salida.':t.goal!=null?'Con prioridad hasta '+t.line.stations[t.goal].n:'Marcha automática'
    $('pccUnit').innerHTML=`<small>UNIDAD ${t.id} · ${t.agent.toUpperCase()} · ${t.count} CARROS${t.delay>=60?' · +'+Math.floor(t.delay/60)+' MIN':''}</small><h3>${nombre(t)}</h3><div>→ ${nombre(t,1)}${nombre(t,1)===terminal(t)?' · Terminal':' · Hacia '+terminal(t)}</div>
      <div class="carga"><meter min="0" max="${t.capacity}" value="${t.load}" aria-label="Ocupación"></meter> ${t.load} / ${t.capacity} pasajeros</div><p>${reason}</p>`
    $('pccMesas').hidden=!s.expert||!f||!!f.ready
    if($('mesa').dataset.id!==t.id||!f){
      $('mesa').dataset.id=t.id;$('mesa').value=''
    }
    $('assistDuty').hidden=!f
    if(f){
      $('assistDuty').disabled=!!f.ready||f.retry>s.time||(s.expert&&!$('mesa').value)
      $('assistDuty').textContent=ready?'Intervención completada':f.ready?'En revisión · '+(f.ready-s.time)+' s':a[1]
    }
    $('blockDuty').hidden=!block||!block.hold
    if(block)$('blockDuty').textContent='Localizar unidad '+block.id+' →'
    $('releaseDuty').disabled=!!block||(f?!ready:!t.hold&&t.goal==null)
    $('holdDuty').disabled=t.hold
    $('holdDuty').hidden=!!f
    $('pccDestino').hidden=!!f

    const selector=$('pccGoal'),stamp=t.id+'/'+t.pos
    if(selector.dataset.pos!==stamp){
      const previous=selector.dataset.pos?.startsWith(t.id+'/')?selector.value:''
      selector.dataset.pos=stamp
      const targets=t.line.stations.map((st,i)=>[st.n,i]).filter(([,i])=>(i-destino(t))*rumbo(t)>0)
      if(rumbo(t)<0)targets.reverse()
      selector.innerHTML=targets.map(([n,i])=>`<option value="${i}">${n}</option>`).join('')
      if(previous&&targets.some(([,i])=>i===+previous))selector.value=previous
    }
    $('sendDuty').disabled=!!block
    $('pccRadio').innerHTML='<small>ÚLTIMOS MENSAJES</small>'+(s.logs.length?s.logs.slice(0,2).map(x=>'<p>'+x+'</p>').join(''):'<p>Radio lista. Elige una unidad en el tablero.</p>')
  }
  function tick(){
    if(!active||paused||shift.end)return
    const issue=shift.step()
    if(issue){
      if(!current.fault&&!current.hold&&current.goal==null&&!['pccFleet','pccGoal','mesa'].includes(document.activeElement?.id))current=issue
      voice('Línea '+issue.line.id+'. '+issue.agent+' reporta '+averias[issue.fault.kind][0]+' en '+nombre(issue))
    }
    render()
    if(shift.end)finish()
  }
  function finish(){
    clearInterval(timer);$('salaVideo').pause()
    const fail=shift.end==='interrumpido'
    const speech=fail?'Tenemos dos avisos vencidos. Ya mandamos apoyo. Al compañero que reportó un tren varado en la fila de los tamales, le pedimos que vuelva a su puesto.':(shift.fixed===1?'Se atendió un aviso.':'Se atendieron '+shift.fixed+' avisos.')+' Las líneas siguen en servicio. Ahora sí, que pase el señor de los tamales, que ya se nos hizo tarde.'
    room.innerHTML=`<div class="pcc-final"><div class="tv-frame"><img src="assets/pcc/press.webp" alt="Personaje ficticio ante los micrófonos"><span>TV ANDÉN ✦ EN VIVO</span><strong>Lic. Beto Barragán · Vocero del juego</strong></div>
      <h2>${fail?'Servicio interrumpido':'¡Turno completo!'}</h2><b>${shift.score} puntos · ${shift.fixed} atendido${shift.fixed===1?'':'s'} · ${shift.late} vencido${shift.late===1?'':'s'}</b>
      <p>${shift.trains.length} trenes · ${shift.boarded.toLocaleString('es-MX')} abordajes · ${shift.visited.size} líneas con reportes</p>
      <div class="pcc-lineas">${red.map(l=>ficha(l)).join('')}</div>
      <p>«${speech}»</p><button id="pccRetry">Otro turno</button><button id="pccExit">Volver al menú</button></div>`
    room.scrollTop=0
    $('pccRetry').onclick=()=>{leave();central(line,hour,audio,weather,shift.mode)}
    $('pccExit').onclick=leave
    voice('Estas son las noticias. Conferencia de Beto Barragán. '+speech)
  }
  preview()
}
