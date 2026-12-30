import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Service,red} from '../src/model.js'
import {arquitectura} from '../datos/arquitectura.js'
import {visuales} from '../datos/visuales.js'

const nuevas=red.filter(line=>line.id!=='2')
const fichas=JSON.parse(readFileSync('modelos/fichas.json','utf8'))
test('171 andenes coinciden con las estaciones de la red y tienen referencias',()=>{
  let n=0
  for(const {id,stations} of nuevas){
    assert.equal(arquitectura[id].length,stations.length)
    assert.equal(visuales[id].length,stations.length)
    stations.forEach((s,i)=>{
      const ref=visuales[id][i],plan=fichas[id][i],model=arquitectura[id][i]
      assert.equal(model.nombre,s.n)
      assert.equal(plan.n,s.n)
      assert.equal(plan.h,s.h)
      assert.equal(model.altura,plan.altura)
      assert.equal(model.isla,!!plan.isla)
      assert.ok(model.altura>5.6)
      assert.equal(ref.nota,plan.nota)
      assert.match(ref.foto,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
      for(const url of [ref.video,ref.local].filter(Boolean))assert.match(url,/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}/)
      n++
    })
  }
  assert.equal(n,171)
})
test('Cada GLB tiene geometría propia con UV, crujías y accesos',()=>{
  const seen=new Map()
  for(const {id,stations} of nuevas)stations.forEach((st,i)=>{
    const file='assets/red/'+id+'/'+String(i).padStart(2,'0')+'.glb'
    const preview=readFileSync(file.replace('.glb','.webp'))
    assert.equal(preview.toString('ascii',8,12),'WEBP')
    assert.ok(preview.length>5000,file)
    const bin=readFileSync(file)
    assert.equal(bin.toString('ascii',0,4),'glTF',file)
    assert.equal(bin.readUInt32LE(4),2)
    assert.equal(bin.readUInt32LE(8),bin.length)
    const end=20+bin.readUInt32LE(12)
    const model=JSON.parse(bin.toString('utf8',20,end))
    const digest=createHash('sha256').update(bin.subarray(end+8)).digest('hex')
    assert.ok(!seen.has(digest),file+' comparte la misma geometría con '+seen.get(digest))
    seen.set(digest,file)
    for(const group of ['Acceso','Tramo'])assert.ok(model.nodes.some(n=>n.name.startsWith(group)),file)
    for(const mesh of model.meshes)for(const {attributes:a} of mesh.primitives){
      for(const attr of ['POSITION','NORMAL','TEXCOORD_0'])assert.ok(Number.isInteger(a[attr]),file)
      const pos=model.accessors[a.POSITION]
      assert.ok(pos.count>0)
      assert.ok(pos.min[1]>-1&&pos.max[1]<16,file)
      assert.ok(pos.min[2]>-91&&pos.max[2]<91,file)
    }
  })
  assert.equal(seen.size,171)
})
test('La contravía se abre en las 29 islas y se mantiene fuera del andén en ambos sentidos',()=>{
  for(const reverse of [false,true]){
    let central=0
    for(const line of red){
      const last=line.stations.length-1
      const sim=new Service(line,reverse?last:0,reverse?0:last,28800,true)
      const t=sim.profile.track
      for(const st of sim.route){
        const island=!!fichas[line.id]?.[st.index].isla
        if(island)central++
        for(const y of [-89,-40,0,40,89]){
          const u=st.at-t.offset+y
          assert.equal(t.area(u).island,island,st.n)
          assert.ok(Math.abs(t.other(u)+(island?14.56:4))<1e-6,st.n)
          assert.ok(Math.abs(t.otherYaw(u))<1e-6)
        }
        for(let j=-227;j<227;j+=4){
          const d=st.at-t.offset+j
          assert.ok(t.other(d)<=-4&&t.other(d)>=-14.561)
          assert.ok(Math.abs(t.otherYaw(d))<.12)
        }
      }
    }
    assert.equal(central,29)
  }
})
