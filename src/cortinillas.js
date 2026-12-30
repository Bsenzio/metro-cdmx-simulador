// Dibujo vectorial de las diez cortinillas. Un ciclo dura 1.6 s.
// El juego comparte la animación entre las televisiones. El visor usa los GIF exportados.
export const temas=['juego','ajolote','taco','tren','lluvia','taxi','peso','tianguis','lucha','ovni']
const tones=[
  ['#005e6a','#039b85'],['#025190','#089ec6'],['#bc3218','#f0661e'],['#0a3798','#105ebf'],
  ['#294277','#4261a5'],['#76205d','#c43a81'],['#005a50','#038268'],['#832434','#cc4c52'],
  ['#662090','#a946bf'],['#1b1958','#463599']
]
export function cortina(g,i,frame){
  g.save()
  const t=(frame%16)/16,a=t*Math.PI*2,pi=Math.PI,D='#09213c',Y='#ffd454',W='#fff3cb',R='#ea422e',P='#fe97b2',G='#53c964'
  const sin=Math.sin,cos=Math.cos,pulse=sin(a),hop=Math.abs(pulse)
  function paint(color,edge=5){
    g.fillStyle=color;g.fill()
    if(edge){g.strokeStyle=D;g.lineWidth=edge;g.stroke()}
  }
  function path(points,color,edge){
    g.beginPath()
    for(let j=0;j<points.length;j+=2)g[j?'lineTo':'moveTo'](points[j],points[j+1])
    g.closePath();paint(color,edge)
  }
  function oval(x,y,w,h,c,edge,tilt=0){
    g.beginPath();g.ellipse(x,y,w,h,tilt,0,2*pi);paint(c,edge)
  }
  function box(x,y,w,h,c,r=3,edge){
    g.beginPath();g.roundRect(x,y,w,h,r);paint(c,edge)
  }
  function rotate(x,y,angle,fn){g.save();g.translate(x,y);g.rotate(angle);fn();g.restore()}
  function eyes(x,y,d){
    for(const sign of [-1,1]){
      oval(x+sign*d,y,6,frame===10?1:9,D,0)
      if(frame!==10)oval(x+sign*d+1,y-3,2,2,W,0)
    }
    g.strokeStyle=D;g.lineWidth=4;g.beginPath();g.arc(x,y+6,8,.07*pi,.93*pi);g.stroke()
  }
  g.lineCap=g.lineJoin='round'
  box(0,0,256,256,tones[i][0],0,0)
  rotate(128,128,a/12,()=>{
    for(let k=0;k<12;k++){
      g.rotate(pi/6)
      path([0,0,220,-28,220,28],tones[i][1],0)
    }
  })
  for(let j=0;j<9;j++){
    const w=3+2*sin(a+j*2)
    rotate(128+105*cos(j*.7),128+106*sin(j*.7),j*.7,()=>path([0,-2*w,w,0,0,2*w,-w,0],W,0))
  }
  oval(128,220,73-hop*13,9,'#03163877',0)
  if(i===0){
    for(const d of [-1,1])rotate(128+d*43,129-d*pulse*18,d*(.3+.13*pulse),()=>{
      box(-36,-71,72,142,D,11);box(-36,-76,72,142,W,11)
      box(-33,-6,66,3,D,0,0)
      for(const x of [-18,18])for(const y of [-57,-25,16,48])oval(x,y,6,6,D,0)
      oval(0,-40,6,6,R,0)
      if(d>0)oval(0,32,6,6,R,0)
    })
  }else if(i===1){
    for(let j=0;j<7;j++)oval(28+j*33+7*sin(a+j),250-(t*255+j*37)%255,5,5,'#c8faff88',1)
    rotate(128,126+pulse*11,.09*cos(a),()=>{
      for(const d of [-1,1])for(let k=-1;k<2;k++)rotate(d*48,k*23,d*(k*.53+.13*sin(a+k)),()=>{
        oval(d*29,0,32,11,'#e33d76',4)
      })
      oval(0,0,74,57,P);oval(0,-38,29,8,'#ffd6da',0)
      for(const d of [-1,1])oval(45*d,19,12,7,'#ee4f7a',0)
      eyes(0,3,30)
    })
  }else if(i===2){
    rotate(128,146-hop*26,pulse*.18,()=>{
      oval(0,42,103,19,W)
      g.beginPath();g.arc(0,21,87,pi,2*pi);g.closePath();paint('#e48c2c')
      for(let j=0;j<9;j++)oval(-78+j*19,-20-16*sin(j*.4)+4*sin(a+j),15,13,j%2?R:G,3)
      g.beginPath();g.arc(-3,34,89,pi,2*pi);g.closePath();paint(Y)
      eyes(0,-9,31)
      for(let j=0;j<5;j++)oval(-64+j*27,21,4,2,'#de8831',0)
    })
  }else if(i===3||i===5){
    for(let j=0;j<4;j++)box(((j*94-t*376+376)%376)-65,199,56,8,W,1,0)
    rotate(128,135-hop*5,0,()=>{
      if(i===3){
        box(-72,-94,144,147,'#f46416',24)
        box(-60,-75,120,72,D,11)
        box(-49,-68,98,12,Y,3,0)
        box(-49,-49,98,37,'#6bb7d4',3,0)
        path([-37,-49,-21,-49,-40,-12,-49,-12],W,0)
        box(-4,-49,8,40,D,0,0)
        box(-21,19,42,39,D,3)
        for(const d of [-1,1]){
          oval(d*45,23,13,13,hop>.6?W:Y,4)
          box(d*48-12,53,24,15,D)
        }
      }else{
        box(-32,-83,64,26,Y,6)
        path([-78,-11,-44,-65,41,-65,83,-11],W)
        path([-58,-14,-35,-52,32,-52,66,-14],'#69bed5')
        box(-4,-53,8,42,D,0,0)
        box(-99,-16,198,59,'#fa5092',16)
        box(-96,4,192,15,W,3,0)
        for(const d of [-1,1]){
          oval(d*56,41,24,24,D)
          rotate(d*56,41,a*2,()=>{oval(0,0,12,12,W,0);box(-2,-11,4,22,D,1,0)})
        }
      }
    })
  }else if(i===4){
    for(let j=0;j<6;j++){
      const y=118+((j*31+t*100)%100)
      path([52+j*29,y,42+j*29,y+18,52+j*29,y+23,57+j*29,y+16],'#a4faff',2)
    }
    rotate(128,97+7*pulse,0,()=>{
      for(const k of [-1,1,0])oval(k*52,k===0?-16:9,k?38:49,k?37:46,W)
      box(-61,-19,122,55,W,16,0);eyes(0,3,26)
    })
    if(frame===3||frame===5)path([119,134,101,180,123,180,116,213,152,161,131,161,143,134],Y,3)
  }else if(i===6){
    rotate(128,128-hop*12,.14*pulse,()=>{
      g.scale(.3+.7*Math.abs(cos(a)),1)
      oval(0,0,82,89,'#d47620');oval(-6,-4,78,86,Y)
      oval(-6,-4,60,69,'#ffec9c',3)
      g.fillStyle='#b96518';g.textAlign='center';g.font='bold 110px Arial';g.fillText('$',-6,29)
    })
  }else if(i===7){
    for(const d of [-1,1])box(124+d*73,82,8,109,W)
    for(let j=0;j<6;j++)oval(62+j*27,144-7*hop,17,18,[G,Y,R][j%3])
    box(38,151,180,53,'#e47624',6)
    for(let j=0;j<5;j++)box(51+j*34,160,14,34,Y,3,0)
    for(let j=0;j<7;j++){
      const x=26+j*29
      path([x+16-j*5,48,x+40-j*5,48,x+29,88,x,88],j%2?W:R,3)
      box(x,86,29,23+pulse*4,j%2?W:R,9,3)
    }
  }else if(i===8){
    rotate(128,127-hop*16,.09*pulse,()=>{
      oval(0,0,79,94,R)
      for(const d of [-1,1]){
        path([d*4,1,d*69,-62,d*55,24,d*11,44],Y,3)
        oval(36*d,-4,26,13,W,4,-d*.32)
        oval(33*d,-4,7,10,D,0)
      }
      path([0,-79,17,-42,0,-17,-17,-42],W,3)
      oval(0,54,27,17,W,4);oval(0,53,18,8+4*pulse,D,0)
    })
  }else{
    const x=128+20*cos(a),y=102+12*pulse
    path([x-34,y+19,x+34,y+19,x+68,222,x-68,222],'#e2ff7b80',0)
    rotate(x,y,.08*pulse,()=>{
      oval(0,-2,54,57,'#7deae4')
      oval(0,-20,30,25,G);eyes(0,-21,12)
      oval(0,17,94,29,'#b890ff')
      for(let k=-2;k<3;k++)oval(k*32,17,9,7,(k+frame)%2?Y:W,3)
    })
  }
  g.restore()
}
