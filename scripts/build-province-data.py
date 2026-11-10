"""Build the US Province collection from Natural Earth public-domain source snapshots.

Usage: python scripts/build-province-data.py /path/to/ne_10m_admin_1_states_provinces.geojson /path/to/ne_10m_populated_places.geojson
Download URLs and exact input SHA256 hashes are recorded in site/provinces/index.json.
No external Python packages are required. Source geometry is retained (not simplified),
rounded to 5 decimal places, and wound clockwise for D3's spherical polygon convention.
"""
import hashlib,json,pathlib,re,sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
EXPECTED=dict(line.split('|') for line in '''Alabama|Montgomery
Alaska|Juneau
Arizona|Phoenix
Arkansas|Little Rock
California|Sacramento
Colorado|Denver
Connecticut|Hartford
Delaware|Dover
Florida|Tallahassee
Georgia|Atlanta
Hawaii|Honolulu
Idaho|Boise
Illinois|Springfield
Indiana|Indianapolis
Iowa|Des Moines
Kansas|Topeka
Kentucky|Frankfort
Louisiana|Baton Rouge
Maine|Augusta
Maryland|Annapolis
Massachusetts|Boston
Michigan|Lansing
Minnesota|Saint Paul
Mississippi|Jackson
Missouri|Jefferson City
Montana|Helena
Nebraska|Lincoln
Nevada|Carson City
New Hampshire|Concord
New Jersey|Trenton
New Mexico|Santa Fe
New York|Albany
North Carolina|Raleigh
North Dakota|Bismarck
Ohio|Columbus
Oklahoma|Oklahoma City
Oregon|Salem
Pennsylvania|Harrisburg
Rhode Island|Providence
South Carolina|Columbia
South Dakota|Pierre
Tennessee|Nashville
Texas|Austin
Utah|Salt Lake City
Vermont|Montpelier
Virginia|Richmond
Washington|Olympia
West Virginia|Charleston
Wisconsin|Madison
Wyoming|Cheyenne'''.splitlines())
def norm(s):return re.sub(r'[^a-z]','',s.lower().replace('st.','saint'))
def read(path):
 raw=pathlib.Path(path).read_bytes();return json.loads(raw),hashlib.sha256(raw).hexdigest()
def polygon(rings):
 result=[]
 for i,ring in enumerate(rings):
  points=[[round(x,5),round(y,5)] for x,y,*_ in ring]
  area=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(points,points[1:]))
  if (area>0)==(i==0):points.reverse()
  result.append(points)
 return result
admin,adminhash=read(sys.argv[1]);places,placehash=read(sys.argv[2])
source={'name':'Natural Earth 1:10m admin-1 and populated places','license':'Public domain','retrieved':'2026-11-08','boundaries':{'url':'https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/','download':'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson','sha256':adminhash},'capitals':{'url':'https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/','download':'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places.geojson','sha256':placehash},'policy':'Exactly the 50 US states; excludes the District of Columbia and territories. All 50 capitals matched to explicit Natural Earth Admin-1 capital records by state and checked against an independent expected state-capital mapping. Geometry is unsimplified source geometry, rounded to five decimal places; islands retained. Clockwise exterior rings for D3. Source boundaries are a cartographic snapshot, not legal survey boundaries.'}
features=[]
for f in admin['features']:
 p=f['properties'];name=p['name']
 if p['adm0_a3']!='USA' or name not in EXPECTED:continue
 caps=[c for c in places['features'] if c['properties']['ADM0_A3']=='USA' and c['properties']['ADM1NAME']==name and c['properties']['FEATURECLA']=='Admin-1 capital']
 assert len(caps)==1,(name,len(caps))
 c=caps[0];cp=c['properties'];assert norm(cp['NAME'])==norm(EXPECTED[name]),(name,cp['NAME'])
 geo=f['geometry'];geo={'type':geo['type'],'coordinates':polygon(geo['coordinates']) if geo['type']=='Polygon' else [polygon(g) for g in geo['coordinates']]}
 aliases=list(dict.fromkeys([name,*filter(None,(p.get('name_alt') or '').split('|')),p['iso_3166_2'].split('-')[1]]))
 capital={'name':EXPECTED[name],'aliases':list(dict.fromkeys([EXPECTED[name],re.sub(r'\s+',' ',cp['NAME']),*(['St Paul','St. Paul'] if name=='Minnesota' else [])])),'point':[round(v,5) for v in c['geometry']['coordinates']],'sourceId':'ne:'+str(cp['NE_ID'])}
 features.append({'type':'Feature','id':p['iso_3166_2'],'properties':{'id':p['iso_3166_2'],'name':name,'aliases':aliases,'type':'State','point':[p['longitude'],p['latitude']],'sourceId':p['adm1_code'],'capitals':[capital]},'geometry':geo})
features.sort(key=lambda f:f['properties']['name'])
assert len(features)==50
out=ROOT/'site/provinces';out.mkdir(exist_ok=True)
country={'id':'USA','name':'United States','count':50,'capitalCount':50,'file':'provinces/USA.json','scope':'50 states'}
index=json.loads((out/'index.json').read_bytes()) if (out/'index.json').exists() else {'schemaVersion':1,'source':source,'countries':[]}
index['countries']=[country]+[c for c in index['countries'] if c['id']!='USA']
index.setdefault('sources',{})['USA']=source
for filename,data in [('USA.json',{'type':'FeatureCollection','country':country,'source':source,'features':features}),('index.json',index)]:
 (out/filename).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
print('Built 50 states and 50 source-matched capitals;',sum(p.stat().st_size for p in out.glob('*.json')),'bytes')
