import {T,Batch,sign,pi,position} from './materials.js'
import {carCount,lengthOf,carCenter,steel,random} from './model.js'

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
function glazing(seed){
  const rand=random(seed)
  return sign((g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,'#403d35');sky.addColorStop(.1,'#ffe6af');sky.addColorStop(.22,'#b5afa2');sky.addColorStop(.47,'#6c756e');sky.addColorStop(1,'#263238')
    g.fillStyle=sky;g.fillRect(0,0,w,h)
    for(const x of [32,283,431]){
      g.fillStyle='#464b4e';g.fillRect(x,80,92,160)
      g.fillStyle='#cac594';g.fillRect(x-7,15,5,275)
      g.fillStyle='#71726b';g.fillRect(x-2,15,4,275)
    }
    g.fillStyle='#fff9ce';g.fillRect(0,17,w,13)
    for(let i=0;i<3;i++){
      const x=rand()*w,y=100+rand()*68
      g.fillStyle=['#302d27','#403a39','#3f4649'][i]
      g.beginPath();g.ellipse(x,y,29,35,0,0,2*pi);g.fill()
      g.beginPath();g.roundRect(x-58,y+32,116,204,35);g.fill()
    }
    g.fillStyle='#e6fcff24';g.transform(1,0,.35,1,0,0);g.fillRect(14,0,34,h);g.fillRect(61,0,17,h)
  },512,290,true)
}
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
  const front=fascia(dest),windows=[glazing(13),glazing(79),glazing(49)]
  const interior=sign((g,w,h)=>{
    const gradient=g.createLinearGradient(0,0,0,h)
    for(const [p,c] of [[0,'#726655'],[.25,'#cebfa1'],[.67,'#75634d'],[.68,'#45382f'],[1,'#171b1d']])gradient.addColorStop(p,c)
    g.fillStyle=gradient;g.fillRect(0,0,w,h)
    g.fillStyle='#fff2bb';g.fillRect(0,32,w,14)
    for(const x of [0,141]){
      g.fillStyle='#282a28';g.fillRect(x,97,116,164)
      g.fillStyle='#414345';g.fillRect(x+8,105,100,142)
      g.fillStyle='#d84915';g.fillRect(x,273,115,34)
    }
    for(const x of [23,215]){
      g.fillStyle='#353b37';g.fillRect(x,48,9,287);g.fillStyle='#d3cabb';g.fillRect(x+3,49,3,285)
    }
  },256,384,true)
  const insignia=sign((g,w,h)=>{if(metro.naturalWidth)g.drawImage(metro,0,0,w,h)},256,256)
  const kind=stock(line.id)
  const orange=kind==='clásico'?0xe26625:kind==='nuevo'?0xf24f10:0xf34c0a
  for(let i=0;i<count;i++){
    const len=lengthOf(line.id,i),first=i===0,span=(len-1.26)/4, nose=-len/2+.16
    const b=new Batch(),left=[new Batch(),new Batch()],right=[new Batch(),new Batch()]
    const box=(...a)=>b.box(...a)
    const long=len-(first?1.08:.62)
    b.soft(m.paint,orange,0,2.21,first?.23:0,2.55,2.79,long)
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
      box(m.paint,0x303234,1.269*side,2.62,.27,.026,1.29,len-1.17)
      box(m.rail,0xcdcecd,1.278*side,1.08,.25,.042,.07,len-1.08)
      box(m.paint,fer?0xe9e6cd:0xe93904,1.285*side,1.36,.21,.024,.17,len-1.26)
      for(let j=0;j<4;j++){
        const z=(j-1.5)*span+.21
        const w=span-1.81
        box(m.matt,0x242524,side*1.286,2.149,z,.047,2.21,1.47)
        b.face(interior,0xffffff,side*1.312,2.17,z,1.34,2.1,rot)
        if(j<3){
          const center=z+span/2
          box(m.rail,0x8e8f8d,side*1.288,2.53,center,.034,1.21,w+.1)
          b.face(windows[(j+i)%3],0xffffff,side*1.312,2.54,center,w-.015,1.105,rot)
          box(m.paint,0x222529,side*1.322,2.51,center,.021,1.11,.032)
          box(m.paint,0x4a4740,side*1.316,2.89,center,.026,.038,w)
          if(j!==1) for(let k=0;k<4;k++)box(m.matt,0x482817,side*1.293,1.555+k*.072,center,.027,.028,.8)
        }
        for(const sign of [-1,1]){
          const doors=(sign===1?right:left)[side>0?0:1]
          const y=z+sign*.347
          const sx=side*1.329
          doors.box(m.paint,0xd0c7b7,sx,2.15,y,.048,2.13,.685)
          doors.soft(m.paint,0x24292b,sx*1.022,2.535,y,.025,1.067,.53)
          doors.face(windows[j%3],0xccccbb,sx*1.037,2.541,y,.46,.971,rot)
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
  return {group,update(track,s,door){
    cars.forEach(({car,a,c},i)=>{
      const mid=s+(opposite?1:-1)*carCenter(line.id,i)
      const f=track.frame(mid)
      position(car,f,opposite?track.other(mid):0,0,opposite?pi+track.otherYaw(mid):0)
      if(opposite)car.rotation.x=-f.pitch
      const open=track.area(mid).island?1:0
      for(let d=0;d<2;d++){
        a[d].position.z=d===open?-.639*door:0
        c[d].position.z=-a[d].position.z
      }
    })
  }}
}
