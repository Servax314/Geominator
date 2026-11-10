"""Build France region/capital and lake map assets from source files.
Usage: python scripts/build-france-province-data.py SOURCE_DIRECTORY [--download]
The directory contains regions.geojson, regions.csv, lakes.geojson and one
{CHEFLIEU}.json Geo API response for each of the 18 INSEE region chef-lieux.
--download obtains the documented public sources; outputs record input hashes.
Requires Shapely 2.x for the final lake intersection. Region derivative licensed ODbL 1.0.
"""
import csv,gzip,hashlib,json,pathlib,sys,urllib.request,subprocess
ROOT=pathlib.Path(__file__).resolve().parents[1]
SRC=pathlib.Path(sys.argv[1]);SRC.mkdir(exist_ok=True,parents=True)
URLS={'regions.geojson':'https://contours-administratifs.s3.rbx.io.cloud.ovh.net/2026/geojson/regions-100m.geojson.gz','regions.csv':'https://www.insee.fr/fr/statistiques/fichier/8740222/v_region_2026.csv','lakes.geojson':'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_lakes.geojson'}
def download(name,url):
 raw=urllib.request.urlopen(url,timeout=90).read()
 (SRC/name).write_bytes(gzip.decompress(raw) if url.endswith('.gz') else raw)
if '--download' in sys.argv:
 for name,url in URLS.items():download(name,url)
regions=list(csv.DictReader((SRC/'regions.csv').read_text(encoding='utf-8-sig').splitlines()))
assert len(regions)==18
for r in regions:
 code=r['CHEFLIEU'];name=code+'.json';URLS[name]='https://geo.api.gouv.fr/communes/'+code+'?fields=nom,centre,mairie'
 if '--download' in sys.argv:download(name,URLS[name])
def polygon(rings):
 result=[]
 for i,ring in enumerate(rings):
  pts=[[round(x,5),round(y,5)] for x,y,*_ in ring]
  area=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(pts,pts[1:]))
  if (area>0)==(i==0):pts.reverse()
  result.append(pts)
 return result
def geometry(g):return {'type':g['type'],'coordinates':polygon(g['coordinates']) if g['type']=='Polygon' else [polygon(p) for p in g['coordinates']]}
def source_file(name):return {'download':URLS[name],'sha256':hashlib.sha256((SRC/name).read_bytes()).hexdigest()}
# Stable INSEE region identifiers; English aliases do not replace official names.
ALIASES={'01':['Guadeloupe'],'02':['Martinique'],'03':['French Guiana','French Guyana'],'04':['Réunion','Reunion'],'06':['Mayotte'],'11':['Ile de France'],'24':['Centre Loire Valley','Centre-Val de Loire','Centre'],'27':['Burgundy-Franche-Comté','Burgundy Franche Comte'],'28':['Normandy'],'32':['Upper France'],'44':['Great East'],'52':['Pays de la Loire'],'53':['Brittany'],'75':['New Aquitaine'],'76':['Occitania'],'84':['Auvergne-Rhone-Alpes'],'93':['Provence-Alpes-Cote d Azur','PACA'],'94':['Corsica']}
shapes={f['properties']['code']:f for f in json.loads((SRC/'regions.geojson').read_bytes())['features']}
features=[]
for r in regions:
 code=r['REG'];cap=json.loads((SRC/(r['CHEFLIEU']+'.json')).read_bytes());point=cap.get('mairie',cap['centre'])['coordinates'];name=r['NCCENR'];id='FR-'+code
 aliases=list(dict.fromkeys([name,*ALIASES[code]]))
 ca=[cap['nom']]
 if cap['nom']=='Saint-Denis':ca+=['St Denis','St. Denis','Saint Denis de la Réunion']
 if cap['nom']=='Lyon':ca+=['Lyons']
 if cap['nom']=='Marseille':ca+=['Marseilles']
 features.append({'type':'Feature','id':id,'properties':{'id':id,'name':name,'aliases':aliases,'type':'Region','point':point,'sourceId':'insee:'+code,'overseas':int(code)<10,'capitals':[{'name':cap['nom'],'aliases':ca,'point':point,'sourceId':'insee:'+r['CHEFLIEU']}]},'geometry':geometry(shapes[code]['geometry'])})
