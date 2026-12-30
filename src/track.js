import {arquitectura} from '../datos/arquitectura.js'
import {clamp} from './model.js'
const mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t))
const elev={U:-9,S:0,E:10}
export class Track{
  constructor(sim){
    this.sim=sim
    this.list=sim.route
    this.origin=sim.route[0].s
    this.dir=sim.dir
    this.offset=69
    this.data=[]
    this.types=arquitectura[sim.line.id]
    this.path=sim.line.points
    this.chain=[0]
    for(let i=1;i<this.path.length;i++){
      const p=this.path[i],prev=this.path[i-1]
      this.chain.push(this.chain.at(-1)+Math.hypot(p[0]-prev[0],p[1]-prev[1]))
    }
    this.min=-650
    this.max=this.list.at(-1).at+700
    for(let n=this.min;n<=this.max+4;n+=2){
      const s=n+this.offset
      let [x,z]=this.average(s)
      const [a,b]=this.pair(s)
      const near=Math.abs(a.at-s)<Math.abs(b.at-s)?a:b
      const gap=s-near.at
      // Un tramo recto en cada andén, con transición suave a la cartografía.
      if(Math.abs(gap)<195){
        const [x0,z0]=this.average(near.at)
        const [x1,z1]=this.average(near.at-85), [x2,z2]=this.average(near.at+85)
        const f=(gap/Math.hypot(x2-x1,z2-z1))
        const weight=smooth((195-Math.abs(gap))/95)
        x=mix(x,x0+(x2-x1)*f,weight)
        z=mix(z,z0+(z2-z1)*f,weight)
      }
      this.data.push([x,this.height(s,a,b),z])
    }
  }
  raw(s){
    const v=this.origin+s*this.dir
    let a=0,b=this.chain.length-1
    while(b>a+1){
      const m=(a+b)>>1
      if(this.chain[m]<v)a=m
      else b=m
    }
    const t=(v-this.chain[a])/(this.chain[b]-this.chain[a]||1)
    const p=this.path[a],q=this.path[b]
    return [mix(p[0],q[0],t),mix(p[1],q[1],t)]
  }
  average(s){
    let x=0,z=0
    for(let j=-6;j<=6;j++){
      const [px,pz]=this.raw(s+j*11)
      x+=px*(7-Math.abs(j));z+=pz*(7-Math.abs(j))
    }
    return [x/49,z/49]
  }
  pair(s){
    let i=0
    while(i<this.list.length-2&&this.list[i+1].at<s)i++
    return [this.list[i],this.list[i+1]]
  }
  height(s,a,b){
    const t=smooth((s-a.at-102)/(b.at-a.at-204))
    return mix(elev[a.h],elev[b.h],t)-Math.sin(t*Math.PI)*1.9*(a.h==='U'&&b.h==='U'?1:0)
  }
  point(d){
    const i=clamp((d-this.min)/2,0,this.data.length-1.001)
    const p=this.data[Math.floor(i)],q=this.data[Math.floor(i)+1],t=i%1
    return [mix(p[0],q[0],t),mix(p[1],q[1],t),mix(p[2],q[2],t)]
  }
  frame(s){
    const [x,y,z]=this.point(s)
    const p=this.point(s-1.5),q=this.point(s+1.5)
    const yaw=Math.atan2(p[0]-q[0],p[2]-q[2]), c=Math.cos(yaw),h=Math.sin(yaw)
    return {x,y,z,c,h,yaw,pitch:Math.atan2(q[1]-p[1],Math.hypot(q[0]-p[0],q[2]-p[2]))}
  }
  island(st){return !!this.types?.[st.index]?.isla}
  // Distancia transversal de la contravía. La vía de la cabina conserva
  // su trayectoria y la otra se abre suavemente antes del andén central.
  other(s){
    if(!this.types)return -4
    const u=s+this.offset
    const [a,b]=this.pair(u)
    const widen=st=>this.island(st)?smooth((229-Math.abs(u-st.at))/137):0
    return -4-10.56*Math.max(widen(a),widen(b))
  }
  otherYaw(s){
    return Math.atan((this.other(s-1.5)-this.other(s+1.5))/3)
  }
  area(s){
    const [a,b]=this.pair(s+this.offset)
    const st=Math.abs(a.at-s-this.offset)<Math.abs(b.at-s-this.offset)?a:b
    const d=s+this.offset-st.at
    return {st,d,island:this.island(st),platform:Math.abs(d)<90,tunnel:this.point(s)[1]<-4.35}
  }
}
