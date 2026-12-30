"""Reconstrucción de esqueletos y ciclos de marcha con IK de dos segmentos.
Ejecutar con Python 3 y NumPy desde la raíz del repositorio.
Las matrices transforman directamente la pose de enlace de la malla en metros.
"""
from pathlib import Path
import numpy as np,json,struct
def read(file):
 b=Path(file).read_bytes()
 s=struct.unpack_from('<I',b,12)[0]
 h=json.loads(b[20:20+s])
 def acc(idx):
  a=h['accessors'][idx]
  dims={'VEC3':3,'VEC4':4,'MAT4':16,'VEC2':2,'SCALAR':1}
  off=h['bufferViews'][a['bufferView']].get('byteOffset',0)+a.get('byteOffset',0)+28+s
  return np.frombuffer(b,{5126:'<f4',5123:'<u2',5121:'u1',5125:'<u4'}[a['componentType']],count=a['count']*dims[a['type']],offset=off).copy().reshape(a['count'],-1)
 skin=h['skins'][0]
 joints=[h['nodes'][i]['name'].split(':')[-1] for i in skin['joints']]
 bind=np.linalg.inv(acc(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1))
 pr=h['meshes'][0]['primitives'][0]
 return {k:acc(v) for k,v in pr['attributes'].items()},joints,bind,acc(pr['indices']).reshape(-1,3)
