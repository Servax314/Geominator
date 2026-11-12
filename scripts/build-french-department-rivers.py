"""Build department-namesake river routes from audited BD Topage 2026 entity IDs.
Usage: python scripts/build-french-department-rivers.py SOURCE_DIRECTORY [--download]
Source files are {CdOH}.json containing a single GeoJSON Feature. --download
retrieves each exact entity from the official Sandre WFS (no name guessing).
This writes only site/french-department-rivers.json. Existing global routes for
Loire, Seine, Rhône and Rhine are copied unchanged from site/water-data.json.
"""
import concurrent.futures,hashlib,json,math,pathlib,sys,urllib.parse,urllib.request
ROOT=pathlib.Path(__file__).resolve().parents[1];SRC=pathlib.Path(sys.argv[1]);SRC.mkdir(parents=True,exist_ok=True)
manifest=json.loads((ROOT/'data/french-department-rivers.json').read_bytes())
def canonical(f):return json.dumps(f,ensure_ascii=False,separators=(',',':')).encode()
def download(src):
 p=SRC/(src['code']+'.json')
 b=urllib.request.urlopen(src['url'],timeout=90).read();fs=json.loads(b)['features'];f=next(f for f in fs if f['properties']['CdOH']==src['code']);p.write_bytes(canonical(f))
if '--download' in sys.argv:
 with concurrent.futures.ThreadPoolExecutor(max_workers=6) as e:list(e.map(download,[s for r in manifest['rivers'] for s in r['sources']]))
def simplify(points,tolerance=.0006):
 if len(points)<3:return points
 keep={0,len(points)-1};stack=[(0,len(points)-1)];tol2=tolerance*tolerance
 while stack:
  start,end=stack.pop();a,b=points[start],points[end];dx,dy=b[0]-a[0],b[1]-a[1];den=dx*dx+dy*dy;best=tol2;ix=None
  for k in range(start+1,end):
   p=points[k];t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/den)) if den else 0;dist=(p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dy)**2
   if dist>best:best=dist;ix=k
  if ix is not None:keep.add(ix);stack.extend([(start,ix),(ix,end)])
 return [[round(points[k][0],5),round(points[k][1],5)] for k in sorted(keep)]
def length(line):return sum(math.hypot((b[0]-a[0])*math.cos(math.radians((a[1]+b[1])/2)),b[1]-a[1])*111.2 for a,b in zip(line,line[1:]))
existing={f['properties']['id']:f for f in json.loads((ROOT/'site/water-data.json').read_bytes())['features']}
features=[]
for r in manifest['rivers']:
 lines=[]
 for src in r['sources']:
  f=json.loads((SRC/(src['code']+'.json')).read_bytes());assert hashlib.sha256(canonical(f)).hexdigest()==src['featureSha256'],r['name']+' source snapshot changed';assert f['properties']['CdOH']==src['code']
  g=f['geometry'];lines.extend([simplify(l) for l in (g['coordinates'] if g['type']=='MultiLineString' else[g['coordinates']])])
 if r['retainExistingGeometry']:
  f=json.loads(json.dumps(existing[r['id']]));f['properties']['departmentCodes']=r['departmentCodes'];f['properties']['departmentSource']=r['sources'];features.append(f);continue
 longest=max(lines,key=length);point=longest[len(longest)//2]
 properties={'id':r['id'],'name':r['name'],'aliases':r['aliases'],'category':'rivers','point':point,'departmentCodes':r['departmentCodes'],'lakeConnectorIndexes':[],'source':{'name':'IGN / OFB BD Topage 2026 via Sandre','license':'Licence Ouverte / Open Licence 2.0','coverage':'Metropolitan France; transboundary courses may stop at the national boundary.','entities':r['sources']}}
 if r.get('outlineNote'):properties['outlineNote']=r['outlineNote']
 features.append({'type':'Feature','properties':properties,'geometry':{'type':'MultiLineString','coordinates':lines}})
assert len(features)==50
result={'type':'FeatureCollection','source':manifest['source'],'features':features}
(ROOT/'site/french-department-rivers.json').write_bytes(canonical(result)+b'\n')
print('Built50 namesake rivers:46 new official routes;4 existing global routes preserved.')
