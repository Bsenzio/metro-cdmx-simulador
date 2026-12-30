import test from 'node:test'
import assert from 'node:assert/strict'
import {Turno,rumbo,destino,averias} from '../src/despacho.js'
import {red,carCenter,lengthOf,seatPlan,formation,doorOffset,Service} from '../src/model.js'
import {reseñas,inauguracion} from '../datos/historia.js'
test('163 nombres, 195 fechas y enlaces a las fuentes',()=>{
  assert.equal(Object.keys(reseñas).length,163)
  let n=0
  for(const l of red)for(const [i,s] of l.stations.entries()){
    assert.match(inauguracion(l.id,i).date,/^(19|20)\d\d-\d\d-\d\d$/)
    assert.ok(reseñas[s.n][0].length>38,s.n)
    assert.ok(reseñas[s.n][1].startsWith('https://'))
    n++
  }
  assert.equal(n,195)
  assert.equal(inauguracion('2',0).date,'1984-08-22')
  assert.equal(inauguracion('2',13).date,'1970-08-01')
  assert.equal(inauguracion('1',9).date,'1969-09-04')
})
test('Dimensiones entre enganches, límites del andén, asientos y aforo de cada familia',()=>{
  for(const line of red){
    const {id}=line,{length,count,capacity,seated}=formation(id)
    let sum=0,chairs=0
    for(let i=0;i<count;i++){
      const len=lengthOf(id,i)
      assert.ok(Math.abs(carCenter(id,i)-len/2-sum)<1e-6)
      sum+=len
      const plan=seatPlan(id,i).flat()
      chairs+=plan.length*2
      for(const z of plan)assert.ok(Math.abs(z)+.225<len/2)
      for(let j=0;j<4;j++)assert.ok(Math.abs(doorOffset(id,i,j)-69)<90)
    }
    assert.ok(Math.abs(sum-length)<1e-6)
    assert.equal(chairs,seated)
    assert.equal(capacity,({9:1530,7:1475,6:1020})[count])
    assert.equal(new Service(line,0,1,28800).capacity,capacity)
  }
  assert.equal(lengthOf('3',0),17.18)
  assert.equal(lengthOf('3',1),16.18)
})
test('Prioridad hasta la estación indicada y retención a la llegada',()=>{
  const s=new Turno(),t=s.trains[1],x=destino(t)+2*rumbo(t)
  assert.equal(s.action(t,'send',-1),false)
  assert.ok(s.action(t,'send',x))
  for(let i=0;i<4;i++)s.step()
  assert.equal(destino(t),x)
  assert.ok(t.hold)
  // El tren que va adelante debe liberar el tramo antes de la salida.
  for(let k=0;k<12&&s.blocked(t);k++){
    assert.equal(s.action(t,'go'),false)
    s.step()
  }
  assert.ok(s.action(t,'go'))
})
test('Falla sin atender, protección de vía y fin del turno',()=>{
  const s=new Turno(),[a,b]=s.trains
  s.step();s.step()
  assert.equal(s.action(a,'go'),false)
  assert.ok(s.action(a,'assist'))
  assert.equal(s.action(a,'go'),false)
  b.pos=a.pos+1;b.hold=true
  for(let i=0;i<4;i++)s.step()
  assert.equal(s.action(a,'go'),false)
  for(let i=0;i<112;i++)s.step()
  assert.equal(s.end,'interrumpido')
  assert.equal(s.late,2)
})
test('Todas las líneas atienden reportes y los dos sentidos conservan su separación',()=>{
  for(const line of red)for(let seed=0;seed<5;seed++){
    const s=new Turno(line,seed)
    assert.equal(s.lines[0],line)
    assert.equal(new Set(s.lines.map(l=>l.id)).size,12)
    assert.equal(s.groups.reduce((n,g)=>n+g.stops.length,0),195)
    assert.equal(new Set(s.trains.map(t=>t.id)).size,s.trains.length)
    for(let i=0;i<s.duration;i++){
      s.step()
      for(const t of s.alerts)s.action(t,t.fault.ready?'go':'assist')
      assert.equal(new Set(s.trains.map(t=>t.line.id+':'+t.pos)).size,s.trains.length)
      assert(s.trains.every(t=>t.load>=0&&t.load<=t.capacity))
    }
    assert.equal(s.end,'completo')
    assert.equal(s.fixed,12)
    assert.equal(s.visited.size,12)
    assert(s.groups.every(g=>g.fixed===1&&g.arrivals>0))
  }
})
test('La flota cambia con la hora y todos los trenes pueden recibir órdenes',()=>{
  const a=new Turno(red[10],27,{hour:8*3600}),b=new Turno(red[10],27,{hour:23*3600})
  assert(a.trains.length>b.trains.length)
  assert.equal(a.trains.length,175)
  assert.equal(a.lines[0].id,'B')
  assert(a.lines.some(l=>l.id==='A'))
  for(const t of a.trains){
    assert(a.action(t,'stop'))
    assert(t.hold)
    assert(a.action(t,'go'))
    assert(!t.hold)
  }
})
test('El turno intenso permite llamadas simultáneas y penaliza una mesa equivocada',()=>{
  for(let seed=1;seed<=15;seed++){
    const s=new Turno(red[seed%12],seed,{mode:'pico',weather:'lluvia'})
    let overlap=false
    for(let i=0;i<s.duration;i++){
      s.step()
      if(s.time===2){
        const t=s.alerts[0]
        s.score=80
        assert(!s.action(t,'assist','Salud'))
        assert(!s.action(t,'assist','Taller'))
        assert.equal(s.score,68)
      }
      if(s.alerts.length>=2)overlap=true
      for(const t of s.alerts)s.action(t,t.fault.ready?'go':'assist',averias[t.fault.kind][4])
    }
    assert.equal(s.end,'completo')
    assert.equal(s.fixed,24)
    assert(s.groups.every(g=>g.fixed===2))
    assert.equal(s.late,0)
    assert(overlap)
  }
})
test('Guardia continua mantiene las doce líneas después de varias rondas',()=>{
  const s=new Turno(red.at(-1),10,{mode:'libre'})
  for(let i=0;i<570;i++){
    s.step()
    for(const u of s.alerts)s.action(u,u.fault.ready?'go':'assist')
  }
  assert(!s.end&&s.reported>36)
  assert(s.groups.every(g=>g.fixed>=3))
})
test('La lluvia retrasa la marcha en tramos exteriores y activa reportes de desagüe',()=>{
  const a=new Turno(red[3],12,{weather:'sol'}),b=new Turno(red[3],12,{weather:'lluvia'})
  a.move(a.trains[0]);b.move(b.trains[0])
  assert(b.trains[0].due>a.trains[0].due)
  let water=false
  for(let i=0;i<140;i++){
    b.step()
    for(const t of b.alerts){
      if(t.fault.kind===12){water=true;assert.notEqual(t.stops[destino(t)].h,'U')}
      b.action(t,t.fault.ready?'go':'assist')
    }
  }
  assert(water)
})

