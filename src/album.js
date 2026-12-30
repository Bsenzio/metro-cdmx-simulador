import {$,popup} from './ui.js'
import {red,levelNames} from './model.js'
import {pictogram} from './simbolos.js'
import {visuales} from '../datos/visuales.js'
import {reseñas,inauguracion} from '../datos/historia.js'

export function album(line,index){
  popup('Historias del Metro',`<div class="album-picker">
    <select id="albumLine" aria-label="Línea">${red.map(l=>'<option value="'+l.id+'">Línea '+l.id+'</option>').join('')}</select>
    <select id="albumStop" aria-label="Estación"></select></div>
    <div id="albumCard" aria-live="polite"></div>
    <div class="album-nav"><button id="albumPrev" class="option">‹ Anterior</button><button class="option" id="albumNext">Siguiente ›</button></div>`,'history')
  const select=$('albumLine'),stop=$('albumStop')
  function paint(){
    const st=line.stations[index],name=st.n
    const view=visuales[line.id]?.[index]
    const link=(href,title)=>'<a href="'+href+'" target="_blank" rel="noopener noreferrer">'+title+' ↗</a>'
    const refs=view?'<p><b>En el andén</b> · '+view.nota+'.</p>'+
      link((location.hostname==='metro-cdmx.example'?'https://bsenzio-savinob.com/assets/games/metrosimcdmx/jugar/':'')+'atlas.html#'+line.id,'Atlas de andenes')+link(view.foto,'Foto · '+view.vista)+link(view.video,line.id==='8'?'Video en esta parada':'Recorrido de la línea')+
      (view.local?link(view.local,'Video local'):''):''
    const [note,url]=reseñas[name]
    const history=red.filter(l=>l.stations.some(v=>v.n===name)).map(l=>{
      const ix=l.stations.findIndex(v=>v.n===name)
      return [l.id,inauguracion(l.id,ix)]
    }).sort((a,b)=>a[1].date.localeCompare(b[1].date))
    const when=inauguracion(line.id,index)
    const id2=red[1].stations.findIndex(s=>s.n===name)
    const art=view?'background-image:url(assets/red/'+line.id+'/'+String(index).padStart(2,'0')+'.webp)':id2<0?'background-image:url(assets/pcc/atlas.webp)':`background-image:url(assets/pcc/${id2<12?'norte':'sur'}.webp);background-size:400% 300%;background-position:${id2%4*100/3}% ${Math.floor((id2%12)/4)*50}%`
    const dates=history.map(([l,h])=>'L'+l+' · '+h.date.slice(0,4)).join(' &nbsp; / &nbsp; ')
    const date=new Date(when.date+'T12:00:00Z').toLocaleDateString('es-MX',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'})
    $('albumCard').innerHTML=`<div class="postal" style="${art}" role="img" aria-label="${view?'Andén del simulador en ':'Ilustración del álbum de '}${name}">${pictogram(st,line)}</div>
      <div><h3>${name}</h3><small>${levelNames[st.h]} · ${dates}</small>
      <p class="albumDate">Línea ${line.id} · ${date}</p>
      <p>${note}</p>
      <p>La estación se incorporó a esta línea con la apertura del tramo ${when.route}.</p>
      ${refs}
      <a href="https://metro.cdmx.gob.mx/cronologia-del-metro" target="_blank" rel="noopener noreferrer">Cronología del Metro ↗</a>
      ${url?'<a href="'+url+'" target="_blank" rel="noopener noreferrer">Leer sobre la estación ↗</a>':''}</div>`
    stop.value=index
    $('albumPrev').disabled=index===0
    $('albumNext').disabled=index===line.stations.length-1
  }
  function update(){
    select.value=line.id
    stop.innerHTML=line.stations.map((s,i)=>'<option value="'+i+'">'+s.n+'</option>').join('')
    paint()
  }
  select.onchange=()=>{line=red.find(l=>l.id===select.value);index=0;update()}
  stop.onchange=()=>{index=+stop.value;paint()}
  $('albumPrev').onclick=()=>{index--;paint()}
  $('albumNext').onclick=()=>{index++;paint()}
  update()
}
