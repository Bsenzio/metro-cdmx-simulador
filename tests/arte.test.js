import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Service,red} from '../src/model.js'
import {pictogram} from '../src/simbolos.js'
import {clima} from '../src/clima.js'
import {stock,newsAt} from '../src/tv.js'

test('Hay un pictograma para cada una de las 163 estaciones con nombre distinto',()=>{
  const byName=new Map()
  for(const line of red)for(const st of line.stations){
    const data=pictogram(st,line).match(/ d="([^"]+)"/)[1]
    assert.ok(data.startsWith('M'),st.n)
    if(byName.has(st.n))assert.equal(byName.get(st.n),data)
    byName.set(st.n,data)
  }
  assert.equal(byName.size,163)
  assert.equal(new Set(byName.values()).size,163)
})
test('Los 24 módulos, la butaca y el pupitre son GLB válidos con geometría',()=>{
  const names=Array.from({length:24},(_,i)=>String(i).padStart(2,'0')).concat(['butaca','cabina'])
  for(const n of names){
    const bin=readFileSync('assets/l2/'+n+'.glb')
    assert.equal(bin.subarray(0,4).toString(),'glTF')
    assert.equal(bin.readUInt32LE(8),bin.length)
    const data=JSON.parse(bin.subarray(20,20+bin.readUInt32LE(12)))
    assert(data.meshes.length>=2)
    assert(data.nodes.some(node=>node.name?.startsWith(n==='butaca'?'Concha':n==='cabina'?'Palanca':'Anden')))
  }
})
test('Ciclo de luz y clima reproducibles, con selección manual',()=>{
  assert.deepEqual(clima('2026-05-05','auto'),clima('2026-05-05','auto'))
  const jun=clima('2026-06-15','lluvia'),dic=clima('2026-12-15','sol')
  assert.equal(jun.tipo,'lluvia')
  assert(jun.amanecer<dic.amanecer&&jun.ocaso>dic.ocaso)
})
test('Los ambientes y los titulares varían por tren y tiempo',()=>{
  assert.notEqual(stock('3'),stock('12'))
  assert.notDeepEqual(newsAt({elapsed:1,from:4}),newsAt({elapsed:17,from:4}))
})
for(const line of red)test('Servicio nocturno con lluvia en L'+line.id,()=>{
  const last=line.stations.length-1
  const s=new Service(line,0,last,21*3600,true)
  s.climate=clima('2026-08-01','lluvia')
  for(let k=0;k<280000&&s.phase!=='end';k++){
    s.advance(1/32)
    assert(Number.isFinite(s.x)&&s.speed>=0)
    if(s.speed>0)assert.equal(s.door,0)
  }
  assert.equal(s.phase,'end')
  assert.equal(s.done,last)
  assert.equal(s.load,0)
})