test('El vendedor ocupa una plaza, cambia de carro y baja en la siguiente estación',()=>{
  const s=new Service(red[1],0,9,8*3600,true)
  const seen=[]
  for(let k=0;k<130000&&s.phase!=='end';k++){
    s.advance(1/32)
    if(s.phase==='exchange'&&s.stage===0&&s.vendor?.at===s.i){
      assert.ok(s.dest[s.i+1]>=1)
      assert.ok(s.vendor.car<=s.formation.count)
      seen.push([s.i,s.vendor.car])
    }
    assert.ok(s.load<=s.capacity&&s.load>=0)
  }
  assert.deepEqual(seen,[[0,1],[4,4],[8,7]])
  assert.equal(s.load,0)
})

import {newsAt,stories,temas} from '../src/tv.js'
import {readFileSync} from 'node:fs'
test('TV Andén emite 100 notas sin repetir ni encadenar un mismo tema',()=>{
  assert.equal(temas.length,10)
  assert.equal(new Set(stories.map(n=>n[0])).size,100)
  for(const name of temas){
    const gif=readFileSync('assets/tv/'+name+'.gif')
    assert.equal(gif.subarray(0,6).toString(),'GIF89a')
    assert.ok(gif.includes(Buffer.from('NETSCAPE2.0')))
  }
  for(let seed=0;seed<50;seed++){
    const sim={elapsed:0,tvSeed:seed}
    let prior=-1
    for(let cycle=0;cycle<3;cycle++){
      const titles=new Set()
      for(let k=0;k<100;k++){
        sim.elapsed=(cycle*100+k)*16
        const [headline,body,topic]=newsAt(sim)
        assert.notEqual(topic,prior)
        assert.ok(temas[topic]&&body)
        prior=topic
        titles.add(headline)
        assert.equal(newsAt(sim)[0],headline)
      }
      assert.equal(titles.size,100)
      assert.equal(new Set(Array.from({length:100},(_,i)=>newsAt(sim,i)[0])).size,100)
    }
  }
})
