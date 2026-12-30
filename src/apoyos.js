// Todos los puntos están en el mismo sistema de coordenadas que el interior del carro.
export const soporte={poste:.747,riel:.59,altura:2.98,aro:2.757,radio:.089,borde:.801,piso:1.125}
export const puerta=(i,span)=>(i-1.5)*span+.21
export const anillas=len=>Array.from({length:13},(_,k)=>(k-6)*1.13).filter(z=>Math.abs(z)<=len*.5-.98)

// Las seis poses de agarre están calculadas para la mano izquierda o derecha,
// de acuerdo con el sentido en que viaja la persona y el apoyo elegido.
export function apoyos(len){
  const span=(len-1.26)/4,spots=[]
  for(const side of [-1,1]){
    function reserve(kind,target,dir){
      const dx=[.437,.292,.245][kind],dz=[.319,.326,.12][kind]
      const z=target-dir*dz,x=side*((kind===0?soporte.poste:soporte.riel)-dx)
      if(Math.abs(z)>len/2-.53||Math.abs(z-2.46)<.78||Math.abs(z-.21)<.56)return false
      if(spots.some(s=>s.side===side&&Math.abs(s.z-z)<.696))return false
      const y=[soporte.piso+1.322,soporte.aro-soporte.radio,soporte.altura][kind]
      const pose=2+kind*2+(side===dir?0:1)
      spots.push({side,x,z,angle:dir===1?0:Math.PI,pose,kind,
        target:[side*(kind===0?soporte.poste:soporte.riel),y,target]})
      return true
    }
    for(let k=0;k<4;k++)for(const h of [-1,1]){
      const post=puerta(k,span)+h*soporte.borde
      reserve(0,post,-h)||reserve(0,post,h)
    }
    for(const [k,z] of anillas(len).entries()){
      const dir=k%2?side:-side
      reserve(1,z,dir)||reserve(1,z,-dir)
    }
    for(let k=-10;k<=10;k++){
      const dir=k%2?-side:side
      const t=k*.829
      if(Math.abs(t/1.13-Math.round(t/1.13))<.14)continue
      reserve(2,t,dir)||reserve(2,t,-dir)
    }
  }
  return spots
}
