// Unir dos escaleras contiguas con arcos tangentes al pasillo.
// La dirección sale de la derivada de la curva, incluso al recorrerla al revés.
export function enlace(t,side,reverse,start,island){
  const r=.76,startX=6.57,lane=reverse?3.23:3.89
  const straight=startX-lane-r,turn=straight+Math.PI*r/2
  const margin=.58,run=30-2*(margin+r)
  const length=run+turn*2
  const travel=t%length
  const along=reverse?length-travel:travel
  const d=Math.min(along,length-along),half=along<length/2?1:-1
  const a=Math.max(0,Math.min(Math.PI/2,(d-straight)/r))
  const x=startX-Math.min(straight,d)-r*Math.sin(a)
  const z=margin+r*(1-Math.cos(a))+Math.max(0,d-turn)
  const dir=Math.atan2(-Math.cos(a)*side*half,Math.sin(a))+(reverse?Math.PI:0)
  const stair=Math.max(0,Math.min(1,(2.16-d)/.52))
  const extra=.29*Math.min(0,d-1.78)
  return {
    x:island?7.28+(x-7.28)*side:-2+(x+2)*side,
    y:1.115+Math.min(1.1,Math.max(0,1.20-.677*d)),
    z:start+(half>0?z:30-z),
    dir,walk:1-.32*stair,travel:travel+(reverse?-half:half)*extra
  }
}
