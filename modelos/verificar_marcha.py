from pathlib import Path
import struct
import numpy as np
from numpy.linalg import norm
from marcha import rig_asset,v
deviation=[];contacts=[];edge=[];shifts=[];maxlength=[]
for i in range(31):
 data=(Path('assets/marcha')/f'{i}.rig').read_bytes()
 _,nb,F,cycle,L=struct.unpack_from('<4sHHfI',data)
 mat=np.frombuffer(data,'<i2',count=nb*F*L*12,offset=16).reshape(L,F,nb,3,4)/8192
 j,meshes=rig_asset(i)
 p,f,_,idx,w=meshes[0]
 scale=1.73/p[:,1].max()
 def skin(m,d):
  M=(m[idx[d]]*w[d,:,None,None]).sum(axis=1)
  return np.einsum('nij,nj->ni',M,np.column_stack((p[d],np.ones(len(p[d])))))
 soles=p[:,1]<.225
 for m in mat[1]:
  deviation.append(abs(skin(m,soles)[:,1].min())*scale)
 if i<16:continue
 for mode in range(3,min(9,L)):
  s=1 if (mode-3)%2==0 else -1
  a=9 if s==1 else 14
  d=(p[:,0]*s>j[a+2,0]*s+.031)
  support=(mode-3)//2
  target=v(s*[.437,.292,.245][support],[1.322,1.543,1.855][support],[.319,.326,.12][support])
  places=[]
  for m in mat[mode,::4]:
   hand=skin(m,d)*scale*[1,.99,1.045][support]
   places.append(hand.mean(axis=0))
   offset=hand-target
   if support==1:dist=np.hypot(np.hypot(offset[:,0],offset[:,1]-.089)-.089,offset[:,2])
   else:dist=norm(offset[:,[0,2] if support==0 else [0,1]],axis=1)
   radius=[.0195,.013,.0225][support]
   contacts.append(dist.min()-radius)
   if dist.min()-radius>.022:print('far',i,mode,round(dist.min(),4))
   for left,right in [(a,a+1),(a+1,a+2)]:
    n=m[left]@np.r_[j[left],1]
    q=m[right]@np.r_[j[right],1]
    maxlength.append(abs(norm(q-n)-norm(j[left]-j[right])))
  shifts.append(np.ptp(places,axis=0).max())
print('Mayores desviaciones en mm para pies, contacto, movimiento de manos y longitud de brazo')
print(np.round(np.array([max(deviation),max(contacts),max(shifts),max(maxlength)])*1000,3))
print(len(contacts),'muestras de agarre')
assert len(contacts)==720
assert max(deviation)<.003 and max(contacts)<.03 and max(shifts)<.003 and max(maxlength)<.001
