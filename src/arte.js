import {T,Batch,sign,pi} from './materials.js'
import {prepareTraffic} from './clima.js'
import {soporte,anillas,puerta} from './apoyos.js'
import {arquitectura} from '../datos/arquitectura.js'
import {GLTFLoader} from '../vendor/gltf.js'
import {clock,clamp,lengthOf,seatPlan,random} from './model.js'
import {stock,monitor} from './tv.js'
import {metro,paintMark} from './simbolos.js'
const loader=new GLTFLoader(),files=new Map()
const models=new Map()
function asset(name){
  if(files.has(name))return files.get(name)
  const p=loader.loadAsync('assets/'+(name.includes('/')?name:'l2/'+name)+'.glb').then(a=>{
    models.set(name,a.scene)
  }).catch(err=>{files.delete(name);console.warn('Modelo opcional',name,err.message)})
  files.set(name,p)
  return p
}
const stationKey=(line,i)=>(line==='2'?'':'red/'+line+'/')+String(i).padStart(2,'0')
let heights=[]
export async function prepareArt(s){
  const id=s.line.id
  const route=s.route.map(st=>stationKey(id,st.index))
  // Retener las piezas de cabina y las estaciones comunes al siguiente viaje.
  for(const [name,root] of models){
    if(name==='cabina'||name==='butaca'||route.includes(name))continue
    root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
    models.delete(name);files.delete(name)
  }
  const pending=[asset('cabina'),asset('butaca'),metro.decode().catch(()=>{})]
  if(s.route.some(st=>st.h!=='U'))pending.push(prepareTraffic())
  if(id==='2'&&!heights.length)pending.push(fetch('assets/l2/alturas.json').then(r=>r.json()).then(l=>{heights=l}))
  for(let k=0;k<4;k++)pending.push((async()=>{
    for(let i=k;i<route.length;i+=4)await asset(route[i])
  })())
  await Promise.all(pending)
}
export const roofHeight=i=>heights[i]
export const profile=(id,i)=>models.has(stationKey(id,i))?arquitectura[id]?.[i]:null
export function structure(group,i,line,m,island){
  const root=models.get(stationKey(line,i))
  if(!root)return
  if(island){
    const shell=new T.Group()
    shell.position.x=-5.28
    group.add(shell)
    group=shell
  }
  root.updateMatrixWorld(true)
  const matrix=new T.Matrix4()
  root.traverse(o=>{
    if(!o.isMesh)return
    if(line!=='2'&&o.geometry.attributes.uv&&!o.material.normalMap){
      const mat=o.material
      const source=/Piedra|Concreto|Basalto/.test(mat.name)?m.wall:/Acero|Aluminio|Perfil/.test(mat.name)?m.metal:null
      if(source){
        mat.normalMap=source.normalMap
        mat.normalScale.setScalar(source===m.wall?.25:.11)
        mat.needsUpdate=true
      }
    }
    if(o.name.startsWith('Acceso')){
      const details=o.clone()
      details.receiveShadow=true
      group.add(details)
    }
    else{
      const mesh=new T.InstancedMesh(o.geometry,o.material,17)
      for(let j=-8;j<=8;j++)mesh.setMatrixAt(j+8,matrix.makeTranslation(0,0,j*10).multiply(o.matrixWorld))
      mesh.receiveShadow=true
      group.add(mesh)
    }
  })
}
export function cockpit(){
  const group=models.get('cabina')?.clone(true)||new T.Group()
  const handle=[],lcd=[]
  group.traverse(o=>{if(o.name.startsWith('Palanca'))handle.push(o)})
  for(const [x,width] of [[-.355,.331],[.068,.349],[.482,.282]]){
    const mat=sign(()=>{},512,248)
    const panel=new T.Mesh(new T.PlaneGeometry(width,.155),mat)
    panel.position.set(x,-.356,-.887)
    panel.userData.unique=true;panel.userData.materials=[mat]
    group.add(panel)
    lcd.push(mat)
  }
  let key=''
  return {group,update(s){
    const shift=s.manual?s.notch:clamp(s.accel*5,-7,5)
    for(const piece of handle)piece.position.z=-.014*shift
    const state=[Math.round(s.v),s.lever,Math.round(s.distance),s.phase,Math.floor(s.clock),s.load,s.current.n].join('/')
    if(state===key)return
    key=state
    lcd.forEach(({map},idx)=>{
      const g=map.image.getContext('2d')
      const label=(value,x,y,size,hue='#e7feff',w=459)=>{
        g.fillStyle=hue;g.font='bold '+size+'px Arial';g.fillText(value,x,y,w)
      }
      g.fillStyle='#0d1c26';g.fillRect(0,0,512,248)
      g.fillStyle='#214051';g.fillRect(0,0,512,49)
      if(idx===0){
        label('LÍNEA  '+s.line.id+'    /    '+clock(s.clock),19,35,29)
        g.fillStyle=s.line.color;g.fillRect(16,61,103,103)
        g.fillStyle='#fff';paintMark(g,s.current,24,69,87)
        label('ESTACIÓN',140,92,22,'#8fbac5')
        label(s.current.n.split('/')[0],140,141,41,'#fff',358)
        label('DESTINO   '+s.route.at(-1).n.split('/')[0].toUpperCase(),18,218,29,'#ffbe55')
      }else if(idx===1){
        label('VELOCIDAD',20,35,27)
        label('LÍMITE   '+s.limit,325,35,24,'#ffbe55')
        label(String(Math.round(s.v)).padStart(2,'0'),26,175,143,s.v>s.limit?'#ff7759':'#b6fce6')
        label('km/h',197,168,34)
        label(s.manual?s.lever:s.auto?'AUTO':'ASIST.',305,147,64,'#ffbf4d',178)
        for(let i=0;i<33;i++){
          g.fillStyle=i<=s.v/2.5?'#50e6bb':'#355361';g.fillRect(26+14*i,197,11,27)
        }
      }else{
        label('CONTROL DEL TREN',19,35,27)
        label(s.door>.03?'PUERTAS ABIERTAS':'PUERTAS CERRADAS',18,98,34,s.door>.03?'#ffbb57':'#94f7bf')
        for(let k=0;k<(s.line.id==='12'?7:['4','6'].includes(s.line.id)?6:9);k++){
          g.fillStyle=s.door>.03?'#ffc465':'#89eacb';g.fillRect(23+k*52,122,46,34)
          g.fillStyle='#294552';g.fillRect(32+k*52,126,27,11)
        }
        label(Math.max(0,Math.round(s.distance))+' m     ·     '+s.load+' A BORDO',20,221,35)
      }
      map.needsUpdate=true
    })
  }}
}
export function market(batch,st,island){
  const variants=[['TAMALES','¡Pásele, güerita!','DE MOLE Y DE RAJAS',0xb23320],['ALEGRÍAS','¡Llévese dos!','DE AMARANTO',0x22746a],['CHICLES','¡Sí hay cambio!','DOS POR CINCO',0x9c3264],['AGÜITAS','¡Hay de horchata!','FRÍAS, FRÍAS',0x266ead]]
  const [title,quip,tag,col]=variants[st.index%4]
  const label=sign((g,w,h)=>{
    g.fillStyle='#ffdd82';g.fillRect(0,0,w,h)
    g.fillStyle='#852819';g.font='800 86px Barlow,Arial';g.textAlign='center';g.fillText(title,256,94,456)
    g.font='bold 34px Arial';g.fillText(tag,256,143,458)
    g.fillStyle='#0b3535';g.fillRect(9,160,w-18,72)
    g.fillStyle='#fff7d4';g.font='italic bold 42px Georgia';g.fillText(quip,256,211,463)
  },512,240)
  const m=batch.m,b=(...a)=>batch.soft(...a)
  for(const z of [-64.7,-24.7,35.3,65.3]){
    const x=island?-5.19:5.19
    b(m.paint,col,x,1.61,z,.683,.69,1.38)
    b(m.rail,0xbbc3c5,x,1.966,z,.758,.045,1.48)
    batch.face(label,0xffffff,x+(island?.353:-.353),1.61,z,1.29,.6,island?pi/2:-pi/2)
    for(const side of [-1,1]){
      batch.tube(m.matt,0x222222,x,1.264,z+side*.53,.298,.693,.298,0,0,pi/2)
      b(m.rail,0xbed4da,x+.28,2.39,z+.69*side,.034,.91,.034)
    }
    for(let j=0;j<8;j++){
      b(m.paint,j%2?0xfff1c7:col,x,2.88,z-.7+j*.2,.936,.047,.202)
      b(m.paint,j%2?0xfff1c7:col,x-.464,2.81,z-.7+j*.2,.034,.139,.202)
    }
    for(let j=0;j<3;j++){
      const zp=z+.43*(j-1)
      if(st.index%4===0){
        batch.tube(m.rail,0xc9d0cb,x,2.146,zp,.377,.339,.377)
        batch.tube(m.metal,0xb8bcb7,x,2.318,zp,.41,.035,.41)
        b(m.matt,0x383533,x,2.359,zp,.111,.049,.046)
      }else{
        for(let q=0;q<4;q++)b(m.paint,[0xdda53b,0x8cd782,0xef553e][j],x,2.018+.057*q,zp,.35,.053,.28)
      }
    }
  }
}
const handles=new T.TorusGeometry(soporte.radio,.013,8,22)
// Microrrelieve y marcas de uso sobre plástico moldeado. Tornillería y soportes aparte.
function plastic(age){
  const rng=random(365+age),n=256,bytes=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const q=(y*n+x)*4
    const scuff=Math.abs(Math.sin(x*.087+y*.13+Math.sin(y*.08)))>.994&&rng()<age*.21
    bytes[q]=128+(rng()-.5)*(scuff?93:19)
    bytes[q+1]=128+(rng()-.5)*(scuff?58:19)
    bytes[q+2]=254
    bytes[q+3]=255
  }
  const normalMap=new T.DataTexture(bytes,n,n)
  normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping
  normalMap.magFilter=T.LinearFilter;normalMap.minFilter=T.LinearMipmapLinearFilter
  normalMap.generateMipmaps=true;normalMap.needsUpdate=true
  const roughnessMap=new T.DataTexture(bytes.map((v,j)=>j%4===1?Math.min(255,Math.round(v*1.47+49*rng())):v),n,n)
  roughnessMap.wrapS=roughnessMap.wrapT=T.RepeatWrapping
  roughnessMap.generateMipmaps=true;roughnessMap.minFilter=T.LinearMipmapLinearFilter;roughnessMap.magFilter=T.LinearFilter
  roughnessMap.needsUpdate=true
  return new T.MeshStandardMaterial({roughness:[.31,.42,.61][age],metalness:0,normalMap,roughnessMap,normalScale:new T.Vector2(.38+age*.24,.38+age*.24)})
}
const finishes=[plastic(0),plastic(1),plastic(2)]
export function butaca(b,m,s,x,y,z,col,scale=1,age=1){
  const asset=models.get('butaca')
  if(!asset)return false
  for(const piece of asset.children){
    const seat=piece.name==='Concha'
    if(seat&&!piece.geometry.attributes.uv){
      const v=piece.geometry.attributes.position,uv=new T.BufferAttribute(new Float32Array(v.count*2),2)
      for(let i=0;i<v.count;i++)uv.setXY(i,v.getX(i)*1.7,(v.getY(i)-v.getZ(i))*1.7)
      piece.geometry.setAttribute('uv',uv)
    }
    if(piece.isMesh)b.add(piece.geometry,seat?finishes[age]:m.rail,seat?col:0xa7a9aa,x,y,z,scale,1,1,0,-s*pi/2,0)
  }
  return true
}
export function saloon(line,m,car){
  const batch=new Batch(),left=[new Batch(),new Batch()],right=[new Batch(),new Batch()],len=lengthOf(line.id,car-1),rows=seatPlan(line.id,car-1),span=(len-1.26)/4
  const b=(...args)=>batch.box(...args)
  b(m.floor,0x797570,0,1.054,0,2.68,.142,len)
  b(m.paint,0xf1ead5,0,3.36,0,2.67,.14,len)
  b(m.metal,0x72716c,0,3.27,0,.43,.06,len)
  const classic=stock(line.id)==='clásico',fresh=stock(line.id)==='nuevo'
  const plate=sign((g,w,h)=>{
    g.fillStyle='#f1efe2';g.fillRect(0,0,w,h)
    g.fillStyle='#201e1a';g.font='bold 53px Arial';g.fillText('CARRO  '+String(car).padStart(2,'0')+'      ·      LÍNEA  '+line.id,35,84,920)
    if(metro.naturalWidth)g.drawImage(metro,872,12,106,106)
  })
  for(const s of [-1,1]){
    const end=s*(len/2-.07)
    b(m.paint,0xd8d8cc,0,2.2,end,2.64,2.24,.128)
    b(m.metal,0x747578,0,2.16,end-s*.08,.82,2.09,.068)
    b(m.paint,0x1c2b2d,0,2.45,end-s*.13,.61,.84,.027)
    if(!classic)monitor(batch,m,0,2.67,end-s*.23,s<0?0:pi,1.16)
    batch.face(plate,0xffffff,0,3.112,end-s*.16,1.32,.16,s<0?0:pi)
    b(m.lamp,fresh?0xe3f9ff:classic?0xffdb99:0xfff5de,s*.73,3.253,0,.21,.068,len)
    for(const z of anillas(len)){
      batch.add(handles,m.paint,classic?0xf1e3c6:0xf5b432,s*soporte.riel,soporte.aro,z,1,1,1)
      batch.soft(m.matt,0x535854,s*.59,2.918,z,.043,.151,.023)
      batch.tube(m.rail,0x9aadaf,s*.59,2.98,z,.066,.053,.066,pi/2)
      if(Math.round(z/1.13)%3===0)batch.tube(m.rail,0xbbc3cc,s*.59,3.115,z,.036,.268,.036)
    }
    batch.rim(m.paint,classic?0xddcfb4:0xe0e0d8,s*1.158,3.201,0,.294,.294,len-.15,0,0,s*.65)
    batch.tube(m.rail,0xc7ced0,s*soporte.riel,soporte.altura,0,.045,len,.045,pi/2)
    for(let j=0;j<4;j++){
      const z=puerta(j,span)
      for(const half of [-1,1]){
        const d=(half===1?right:left)[s>0?0:1],zc=z+.333*half
        for(const [h,y] of [[.91,1.57],[.24,3.173]])d.box(m.metal,0xc4c9c7,s*1.268,y,zc,.07,h,.664)
        d.face(m.pane,0x9fbdc1,s*1.263,2.538,zc,.493,1.035,s*pi/2)
        for(const v of [-1,1])d.box(m.metal,0xadb2af,s*1.268,2.54,zc+.286*v,.07,1.03,.092)
        d.box(m.matt,0x222629,s*1.218,2.2,z+.023*half,.04,2.18,.039)
        b(m.metal,0xabadad,s*1.26,2.21,z+.7*half,.12,2.16,.072)
        batch.tube(m.rail,0xbbc9ca,s*soporte.poste,2.026,z+soporte.borde*half,.039,1.798,.039)
        batch.tube(m.rail,0xb8bbb6,s*.747,1.184,z+.801*half,.081,.122,.081)
        batch.tube(m.rail,0xc3cbcc,s*.678,2.947,z+.801*half,.04,.185,.04,0,0,s*1.18)
        batch.ball(m.rail,0xb8c8cc,s*.747,2.915,z+.801*half,.051,.051,.051)
      }
    }
    for(let j=-2;j<=2;j++){
      const z=j*span+.21,w=span-1.39
      b(m.paint,0xe4dfce,s*1.28,1.581,z,.112,.922,w)
      b(m.paint,0xe4dfce,s*1.28,3.171,z,.112,.251,w)
      batch.face(m.pane,0x9fbdc1,s*1.25,2.55,z,w,1.053,s*pi/2)
      for(const off of [-1,1])b(m.matt,0x3a3834,s*1.25,2.552,z+off*w*.44,.094,1.085,.34)
      b(m.matt,0x303131,s*1.224,2.031,z,.13,.059,w)
      b(m.matt,0x303131,s*1.224,3.071,z,.13,.059,w)
      b(m.paint,line.color,s*1.209,3.158,z,.023,.079,w)
      for(const [ix,zz] of rows[j+2].entries()){
        const k=ix%5-2
        const hue=classic?[0xb85420,0xcc6929,0xcd6026,0xcf642d,0xc05f2a][k+2]:fresh?(k===-2?0xc6466a:0x218080):0xee6224
        if(butaca(batch,m,s,s*.737,1.125,zz,hue,1,classic?2:fresh?0:1))continue
        if(classic){
          const ochre=[0xb95024,0xd17833,0xbc5927,0xcf702b,0xc45f28][k+2]
          b(m.worn,ochre,s*1.006,1.549,zz,.494,.098,.47)
          b(m.worn,ochre,s*1.17,1.814,zz,.106,.51,.467,0,0,-s*.148)
          b(m.worn,0xcb733c,s*.801,1.599,zz,.093,.058,.47)
          b(m.metal,0x757778,s*1.013,1.366,zz,.331,.251,.47)
          for(let h=-1;h<=1;h++)b(m.paint,0x633c22,s*1.103,1.865,zz+h*.08,.013,.122,.016,0,0,-s*.14)
        }else{
          const tint=fresh?(k===-2?0xd94c73:0x258c91):0xe66023
          b(m.paint,tint,s*1.006,1.551,zz,.496,.143,.451)
          b(m.paint,tint,s*1.192,1.799,zz,.119,.479,.451,0,0,-s*.12)
          b(m.metal,0x858c8c,s*1.013,1.326,zz,.143,.34,.18)
          if(fresh)b(m.rail,0xd5d9d2,s*1.145,2.016,zz,.038,.058,.35)
        }
      }
    }
  }
  const group=batch.finish(),l=left.map(q=>q.finish()),r=right.map(q=>q.finish())
  group.add(...l,...r)
  group.scale.x=2.5/2.67
  const light=new T.PointLight(classic?0xffdeac:fresh?0xe1f3ff:0xfff3dc,classic?3.4:4.45,7,1.7)
  light.position.set(0,3,-.7);group.add(light)
  return {group,doors(q,island){
    for(let i=0;i<2;i++){
      l[i].position.z=(island?1:0)===i?-.668*q:0
      r[i].position.z=-l[i].position.z
    }
  }}
}
