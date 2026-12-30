import {sign,pi} from './materials.js'
import {clock} from './model.js'
// Decisiones artísticas. Material rodante por ambiente, sin afirmar asignación del STC.
export const stock=id=>['1','12','B'].includes(id)?'nuevo':id==='2'?'mixto':'clásico'
export const stories=[
  ['CUBA INVADE EE. UU. EN UN DÍA','Los destruyó en el mundial de dominó. Ya pidieron la revancha.'],
  ['EE. UU. LE GANA A CHINA','¡Por media tortilla! Final del concurso de tacos con palillos.'],
  ['SE FUGA UN AJOLOTE EN XOLA','Traía la tarjeta recargada. La última vez lo vieron en Tasqueña.'],
  ['APARECE EL CALCETÍN PERDIDO','Lo hallaron en el último vagón. Su pareja ya se había bajado.'],
  ['TACUBA ESTRENA TACO GIGANTE','Ocupa dos andenes. Piden que la salsa viaje por separado.'],
  ['SE ACABÓ EL TRÁFICO EN TLALPAN','En una maqueta. Regresamos al estudio.'],
  ['LLUEVE AGUA DE HORCHATA','Los de Jamaica piden igualdad de condiciones.'],
  ['EL PESO AMANECE MÁS FUERTE','Un señor lo levantó con una mano en la estación Balderas.'],
  ['SE COLAPSA LA BOLSA','Era de mandado. Se reportan tres jitomates bajo el asiento.'],
  ['HAY FILAS EN EL METRO','Tenemos imágenes exclusivas. Son de ayer, pero siguen ahí.'],
  ['UN TAMAL DA LA VUELTA AL MUNDO','Llegó calientito y todavía alcanzó el último Metro.']
]
export const chatter=[
  ['¿Sí llegamos antes de las ocho?','Si no nos bajamos por tamales, yo digo que sí.'],
  ['¿Este va para el Centro?','Sí, yo te aviso dónde te bajas.'],
  ['¿Me das permiso de pasar?','Pásele, también me bajo en la que sigue.'],
  ['¿Traes cambio para el camión?','Traigo puro billete de la lotería.']
]
export const cries=['¡Hay tamales de mole y de rajas! ¡Pásele, que todavía queman!','¡De amaranto la alegría! ¡Dos por diez, para endulzar el día!','¡El chicle, la goma de mascar! ¡Sí hay cambio, joven!','¡Agua fría! ¡Hay de jamaica, de limón y de horchata!']
export function newsAt(s){return stories[(Math.floor(s.elapsed/16)+s.from)%stories.length]}
export function television(){
  const material=sign(()=>{},1024,512)
  // Compartido por todas las pantallas de este mundo.
  material.userData.special=false
  let prev=-1
  return {material,draw(s){
    const tick=Math.floor(s.elapsed*6)
    if(prev===tick)return
    prev=tick
    const g=material.map.image.getContext('2d')
    const [topic,copy]=newsAt(s)
    const label=(t,x,y,size,color='#fffefa',max=940)=>{
      g.fillStyle=color;g.font='800 '+size+'px Barlow, Arial';g.fillText(t,x,y,max)
    }
    const gradient=g.createLinearGradient(0,0,1024,512)
    gradient.addColorStop(0,'#00224e');gradient.addColorStop(1,'#075681')
    g.fillStyle=gradient;g.fillRect(0,0,1024,512)
    for(let j=0;j<16;j++){
      g.fillStyle='#7ae5d717';g.fillRect(960-j*52,94,27,126+74*Math.sin(j*4+tick*.06))
    }
    g.fillStyle='#b3252b';g.fillRect(0,0,1024,83)
    label('TV ANDÉN   ★   NOTICIAS',29,61,58)
    label(clock(s.clock,false),857,60,58)
    label(topic,29,205,86,'#ffdc66')
    const words=copy.split(' ')
    let first=''
    while(words.length&&(first+' '+words[0]).length<39)first+=(first?' ':'')+words.shift()
    label(first,31,293,53);label(words.join(' '),31,355,53)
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
