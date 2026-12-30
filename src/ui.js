import {red,levelNames,clock,km,pad,transfers} from './model.js'
import {pictogram} from './simbolos.js'
const glyphs={
  settings:'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h6m4 0h8M8 4h4v4H8zM13 10h4v4h-4zM9 16h4v4H9z',
  horn:'m3 10 6 0 8-5v14l-8-5H3zM6 14l1 6h3l-1-6m11-5q3 3 0 6',
  book:'M12 6Q6 2 2 5V20Q7 17 12 21Q17 17 22 20V5Q17 2 12 6V21',
  map:'m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
  audio:'M3 9v6h4l5 4V5L7 9z M16 8q4 4 0 8M19 5q7 7 0 14',
  mute:'M3 9v6h4l5 4V5L7 9zM16 9l6 6M16 15l6-6',
  full:'M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6',
  swap:'M7 21V3L3 7m4-4 4 4m6-4v18l4-4m-4 4-4-4',
  clock:'M12 2A10 10 0 1 0 12.01 2M12 6V12L16 14',
  lever:'M5 19a9 9 0 1 1 14 0zM12 15l4-6M5 12h1m6-8v2m6 6h1',
  users:'M9 4a3.5 3.5 0 1 0 .01 0M2 21v-2a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v2M16 4a3.5 3.5 0 0 1 0 7m2 3q4 1 4 6',
  arrow:'M3 12h18m-7-7 7 7-7 7',
  info:'M12 2a10 10 0 1 0 .01 0M12 11v6M12 7v.5',
  close:'M5 5l14 14m0-14L5 19',
  list:'M3 5h3m4 0h11M3 12h3m4 0h11M3 19h3m4 0h11',
  camera:'M2 8h4l3-4h6l3 4h4v12H2zM12 10a3.5 3.5 0 1 0 .01 0',
  pause:'M8 5v14m8-14v14',
  alert:'M12 2 1 21h22z M12 9v5m0 3v.25',
  play:'M6 4v16l14-8z'
}
export const icon=id=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(id==='pause'?4:1.8)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyphs[id]+'"/></svg>'
export const $=id=>document.getElementById(id)
export const drawIcons=(root=document)=>root.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i))
export const ink=line=>['3','4','5','12'].includes(line.id)?'#101314':'#fff'
export function setLine(line){
  document.documentElement.style.setProperty('--line',line.color)
  document.documentElement.style.setProperty('--ink',ink(line))
}
export function strip(sel,line,fn){
  const holder=$(sel)
  holder.innerHTML=red.map(l=>`<button class="line" style="--paint:${l.color};--ink:${ink(l)}" title="Línea ${l.id}" aria-label="Línea ${l.id}" data-line="${l.id}" aria-pressed="${l===line}">${l.id}</button>`).join('')
  holder.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>fn(red[i]))
}
export function popup(title,html,cls=''){
  $('modal').className=cls
  $('dialogBody').innerHTML=`<div class="row"><h2>${title}</h2><button class="square" id="dismiss" aria-label="Cerrar">${icon('close')}</button></div>${html}`
  $('dismiss').onclick=()=>$('modal').close()
  if(!$('modal').open)$('modal').showModal()
  $('modal').scrollTop=0
}
export function help(){
  popup('Cómo jugar',`
  <p>Tu objetivo es llevar a los pasajeros a su destino. En cada parada puedes ganar <strong>100 puntos</strong> por puntualidad, precisión de la parada y conducción suave.</p>
  <p><b>1. Atiende el andén.</b> Pulsa E para abrir y de nuevo tras el intercambio para cerrar. En modo Cabina espera la señal verde y confirma con Q.</p>
  <p><b>2. Conduce.</b> En modo Cabina, cada toque de W sube un punto y S baja uno. Usa P1 a P5 para tracción, N para rodar por inercia y B1 a B7 para frenar. También puedes arrastrar la palanca. El ajuste queda fijo hasta que lo cambies.</p>
  <p><b>3. Continúa hasta el destino.</b> Vigila la velocidad objetivo y frena antes de la marca. Detente a ±1.5 m. Si te pasas, corrige con Q cuando el tren se detenga. Tras una frenada de emergencia, espera a detenerte y pulsa N para rearmar. Cierra puertas en la última estación para terminar.</p><p><b>Otros modos.</b> En Asistida mantén W o S, suelta para rodar y detente a 3 m. Automática se ocupa de todo el ciclo.</p>
  <div class="keylist">${[['W / ↑','Tracción'],['S / ↓','Freno'],['E','Puertas'],['Espacio','Emergencia'],['N','Neutro / rearmar'],['Q','Confirmar salida'],['H','Bocina'],['C','Siguiente vista'],['V','Elegir cámaras'],['J / K','Cambiar carro'],['I','Mostrar u ocultar indicadores'],['A','Automático'],['T','Tiempo ×1 a ×8'],['Esc','Pausa'],['M','Itinerario'],['F','Pantalla completa']].map(([k,v])=>'<span><kbd>'+k+'</kbd>'+v+'</span>').join('')}</div>
  <p>En pantalla táctil usa los botones de conducción. Arrastra sobre la escena para mover la vista. Abre el menú de cámaras para elegir cuáles se alternan con C, ver otro carro o quitar los indicadores. Tercera persona permite girar y acercarte con la rueda. Entre estaciones la cámara fija sigue la vía hasta el siguiente andén.</p>
  <button class="primary" id="understood">Entendido</button>`)
  $('understood').onclick=()=>$('modal').close()
}
export function credits(){
  popup('Datos y créditos',`
    <p><strong>Metro CDMX · Versión 0.4.0</strong><br>Simulador independiente de entretenimiento. Las noticias de TV Andén son sátira. La operación del juego es ficticia y no representa el estado actual del servicio.</p>
    <p>La red utiliza <a href="https://datos.cdmx.gob.mx/dataset/lineas-y-estaciones-del-metro" target="_blank" rel="noopener">cartografía de la CDMX</a> y tiempos de llegada del <a href="https://datos.cdmx.gob.mx/dataset/gtfs" target="_blank" rel="noopener">GTFS de SEMOVI</a>. La <a href="https://datos.cdmx.gob.mx/dataset/afluencia-diaria-del-metro-cdmx" target="_blank" rel="noopener">afluencia diaria</a> se promedia por estación en días hábiles con accesos durante 2025.</p>
    <p>Las horas pico, transbordos, destinos, maniobras y señales se simulan. Los andenes, trenes y alrededores se construyen en 3D por procedimientos. Las figuras visibles representan una muestra de pasajeros.</p>
    <p>Pictogramas propios del juego. El emblema del Metro identifica la red representada. Proyecto independiente sin afiliación al STC. Andenes de las 12 líneas y cabina en Blender. El álbum enlaza las referencias visuales. Motor Three.js. Texturas PBR de Poly Haven. Pasajeros de Mint, adaptados en Blender. Tipografías Manrope, Barlow Condensed y JetBrains Mono. Portada ilustrativa generada con IA.</p>
    <a href="https://github.com/Bsenzio/metro-cdmx-simulador" target="_blank" rel="noopener">Código, fuentes y licencias ↗</a>`)
}
const short=s=>s.split('/')[0]
const xy=(x,z)=>[(x+16100)/68,(z+16000)/68]
export function mapDialog(line,choose){
  popup('Mapa de la red','<div id="mapLines" class="lineSet"></div><div class="mapGrid"><div id="plan"></div><div><h3 id="mapTitle"></h3><div class="mapList" id="mapList"></div></div></div><button class="primary" id="mapPick"></button>','map')
  let current=line,selected=0
  function render(l){
    current=l;selected=0
    strip('mapLines',l,render)
    const order=red.filter(ll=>ll!==l).concat([l])
    const pts=red.flatMap(ll=>ll.points.map(p=>xy(...p)))
    const xx=pts.map(p=>p[0]),yy=pts.map(p=>p[1])
    const x=Math.min(...xx),y=Math.min(...yy),w=Math.max(...xx)-x,h=Math.max(...yy)-y
    $('plan').innerHTML=`<svg aria-label="Trazado de las doce líneas" viewBox="${x-23} ${y-23} ${w+46} ${h+46}">${order.map(ll=>{
      const active=l===ll
      return `<g data-route="${ll.id}" opacity="${active?1:.58}">
      <polyline fill="none" stroke="${ll.color}" stroke-width="${active?7:4}" points="${ll.points.map(p=>xy(...p).join(',')).join(' ')}"/>
      ${ll.stations.map((st,i)=>{
        const [a,b]=xy(st.x,st.z)
        return `<circle cx="${a}" cy="${b}" r="${active?4.6:2.8}" fill="${active?'#fff':'#0d1419'}" stroke="${ll.color}" stroke-width="1.6"><title>${st.n} · L${ll.id}</title></circle>`
      }).join('')}</g>`
    }).join('')}<circle id="mark" r="9" fill="none" stroke="white" stroke-width="2.6"/></svg>`
    $('plan').querySelectorAll('g').forEach(g=>g.onclick=()=>render(red.find(r=>r.id===g.dataset.route)))
    $('mapTitle').textContent='Línea '+l.id+' · '+l.stations.length+' estaciones'
    $('mapList').style.setProperty('--line',l.color)
    $('mapList').innerHTML=l.stations.map(st=>`<button class="tripRow">${pictogram(st,l)}<span>${st.n}<small>${levelNames[st.h]}${transfers(st.n).length>1?' · '+transfers(st.n).map(t=>'L'+t).join(' '):''}</small></span><time>${km(st.s)}</time></button>`).join('')
    $('mapList').scrollTop=0
    const rows=$('mapList').querySelectorAll('button')
    function mark(i){
      selected=i
      rows.forEach((r,j)=>r.classList.toggle('now',i===j))
      const st=l.stations[i], [a,b]=xy(st.x,st.z)
      $('mark').setAttribute('cx',a);$('mark').setAttribute('cy',b)
      $('mapPick').textContent='Salir de '+short(st.n)+' · L'+l.id
    }
    rows.forEach((r,i)=>r.onclick=()=>mark(i));mark(0)
  }
  render(line)
  $('mapPick').onclick=()=>{choose(current,selected);$('modal').close()}
}
export function trip(s){
  popup('Itinerario',`<div class="minor"><b>L${s.line.id}</b>${km(s.route.at(-1).at)} · ${s.route.length} estaciones · Hora programada</div>
  <div class="mapList">${s.route.map((st,i)=>`<div class="tripRow ${i===s.i?'now':''}">${pictogram(st,s.line)}<span>${st.n}<small>${levelNames[st.h]}${st.links.length?' · Transbordo '+st.links.map(l=>'L'+l).join(' '):''}</small></span><time>${clock(s.start+st.due)}</time></div>`).join('')}</div><button class="primary" id="resume">Continuar</button>`)
  $('modal').querySelector('.now')?.scrollIntoView({block:'nearest'})
  $('resume').onclick=()=>$('modal').close()
}
