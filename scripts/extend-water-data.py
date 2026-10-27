"""Append reviewed major lakes and gulfs without changing any published water IDs."""
import json,re,hashlib,unicodedata,argparse
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('lakes');p.add_argument('marine');args=p.parse_args()
data=json.loads(Path('site/water-data.json').read_text());lakes=json.load(open(args.lakes))['features'];marine=json.load(open(args.marine))['features']
def slug(s):return re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()).strip('-')
def rounded(v):return [rounded(x) for x in v] if isinstance(v,list) else round(v,5) if isinstance(v,float) else v
features=[f for f in data['features'] if f['properties']['category'] not in ['lakes','gulfs']]
# Natural lakes, with bays excluded and the two remnant Aral basins kept as one question.
chosen={
 'Lake Superior':['Superior'],'Lake Michigan':['Michigan'],'Lake Huron':['Huron'],'Lake Erie':['Erie'],'Lake Ontario':['Ontario'],
 'Great Salt Lake':['Great Salt'],'Lake Maracaibo':['Lake Maracaibo'],'Great Bear Lake':['Great Bear'],'Great Slave Lake':['Great Slave'],'Lake Winnipeg':['Winnipeg'],'Lake Athabasca':['Athabasca'],
 'Lake Victoria':['Nyanza'],'Lake Tanganyika':['Tanganyika'],'Lake Malawi':['Malawi'],'Lake Turkana':['Turkana'],'Lake Albert':['Albert'],'Lake Edward':['Edward'],'Lake Kivu':['Kivu'],'Lake Chad':['Chad'],'Lake Tana':['Tana'],
 'Lake Baikal':['Baikal'],'Lake Balkhash':['Balkhash'],'Issyk-Kul':['Issyk-Kul'],'Aral Sea':['North Aral Sea','South Aral Sea'],'Dead Sea':['Dead Sea'],'Qinghai Lake':['Qinghai'],'Lake Urmia':['Urmia'],'Lake Van':['Van'],'Tonlé Sap':['Tonlé Sap'],
 'Lake Ladoga':['Ladoga'],'Lake Onega':['Onega'],'Vänern':['Vänern'],'Lake Geneva':['Geneva'],'Lake Constance':['Constance'],'Lake Balaton':['Balaton'],'Lake Garda':['Garda'],'Lake Saimaa':['Saimaa'],
 'Lake Titicaca':['Titicaca'],'Lake Nicaragua':['Nicaragua'],'Lake Eyre':['Eyre North','Eyre South'],'Lake Taupo':['Taupō']}
for name,variants in chosen.items():
 matches=[f for f in [*lakes,*marine] if f['properties'].get('name_en') in variants]
 if not matches:raise ValueError('Missing '+name)
 polygons=[];aliases=[name,*variants]
 for f in matches:
  g=f['geometry'];polygons.extend(g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]);aliases.extend(a for a in [f['properties'].get('name'),f['properties'].get('name_fr'),f['properties'].get('name_alt')] if a)
 short=re.sub(r'^Lake | Lake$','',name);aliases.extend([short,'Lake '+short,'Lac '+short])
 if name=='Lake Malawi':aliases.extend(['Lake Nyasa','Nyasa'])
 if name=='Lake Geneva':aliases.extend(['Lac Léman','Léman','Lake Leman'])
 if name=='Lake Eyre':aliases.extend(['Kati Thanda','Kati Thanda–Lake Eyre'])
 if name=='Lake Victoria':aliases.append('Victoria')
 features.append({'type':'Feature','properties':{'id':'lakes-'+slug(name),'name':name,'category':'lakes','aliases':list(dict.fromkeys(aliases)),'source':'Natural Earth 10m lakes / marine areas'},'geometry':{'type':'MultiPolygon','coordinates':rounded(polygons)}})
# Caspian is both a named sea and a physical lake, with one saved answer and one score.
for f in features:
 if f['properties']['id']=='seas-caspian-sea':f['properties']['categories']=['seas','lakes'];f['properties']['aliases']=list(dict.fromkeys(f['properties']['aliases']+['Caspian Lake','Lake Caspian']))
names=['Gulf of Mexico','Gulf of Alaska','Persian Gulf','Gulf of Guinea','Gulf of Aden','Gulf of Oman','Gulf of Thailand','Gulf of Carpentaria','Gulf of California','Gulf of Finland','Gulf of Bothnia','Gulf of Honduras','Gulf of Saint Lawrence','Gulf of Tonkin','Gulf of Maine','Gulf of Mannar','Gulf of Suez','Gulf of Aqaba','Gulf of Papua','Gulf of Riga','Gulf of Sidra','Gulf of Gabès']
for name in names:
 matches=[f for f in marine if (f['properties'].get('name_en') or f['properties']['name'])==name]
 if not matches:raise ValueError('Missing '+name)
 f=matches[0];p=f['properties'];aliases=[name,p['name'],p.get('name_fr')];aliases=[a for a in aliases if a];aliases.append(re.sub('^Gulf of ','',name))
 features.append({'type':'Feature','properties':{'id':'gulfs-'+slug(name),'name':name,'aliases':list(dict.fromkeys(aliases)),'category':'gulfs','source':'Natural Earth marine areas','wikidata':p.get('wikidataid')},'geometry':{'type':f['geometry']['type'],'coordinates':rounded(f['geometry']['coordinates'])}})
data['features']=features;data['source']['lakes']={'url':'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_lakes.geojson','sha256':hashlib.sha256(Path(args.lakes).read_bytes()).hexdigest(),'retrieved':'2026-10-14'};data['source']['extensions']={'retrieved':'2026-10-14','marine_sha256':hashlib.sha256(Path(args.marine).read_bytes()).hexdigest(),'policy':'Reviewed selection of major natural lakes and gulfs. Caspian belongs to both seas and lakes, sharing one question. North and South Aral basins share one Aral Sea question. Lake extents are generalized source snapshots, not current shoreline surveys.'}
Path('site/water-data.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n');print(len(features),'unique features; lakes',1+len(chosen),'gulfs',len(names))
