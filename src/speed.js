import {Track} from './track.js'
// Perfil orientativo de curvas. Se estima el radio cada diez metros sobre el
// eje cartográfico suavizado y se propaga hacia atrás la rampa de frenado.
export function speedProfile(sim,top){
  const track=new Track(sim)
  const total=sim.route.at(-1).at
  const n=Math.ceil(total/10)+2
  const limits=new Float32Array(n),advice=new Float32Array(n)
  for(let j=n-1;j>=0;j--){
    const a=track.frame(j*10-30),b=track.frame(j*10+30)
    const angle=Math.acos(Math.min(1,Math.max(-1,a.c*b.c+a.h*b.h)))
    const radius=60/Math.max(.001,angle)
    const theoretical=Math.sqrt(radius*1.28)*3.6
    limits[j]=Math.max(40,Math.min(top,Math.floor(theoretical/5)*5))
    advice[j]=j===n-1?top:Math.min(limits[j],Math.sqrt(advice[j+1]**2+2*.78*10*3.6**2))
  }
  // Evita cambios rápidos de señal en curvas cortas.
  const posted=limits.map((val,j)=>Math.min(...limits.subarray(Math.max(0,j-2),j+3)))
  return {limits:posted,advice,track}
}
