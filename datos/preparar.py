"""Genera red.js con Python 3 a partir de los ficheros indicados en el README."""
import csv,zipfile,re,math,json,sys,collections as col,datetime,unicodedata
def kmz(n):
 s=zipfile.ZipFile('work/STC_Metro_'+n+'.kmz').read('doc.kml').decode()
 for row in s.split('<Placemark')[1:]:
  fields=dict(re.findall('<td>([^<]*)</td>\\s*<td>([^<]*)</td>',row))
  yield fields,[(float(t.split(',')[0]),float(t.split(',')[1])) for line in re.findall('<coordinates>(.*?)</coordinates>',row,re.S) for t in line.strip().split()]
def clean(s):
 return re.sub('[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()))
lineas={f['LINEA'].lstrip('0'):coords for f,coords in kmz('lineas')}
stations=col.defaultdict(list)
for f,coords in kmz('estaciones'):
 stations[f['LINEA'].lstrip('0')].append((int(f['EST']),f['NOMBRE'],coords[0],f['TIPO']))
for sts in stations.values():sts.sort()
def csvf(n):
 return csv.DictReader(open('work/'+n,encoding='utf-8-sig'))
stops={s['stop_id']:s['stop_name'] for s in csvf('stops.csv')}
times=col.defaultdict(list)
for t in csvf('stop_times.txt'):
 if t['trip_id'].startswith('021'):times[t['trip_id']].append((int(t['stop_sequence']),stops[t['stop_id']],t['arrival_time']))
flows=col.defaultdict(lambda:col.defaultdict(lambda:col.defaultdict(int)))
for row in csvf('afluenciastc_desglosado_12_2025.csv'):
 if row['anio']!='2025':continue
 n=row['estacion']
 if 'Ã' in n:n=n.encode('latin1').decode()
 flows[row['linea'].split()[-1].lstrip('0')][n][row['fecha']]+=int(row['afluencia'])
niveles=['U'*19+'S','U'*14+'S'*10,'SSS'+'U'*17+'S','EEES'+'E'*5+'S','SSSSUUSSSSUUS','S'+'U'*10,'S'+'U'*13,'U'*9+'SSSSUUUUUS','EEEE'+'U'*8,'U'+'S'*9,'UUUUUUEEEE'+'S'*11,'SS'+'E'*9+'U'*9]
colores=['FC5895','0979CE','AF9E22','78C6B9','F7D529','E3342C','F47B26','119C63','84463C','B24AA8','229971','C8A646']
corrige={'Gomez Farías':'Gómez Farías','Mixhiuca':'Mixiuhca','Periferico Oriente':'Periférico Oriente','San Andres Tomatlán':'San Andrés Tomatlán','San Pedro de Los Pinos':'San Pedro de los Pinos','Isabel La Católica':'Isabel la Católica','UAM Azcapotzalco':'UAM-Azcapotzalco'}
def xy(x,y):
 return complex((x+99.134)*105020,(19.433-y)*110700)
def project(p,points):
 dist=0
 closest=math.inf
 for a,b in zip(points,points[1:]):
  if a==b:continue
  t=max(0,min(1,((p-a)/(b-a)).real))
  d=abs(p-a-(b-a)*t)
  if d<closest:
   closest=d
   s=dist+t*abs(b-a)
  dist+=abs(b-a)
 return round(s),closest
freq={t['trip_id']:int(t['headway_secs']) for t in csvf('frequencies.txt')}
net=[]
for i,k in enumerate([*'123456789AB','12']):
 sts=stations[k]
 name='021'+'L'.join(['00' if len(k)==1 else '0', k])+'000_0'
 trip=sorted(times[name])
 assert len(trip)==len(sts)==len(niveles[i]),k
 entries={clean(n):d for n,d in flows[k].items()}
 def secs(t):
  h,m,s=map(int,t.split(':'))
  return h*3600+m*60+s
 tt=[secs(t[-1]) for t in trip]
 if k in ('1','12'):tt=[tt[-1]-t for t in tt[::-1]]
 ps=[xy(*p) for p in lineas[k]]
 pos=xy(*sts[0][2])
 if abs(pos-ps[0])>abs(pos-ps[-1]):ps.reverse()
 ss=[]
 for j,(_,n,c,tipo) in enumerate(sts):
  nm=corrige.get(n,n)
  loc=xy(*c)
  s,d=project(loc,ps)
  if d>90:print('distancia al trazo',k,n,round(d))
  rec=entries[clean(nm.split('/Poder')[0])]
  dias=[v for date,v in rec.items() if datetime.date.fromisoformat(date).weekday()<5 and v>0]
  if len(dias)<40:print('pocos días',k,n,len(dias))
  demand=round(sum(dias)/max(1,len(dias)))
  ss.append(dict(n=nm,s=s,t=tt[j],p=demand,h=niveles[i][j],x=round(loc.real),z=round(loc.imag)))
 ds=[b['s']-a['s'] for a,b in zip(ss,ss[1:])]
 print(k,ss[0]['s'],ss[-1]['s'],min(ds),min(t['p'] for t in ss),[(t['n'],d) for t,d in zip(ss,ds) if d<465])
 net.append(dict(id=k,color='#'+colores[i],headway=freq[name],stations=ss,points=[[round(p.real,2),round(p.imag,2)] for p in ps]))
assert sum(len(l['stations']) for l in net)==195
with open('datos/red.js','w',encoding='utf8') as out: out.write('export const red = [\n'+',\n'.join(json.dumps(line,ensure_ascii=False,separators=(',',':')) for line in net)+'\n]\n')
