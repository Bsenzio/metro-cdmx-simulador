// Pictogramas del simulador. Un motivo dibujado por nombre de estación, incluidas las correspondencias.
import {red} from '../datos/red.js'
const R=(x,y,w,h)=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z'
const C=(x,y,r)=>'M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 -'+2*r+' 0'
const star='M16 3l3.4 8.7 9.6.5-7.5 6.3 2.4 9.5-7.9-5.5L8 28l2.5-9.5L3 12l9.6-.5Z'
const bust='M6 28Q6 23 13 22V19L9 15V9Q10 3 17 4L22 7 23 12 26 15 23 16 22 20H18V22Q25 23 26 28Z'
const cross='M12 4h8v8h8v8h-8v8h-8v-8H4v-8h8Z'
const tree='M16 28V15m-4 13h8M16 21l-6-6m6 3 5-6M11 21C1 21 1 9 9 9Q16-2 23 9C31 9 31 21 21 21'
const waves='M3 24q3-3 6 0t7 0 7 0 6 0M4 28h24'
const arch='M4 27h24M7 27V14a9 9 0 0 1 18 0v13M12 27V15a4 4 0 0 1 8 0v12'
const train='M7 23V7Q7 4 11 4H21Q25 4 25 7V23H7ZM7 15h18M11 19h1m8 0h1M11 23l-4 5m14-5 4 5'
const book='M16 10Q11 6 4 7V24Q11 23 16 27Q21 23 28 24V7Q21 6 16 10V27'
const flower=C(16,16,4)+'M12 12Q5 1 16 5Q27 1 20 12Q31 5 27 16Q31 27 20 20Q27 31 16 27Q5 31 12 20Q1 27 5 16Q1 5 12 12Z'
const bird='M4 8q9 1 12 9L23 7h5l-3 4Q24 23 12 24L5 27 9 19Z'
const flag='M8 28V4Q13 2 18 6T28 6V18Q23 21 17 17T8 16'
const temple='M4 27h24M6 22h20M9 17h14M12 12h8M13 7h6'
const home='M4 14L16 4l12 10M7 12v15h18V12M13 27V17h6v10'
const plane='M16 4q2 1 2 8l10 6v3l-10-2v5l3 3h-10l3-3v-5L4 21v-3l10-6Q14 5 16 4Z'
const ball=C(16,16,12)+'M16 9l6 5-2 7h-8l-2-7ZM16 9V4m6 10 5-2m-17 2-5-2m7 9-3 5m11-5 3 5'
const gear=C(16,16,9)+C(16,16,4)+'M16 4V7m0 18v3M4 16h3m18 0h3M7 7l2 2m14 14 2 2M7 25l2-2M23 9l2-2'
const crown='M5 10l6 5 5-10 5 10 6-5-3 13H8ZM9 27H23'
const tower='M9 28L12 9H20L23 28M6 28H26M10 9H22M16 4V9M15 14h2m-2 5h2'
const mountain='M3 24L12 8l4 7 4-5 9 14ZM12 9l4 9'
const bell='M6 22Q10 18 9 13a7 7 0 0 1 14 0Q22 18 26 22ZM13 26q3 4 6 0'
const church='M4 27v-14h6v4l6-7 6 7v-4h6v14ZM16 4v6m-3-4h6m-6 21v-5a3 3 0 0 1 6 0v5'
const fish='M9 16Q17 5 28 16Q17 27 9 16L4 22V10Z M22 16h.1'
const dome='M3 26H29M6 26V16H26V26M8 16a8 8 0 0 1 16 0M16 4V8M11 20v6M16 20v6M21 20v6'
const pot='M9 8h14l-2 5Q29 23 20 27H12Q3 23 11 13ZM11 14H21M11 20L16 24 21 20'
const skull=C(12,16,2)+C(20,16,2)+'M11 27v-5C1 18 5 4 16 4S31 18 21 22v5ZM16 24v3'
const cactus='M13 28V8Q16 2 19 8V28M13 21Q4 21 5 12M19 18Q27 18 27 10M7 28H25'
const path=[
 flag+'M4 28h8M14 6v9',bust+'M9 10h14M13 6h5',book+'M8 13l4 1m8 0 4-1',plane+'M5 6h4',flower+'M15 15h2',crown+'M5 6v4m22-4v4',train+'M16 6v9','M11 27V13H21V27ZM16 4q6 5 0 7-6-2 0-7ZM6 24v3h20v-3','M5 14V8H27v6Q24 20 21 14Q18 20 16 14Q12 20 10 14Q7 20 5 14ZM7 18v9h18v-9M14 27v-7h5v7',
 'M5 27h22M8 23h16M11 19h10M12 15V9h8v6ZM9 9l7-5 7 5M15 13h2',crown+'M16 4v6m-3-3h6','M5 22q11 9 22 0M4 18H28M16 18V8M5 10q5-9 11 0 6-9 11 0M8 12v2m16-2v2','M4 27l17-17m-2-4 6 6M21 5l6 6M6 20l6 6M4 28l5-1',bird+'M10 15L5 5l11 8',bell+'M16 3v3','M3 24Q6 6 16 15Q26 6 29 24M9 24Q16 14 23 24M5 27H27','M4 18h18l6-6-6-4M16 18l-7-9 12 1M16 18l-9 9m11-9 6 9M4 18l3 6',waves+'M7 6V19M13 6v13m6-13v13m6-13v13','M5 26V15H27V26M10 15V8H22V15M4 26h24m-12-6v6','M6 24V16H26v8M4 27h24M8 16A8 8 0 0 1 24 16M16 11l10-6M23 4l4 5',
 // Línea 2. Toreo, lápida, penacho, árbol, colegio, Normal y retablos.
 'M3 22Q3 6 16 6T29 22ZM3 22v4h26v-4M16 7q-7 4-7 15M16 7q7 4 7 15M16 7v15M5 15h22',
 'M5 27H27M8 24V11Q16 1 24 11V24ZM16 11v9m-4-6h8',
 'M7 21l-3-8 6 2-1-9 6 5 3-7 2 9 7-3-4 10ZM9 22v5H22v-5M14 17h3',
 'M4 21Q5 8 19 5L17 10l10-2-6 9M9 20h14l-1 7H12ZM12 13l-4 5M16 13l-3 5',
 tree,'M7 25V11h5v5h8v-5h5v14ZM4 27H28M16 5v5m-2-3h4M13 25v-5h6v5',
 'M4 27V17H12V5H20V17H28V27M4 20H28M16 8V26M8 22V26M24 22V26',
 'M7 6h18l-2 4V22l2 4H7l2-4V10ZM10 11H22M10 21H22M16 11V21M11 16H21',
 'M4 26H9V20Q16 9 23 20V26H28L26 13H6ZM9 13Q16-2 23 13M16 5v7',
 bust+'M7 9l5-5h9M9 9h12M18 13h2M18 18l4-1',
 dome+'M3 26V20h3M26 20h3v6M12 15q4-12 8 0',
 bust+'M10 8h12M11 18l6-4M12 23l4 4 4-4',
 'M3 26h26M5 22h22M8 18h16M10 14h12M12 10V5h8v5ZM12 18l8 8m0-8-8 8',
 church+'M7 9v4m18-4v4',
 'M16 28V15M16 21l-7-7M16 24l7-9M10 9Q10 4 16 4Q22 4 22 9M16 13a5 5 0 1 1-10 0 5 5 0 1 1 10 0M26 13a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 'M3 26V15H29V26M3 10H29M8 25a4 4 0 0 1 8 0m0 0a4 4 0 0 1 8 0M8 6h5m7 0h5',
 'M7 7h18M4 12h24M9 12v13m14-13v13M4 25H28M16 15v6M6 5v3m20-3v3',
 'M6 5h20v12Q26 24 16 28Q6 24 6 17ZM6 12h20M16 5v22M10 17h3m6 2h3',
 'M5 26Q3 18 13 16Q8 12 12 7Q17 3 20 7Q24 11 19 16Q28 16 27 26ZM11 26l5-6 5 6',
 'M4 27V11H28V27M4 7H28M7 26V19a4.5 4.5 0 0 1 9 0v7M16 19a4.5 4.5 0 0 1 9 0v7',
 church,'M6 26l20-20M6 6l20 20M4 14l10-10M18 4l10 10M4 28h24',
 star,
 // Resto de la red. Los motivos que se comparten llevan detalles propios.
 'M6 27V12l4-7 4 7V27M18 27V12l4-7 4 7V27M4 27H28M7 15h6m6 0h6',
 ball,'M4 26l6-16 6-5 11 7-3 5-8-2v12M10 10l3 8-6 9M17 10h1',
 temple+'M5 8l4 4m18-4-4 4',R(5,6,22,21)+'M5 11h22M5 17h22M10 6v21m12-21v21',
 bust+'M9 11l-4 4m3-8 4 1m4-1 5 1M15 18h6',
 bust+'M9 11h15M12 10l3 4 4-4 3 4M10 24l7 2 5-2',
 'M4 26h24M6 22h20M8 17V5m4 12V5m4 12V5m4 12V5m4 12V5',cross,
 cross+C(16,16,3), 'M5 16Q5 5 16 4L27 11 25 15 19 14 26 21 17 27 8 24ZM9 16h6M12 12h2',
 'M4 15q12-20 24 0M6 15h20l-3 10H9ZM12 8V5m8 3V5M8 20h16',
 'M4 26L16 4l12 22ZM10 22h12M16 13v9',
 bust+'M4 10h24M9 10l4-6h7l4 6M16 18l3-2 4 2',
 'M6 26L8 14 5 7l7 4q7-5 13 1l3 6-8 3-3 6ZM16 13h1M8 20h6',
 tree+'M5 26h22',tree+'M3 12l5-8m17 0 4 8',
 pot+waves,'M4 6l12 4 12-4-4 13-8 8-8-8ZM9 12l7 6 7-6M16 10v8',
 waves+'M4 11h24l-5 8H9ZM8 11l8-6 8 6',flower+'M16 20v8',
 bust+'M8 10l5 3v7M13 22l3 6 3-6',bust+'M9 7q11-7 15 3l-15 2-4 9',
 waves+'M5 5v13h22V5M10 5v9m12-9v9',waves+'M4 11h24M8 5l17 14m-1-14L7 19',
 'M16 28V8M16 12Q5 15 5 5Q16 4 16 12ZM16 18Q26 6 28 14Q25 22 16 18ZM16 24Q5 28 5 18Q13 17 16 24Z',
 'M4 18Q2 5 16 5Q29 5 26 21Q24 30 20 23L17 13Q12 23 7 20L5 26M10 12h1M7 15q-2 13 6 10',
 bust+'M7 11h19M8 5h16v5M12 22l9 4',gear+'M13 16h6',
 tower+'M5 22L27 10M6 12l20 10',train+'M4 10v5m24-5v5',
 tower+'M16 5v6m-3-4h6',flower+'M12 17l4 3 5-3',
 waves+'M6 9h20M8 5h16M12 10v6m8-6v6M8 19h16',
 'M4 22L25 6l3 4-22 16ZM7 6l18 20M4 9l6-5M21 28l7-6',
 waves+'M5 16l7-7 6 6 5-5 5 6',plane,plane+'M3 8l5-4h16l5 4',
 C(16,13,9)+'M16 22v7m-4-4h8M12 13l4-5 4 5-4 5Z',
 bust+'M8 12L4 6l7 1 5-4 7 3M10 17h6',
 'M4 27L11 6h10l7 21-12-7ZM11 6l5 14 5-14','M5 26V8h8v6l7-6v6l7-6v18ZM9 19h4m5 0h4',
 'M4 8v10h10M12 7v19M27 8H18v8h9v10h-9','M6 27V5l10 12L26 5v22M6 14l10 13 10-13',
 tower+'M5 15h22M6 21h20',dome+'M16 3v5m-3-3h6',
 bust+'M9 10L6 6l7 1 6-3 4 3M16 18h6',
 'M5 10Q12 3 22 9Q31 14 24 23Q16 30 10 20L4 25l2-9 5 4Q22 22 18 14L4 13ZM15 8l-2 5m9-3-3 5m7 1-6 1',
 tower+'M4 27l4-16 4 16M23 10h3V4',waves+'M8 18V9h16v9ZM12 5h8M16 9v9',
 'M6 25v-6h4V9h12v10h4v6ZM14 9V5h4v4M14 14h4m-4 5h4',
 'M4 26L8 9h16l4 17ZM8 20h16M12 14h8M16 20v6','M4 6h19l4 4v16H4ZM8 11h10M8 16h13M8 21h8',
 'M16 4L6 17h5l-7 7h24l-7-7h5ZM16 24v4',bell+'M5 28h22',
 'M6 28Q4 19 15 17T19 6L27 8 22 13M9 24h11q6 0 6-5M12 13Q4 13 5 5',
 skull,
 'M3 22Q12 19 12 11Q16 1 20 11Q20 19 29 22Q16 29 3 22ZM8 18h16',
 tower+'M7 26L13 6h6l7 20',cross+'M7 16h5l2-3 4 6 2-3h5',gear+'M5 26l21-21',
 waves+'M3 10h26l-5 8H8ZM16 10V4',C(16,16,11)+'M5 16h22M16 5v22M9 9l14 14M9 23L23 9',
 waves+home,'M4 5l24 22m-24 0L28 5M10 6l6 5 6-5M9 26l7-6 7 6',
 waves+'M7 16l6-10 5 8 4-5 5 8Z',
 plane+'M5 24h3m16 0h3',waves+'M4 15h24M6 10h20M9 5h14',temple+waves,
 mountain+'M18 6h10m-5-3v7','M3 25L12 6h8l9 19-13-8ZM12 6l4 11 4-11M16 21v6',
 book+'M10 4h12','M6 24L16 4l10 20ZM4 28h24M13 18h6',
 ball+'M7 26l3 2m12 0 3-2',C(9,21,5)+C(23,21,5)+'M9 21l5-10 9 10M9 21h8l5-14h-4m-8 3h6',
 pot+'M4 27h24',bust+'M8 8h16M7 23l9 3 7-3',
 'M4 24l9-10L6 6q10-1 11 7 6-9 11-7l-8 9 8 8q-8 5-12-3-5 7-12 4Z',
 flag+'M14 6v9m7-8v9',
 'M16 28V4M16 13L7 6v6l9 6 9-6V6l-9 7M7 18l9 6 9-6',
 waves+'M5 10Q10 2 16 10Q22 2 27 10M5 15h22',pot+'M10 9l6 6 6-6',
 mountain+waves,mountain+'M15 8L23 4l3 8',waves+'M5 5l22 13M27 5L5 18',
 church+'M3 27h26',crown,bird+'M10 13l4-8m-2 5 8-5',
 train+'M4 27h24',waves+'M8 14a8 8 0 0 1 16 0ZM16 6V3M5 10l-2-2m24 2 2-2',
 'M5 6l8 2v9l-7 4ZM27 6l-8 2v9l7 4ZM5 21q4 10 10 1m12-1q-4 10-10 1',
 bust+'M8 13h16M11 13q2 8 6 0 3 8 5 0M12 23h8',
 bust+'M8 11h17M12 17h8M16 22v6',ball+waves,tree+'M10 28L5 23m17 5 6-6',
 home+'M5 27h22M16 3v7',bird+'M11 18l8-4M6 23h8',
 'M6 27l9-11-9-11h7l9 11-9 11ZM20 5l8 11-8 11',waves+'M5 7q4 6 11 0t11 0M5 15q4 6 11 0t11 0',
 'M4 27l8-12-5-7 5-4 5 7L28 6l-5 9-6 1-8 12Z',
 mountain+'M6 8q3-5 8-3m5 0q5-2 8 3',C(8,13,4)+C(16,13,4)+C(24,13,4)+C(12,20,4)+C(20,20,4),
 'M4 26V12L16 5l12 7v14ZM4 12h24M11 12v14m10-14v14',temple+'M6 9l4-4 6 3 6-3 4 4',
 waves+'M4 11h24M9 15h14M6 6h20',home+waves,
 pot+'M5 4l4 4m7-5v5m11-4-4 4',cactus,tree+'M6 7l6 1m8 1 7-2',
 skull+'M4 28h24','M5 26L23 5m4 2L10 27M5 9l9 7m4 4 8 6M4 4l10 8m7 4 7 5',
 'M6 10l5-5v22m9-17 5-5v22M5 27h22',star+'M4 28h24',
 C(16,17,10)+'M16 9V4M7 6l9 4 9-4M10 11l6 5 6-5',
 'M4 25L9 8h14l5 17ZM13 24V13h10M16 4v4',
 'M6 24V9l9-5 10 5v15l-9 4ZM6 11l10 5 9-5M16 16v11',
 'M6 27L12 5h8l6 22M16 7v4m0 5v3m0 5v4M4 15h24',
 'M12 13L5 8V4m0 5 5-2V4m10 9 7-5V4m0 5-5-2V4M9 12h14l-4 15h-6ZM13 18h.1m6 0h.1',
 cross+'M15 10h2m-2 12h2',bell+'M6 5l3 3m17-3-3 3'
]
const names=[...new Set(red.flatMap(l=>l.stations.map(s=>s.n)))]
if(names.length!==path.length)throw Error('Faltan pictogramas '+path.length)
const marks=new Map(names.map((n,i)=>[n,path[i]]))
export function pictogram(st,line){
  return '<svg class="pic" viewBox="0 0 32 32" aria-hidden="true" style="background:'+line.color+';color:'+(['3','4','5','12'].includes(line.id)?'#131a22':'#fff')+'"><path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" d="'+marks.get(st.n)+'"/></svg>'
}
export function paintMark(g,st,x,y,size){
  g.save();g.translate(x,y);g.scale(size/32,size/32);g.strokeStyle=g.fillStyle;g.lineWidth=2.3;g.lineCap=g.lineJoin='round'
  g.stroke(new Path2D(marks.get(st.n)));g.restore()
}
export const metro=typeof Image==='undefined'?null:new Image()
if(metro)metro.src='assets/metro.svg'
