import {T,Batch,pi,sign,colorScale,texture} from './materials.js'
import {random,steel} from './model.js'
export function foliage(){
  const rand=random(8811)
  const map=texture(512,512,g=>{
    g.scale(2,2)
    for(let i=0;i<22;i++){
      const a=rand()*pi*2,dist=Math.sqrt(rand())*77
      const x=128+Math.cos(a)*dist,y=128+Math.sin(a)*dist
      g.lineWidth=1.1;g.strokeStyle='#6c6040'
      g.beginPath();g.moveTo(128,151);g.quadraticCurveTo((x+128)*.5,y+36,x,y);g.stroke()
      for(let k=0;k<84;k++){
        const angle=rand()*pi*2,r=Math.sqrt(rand())*34
        const l=Math.floor(35+rand()*40+(128-y)*.17)
        g.fillStyle='hsl('+(54+rand()*48)+', 22%, '+l+'%)'
        g.beginPath();g.ellipse(x+Math.cos(angle)*r,y+Math.sin(angle)*r,2.2+rand()*5.2,1.4+rand()*2.1,angle+rand()*.5,0,2*pi)
        g.fill()
      }
    }
  })
  const leaves=new T.MeshStandardMaterial({map,roughness:.94,alphaTest:.34,side:T.DoubleSide})
  leaves.userData.foliage=true
  return leaves
}
// Bifurcaciones en tres dimensiones. Una sola geometría cónica para todo el arbolado.
const branch=new T.CylinderGeometry(.28,.5,1,7,1,true)
const vertical=new T.Vector3(0,1,0)
function tree(batch,m,root,rng){
  const h=5.6+rng()*4.7, radius=h*(.24+rng()*.19),a0=rng()*2*pi
  const bark=[0x5a493a,0x52463a,0x6c6352][Math.floor(rng()*3)]
  const flower=rng()<.18
  const tint=flower?0x677743:[0x5b8940,0x669848,0x408061,0x487942][Math.floor(rng()*4)]
  function fork(a,b,width){
    const delta=b.clone().sub(a),length=delta.length()
    const q=new T.Quaternion().setFromUnitVectors(vertical,delta.normalize())
    const e=new T.Euler().setFromQuaternion(q,'YXZ'),p=a.clone().lerp(b,.5)
    batch.add(branch,m.matt,bark,p.x,p.y,p.z,width,length+width*.43,width,e.x,e.y,e.z)
  }
  function crown(p,w,tone,rotation){
    const col=colorScale(tone,1.35+rng()*.63)
    for(let j=0;j<3;j++){
      batch.face(m.leaves,col,p.x,p.y,p.z,w,w*(.63+rng()*.23),rotation+j*pi/3,j===1?-1.07:.8*rng()-.43)
    }
  }
  const trunk=root.clone().add(new T.Vector3(Math.sin(a0)*.29,h*.33,Math.cos(a0)*.28))
  const heart=trunk.clone().add(new T.Vector3(.44*rng()-.2,h*.28,rng()*.55-.25))
  fork(root,trunk,h*.061)
  fork(trunk,heart,h*.041)
  const count=6+Math.floor(rng()*3)
  for(let i=0;i<count;i++){
    const twist=a0+2.399963*i,k=i/(count-1)
    const start=trunk.clone().lerp(heart,k)
    const distance=radius*(1-k*.63)*(.7+rng()*.45)
    const joint=start.clone().add(new T.Vector3(Math.cos(twist)*distance*.48,h*(.12+rng()*.12),Math.sin(twist)*distance*.48))
    fork(start,joint,h*(.022-.009*k))
    for(const dir of [-1,1]){
      const angle=twist+dir*(.39+rng()*.62)
      const end=joint.clone().add(new T.Vector3(distance*.68*Math.cos(angle),(.09+rng()*.18)*h,distance*.68*Math.sin(angle)))
      fork(joint,end,h*.0095)
      crown(end,radius*(.88+rng()*.65),flower&&rng()>.38?0xc69cef:tint,angle)
    }
  }
}
export function cityWindows(seed){
  const rand=random(seed)
  return sign((g,w,h)=>{
    g.fillStyle='#bab8af';g.fillRect(0,0,w,h)
    for(let r=0;r<9;r++){
      const y=r*64
      g.fillStyle='#817e74';g.fillRect(0,y,w,4)
      g.fillStyle='#d0cdbf';g.fillRect(0,y+3,w,2)
      for(let x=6;x<w;x+=64){
        g.fillStyle='#44403d';g.fillRect(x-2,y+14,47,39)
        g.fillStyle=rand()<.095?'#ffd390':['#567384','#23333f','#354654','#2a3f46','#495e67'][Math.floor(rand()*5)]
        g.fillRect(x,y+16,43,34)
        if(rand()>.56){g.fillStyle='#ded9c060';g.fillRect(x,y+16,43,rand()*28)}
        g.fillStyle='#262b2e';g.fillRect(x+19,y+15,3,37)
        g.fillStyle='#837d75';g.fillRect(x-1,y+50,46,3)
      }
    }
  },512,576,true)
}
export function wayside(track,start,m,windows,night){
  const batch=new Batch(), rand=random(Math.abs(start+5423)*793)
  const ferro=steel(track.sim.line.id)
  let portal=false
  function run(d){
    const f=track.frame(d)
    function put(type,mat,color,x,y,w,h,l,rx=0,rz=0,yaw=0){
      batch[type](mat,color,f.x+f.c*x,f.y+y,f.z-f.h*x,w,h,l,f.pitch+rx,f.yaw+yaw,rz)
    }
    return {f,b:(...a)=>put('box',...a),o:(...a)=>put('ball',...a),c:(...a)=>put('tube',...a),
      face:(mat,color,x,y,w,h,yaw=0,rx=0)=>batch.face(mat,color,f.x+f.c*x,f.y+y,f.z-f.h*x,w,h,f.yaw+yaw,rx)}
  }
  // Cuatro perfiles por vía en rodamiento neumático, dos en férreo.
  for(let q=start;q<start+48;q+=3){
    const p=q+1.5,{b,face}=run(p),{platform,tunnel}=track.area(p)
    const light=platform?1:tunnel?.53:1
    const len=Math.max(2.8,Math.min(4.4,Math.hypot(...track.point(q+3).map((x,i)=>x-track.point(q)[i]))))+.09
    const other=track.other(p),mid=other/2,extra=-other-4
    b(m.gravel,colorScale(0x948886,light),mid,-.38,8.42+extra,.44,len+.18)
    b(m.worn,0x393734,mid,-.14,.45,.09,len)
    for(const x of [0,other]){
      const yaw=x===0?0:track.otherYaw(p)
      const rail=(...args)=>b(...args,len/Math.cos(yaw),0,0,yaw)
      for(const side of [-1,1]){
        rail(m.metal,0x665048,x+side*.72,.022,.13,.18)
        rail(m.rail,0xdddbcf,x+side*.72,.113,.093,.057)
        if(!ferro){
          rail(m.metal,0x988277,x+side*1.016,.035,.29,.15)
          rail(m.rail,0x9f9691,x+side*1.016,.125,.27,.04)
          rail(m.paint,0xab9f8c,x+side*1.321,.295,.075,.11)
        }
      }
    }
    if(!tunnel&&track.point(p)[1]<-.8){
      for(const side of [-1,1])b(m.wall,0x817d73,mid+side*(4.56+extra/2),1.63,.47,5.1,len+.25)
    }
    if(!platform&&tunnel){
      b(m.wall,0x6c6963,mid,5.03,9+extra,.44,len+.25)
      b(m.metal,0x373330,mid,4.73,1.1,.18,len+.1)
      for(const side of [-1,1]){
        const wall=mid+side*(4.32+extra/2)
        b(m.wall,0x8f8378,wall,2.29,.48,5.64,len+.25)
        b(m.worn,0x685e5b,wall-side*.3,.25,.8,.54,len+.12)
        b(m.wall,0x615d55,wall-side*.36,4.42,1.36,.37,len+.14,0,-side*pi/4)
        for(let j=0;j<6;j++)b(m.paint,[0x211e1c,0x373334,0x4b4a44,0x723a27,0x252627,0x343338][j],wall-side*.39,.82+.123*j,.089,.086,len+.14)
        b(m.metal,0x5b534b,wall-side*.37,3.35,.13,.14,len+.12)
        b(m.metal,0x767b75,wall-side*.35,1.18,.25,.95,.09)
        if((q%12+12)%12===(side===1?0:6)){
          const tint=side===1?0xffedc5:0xb1dcff
          b(m.metal,0x344041,wall-side*.32,2.65,.17,.28,1.76)
          b(m.lamp,tint,wall-side*.43,2.66,.09,.107,1.52)
          face(m.glow,tint,wall-side*.53,2.64,3.6,1.95,side===1?-.53:.53)
          b(m.matt,0x9a927d,wall-side*.43,1.98,.12,.39,.4)
        }
      }
      if(q%12===0){
        b(m.metal,0x4a463d,mid,4.69,7.7+extra,.23,.24)
        if(rand()>.65)b(m.metal,0x847c73,1.82,1.88,.37,1.04,.78)
      }
    }else if(!tunnel){
      portal=true
      b(m.worn,0x7e7b77,mid,-.84,9.7+extra,.66,len+.23)
      if(!platform){
        for(const side of [-1,1]){
          const x=mid+(4.26+extra/2)*side
          b(m.wall,0xb3b2ad,x,.27,.36,1.42,len+.14)
          b(m.rail,0xbabec0,x,1.37,.07,.083,len+.13)
          b(m.metal,0x999a98,x,1.2,.08,.55,.08)
          if(q%24===0){
            b(m.metal,0xa7a9af,x,2.99,.16,6.45,.16)
            b(m.metal,0xd5d1c8,x-.72*side,6.1,1.53,.11,.2)
            b(m.lamp,0xffeabe,x-1.32*side,6,.51,.12,.21)
          }
        }
        if(ferro){
          if(q%24===0)b(m.metal,0x596468,mid,5.63,8.6+extra,.18,.16)
          for(const x of [0,other])b(m.paint,0x51382a,x,4.43,.027,.035,len+.07,0,0,x===0?0:track.otherYaw(p))
        }
      }
      if(q%12===0)b(m.wall,0xacaba8,mid,-6.5,2.7,11,2)
    }
  }
  for(let j=0;j<64;j++){
    const p=start+j*.75+.375
    const {b}=run(p)
    for(const x of [0,track.other(p)]){
      b(m.matt,rand()>.72?0x6c6560:0x5c554d,x,-.075,2.66,.16,.26)
      if(j%2===0)for(const side of [-1,1]){
        b(m.metal,0x7a604d,x+side*.72,.024,.35,.1,.18)
        if(!ferro)b(m.paint,0x514d4a,x+side*1.305,.127,.09,.34,.11)
      }
    }
  }
  if(portal){
    for(const side of [-1,1]){
      for(let tier=0;tier<3;tier++)for(let j=0;j<3;j++){
        const d=start+j*16+rand()*6, {b,f,c,face}=run(d)
        const x=-2+side*(31+rand()*10+32*tier)
        const elevation=-f.y, h=7+rand()*(17+17*tier), width=11+rand()*6
        const palette=[0xa09283,0xc7a792,0xc0bcac,0xb5c6ca,0xc6beae,0xb37259,0xd6b17a,0x888d94]
        const tint=palette[Math.floor(rand()*palette.length)]
        b(m.matt,tint,x,elevation+h/2-2,15,h+4,width)
        b(m.worn,0xeee8da,x,elevation+h,15.3,.4,width+.3)
        const l=night?.59:1
        face(windows,colorScale(tint,l),x-side*7.52,elevation+h/2,width-.2,h-.7,-side*pi/2)
        for(const sideWall of [-1,1]){
          const dz=sideWall*(width*.5+.025)
          batch.face(windows,colorScale(tint,l*.87),f.x+x*f.c+dz*f.h,f.y+elevation+h/2,f.z-x*f.h+dz*f.c,14.85,h-.72,f.yaw+(sideWall===1?0:pi))
        }
        if(h>13){
          b(m.matt,0x898882,x,elevation+h+1.16,5.4,2.34,4.88)
          c(m.matt,0x2b3137,x+4.3,elevation+h+1,1.53,1.8,1.53)
          b(m.rail,0xe7e5dd,x+4.4,elevation+h+2.4,.07,4.9,.07)
        }
      }
      for(let j=0;j<7;j++){
        const {f,b}=run(start+(j+.14+rand()*.72)*48/7)
        const x=(side===-1?track.other(start+j*48/7)+2:-2)+side*(track.sim.line.id==='2'?14.88+rand()*.73:12+rand()*5.1)
        tree(batch,m,new T.Vector3(f.x+f.c*x,-.42,f.z-f.h*x),rand)
        b(m.worn,0x777570,-2+10*side,-f.y-.6,12,.45,17)
      }
    }
    const {b,f}=run(start+24)
    for(const side of [-1,1])b(m.worn,0x656466,-2+side*73,-f.y-1.28,134,1.5,71)
    if(track.sim.line.id==='2'){
      for(let step=0;step<48;step+=6){
        const {b,f}=run(start+step+3)
        for(const side of [-1,1]){
          b(m.matt,0x4b4e51,-2+side*9.3,-f.y-.351,9.57,.09,6.27)
          for(const u of [7.63,10.66])b(m.paint,0xefead9,-2+side*u,-f.y-.292,.09,.018,3.11)
          b(m.wall,0xada494,-2+14.33*side,-f.y-.22,.37,.26,6.11)
        }
      }
    }
    for(const x of [-23,19]){
      b(m.matt,0x424449,x,-f.y-.39,10,.07,51)
      b(m.matt,0xfbf1c1,x,-f.y-.34,.1,.045,51)
      for(let lane=-1;lane<=1;lane+=2){
        for(let i=0;i<6;i++)run(start+8*i).b(m.matt,0xbfbfb8,x+lane*3.1,-f.y-.32,.094,.038,2.8)
      }
    }
  }
  // Señal de cantón y placa de aproximación.
  if(start%192===0&&!track.area(start+10).platform){
    const {b,o,face}=run(start+10)
    b(m.metal,0x161a1d,1.64,1.36,.12,2.72,.15)
    b(m.matt,0x17191a,1.64,2.57,.34,1.14,.25)
    for(let i=0;i<3;i++)o(i===2?m.lamp:m.paint,i===2?0x45ff95:0x292825,1.64,2.87-.3*i,.21,.21,.21)
    face(m.glow,0x43ff98,1.64,2.27,1.95,1.95)
    b(m.lamp,0xebe7d4,1.64,1.74,.37,.24,.1)
  }
  return batch.finish()
}
