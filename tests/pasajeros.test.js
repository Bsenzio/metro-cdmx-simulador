import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {carCount,lengthOf,red} from '../src/model.js'
import {apoyos,soporte,puerta,anillas} from '../src/apoyos.js'
import {enlace} from '../src/paso.js'

test('31 personajes con pesos normalizados y ciclos independientes de marcha y reposo',()=>{
  for(let id=0;id<31;id++){
    const b=readFileSync('assets/marcha/'+id+'.rig')
    assert.equal(b.toString('ascii',0,4),'RIG5')
    const bones=b.readUInt16LE(4),frames=b.readUInt16LE(6),stride=b.readFloatLE(8),modes=b.readUInt32LE(12)
    assert.equal(frames,32)
    assert.ok(Math.abs(stride-1.12)<.001)
    assert.equal(bones,id<16?28:30)
    assert.equal(modes,id<16?3:10)
    const size=bones*frames*24
    for(let i=1;i<modes;i++)assert.notDeepEqual(b.subarray(16,16+size),b.subarray(16+i*size,16+(i+1)*size))
    let offset=16+modes*size
    for(let level=0;level<(id<16?2:1);level++){
      const n=b.readUInt32LE(offset)
      assert.ok(n>50)
      offset+=4
      for(let i=0;i<n;i++,offset+=8){
        const p=offset+4
        assert.ok(Math.max(b[offset],b[offset+1],b[offset+2],b[offset+3])<bones)
        assert.equal(b[p]+b[p+1]+b[p+2]+b[p+3],255)
      }
    }
    assert.equal(offset,b.length)
  }
})

test('Los pasajeros de pie alcanzan los tubos y las anillas de su carro con la mano correcta',()=>{
  for(const {id} of red)for(let car=0;car<carCount(id);car++){
    const len=lengthOf(id,car),span=(len-1.26)/4,list=apoyos(len)
    assert.ok(list.length>=20)
    for(const [i,p] of list.entries()){
      const dir=Math.cos(p.angle),side=p.side,k=p.kind
      assert.equal(p.pose,2+k*2+Number(side!==dir))
      const [x,y,z]=p.target
      assert.ok(Math.abs(x-p.x-side*[.437,.292,.245][k])<.00001)
      assert.ok(Math.abs(y-soporte.piso-[1.322,1.543,1.855][k])<.00001)
      assert.ok(Math.abs(z-p.z-dir*[.319,.326,.12][k])<.00001)
      if(k===0)assert.ok([0,1,2,3].some(j=>Math.abs(Math.abs(z-puerta(j,span))-soporte.borde)<.00001))
      if(k===1)assert.ok(anillas(len).includes(z))
      assert.ok(Math.abs(z)<len/2)
      for(const q of list.slice(i+1))assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>.55)
    }
  }
})

test('Las ocho trayectorias de andén orientan el cuerpo en el sentido de avance',()=>{
  for(const side of [-1,1])for(const reverse of [true,false])for(const island of [true,false]){
    for(let k=1;k<355;k++){
      const p=enlace(k/10,side,reverse,-20,island)
      const q=enlace(k/10+.001,side,reverse,-20,island)
      if(Math.abs(q.z-p.z)>1)continue
      assert.ok(Math.abs((q.x-p.x)*1000-Math.sin(p.dir))<.001)
      assert.ok(Math.abs((q.z-p.z)*1000-Math.cos(p.dir))<.001)
      assert.ok(q.travel>p.travel&&p.walk>=.65&&p.walk<=1)
    }
  }
})

test('La pausa tiene una imagen de Historia para las 195 paradas por línea',()=>{
  for(const {id,stations} of red)for(const i of stations.keys()){
    const path=id==='2'?'assets/l2/':'assets/red/'+id+'/'
    const bytes=readFileSync(path+String(i).padStart(2,'0')+'.webp')
    assert.equal(bytes.toString('ascii',8,12),'WEBP')
  }
})
