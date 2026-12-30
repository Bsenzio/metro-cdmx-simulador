import {T,Batch,sign,pi,position} from './materials.js'
import {soporte,puerta,anillas} from './apoyos.js'
import {carCount,seatPlan,lengthOf,carCenter,steel,random} from './model.js'

import {stock} from './tv.js'
import {metro} from './simbolos.js'
function fascia(dest){
  return sign((g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,'#06090b');grad.addColorStop(.5,'#0d171c');grad.addColorStop(.7,'#33404a');grad.addColorStop(1,'#0b0f14')
    g.fillStyle=grad;g.fillRect(0,0,w,h)
    g.fillStyle='#10100d';g.fillRect(194,35,636,102)
    g.font='bold 70px monospace';g.textAlign='center';g.fillStyle='#ffc44a'
    g.shadowColor='#ff7600';g.shadowBlur=19
    g.fillText(dest.toUpperCase().split('/')[0],512,112,557);g.shadowBlur=0
    g.fillStyle='#7c8988';g.fillRect(167,228,14,330);g.fillRect(854,223,13,340)
    g.fillStyle='#101719';g.fillRect(85,472,853,136)
    for(let j=0;j<7;j++){
      g.fillStyle=j%2?'#768a80':'#cdfcba'
      g.fillRect(178+j*24,489,16,8)
    }
    g.fillStyle='#cbdeee27'
    for(const i of [32,72,831,900]){
      g.beginPath();g.moveTo(i-120,0);g.lineTo(i-70,0);g.lineTo(i+177,464);g.lineTo(i+144,460);g.fill()
    }
    g.strokeStyle='#14171b';g.lineWidth=12
    for(const i of [0,431]){
      g.beginPath();g.moveTo(i+376,590);g.lineTo(i+210,380);g.lineTo(i+106,430);g.lineTo(i+384,303);g.stroke()
    }
    const rng=random(2300)
    for(let j=0;j<9300;j++){
      g.fillStyle='rgba(215,236,246,'+rng()*.16+')'
      g.fillRect(rng()*w,rng()*h,1+rng()*1.5,.8+rng())
    }
    // Retícula del indicador LED, reflejos en el parabrisas y junta de goma.
    g.fillStyle='#10101077'
    for(let x=204;x<830;x+=5)g.fillRect(x,36,.8,93)
    for(let y=36;y<127;y+=5)g.fillRect(202,y,625,.8)
    g.strokeStyle='#111515';g.lineWidth=31
    g.beginPath();g.roundRect(3,3,w-6,h-6,49);g.stroke()
    g.strokeStyle='#575b5966';g.lineWidth=4;g.stroke()
    g.fillStyle='#ebf2fa';g.font='32px monospace';g.fillText('0632',923,568)
  },1024,624,true)
}
const strap=new T.TorusGeometry(soporte.radio,.013,6,12)
function cabin(group,z,m,orange){
  const rect=new T.Shape()
  const x=-1.29,y=.69,w=2.58,h=2.96,r=.345
  rect.moveTo(x+r,y);rect.lineTo(x+w-r,y);rect.quadraticCurveTo(x+w,y,x+w,y+r)
  rect.lineTo(x+w,y+h-r);rect.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
  rect.lineTo(x+r,y+h);rect.quadraticCurveTo(x,y+h,x,y+h-r)
  rect.lineTo(x,y+r);rect.quadraticCurveTo(x,y,x+r,y)
  const geom=new T.ExtrudeGeometry(rect,{depth:.58,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.043,bevelThickness:.068})
  const paint=m.paint.clone();paint.color.set(orange)
  const front=new T.Mesh(geom,paint)
  front.userData={unique:true,materials:[paint]};front.position.z=z
  front.castShadow=true;front.receiveShadow=true
  group.add(front)
}
export function train(line,dest,m,opposite=false){
  const fer=steel(line.id), count=carCount(line.id)
  const group=new T.Group(),cars=[]
  const front=fascia(dest)
  const insignia=sign((g,w,h)=>{if(metro.naturalWidth)g.drawImage(metro,0,0,w,h)},256,256)
  const kind=stock(line.id)
  const orange=kind==='clásico'?0xe26625:kind==='nuevo'?0xf24f10:0xf34c0a
  for(let i=0;i<count;i++){
    const len=lengthOf(line.id,i),first=i===0,span=(len-1.26)/4, nose=-len/2+.16
    const b=new Batch(),left=[new Batch(),new Batch()],right=[new Batch(),new Batch()]
    const box=(...a)=>b.box(...a)
    const long=len-(first?1.08:.62)
    // Piso, costillas y techo independientes para dejar libres los vanos.
    b.soft(m.paint,orange,0,.958,first?.23:0,2.55,.32,long)
    box(m.floor,0x79746c,0,1.103,0,2.5,.044,long)
    b.soft(m.paint,orange,0,3.396,first?.23:0,2.55,.376,long)
    box(m.paint,0xe7e3d9,0,3.247,0,2.43,.082,long)
    if(!first)box(m.metal,0x35363b,0,2.15,-len/2+.36,2.49,2.54,.185)
    const rows=seatPlan(line.id,i).flat()
    for(const s of [-1,1]){
      box(m.lamp,0xffefcb,s*.761,3.174,0,.178,.058,long-.29)
      b.tube(m.rail,0xa7b9bf,s*soporte.riel,soporte.altura,0,.043,long,.043,pi/2)
      for(const z of anillas(len)){
        b.tube(m.rail,0x595350,s*.59,2.912,z,.029,.17,.029)
        b.add(strap,m.paint,kind==='nuevo'?0xf5ba35:0xefe3cf,s*.59,soporte.aro,z,1,1,1)
      }
      const fill=kind==='clásico'?0xe37034:kind==='nuevo'?0x158889:0xea8134
      for(const z of rows){
        if(first&&z<nose+1.21)continue
        b.soft(m.paint,fill,s*.991,1.545,z,.456,.116,.454)
        b.soft(m.paint,fill,s*1.146,1.812,z,.124,.495,.452,0,0,-s*.144)
        box(m.metal,0x676765,s*1.019,1.33,z,.16,.382,.25)
      }
    }
    box(m.metal,0x4c5052,0,.65,0,2.17,.39,len-1.36)
    b.soft(m.metal,0x827a6e,0,3.58,0,2.29,.18,len-.68)
    b.soft(m.worn,0xb6afa3,0,3.674,.3,1.66,.136,len*.49)
    box(m.matt,0x27282a,0,2.1,len/2-.21,2.12,2.45,.69)
    b.face(m.shadow,0xffffff,0,.34,0,4.45,len*1.3,0,-pi/2)
    for(const z of [-len*.33,len*.33]){
      box(m.metal,0x484446,0,.61,z,2.52,.48,2.94)
      for(const k of [-.96,.96]){
        b.tube(m.matt,0x1e1b1a,0,.52,z+k,.77,2.4,.77,0,0,pi/2)
        for(const sign of [-1,1])b.tube(m.rail,0x655b53,1.22*sign,.52,z+k,.3,.07,.3,0,0,pi/2)
      }
    }
    for(const side of [-1,1]){
      const rot=side*pi/2
      if(kind==='clásico'){
        box(m.metal,0xa4a6a1,side*1.282,1.013,0,.026,.274,len-1.17)
        for(let h=0;h<3;h++)box(m.worn,0x913b17,side*1.296,1.243+h*.047,0,.018,.021,len-1.18)
      }else if(kind==='nuevo'){
        box(m.paint,0x21292f,side*1.292,3.218,0,.043,.248,len-1.26)
        box(m.paint,0xece9de,side*1.296,1.074,0,.046,.193,len-1.23)
      }
      b.face(insignia,0xffffff,side*1.336,1.589,0,.435,.435,rot)
      const sidePanel=(start,end)=>{
        const size=end-start
        if(size<.01)return
        box(m.paint,orange,side*1.234,2.166,(start+end)/2,.102,2.159,size)
        box(m.paint,0xe5dfd5,side*1.17,2.151,(start+end)/2,.024,2.106,size)
      }
      sidePanel(-len/2+(first?.36:.29),puerta(0,span)-.722)
      sidePanel(puerta(3,span)+.722,len/2-.28)
      for(let j=0;j<4;j++){
        const z=puerta(j,span),w=span-1.81
        for(const a of [-1,1]){
          box(m.metal,0x232b2f,side*1.276,2.145,z+a*.715,.098,2.133,.07)
          b.tube(m.rail,0xc6cfcf,side*soporte.poste,2.026,z+a*soporte.borde,.041,1.798,.041)
          b.tube(m.rail,0x879292,side*.749,1.182,z+a*soporte.borde,.064,.124,.064)
        }
        if(j<3){
          const center=z+span/2
          box(m.paint,orange,side*1.232,1.523,center,.113,.899,span-1.436)
          box(m.paint,0xe9e2d8,side*1.172,1.536,center,.02,.87,span-1.444)
          for(const edge of [-1,1]){
            box(m.paint,0x1f292f,side*1.246,2.544,center+edge*(w/2+.096),.109,1.245,.198)
            box(m.rail,0x9aa6a6,side*1.305,2.544,center+edge*(w/2+.022),.028,1.149,.041)
          }
          for(const dy of [-.597,.596]){
            box(m.matt,0x212829,side*1.248,2.54+dy,center,.116,.09,w+.043)
            box(m.rail,0x858785,side*1.301,2.54+dy,center,.028,.038,w+.037)
          }
          box(m.paint,orange,side*1.23,3.177,center,.116,.09,span-1.42)
          b.face(m.pane,0x9cbac1,side*1.261,2.54,center,w,1.15,rot)
          box(m.paint,0x1e242a,side*1.287,2.51,center,.039,1.112,.036)
          box(m.rail,0x737986,side*1.292,2.887,center,.026,.042,w)
          if(j!==1)for(let k=0;k<4;k++)box(m.matt,0x482817,side*1.296,1.555+k*.072,center,.027,.028,.8)
        }
        for(const sign of [-1,1]){
          const doors=(sign===1?right:left)[side>0?0:1]
          const y=z+sign*.347,sx=side*1.334
          doors.box(m.paint,0xd0c7b7,sx,1.569,y,.056,.923,.685)
          doors.box(m.paint,0xd0c7b7,sx,3.124,y,.056,.166,.685)
          for(const edge of [-1,1]){
            doors.box(m.metal,0xc9c3b7,sx,2.536,y+edge*.292,.05,1.03,.099)
            doors.box(m.matt,0x1b2025,sx,2.54,y+edge*.238,.063,1.06,.034)
            doors.box(m.matt,0x23292c,sx,2.539+edge*.506,y,.062,.045,.476)
          }
          doors.face(m.pane,0x94b5bd,sx,2.54,y,.47,.99,rot)
          doors.box(m.metal,0x3b4042,sx*1.019,2.158,z+sign*.018,.028,2.06,.028)
        }
        box(m.rail,0xe3e0db,1.334*side,1.087,z,.149,.051,1.49)
        box(m.lamp,0xffcc73,1.303*side,3.38,z,.057,.08,.2)
      }
    }
    if(first){
      const z=nose-.081
      for(const side of [-1,1]){
        const xp=side*1.312
        box(m.matt,0x151d21,xp,2.63,nose+.81,.025,1.27,1.09)
        box(m.glass,0x3a4e59,xp*1.008,2.64,nose+.81,.024,1.11,.93)
        box(m.rail,0x525a5a,xp*1.021,2.64,nose+1.04,.019,1.11,.03)
        box(m.rail,0xcab8ac,xp*1.025,1.98,nose+1.21,.031,.32,.037)
        box(m.matt,0x3d2a25,xp,2.133,nose+1.387,.025,2.47,.017)
        for(let j=0;j<7;j++)box(m.paint,0x481d0e,xp,1.428+j*.057,nose+.728,.027,.026,.586)
        for(let j=0;j<4;j++){
          b.tube(m.rail,0x91908a,side*(.375+.239*j),1.066,z-.074,.03,.033,.03,pi/2)
          box(m.matt,0x111719,side*.91,.62+j*.087,z-.052,.39,.038,.017)
        }
        box(m.paint,0x311c19,side*1.217,1.401,z,.015,1.11,.043)
        b.tube(m.rail,0x99867b,side*.381,.687,z-.197,.05,.29,.05,pi/2)
        b.tube(m.matt,0x25262b,side*.478,.476,z-.122,.059,.39,.06,0,0,side*.22)
      }
      b.soft(m.paint,0x212227,0,2.53,z,2.37,1.82,.069)
      b.face(front,0xffffff,0,2.644,z-.048,2.258,1.435,pi)
      b.soft(m.paint,0x272623,0,1.66,z,2.28,.383,.08)
      for(const side of [-1,1]){
        b.tube(m.rail,0x93989a,side*.911,1.69,z-.056,.3,.082,.3,pi/2)
        b.tube(m.lamp,0xfffbd8,side*.911,1.69,z-.1,.209,.068,.209,pi/2)
        b.tube(m.rail,0x858a8f,side*.661,1.684,z-.07,.192,.07,.192,pi/2)
        b.tube(m.lamp,0xffdd96,side*.661,1.684,z-.11,.133,.08,.133,pi/2)
        b.face(m.glow,0xffda88,side*.911,1.69,z-.182,1.44,1.44,pi)
        box(m.matt,0x1c1b1a,side*.92,.87,z,.48,.596,.082)
        b.tube(m.matt,0x262525,side*.92,.643,z+.213,.658,.413,.65,0,0,pi/2)
        box(m.rail,0xb0a9a1,side*.564,.74,z-.021,.069,.42,.078)
        b.rim(m.lamp,0xd13419,side*.435,1.64,z-.054,.173,.044,.02)
      }
      b.rim(m.metal,0x34302d,0,.71,z-.151,.49,.32,.589)
      b.soft(m.metal,0x453e34,0,.72,z-.44,.63,.41,.115)
      box(m.metal,0x74695c,0,.734,z-.515,.52,.3,.078)
      b.tube(m.matt,0x171a1d,0,.744,z-.588,.211,.16,.211,pi/2)
      for(const dx of [-.185,.185])for(const y of [.64,.815])b.tube(m.rail,0x9c907f,dx,y,z-.562,.048,.041,.048,pi/2)
      b.face(insignia,0xffffff,0,1.252,z-.081,.397,.397,pi)
      box(m.paint,0x762217,0,1.013,z-.021,2.42,.019,.052)
    }
    const car=b.finish()
    if(first)cabin(car,nose,m,orange)
    const a=left.map(q=>q.finish()),c=right.map(q=>q.finish())
    car.add(...a,...c)
    // Ancho exterior de caja (2.50 m) y envolvente superior (3.60 m sobre rodamiento).
    car.scale.x=2.5/2.55
    cars.push({car,a,c})
    group.add(car)
  }
  return {group,cars,update(track,s,door){
    cars.forEach(({car,a,c},i)=>{
      const mid=s+(opposite?1:-1)*carCenter(line.id,i)
      const f=track.frame(mid)
      position(car,f,opposite?track.other(mid):0,0,opposite?pi+track.otherYaw(mid):0)
      if(opposite)car.rotation.x=-f.pitch
      const open=track.area(mid).island?1:0
      for(let d=0;d<2;d++){
        a[d].position.z=d===open?-.695*door:0
        c[d].position.z=-a[d].position.z
      }
    })
  }}
}