features.sort(key=lambda f:f['properties']['name'])
source={'name':'France 2026: data.gouv.fr / IGN contours, INSEE COG and Geo API','retrieved':'2026-11-10','license':'ODbL 1.0 (region geometry derivative); Licence Ouverte 2.0 (INSEE / Geo API)','licenseUrl':'https://opendatacommons.org/licenses/odbl/1-0/','boundaries':{'url':'https://www.data.gouv.fr/datasets/contours-administratifs',**source_file('regions.geojson')},'capitals':{'url':'https://www.insee.fr/fr/information/8740222',**source_file('regions.csv')},'capitalCoordinates':{'url':'https://geo.api.gouv.fr/decoupage-administratif/communes','files':{r['CHEFLIEU']:source_file(r['CHEFLIEU']+'.json') for r in regions}},'policy':'18 INSEE regions: 13 metropolitan including Corsica and 5 overseas. Regional chef-lieux from INSEE COG 2026, joined by commune code to Geo API town-hall positions (commune centre fallback). Capital means administrative chef-lieu, not necessarily the regional council seat. Borders from 2026 IGN AdminExpress-derived government contours generalized to 100m; all source islands retained. Clockwise exteriors for D3, rounded to five decimal places. This adapted region database is available under ODbL 1.0; its complete data is FRA.json and the reproducible transformation is scripts/build-france-province-data.py.'}
country={'id':'FRA','name':'France','count':18,'capitalCount':18,'file':'provinces/FRA.json','scope':'18 regions (13 metropolitan and 5 overseas)'}
out=ROOT/'site/provinces';out.mkdir(exist_ok=True)
def write(name,obj):(out/name).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
write('FRA.json',{'type':'FeatureCollection','country':country,'source':source,'features':features})
index=json.loads((out/'index.json').read_bytes());index['countries']=[c for c in index['countries'] if c['id']!='FRA']+[country];index['sources']={'USA':json.loads((out/'USA.json').read_bytes())['source'],'FRA':source};write('index.json',index)
# Whole lakes intersecting map vicinity; never truncate cross-border Great Lakes.
BOXES={'USA':[[-180,15,-60,75],[170,50,180,75]],'FRA':[[-6,40,10,52],[-55,2,-50,6],[-63,14,-60,17],[44,-14,46,-12],[54,-22,57,-20]]}
def coords(g):
 for p in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
  for ring in p:
   yield from ring
lakes=[]
for f in json.loads((SRC/'lakes.geojson').read_bytes())['features']:
 points=list(coords(f['geometry']));xs=[p[0] for p in points];ys=[p[1] for p in points];bounds=[min(xs),min(ys),max(xs),max(ys)]
 countries=[c for c,boxes in BOXES.items() if any(bounds[0]<=b[2] and bounds[2]>=b[0] and bounds[1]<=b[3] and bounds[3]>=b[1] for b in boxes)]
 if not countries:continue
 p=f['properties'];id='lake:'+str(p['ne_id']);lakes.append({'type':'Feature','id':id,'properties':{'id':id,'name':p.get('name_en') or p.get('name') or 'Lake','countryIds':countries},'geometry':geometry(f['geometry'])})
write('lakes.json',{'type':'FeatureCollection','source':{'name':'Natural Earth 1:10m lakes','url':'https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-lakes/','license':'Public domain','retrieved':'2026-11-10',**source_file('lakes.geojson'),'policy':'Whole source lake geometries intersecting US or French map vicinity bounding boxes. Includes neighboring countries for cartographic context. Unsimplified, rounded to five decimal places, clockwise exterior winding. countryIds selects map vicinity, not sovereignty.'},'features':lakes})
print('Built',len(features),'France regions/capitals and',len(lakes),'lake features')

# Apply the final major-lake territorial policy to every rebuilt snapshot.
subprocess.run([sys.executable,str(ROOT/'scripts/restrict-province-lakes.py')],check=True)
