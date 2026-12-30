// Sala de Delicias para la secuencia de Control Central. Los operadores
// usan el mismo esqueleto que los ocupantes del tren y el ciclo de teclado.
import {T,Batch,sign,environment,pi,palette} from '../src/materials.js'
import {actors,preparePeople} from '../src/people.js'
export async function sala(width=1440,height=576){
  const {sin,cos}=Math
  await preparePeople(false)
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(width,height,false)
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.19
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,width/height,.03,60)
  scene.background=new T.Color(0x0e202d);scene.environment=environment();scene.environmentIntensity=.55
  scene.add(new T.HemisphereLight(0xfff1df,0x617c90,1.58))
  const m=palette(),b=new Batch(),box=(...a)=>b.box(...a),smooth=(...a)=>b.soft(...a)
  const atlas=sign(()=>{},2048,640)
  const screen=sign(()=>{},768,480)
  box(m.floor,0x4f605f,0,-.09,1,26,.18,16)
  box(m.wall,0x153243,0,2.99,5,22,6,.3)
  box(m.metal,0x41515c,0,4.93,0,24,.22,13)
  for(const x of [-8,8])box(m.wall,0x294453,x,2.42,1,.2,5,12)
  for(let k=-8;k<=8;k++){
    box(m.lamp,0xffefce,k*1.07,4.756,.72,.127,.051,9.51)
    box(m.rail,0x434e51,k*1.07+.13,4.721,.72,.08,.051,9.51)
  }
  box(m.paint,0x141b21,0,2.614,4.63,14.2,3.86,.242)
  box(m.lamp,0xff6b21,0,4.54,4.51,14.2,.055,.11)
  b.face(atlas,0xffffff,0,2.64,4.48,13.86,3.61,pi)
  const desks=[]
  for(let row=0;row<2;row++){
    for(let col=-3;col<=3;col++){
      const x=col*1.94+(row?.91:0),z=row*2.01
      desks.push({x,z})
      box(m.paint,0x16262c,x,.339,z+.92,1.86,.68,.356)
      smooth(m.metal,0x49626e,x,.727,z+.68,1.921,.105,.826)
      box(m.paint,0xe66f24,x,.738,z+.262,1.876,.022,.023)
      box(m.matt,0x0f1f25,x,.79,z+.477,.598,.03,.207)
      for(let j=-6;j<=6;j++)for(let k=0;k<4;k++)
        box(m.paint,k===3?0x98a3a1:0x596b72,x+j*.043,.811,z+.409+k*.043,.038,.013,.038)
      for(const s of [-1,1]){
        const cx=x+s*.374
        const a=s*.13
        smooth(m.matt,0x151e24,cx,1.154,z+.845,.756,.507,.057,0,a)
        box(m.rail,0xabbec0,cx,.906,z+.865,.074,.26,.045)
        b.face(s>0?screen:atlas,0xffffff,cx,1.156,z+.805,.712,.45,pi+a)
        for(let j=0;j<5;j++)box(m.lamp,j===0?0xff5020:0x6feab6,x+.617+j*.052,.791,z+.47,.033,.031,.045)
      }
      b.tube(m.rail,0xa8b9bf,x,.227,z,.102,.41,.102)
      b.tube(m.metal,0x26282f,x,.047,z,.507,.082,.507)
      smooth(m.matt,0x182832,x,.413,z,.527,.118,.514)
      b.rim(m.matt,0x253842,x,.804,z-.201,.501,.652,.146,-.064)
      b.rim(m.metal,0x111c27,x,.805,z-.225,.359,.62,.133,-.064)
      for(let h=0;h<4;h++)box(m.matt,0x465663,x,.612+h*.091,z-.298,.329,.011,.019)
      b.tube(m.paint,col%2===0?0xd26233:0xf3e6cf,x-.666,.869,z+.459,.082,.151,.082)
      b.tube(m.matt,0x2d1515,x-.666,.947,z+.459,.072,.007,.072)
    }
  }
  scene.add(b.finish())
  const people=actors(scene,desks.length,m,17,['architect','florist','man','woman','dancer','officer','ceramist','photographer','bookseller','violinist','busdriver'])
  for(const x of [-4,-2,0,2,4]){
    const l=new T.PointLight(0x8adbff,2.25,2.26,1.74)
    l.position.set(x,1.53,.684);scene.add(l)
  }
  const main=new T.DirectionalLight(0xffd194,1.96)
  main.position.set(-2,5,-1);scene.add(main)
  const colors=['#ff6caa','#65a8fa','#d5e340','#77e9c6','#ffd633','#f45c46','#ffa429','#1fe88c','#ef8e6e','#cf89d9','#69cb85','#f2c766']
  function panel(mat,t,mini){
    const c=mat.map.image,g=c.getContext('2d'),w=c.width,h=c.height
    g.fillStyle='#071726';g.fillRect(0,0,w,h)
    g.fillStyle='#143448';g.fillRect(0,0,w,81)
    g.fillStyle='#fa8332';g.fillRect(23,14,54,54)
    g.fillStyle='#fff8d7';g.font='800 54px Barlow,Arial';g.fillText('M',29,60)
    g.font='800 40px Barlow,Arial';g.fillText(mini?'REGULACIÓN    /    EN SERVICIO':'CONTROL CENTRAL     /     DELICIAS                                       METRO CIUDAD DE MÉXICO',98,56,w-133)
    for(let j=0;j<(mini?4:12);j++){
      const x=mini?15:35+j%2*1013,y=mini?124+j*94:133+Math.floor(j/2)*84
      const n=mini?13:19
      g.fillStyle=colors[j];g.fillRect(x,y-24,65,54)
      g.font='bold 35px Arial';g.fillStyle='#091522';g.fillText(['1','2','3','4','5','6','7','8','9','A','B','12'][j],x+17,y+15)
      g.fillStyle=colors[j]
      for(const dy of [-8,9])g.fillRect(x+99,y+dy,n*42,4)
      for(let i=0;i<=n;i++){
        g.fillStyle='#a4bcc0';g.fillRect(x+99+i*42,y-12,5,26)
        g.fillStyle=colors[j];g.fillRect(x+96+i*42,y-24,11,8)
      }
      for(let k=0;k<6;k++){
        const p=(t/8+(k+j*.26)/6)%1,xx=x+99+Math.floor(p*n)*42
        g.fillStyle=k===2&&j%3===0?'#ff7441':'#f4ffdd'
        g.shadowColor=g.fillStyle;g.shadowBlur=14;g.fillRect(xx-12,y+(k%2?-12:4),32,12);g.shadowBlur=0
      }
    }
    mat.map.needsUpdate=true
  }
  return {canvas:renderer.domElement,draw(t){
    const a=2*pi*t/8
    people(t,put=>desks.forEach(({x,z},i)=>put(i,x,0,z,0,0,0,true,8)))
    panel(atlas,t,false);panel(screen,t,true)
    camera.position.set(1.31+.38*sin(a),1.62+.064*cos(a),-2.02+.13*sin(a))
    camera.lookAt(-.25+.22*sin(a),1.41,1.36)
    renderer.render(scene,camera)
    return renderer.domElement
  }}
}
