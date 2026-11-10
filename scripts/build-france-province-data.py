"""Build the 101 French departments and administrative chef-lieux.
Usage: python scripts/build-france-province-data.py SOURCE_DIRECTORY [--download]
The directory contains departements.geojson, departements.csv and one
{CHEFLIEU}.json Geo API response for each of the 101 INSEE department chef-lieux.
--download obtains the documented public sources; outputs record input hashes.
No external Python dependencies. Geometry derivative licensed ODbL 1.0.
This builder does not read or write the separately maintained lakes layer.
"""
import csv,gzip,hashlib,json,pathlib,sys,urllib.request,concurrent.futures
ROOT=pathlib.Path(__file__).resolve().parents[1]
SRC=pathlib.Path(sys.argv[1]);SRC.mkdir(exist_ok=True,parents=True)
URLS={'departements.geojson':'https://contours-administratifs.s3.rbx.io.cloud.ovh.net/2026/geojson/departements-100m.geojson.gz','departements.csv':'https://www.insee.fr/fr/statistiques/fichier/8740222/v_departement_2026.csv'}
def download(name,url):
 raw=urllib.request.urlopen(url,timeout=90).read()
 (SRC/name).write_bytes(gzip.decompress(raw) if url.endswith('.gz') else raw)
if '--download' in sys.argv:
 for name,url in URLS.items():download(name,url)
regions=list(csv.DictReader((SRC/'departements.csv').read_text(encoding='utf-8-sig').splitlines()))
assert len(regions)==101
for r in regions:
 code=r['CHEFLIEU'];name=code+'.json';URLS[name]='https://geo.api.gouv.fr/communes/'+code+'?fields=nom,centre,mairie'

if '--download' in sys.argv:
 with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
  list(pool.map(lambda r:download(r['CHEFLIEU']+'.json',URLS[r['CHEFLIEU']+'.json']),regions))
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
# Stable INSEE department identifiers; official French names remain canonical.
ALIASES={'2A':['South Corsica','Southern Corsica'],'2B':['Upper Corsica','Northern Corsica'],'973':['French Guiana','French Guyana'],'974':['Réunion','Reunion']}
shapes={f['properties']['code']:f for f in json.loads((SRC/'departements.geojson').read_bytes())['features']}
features=[]
for r in regions:
 code=r['DEP'];cap=json.loads((SRC/(r['CHEFLIEU']+'.json')).read_bytes());point=cap.get('mairie',cap['centre'])['coordinates'];name=r['NCCENR'];id='FR-DEP-'+code
 aliases=list(dict.fromkeys([name,*ALIASES.get(code,[])]))
 ca=[cap['nom']]
 if cap['nom']=='Saint-Denis':ca+=['St Denis','St. Denis','Saint Denis de la Réunion']
 if cap['nom']=='Lyon':ca+=['Lyons']
 if cap['nom']=='Marseille':ca+=['Marseilles']
 features.append({'type':'Feature','id':id,'properties':{'id':id,'name':name,'aliases':aliases,'type':'Department','code':code,'point':point,'sourceId':'insee:departement:'+code,'overseas':code in ['971','972','973','974','976'],'capitals':[{'name':cap['nom'],'aliases':ca,'point':point,'sourceId':'insee:'+r['CHEFLIEU']}]},'geometry':geometry(shapes[code]['geometry'])})
features.sort(key=lambda f:f['properties']['name'])
source={'name':'France 2026: data.gouv.fr / IGN contours, INSEE COG and Geo API','retrieved':'2026-11-10','license':'ODbL 1.0 (department geometry derivative); Licence Ouverte 2.0 (INSEE / Geo API)','licenseUrl':'https://opendatacommons.org/licenses/odbl/1-0/','boundaries':{'url':'https://www.data.gouv.fr/datasets/contours-administratifs',**source_file('departements.geojson')},'capitals':{'url':'https://www.insee.fr/fr/information/8740222',**source_file('departements.csv')},'capitalCoordinates':{'url':'https://geo.api.gouv.fr/decoupage-administratif/communes','files':{r['CHEFLIEU']:source_file(r['CHEFLIEU']+'.json') for r in regions}},'policy':'101 INSEE departments: 96 metropolitan including Corse-du-Sud (2A) and Haute-Corse (2B), and five overseas (971, 972, 973, 974, 976). Department chef-lieux from INSEE COG 2026, joined by commune code to Geo API town-hall positions (commune centre fallback). Capital means departmental administrative chef-lieu (prefecture). The collection follows geographic departments, including Paris, Corsican departments and Rhône, independently of elected local authority structures. Borders from 2026 IGN AdminExpress-derived government contours generalized to 100m; all source islands retained. Clockwise exteriors for D3, rounded to five decimal places. This adapted department database is available under ODbL 1.0; its complete data is FRA.json and the reproducible transformation is scripts/build-france-province-data.py.'}
country={'id':'FRA','name':'France','count':101,'capitalCount':101,'file':'provinces/FRA.json','scope':'101 departments (96 metropolitan and 5 overseas)'}
out=ROOT/'site/provinces';out.mkdir(exist_ok=True)
def write(name,obj):(out/name).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
write('FRA.json',{'type':'FeatureCollection','country':country,'source':source,'features':features})
index=json.loads((out/'index.json').read_bytes());index['countries']=[c for c in index['countries'] if c['id']!='FRA']+[country];index['sources']={'USA':json.loads((out/'USA.json').read_bytes())['source'],'FRA':source};write('index.json',index)
print('Built',len(features),'French departments and chef-lieux; lakes unchanged')
