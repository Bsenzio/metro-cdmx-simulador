import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Service,red,demand} from '../src/model.js'
test('12 líneas con itinerarios, tiempos crecientes y afluencia',()=>{
  assert.equal(red.length,12)
  assert.equal(red.flatMap(l=>l.stations).length,195)
  for(const l of red){
    let prev
    for(const s of l.stations){
      assert(s.p>0&&s.n&&['U','S','E'].includes(s.h))
      if(prev)assert(s.s>prev.s+370&&s.t>prev.t+35)
      prev=s
    }
  }
})
test('Los accesos varían según la hora y la estación',()=>{
  const sim=new Service(red[1],0,23,5*3600)
  const line=sim.line
  assert(demand(line,sim.current,8*3600)>demand(line,sim.current,22*3600))
  assert(demand(line,sim.current,8*3600)>demand(line,sim.route[3],8*3600))
})
test('No avanza con puertas abiertas ni se abren en marcha',()=>{
  const s=new Service(red[0],1,2,8*3600)
  s.operate()
  for(let i=0;i<2000;i++)s.advance(1/60,{go:true})
  assert.equal(s.x,0)
  assert.equal(s.phase,'clear')
  s.operate()
  for(let i=0;i<600;i++)s.advance(1/60,{go:true})
  assert(s.x>0)
  s.operate()
  assert.equal(s.door,0)
  assert.equal(s.phase,'run')
})
for(const line of red)for(const reverse of [false,true]){
  test('Viaje completo L'+line.id+' · '+(reverse?'regreso':'ida'),()=>{
    const last=line.stations.length-1
    const s=new Service(line,reverse?last:0,reverse?0:last,8*3600,true)
    let board=0
    s.event=t=>{if(t==='clear') board+=s.board}
    for(let j=0;j<360000&&s.phase!=='end';j++){
      s.advance(1/40)
      if(s.speed>0)assert.equal(s.door,0)
      assert(s.load>=0&&s.load<=s.capacity)
    }
    assert.equal(s.phase,'end',s.current.n+' '+s.distance)
    assert.equal(s.load,0)
    assert.equal(s.served,board)
    assert.equal(s.done,last)
    assert(s.points>0)
    if(!reverse) console.log(line.id,'desvío final',Math.round(s.delay),'puntos',Math.round(s.points/s.done),'pasajeros',s.served,'faltas',s.faults)
  })
}
