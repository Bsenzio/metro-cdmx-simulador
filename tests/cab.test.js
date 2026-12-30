import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Service,red} from '../src/model.js'
const advance=(s,secs)=>{for(let j=0;j<Math.round(secs*50);j++)s.advance(.02)}
function depart(){
  const s=new Service(red[1],10,11,8*3600,false,true)
  s.operate();advance(s,40)
  assert.equal(s.phase,'clear')
  s.operate();advance(s,3.4)
  s.confirm()
  assert.equal(s.phase,'verify')
  s.setNotch(5);advance(s,2)
  assert.equal(s.x,0)
  s.confirm()
  assert.equal(s.phase,'run')
  assert.equal(s.notch,0)
  return s
}
test('Enclavamiento, puntos de mando y rearme',()=>{
  const s=depart()
  s.setNotch(8);advance(s,9)
  assert.equal(s.lever,'P5');assert(s.v>24)
  s.setNotch(-10);advance(s,3)
  assert.equal(s.lever,'B7')
  s.brake();s.setNotch(5);advance(s,12)
  assert.equal(s.lever,'EB');assert.equal(s.v,0)
  s.setNotch(0);s.setNotch(2);advance(s,3)
  assert(s.v>0)
})
test('Alineación asistida tras una parada fuera de marca',()=>{
  const s=depart()
  s.x=s.current.at+2
  s.advance(.02);assert.equal(s.phase,'miss')
  s.operate();assert.equal(s.door,0)
  s.confirm();advance(s,3)
  assert.equal(s.phase,'ready')
  s.operate();advance(s,30)
  assert.equal(s.served,s.dest[1])
  assert.equal(s.load,0)
})
test('Los 195 andenes tienen una tangente finita y geometría de vía continua',()=>{
  for(const line of red){
    const s=new Service(line,0,line.stations.length-1,5*3600)
    const tr=s.profile.track
    for(const st of s.route){
      const f=tr.frame(st.at-69)
      assert(Number.isFinite(f.yaw))
      assert.equal(tr.area(st.at).st.n,st.n)
    }
    for(let k=0;k<s.route.at(-1).at;k+=4){
      const here=tr.point(k),next=tr.point(k+4)
      const span=Math.hypot(...here.map((a,i)=>next[i]-a))
      assert(span>3.3&&span<4.65)
    }
  }
})
test('La señal de velocidad anticipa la curva',()=>{
  const s=new Service(red[1],0,23,8*3600,true)
  assert(s.profile.limits.some(v=>v<75))
  assert(s.profile.advice.some((v,i)=>v<s.profile.limits[i]))
})