def mintfile(idx):
 b=Path('assets/gente/'+str(idx)+'.bin').read_bytes()
 offset=0
 for _ in range(2):
  n,l=struct.unpack_from('<II',b,offset)
  vv=np.ndarray((n,3),'<i2',buffer=b,offset=offset+8,strides=(14,2))/14000.
  uv=np.ndarray((n,2),'<u2',buffer=b,offset=offset+18,strides=(14,2))/65535.
  faces=np.ndarray((l//3,3),'<u2',buffer=b,offset=offset+8+14*n)
  offset+=8+n*14+l*2
  yield vv,faces,uv

from math import sin,cos,sqrt,pi,atan2
MINT=['realistic-young-man','realistic-young-woman','realistic-young-man-in-hoodie','realistic-middle-aged-woman','filipino-woman-in-casual-clothes','man-in-casual-clothes','middle-aged-man','realistic-young-woman-in-hoodie','woman-in-casual-clothes','woman-with-shopping-bags','young-man-in-leather-jacket','young-man-in-white-t-shirt','young-woman-in-white-t-shirt','walking-pedestrian-man','walking-pedestrian-woman','korean-man-in-casual-clothes']
UBR=['architect','florist','man','woman','worker','dancer','officer','ceramist','photographer','electrician','runner','bookseller','cook','violinist','busdriver']
N=32
STRIDE=1.12
SIDES=[(1,18,9),(-1,23,14)]
I=np.eye(3)
norm=np.linalg.norm
def v(x,y,z):return np.array((x,y,z),dtype=float)
def rx(a):return np.array(((1,0,0),(0,cos(a),-sin(a)),(0,sin(a),cos(a))))
def ry(a):return np.array(((cos(a),0,sin(a)),(0,1,0),(-sin(a),0,cos(a))))
def rot(a,b):
    a,b=a/norm(a),b/norm(b)
    x,y,z=np.cross(a,b)
    r=np.array(((0,-z,y),(z,0,-x),(-y,x,0)))
    return I+r+r@r/max(.000001,1+np.dot(a,b))
def smooth(lo,hi,x):
    s=np.clip((x-lo)/(hi-lo),0,1)
    return s*s*(3-2*s)
def label(i,p):
    x,y,z=p.T
    if i in (4,13,14):
        return x+(1 if i==4 else -1)*z*(1-smooth(.42,.73,y))>0
    return x>0

def mint_bind(i,p):
    # Centro de cada articulación en la malla de detalle, compartido con su LOD.
    j=np.zeros((28,3))
    h=[.90,.91,.88,.87,.89,.89,.86,.86,.86,.91,.88,.87,.90,.88,.85,.88][i]
    j[0:8,1]=[h+.026,1.026,1.151,1.305,1.421,1.5,1.7,1.55]
    j[7,2]=.114
    for s,u,a in SIDES:
        j[a-1]=v(s*.056,1.38,0)
        j[a]=v(s*.178,1.373,0)
        j[a+1]=v(s*.237,1.087,0)
        j[a+2]=v(s*.259,.845,.021)
        j[a+3]=v(s*.26,.726,.033)
        j[u]=v(s*.096,h,-.012)
        for k,y in [(1,.47),(2,.115)]:
            q=p[(label(i,p)==(s==1))&(abs(p[:,1]-y)<.06)&(abs(p[:,0])<.195)]
            mid=(np.quantile(q,.91,axis=0)+np.quantile(q,.09,axis=0))/2
            mid[1]=y
            if k==2:mid[2]-=.021
            j[u+k]=mid
        if i==4:
            j[u+2]=v(.075,.097,.128) if s==1 else v(-.036,.127,-.226)
            j[u+1]=v(.09,.452,.08) if s==1 else v(-.066,.461,-.097)
        if i==13:
            j[u+2]=v(.056,.176,-.284) if s==1 else v(-.094,.11,.15)
            j[u+1]=v(.066,.462,-.108) if s==1 else v(-.093,.465,.103)
        if i==14:
            j[u+2]=v(.057,.14,-.18) if s==1 else v(-.04,.11,.071)
            j[u+1]=v(.077,.46,-.081) if s==1 else v(-.068,.46,.057)
        j[u+3]=j[u+2]+v(.01*s,-.077,.135)
        j[u+4]=j[u+3]+v(0,0,.08)
    return j

def diffuse(p,faces,w,iters,limit):
    # Soldar virtualmente las costuras UV antes de suavizar el reparto.
    _,ids=np.unique(np.round(p,4),axis=0,return_inverse=True)
    ids=ids.reshape(-1)
    links=ids[faces]
    aa=np.concatenate([links[:,0],links[:,1],links[:,2]])
    bb=np.concatenate([links[:,1],links[:,2],links[:,0]])
    pairs=np.unique(np.column_stack((np.r_[aa,bb],np.r_[bb,aa])),axis=0)
    src,dst=pairs.T
    merged=np.zeros((ids.max()+1,w.shape[1]))
    np.add.at(merged,ids,w)
    merged/=np.bincount(ids)[:,None]
    factor=np.bincount(src,minlength=len(merged))[:,None]
    strength=np.zeros(len(merged))
    np.maximum.at(strength,ids,limit)
    for _ in range(iters):
        mean=np.zeros_like(merged)
        np.add.at(mean,src,merged[dst])
        merged+=(mean/np.maximum(1,factor)-merged)*strength[:,None]
    return merged[ids]

def strongest(w):
    ids=np.argsort(-w,axis=1)[:,:4]
    chosen=np.take_along_axis(w,ids,axis=1)
    return ids,chosen/np.maximum(1e-7,chosen.sum(axis=1,keepdims=True))

def weights(i,p,j,faces):
    x,y,z=p.T
    side=label(i,p)
    w=np.zeros((len(p),28))
    torso=smooth(.91,1.26,y)
    w[:,0]=1-torso;w[:,3]=torso
    neck=smooth(1.41,1.53,y)
    w[:,3]-=neck;w[:,5]+=neck
    for s,u,a in SIDES:
        mask=(side==(s==1))
        hip,knee,ankle=j[u:u+3,1]
        # Las mangas no cambian de hueso por pasar cerca de las piernas.
        leg=mask*(1-smooth(hip-.195,hip+.03,y))
        if i in [3,5,6,8,9,11,12,15]:
            leg*=1-smooth(.17,.217,abs(x))*smooth(.58,.74,y)
        if i==9:leg*=1-smooth(.128,.142,abs(x))*smooth(.164,.270,y)
        if i==4:leg*=1-smooth(.141,.18,-x)*smooth(.34,.5,y)
        if i in [13,14]:
            # Separar abrigo y pantalón. La abertura del abrigo cae por fuera
            # de los ejes de las pantorrillas en la pose de enlace.
            frac=np.clip((y-ankle)/(knee-ankle),0,1)
            central=j[u+2,2]+frac*(j[u+1,2]-j[u+2,2])
            if i==13:
                leg*=1-smooth(.12,.17,abs(x))*smooth(.43,.5,y)
            else:
                outer=np.hypot(x-j[u+1,0],(z-central)*.85)
                leg*=1-smooth(.083,.116,outer)*smooth(.215,.32,y)
                leg*=1-smooth(.45,.64,y)
        shin=smooth(knee-.076,knee+.085,y)
        boot=smooth(ankle+.007,ankle+.125,y)
        w*=1-leg[:,None]
        w[:,u]=leg*shin
        w[:,u+1]=leg*(1-shin)*boot
        w[:,u+2]=leg*(1-boot)
        if i in (3,5,6,8,11,12,15) or (i==1 and s<0):
            arm=smooth(.155,.215,x*s)*smooth(.61,.70,y)*(1-smooth(1.242,1.442,y))
            w*=1-arm[:,None]
            shoulder=smooth(1.033,1.145,y)
            w[:,a]+=arm*shoulder
            w[:,a+1]+=arm*(1-shoulder)
    strength=smooth(.22,.31,y)*(1-smooth(.90,1.16,y))
    return strongest(diffuse(p,faces,w,10 if i in [4,13,14] else 5,.53*strength))

def rig_asset(i):
    if i<16:
        meshes=list(mintfile(i))
        j=mint_bind(i,meshes[0][0])
        return j,[(p,f,uv,*weights(i,p,j,f)) for p,f,uv in meshes]
    geo,names,b,f=read('assets/ubr/ped_'+UBR[i-16]+'.glb')
    assert all(names[k]==s for k,s in [(0,'Hips'),(9,'LeftArm'),(16,'RightHand'),(18,'LeftUpLeg'),(25,'RightFoot')])
    j=b[:,:3,3].astype(float);p=geo['POSITION'].astype(float)
    ids=geo['JOINTS_0'].astype(int);w=geo['WEIGHTS_0'].astype(float)
    w/=w.sum(axis=1)[:,None]
    # El zapato sigue al tobillo. Las tres articulaciones del pie
    # reciben la misma transformación rígida incluso en la punta.
    for side,u,a in SIDES:
        sole=(p[:,1]<j[u+2,1]+.01)&(p[:,0]*side>0)
        ids[sole]=[u+2,0,0,0];w[sole]=[1,0,0,0]
    if i in (17,28,30):
        allW=np.zeros((len(p),28))
        np.add.at(allW,(np.arange(len(p))[:,None],ids),w)
        y=p[:,1]
        ids,w=strongest(diffuse(p,f,allW,4,.43*smooth(.20,.34,y)*(1-smooth(.57,.78,y))))
    # La malla de origen trae manos en bloque. Crear dos zonas de
    # flexión por mano, con una bisagra adicional por lado para el agarre.
    allW=np.zeros((len(p),30))
    np.add.at(allW,(np.arange(len(p))[:,None],ids),w)
    palms=[]
    for side,u,a in SIDES:
        palm=a+2; tip=28+(side<0)
        d=(p[:,0]-j[palm,0])*side
        along=p[d>.05]
        length=np.percentile(d,99.95)
        center=np.median(along[:,1:],axis=0)
        first=.54*length
        second=.735*length
        q=allW[:,palm]+allW[:,a+3]
        knuckles=smooth(first-.014,first+.014,d)
        fingers=smooth(second-.012,second+.012,d)
        allW[:,palm]=q*(1-knuckles)
        allW[:,a+3]=q*(knuckles-fingers)
        allW[:,tip]=q*fingers
        j[a+3]=v(j[palm,0]+side*first,*center)
        palms.append(v(j[palm,0]+side*second,*center))
    ids,w=strongest(allW)
    j=np.vstack((j,palms))
    return j,[(p,f,geo['TEXCOORD_0'],ids,w)]

def shoe(i,p,j,u,s):
    pts=p[(label(i,p)==(s==1))&(p[:,1]<.20)]
    # Corregir la orientación ya incorporada en el calzado de poses asimétricas.
    roll=0.
    if (i,s) in [(4,-1),(13,1),(14,1)]:
        roll={4:-.072,13:-.78,14:-.65}[i]
    if i==14 and s<0:roll=-.208
    if i==4 and s>0:roll=-.056
    yaw=0.
    if i>=16:
        flat=pts[pts[:,1]<.084]
        front=flat[flat[:,2]>np.quantile(flat[:,2],.69)].mean(axis=0)
        rear=flat[flat[:,2]<np.quantile(flat[:,2],.29)].mean(axis=0)
        yaw=np.clip(atan2(front[0]-rear[0],front[2]-rear[2]),-.39,.39)
    return pts-j[u+2],ry(.065*s-yaw if i>=16 else 0)@rx(roll)

def footpath(t):
    # 54 % de apoyo, con una breve fase en la que ambos pies tocan el suelo.
    stance=.54
    if t<=stance:return stance*.5-t,0.,0.
    p=(t-stance)/(1-stance)
    h=sin(pi*p)**2
    # Hermite con velocidad de contacto igual a la del suelo.
    return -stance*.5+p*p*(3-2*p)-(1-stance)*p,.085*h,.285*h*cos(pi*p)+.098*h

def solve(hip,ankle,thigh,calf,s):
    line=ankle-hip
    d=norm(line)
    f=line/d
    pole=v(.043*s,0,1)
    pole-=np.dot(pole,f)*f
    h=(thigh*thigh-calf*calf+d*d)/(2*d)
    return hip+f*h+pole/norm(pole)*sqrt(max(0,thigh*thigh-h*h))

def arm_reach(shoulder,wrist,upper,lower,side,bar):
    axis=wrist-shoulder
    length=norm(axis)
    if length>upper+lower+.0001:raise ValueError(('Brazo fuera de alcance',length,upper+lower))
    axis/=length
    # Codo por debajo de la muñeca, hacia fuera y delante de la cara.
    pole=v(.56*side,-1,1.51 if bar else -.07)
    pole-=axis*np.dot(axis,pole)
    u=(upper*upper-lower*lower+length*length)/(2*length)
    return shoulder+axis*u+pole/norm(pole)*sqrt(max(0,upper*upper-u*u))

def pose(i,j,shoes,t,mode,height):
    # Espacio global de la malla. Las rotaciones se calculan desde la
    # pose de enlace, sin trasladar a mano rodillas o talones ya rotados.
    walking=mode==1;seat=mode in (2,9)
    phase=t*2*pi
    scale=height/1.73
    step=STRIDE*scale
    swing=cos(phase) if walking else 0.
    pelvis=ry(.05*swing)
    torso=ry(-.052*swing+.014*sin(phase)*(not walking))@rx(.038 if walking else .012+.008*sin(phase))
    if mode==9:torso=ry(.071*sin(phase))@rx(.158+.045*cos(phase*2))
    sway=.018*sin(phase)*walking
    mats=np.repeat(np.eye(4)[None],len(j),axis=0)
    def setpose(indices,R,base,dest):
        for b in indices:
            mats[b,:3,:3]=R
            mats[b,:3,3]=dest-R@base
    def point(b,k):return mats[b,:3,:3]@j[k]+mats[b,:3,3]
    feet=[]
    root=j[0].copy()
    root[0]+=sway*scale
    root[2]=0
    if seat:root[1]=.536*scale+j[0,1]-np.mean(j[[18,23],1])
    else:root[1]+=(.004*sin(2*phase)-.005)*scale
    for s,u,a in SIDES:
        hip,knee,ankle=j[u:u+3]
        off=pelvis@(hip-j[0])
        l1=norm(knee-hip);l2=norm(ankle-knee)
        foot,neutral=shoes[s]
        dist,h,angle=footpath((t+(0 if s==1 else .5))%1) if walking else (0,0,0)
        footR=rx(angle)@neutral
        clearance=-(foot@footR[1]).min()
        target=v(s*scale*(.091 if walking else .115),clearance+h*scale,step*dist)
        if seat:
            target[1]=max(clearance,root[1]+off[1]-l2-.05*scale)
            target[2]=l1+.045*scale
        else:
            maxY=sqrt(max(.01,(l1+l2-.004*scale)**2-norm((root+off-target)[[0,2]])**2))
            root[1]=min(root[1],target[1]+maxY-off[1])
        feet.append((s,u,a,off,l1,l2,footR,target))
    setpose([0],pelvis,j[0],root)
    setpose([1,2,3,4,8,13],torso,j[0],root)
    setpose([5,6,7],ry(.023*sin(phase) if walking else .098*sin(phase)),j[4],point(4,4))
    if mode==9:setpose([5,6,7],ry(.26*sin(phase)+.044*cos(phase*3))@rx(.06+.136*cos(phase*2)),j[4],point(4,4))
    for s,u,a,off,l1,l2,footR,target in feet:
        hip,knee,ankle=j[u:u+3]
        pivot=root+off
        joint=solve(pivot,target,l1,l2,s)
        upper=rot(knee-hip,joint-pivot)
        lower=rot(ankle-knee,target-joint)
        setpose([u],upper,hip,pivot)
        setpose([u+1],lower,knee,joint)
        setpose([u+2,u+3,u+4],footR,ankle,target)
        # El brazo opuesto acompaña al pie. Antebrazo y muñeca se mueven
        # juntos salvo una pequeña flexión adicional durante el balanceo.
        sh,el,hand=j[a:a+3]
        anchor=point(3,a)
        grip=3<=mode<=8 and ((mode-3)%2==0)==(s==1)
        if mode==9:
            target=scale*v(s*(.151+.069*sin(phase*s)+.025*cos(phase*3)),.821+.021*cos(phase*5+s),.32+.043*cos(phase*2+s))
            d=target-anchor
            l1=norm(el-sh);l2=norm(hand-el)
            wrist=anchor+d*min(1,(l1+l2-.007)/norm(d))
            elbow=arm_reach(anchor,wrist,l1,l2,s,False)
            upper=rot(el-sh,elbow-anchor)
            lower=rot(upper@(hand-el),wrist-elbow)@upper
            setpose([a],upper,sh,anchor)
            setpose([a+1],lower,el,elbow)
            setpose([a+2],ry(-s*(pi/2+.07)),hand,wrist)
        if grip:
            support=(mode-3)//2
            factor=[1.,.99,1.045][support]
            # Distancias en el espacio local del carro, con origen en los pies.
            target=v(s*[.437,.292,.245][support],[1.322,1.543,1.855][support],[.319,.326,.12][support])*(scale/factor)
            if support==0:
                forward=v(.484*s,0,.875)
                outside=v(.875*s,0,-.484)
            elif support==1:
                forward=v(0,.768,.641)
                outside=v(0,-.641,.768)
            else:
                forward=v(.165*s,.986,0)
                outside=v(-.986*s,.165,0)
            forward/=norm(forward);outside/=norm(outside)
            hand_rot=np.column_stack((s*forward,outside,np.cross(s*forward,outside)))
            pivot=target+outside*(.031*scale)+forward*.016
            wrist=pivot-hand_rot@(j[a+3]-hand)
            elbow=arm_reach(anchor,wrist,norm(el-sh),norm(hand-el),s,support==2)
            upper=rot(el-sh,elbow-anchor)
            lower=rot(upper@(hand-el),wrist-elbow)@upper
            setpose([a],upper,sh,anchor)
            setpose([a+1],lower,el,elbow)
            setpose([a+2],hand_rot,hand,wrist)
            assert norm(point(a+2,a+3)-pivot)<.0001
        elif i>=16:
            angle=-s*swing*(.208+.009*(i%4))
            hum=v(s*(.17+.014*(i%3)),-1,angle-.083)
            fore=v(-s*.046,-1,angle*1.06+.19+.03*sin(phase)*walking)
            if seat:
                hum=v(s*.196,-1,.28)
                fore=v(-s*.337,-.57-.08*(i%3),1)
            upper=torso@rot(el-sh,hum)
            lower=rot(upper@(hand-el),torso@fore)@upper
        else:
            upper=torso@rx(s*swing*.132)
            lower=upper@rx(-.033*swing*swing)
        if not grip and mode!=9:
            setpose([a],upper,sh,anchor)
            setpose([a+1,a+2,a+3],lower,el,point(a,a+1))
        if i>=16:
            tip=28+(s<0)
            first=1.39 if grip else .16
            second=1.31 if grip else .15
            def curl(angle):
                return np.array(((cos(angle),s*sin(angle),0),(-s*sin(angle),cos(angle),0),(0,0,1)))
            base=mats[a+2,:3,:3]
            setpose([a+3],base@curl(first),j[a+3],point(a+2,a+3))
            setpose([tip],base@curl(first+second),j[tip],point(a+3,tip))
    return mats

def quantize(ids,w):
    # Cuatro influencias por vértice. La suma debe ser uno después de cuantizar.
    ww=np.rint(w*255).astype(int)
    ww[:,0]+=255-ww.sum(axis=1)
    assert ww.min()>=0 and ww.max()<=255
    return np.column_stack((ids,ww)).astype('u1')

def build(i):
    j,meshes=rig_asset(i)
    p=meshes[0][0]
    height=p[:,1].max()
    shoes={s:shoe(i,p,j,u,s) for s,u,a in SIDES}
    matrices=np.array([[pose(i,j,shoes,k/N,mode,height) for k in range(N)] for mode in range(10 if i>=16 else 3)])
    return j,meshes,matrices

def save():
    dest=Path('assets/marcha')
    dest.mkdir(exist_ok=True)
    for i in range(31):
        j,meshes,matrices=build(i)
        assert np.allclose(np.linalg.det(matrices[:,:,:,:3,:3]),1,atol=.0006)
        assert abs(matrices[:,:,:,:3,:]).max()<3.9
        with (dest/f'{i}.rig').open('wb') as out:
            out.write(struct.pack('<4sHHfI',b'RIG5',len(j),N,STRIDE,len(matrices)))
            out.write(np.rint(matrices[:,:,:,:3,:]*8192).astype('<i2').tobytes())
            for p,f,uv,ids,w in meshes:
                out.write(struct.pack('<I',len(p)))
                out.write(quantize(ids,w).tobytes())
        print(i,len(meshes[0][0]),flush=True)
if __name__=='__main__':save()
