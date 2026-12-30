import {Batch,pi,position,sign,T,colorScale} from './materials.js'
import {red,random} from './model.js'
import {monitor,stock} from './tv.js'
import {butaca,structure,roofHeight,market,profile} from './arte.js'
import {paintMark} from './simbolos.js'
const white=0xffffff
function labels(st,line,dest){
  const onDark=!['3','4','5','12'].includes(line.id)
  const lineInk=onDark?'#fff':'#111821'
  const name=st.n.split('/').join(' / ')
  const stripe=sign((g,w,h)=>{
    g.fillStyle=line.color;g.fillRect(0,0,w,h)
    g.fillStyle=lineInk
    g.font='bold 75px Arial'
    g.textAlign='center';g.textBaseline='middle'
    paintMark(g,st,9,9,110)
    g.fillRect(126,16,3,96)
    g.font='bold 65px Arial'
    g.fillText(name,576,68,856)
  })
  const board=sign((g,w,h)=>{
    g.fillStyle='#101417';g.fillRect(0,0,w,h)
    g.fillStyle=line.color;g.fillRect(0,0,129,h)
    g.fillStyle=lineInk;g.font='bold 82px Arial';g.textAlign='center';paintMark(g,st,7,52,115)
    g.fillStyle='white';g.textAlign='left';g.font='bold 65px Arial';g.fillText(name,157,97,w-188)
    g.fillStyle='#ffb34e';g.font='bold 43px Arial';g.fillText('→   '+dest.toUpperCase(),160,185,w-200)
    g.fillStyle=line.color;g.fillRect(0,227,w,12)
  },1024,240)
  const exit=sign((g,w,h)=>{
    g.fillStyle='#141719';g.fillRect(0,0,w,h)
    g.fillStyle='#fff';g.font='bold 74px Arial';g.fillText('↗   Salida',25,89)
    g.fillStyle='#ffc444';g.fillRect(0,h-10,w,10)
    st.links.slice(0,3).forEach((id,i)=>{
      g.fillStyle=red.find(l=>l.id===id).color;g.fillRect(393+i*117,5,110,107)
      g.fillStyle='#fff';g.fillText(id,415+i*117,87,81)
    })
  },768,128)
  return {stripe,board,exit}
}
function mural(st,line,seed){
  const rng=random(seed)
  return sign((g,w,h)=>{
    const palette=[line.color,'#15272d','#efdfc9','#a23220','#ef9244','#539c97','#304a67','#dbb658','#fff4d9']
    g.fillStyle=palette[1];g.fillRect(0,0,w,h)
    const cell=128
    for(let x=0;x<w;x+=cell)for(let y=0;y<h;y+=cell){
      const color=()=>palette[Math.floor(rng()*palette.length)]
      g.fillStyle=color();g.fillRect(x,y,cell,cell)
      g.save();g.translate(x+64,y+64);g.rotate(Math.floor(rng()*4)*pi/2)
      g.fillStyle=color();g.beginPath()
      const style=Math.floor(rng()*4)
      if(style===0){g.moveTo(-64,-64);g.lineTo(64,64);g.lineTo(-64,64)}
      else if(style===1){g.arc(0,0,55,0,pi*2)}
      else if(style===2){g.arc(-64,64,128,-pi/2,0);g.lineTo(-64,64)}
      else {for(let j=0;j<4;j++)g.fillRect(-64,-64+32*j,128,15)}
      g.fill();g.restore()
    }
    g.fillStyle='#151915de';g.fillRect(48,h-108,w-96,70)
    g.fillStyle='#fffce8';g.font='bold 45px Arial';g.fillText(st.n.toUpperCase(),74,h-57,w-141)
  },1024,512,true)
}
export function station(track,st,m){
  const modern=stock(track.sim.line.id)!=='clásico'
  const seed=red.indexOf(track.sim.line)*951+st.index*53+215
  const rng=random(seed),batch=new Batch(),line=track.sim.line,accent=line.color
  const {stripe,board,exit}=labels(st,line,track.list.at(-1).n),art=mural(st,line,seed)
  const l2=line.id==='2',i2=st.index
  const p=profile(line.id,i2),built=l2||p
  const island=track.island(st)
  const roof=p?.altura||(l2&&roofHeight(i2))||(st.h==='U'?5.55+rng()*1.09:6.54+rng()*.87)
  const color=p?.muro||[0xd8d7ca,0xc6ccca,0xe8d5bf,0xcac8b9,0xe6d7bf,0xb0babc][Math.floor(rng()*6)]
  const floor=p?.piso||[0xb6afa1,0x969998,0xc5bcae,0x888e8c][Math.floor(rng()*4)]
  const arch=l2?1:p?(['1','4','8','12','A','B'].includes(line.id)?1:p.techo==='tunel'?0:2):seed%3
  const warm=[0xffedcf,0xe3f6ff,0xfff4db][arch]
  const b=(...a)=>batch.box(...a),face=(...a)=>batch.face(...a)
  if(!p&&!island){
    b(m.wall,l2&&i2>=14?0xa64530:0x9f9e98,-2,roof,0,19.45,.44,180)
    b(m.matt,0x494a48,-2,roof-.245,0,5.36,.16,180)
    for(let x=-5;x<=1;x+=.92)b(m.metal,0x45413c,x,roof-.44,0,.15,.14,180)
  }
  for(const end of [-1,1]){
    if(island){
      for(const side of [-1,1]){
        const x=-7.28+side*5.48
        b(m.metal,0x343939,x,1.52,end*89.73,.142,.89,.119)
        b(m.lamp,0xffb923,x,1.96,end*89.73,.22,.35,.151)
      }
      continue
    }
    for(const side of [-1,1]){
      b(m.wall,color,-2+side*6.88,2.5,end*89.95,5.7,6.8,.36)
      b(m.matt,0x333638,-2+side*4.12,2.5,end*89.7,.36,5.34,.9)
      b(m.lamp,0xffba00,-2+side*4.1,1.46,end*89.1,.29,.6,.24)
    }
    const crown=roof+(p&&['tunel','curva','boveda','paraguas','arco'].includes(p.techo)?3.6:0)
    if(!p||st.h==='U')b(m.wall,color,-2,(crown+4.67)/2,end*89.7,19.5,crown-4.67,.7)
  }
  for(const side of [-1,1]){
    const edge=island?-7.28-side*5.83:-2+3.45*side, wall=edge+side*5.82
    const rot=-side*pi/2
    const x=u=>edge+u*side
    b(m.worn,0x6d6761,x(2.96),.39,0,5.83,1.25,180)
    b(m.floor,l2?i2===10?0xe3cfb0:0xa09c99:floor,x(2.92),1.045,0,5.83,.127,180)
    b(m.worn,p&&line.id==='1'?0x383c43:0xb9afa1,x(.105),1.103,0,.21,.05,180)
    b(m.paint,0xffc217,x(.371),1.121,0,.33,.034,180)
    b(m.paint,0xe7a609,x(.64),1.119,0,.057,.022,180)
    b(m.metal,0x564d48,x(.04),.935,0,.105,.12,180)
    b(m.matt,0x0e1113,x(.1),.39,0,.15,.69,180)
    for(let j=-179;j<180;j++){
      b(m.matt,0xa87515,x(.365),1.141,j/2,.28,.012,.012)
      if(j%6===0)b(m.lamp,warm,x(-.02),.82,j/2,.04,.04,.83)
    }
    if(island){
      for(let j=-8;j<=8;j++){
        if(j%3===0)continue
        b(m.metal,0x303331,x(5.695),3.91,10*j,.082,.81,5.95)
        for(const dz of [-2.6,2.6])b(m.metal,0x62676a,x(5.684),(roof+4.28)/2,10*j+dz,.036,roof-4.28,.045)
      }
    }else if(st.h==='U'){
      b(p&&line.id==='1'?m.paint:arch===0?m.wall:m.worn,color,wall,roof/2,0,.52,roof,180)
      b(m.metal,0x4a4544,x(5.48),1.33,0,.22,.43,180)
    }else{
      b(m.wall,color,wall,built?1.31:1.76,0,.46,built?.49:1.4,180)
      b(m.metal,0x615a59,wall,4.12,0,.36,.14,180)
    }
    if(!island)b(m.paint,accent,x(5.49),3.88,0,.14,.72,180)
    if(!island)b(m.paint,accent,x(5.46),3.38,0,.1,.093,180)
    for(let j=-8;j<=8;j++){
      const z=10*j
      if(!island||j%3!==0)face(stripe,white,x(island?5.637:5.404),3.89,z+(island?0:1),.72*8,.72,rot)
      const column=x(3.88)
      if(!built){
      b(arch===1?m.paint:m.wall,arch===1?accent:color,column,(roof+1)/2,z,.55,roof-1,.64)
      b(m.metal,0x4f5252,column,1.36,z,.66,.51,.74)
      b(m.paint,accent,column,2.44,z,.59,.41,.68)
      b(m.worn,0xbab5a8,column,roof-.61,z,1.12,.74,1.1)
      b(m.wall,color,x(5.63),3.36,z,.51,5.3,.37)
      }
      if(p?.columna!=='libre')face(m.shadow,white,column,1.113,z,1.77,2.3,0,-pi/2)
      if(built){
        for(const zz of [-.52,.52]){
          b(m.paint,0xffbc19,x(.942),1.125,z+zz,.52,.018,.075)
          b(m.paint,0xffbc19,x(1.17),1.126,z+zz*1.56,.075,.016,.63)
        }
      }
      const hasPoster=p?st.h==='U'&&(j===-5||j===1||j===7||p.motivo==='galeria'&&j===-2):
        !l2||i2<14&&j%2===0&&i2!==10&&i2!==12
      if(j%3!==0&&hasPoster){
        b(m.matt,0x272525,x(5.35),2.31,z+3, .16,2,3.83)
        face(art,white,x(5.244),2.31,z+3,3.65,1.85,rot)
        b(m.lamp,0xfff4d0,x(5.23),3.245,z+3,.06,.034,3.53)
      }else if(j%3===0){
        b(m.metal,0x292727,x(5.21),2.46,z+2.8,.52,2.76,3.6)
        b(m.matt,0x27292a,x(5.13),2.36,z+2.8,.62,2.54,3.1)
        face(exit,white,x(4.72),3.33,z+2.8,3.9,.65,rot)
        for(let k=0;k<7;k++)b(m.worn,0xb1ada2,x(3.46+.22*k),1.15+.16*k,z+2.8,.23,.22,2.69)
        for(const dz of [-1.31,1.31])b(m.rail,0xbbbbc2,x(4.1),2.53,z+2.8+dz,2.06,.06,.073,0,0,side*.61)
      }
      if(modern&&(j%3===-1||j%3===2)){
        monitor(batch,m,x(4.71),2.97,z-1.98,rot,2.42)
        for(const a of [-.89,.89])b(m.metal,0x252e30,x(4.71),(roof+3.6)/2,z-1.98+a,.048,roof-3.6,.048)
      }
      if(j%2===0&&(!l2||![-6,-2,4,6].includes(j))){
        if(butaca(batch,m,side,x(3.41),1.113,z-2,modern?0x278786:0xe26725)){
          for(const step of [-2,-1,1,2])butaca(batch,m,side,x(3.41),1.113,z-2+.48*step,modern?0x278786:0xe26725)
        }else{
        b(m.rail,0x9b9790,x(3.72),1.58,z-2,.57,.11,2.77)
        b(m.paint,modern?0x42848e:0xce6e3a,x(3.94),1.86,z-2,.09,.62,2.74)
        for(const dz of [-1,1])b(m.metal,0x484647,x(3.73),1.33,z-2+dz,.21,.51,.14)
        }
        face(m.shadow,white,x(3.72),1.112,z-2,1.56,4,0,-pi/2)
      }
      if((j+1)%3===0 || j===-7){
        const z1=z-2.9
        b(m.matt,0x141716,x(1.87),4.24,z1,3.32,.87,.15)
        for(const signSide of [-1,1]){
          face(board,white,x(1.87),4.24,z1+.086*signSide,3.19,.76,signSide===1?0:pi)
          b(m.metal,0x2b3032,x(1.87+1.27*signSide),(roof+4.61)/2,z1,.041,roof-4.61,.05)
        }
      }
      if(!p)b(m.metal,0x4a4944,x(2.4),roof-1.06,z,6.78,.23,.28)
    }
    const rows=p?[.27,2.87]:l2&&i2===10?[.19,4.78]:[.27,2.87,4.78]
    for(const offset of rows){
      const y=p?Math.min(roof-1.32,5.08):roof-1.32
      if(p&&y<roof-1.38)for(let z=-84;z<=84;z+=6)b(m.metal,0x555853,x(offset),(roof+y)/2,z,.035,roof-y,.035)
      b(m.metal,0x726f6c,x(offset),y+.1,0,.29,.18,180)
      for(let i=-22;i<=22;i++){
        b(m.lamp,warm,x(offset),y,i*4,.22,.076,3.78)
        face(m.glow,warm,x(offset),y-.07,i*4,1.24,4.77,0,-pi/2)
      }
    }
    // Cartel lateral junto a la marca de parada.
    for(const z of [-79,-53,-26,4,28,54,72]){
      const x1=x(3.17)
      batch.soft(m.matt,0x111619,x1,3.24,z,.12,.898,5.7)
      face(stripe,white,x1-.075*side,3.24,z,5.64,.79,rot)
      for(const p of [-2.5,2.5])b(m.metal,0x383838,x1,(roof+3.6)/2,z+p,.05,roof-3.6,.05)
    }
  }
  for(let i=-10;i<=10;i++){
    const z=i*8
    if(!p)b(m.metal,0x494942,-2,roof-.61,z,9.8,.32,.49)
    if(!p&&arch===2){
      b(m.wall,0xa4a5a4,-2,roof/2,z,.52,roof,.65)
      b(m.paint,accent,-2,1.96,z,.54,.55,.67)
    }
    if(!p||i%2===0)for(const x of [island?-14.56:-4,0]){
      b(m.lamp,warm,x,roof-.82,z,2.26,.073,.13)
      face(m.glow,warm,x,roof-.86,z,3.43,.97,0,-pi/2)
    }
  }
  b(m.metal,0x262523,1.25,1.75,-77,.117,3.68,.16)
  b(m.matt,0x151618,1.25,3.25,-77,.45,1.055,.37)
  for(const y of [3.56,3.25,2.94])batch.ball(m.matt,0x242728,1.25,y,-76.78,.241,.241,.162)
  b(m.lamp,0xffecbd,1.25,2.45,-76.83,.39,.29,.067)
  batch.m=m;market(batch,st,island)
  const group=batch.finish()
  if(built)structure(group,i2,line.id,m,island)
  const aspect=new T.Mesh(new T.SphereGeometry(.103,10,10),new T.MeshBasicMaterial({color:0xff1111,toneMapped:false}))
  aspect.userData.unique=true
  aspect.userData.materials=[aspect.material]
  aspect.position.set(1.25,3.56,-76.69)
  const glow=new T.Sprite(new T.SpriteMaterial({map:m.glow.map,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
  glow.userData.materials=[glow.material];glow.scale.set(1.51,1.51,1.51)
  aspect.add(glow);group.add(aspect)
  group.userData.signal=aspect
  position(group,track.frame(st.at-track.offset))
  return group
}
