import {sign,pi} from './materials.js'
import {clock,random} from './model.js'
import {stories} from '../datos/noticias.js'
import {cortina,temas} from './cortinillas.js'
export {stories,temas}
// Decisiones artísticas. Material rodante por ambiente, sin afirmar asignación del STC.
export const stock=id=>['1','12','B'].includes(id)?'nuevo':id==='2'?'mixto':'clásico'
export const chatter=[
  ['¿Sí llegamos antes de las ocho?','Si no nos bajamos por tamales, yo digo que sí.'],
  ['¿Este va para el Centro?','Sí, yo te aviso dónde te bajas.'],
  ['¿Me das permiso de pasar?','Pásele, también me bajo en la que sigue.'],
  ['¿Traes cambio para el camión?','Traigo puro billete de la lotería.']
]
export const cries=['¡Hay tamales de mole y de rajas! ¡Pásele, que todavía queman!','¡De amaranto la alegría! ¡Dos por diez, para endulzar el día!','¡El chicle, la goma de mascar! ¡Sí hay cambio, joven!','¡Agua fría! ¡Hay de jamaica, de limón y de horchata!']
// Una baraja por partida, independiente del cálculo de pasajeros y del estado de las cámaras.
const broadcasts=new WeakMap()
function season(seed){
  const r=random(seed)
  function shuffle(items){
    for(let i=items.length-1;i>0;i--){
      const k=Math.floor(r()*(i+1)),tmp=items[k];items[k]=items[i];items[i]=tmp
    }
    return items
  }
  const piles=temas.map((_,id)=>shuffle(stories.filter(row=>row[2]===id)))
  const output=[]
  for(let i=0;i<10;i++){
    const order=shuffle(temas.map((_,id)=>id))
    if(order[0]===output.at(-1)?.[2])order.push(order.shift())
    // Reservar al final un tema diferente del que abrirá la próxima vuelta.
    if(i===9&&order.at(-1)===seed%10)order.unshift(order.pop())
    if(i===0){
      const start=order.indexOf(seed%10)
      order.splice(start,1);order.unshift(seed%10)
    }
    if(order[0]===output.at(-1)?.[2])order.splice(2,0,order.shift())
    for(const id of order)output.push(piles[id][i])
  }
  return output
}
export function newsAt(s,advance=0){
  let stream=broadcasts.get(s)
  if(!stream){
    const seed=s.tvSeed??(s.line?Math.floor(Math.random()*1e8):s.from||0)
    stream={seed,cycle:-1}
    broadcasts.set(s,stream)
  }
  const num=Math.max(0,Math.floor(s.elapsed/16))
  const cycle=Math.floor(num/stories.length)
  if(stream.cycle!==cycle){
    stream.cycle=cycle
    stream.items=season(stream.seed+cycle*110)
  }
  return stream.items[(num+advance)%stories.length]
}
export function television(){
  const material=sign(()=>{},1024,512)
  // Compartido por todas las pantallas de este mundo.
  material.userData.special=false
  let prev=-1,lastService=null
  return {material,draw(s){
    const tick=Math.floor(s.elapsed*10)
    if(prev===tick&&lastService===s)return
    prev=tick;lastService=s
    const g=material.map.image.getContext('2d')
    const [topic,copy,channel]=newsAt(s)
    const label=(t,x,y,size,color='#fffefa',max=940)=>{
      g.fillStyle=color;g.font='800 '+size+'px Barlow, Arial';g.fillText(t,x,y,max)
    }
    const gradient=g.createLinearGradient(0,0,1024,512)
    gradient.addColorStop(0,'#00224e');gradient.addColorStop(1,'#075681')
    g.fillStyle=gradient;g.fillRect(0,0,1024,512)
    g.fillStyle='#b3252b';g.fillRect(0,0,1024,83)
    label('TV ANDÉN   ★   NOTICIAS',29,61,58)
    label(clock(s.clock,false),857,60,58)
    g.fillStyle='#f5eabd';g.fillRect(16,99,280,280)
    g.save();g.beginPath();g.rect(20,103,272,272);g.clip()
    g.translate(20,103);g.scale(272/256,272/256)
    cortina(g,channel,tick%16)
    g.restore()
    label(topic,318,183,72,'#ffdc66',682)
    const words=copy.split(' ')
    for(let row=0;row<3&&words.length;row++){
      let line=words.shift()
      while(words.length&&(row===2||line.length+1+words[0].length<=28))line+=' '+words.shift()
      label(line,320,248+row*54,49,'#fffefa',678)
    }
    g.fillStyle='#ffcd42';g.fillRect(0,408,1024,104)
    label('L'+s.line.id+'    •    '+s.current.n.toUpperCase()+'    •    '+(s.door>.02?'PUERTAS ABIERTAS':'BUEN VIAJE'),30,479,56,'#0a1c37')
    g.fillStyle='#3cddd5';g.fillRect(0,393,1024*((s.elapsed%16)/16),15)
    material.map.needsUpdate=true
  }}
}
export function monitor(batch,m,x,y,z,rot,w){
  const along=Math.abs(Math.sin(rot))>.5
  batch.box(m.matt,0x11151a,x,y,z,along?.133:w+.12,w*.5+.113,along?w+.12:.133)
  batch.face(m.tv,0xffffff,x+Math.sin(rot)*.077,y,z+Math.cos(rot)*.077,w,w*.5,rot)
}
