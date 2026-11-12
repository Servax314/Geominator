import json,hashlib,re,unicodedata,argparse
from pathlib import Path
args=argparse.ArgumentParser(description='Build the reviewed water catalog from Natural Earth 10m GeoJSON.')
args.add_argument('marine');args.add_argument('rivers');args=args.parse_args()
marine=json.load(open(args.marine))['features'];rivers=json.load(open(args.rivers))['features']
def slug(s):return re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()).strip('-')
def rounded(x):
 if isinstance(x,list):return [rounded(i) for i in x]
 return round(x,5) if isinstance(x,float) else x
items=[]
for f in marine:
 p=f['properties'];kind=p['featurecla'];name=p['name_en'] or p['name']
 if kind not in ['sea','strait'] and name not in ['Dardanelles','Øresund']:continue
 kind='straits' if kind!='sea' else 'seas'
 aliases=[a for a in [name,p.get('name'),p.get('namealt'),p.get('name_fr')] if a]
 items.append({'type':'Feature','properties':{'id':kind+'-'+slug(name),'name':name,'aliases':list(dict.fromkeys(aliases)),'category':kind,'wikidata':p.get('wikidataid'),'source':'Natural Earth marine areas'},'geometry':{'type':f['geometry']['type'],'coordinates':rounded(f['geometry']['coordinates'])}})
# Main rivers reaching a sea or major coastal estuary (including the Caspian): deliberately omit tributaries such as Missouri, Ohio and Darling.
chosen={
 'Amazon':['Amazonas'],'Nile':['Nile'],'Yangtze':['Yangtze'],'Yellow River':['Huang','Yellow'],
 'Mississippi':['Mississippi'],'Congo':['Congo'],'Niger':['Niger'],'Zambezi':['Zambezi'],'Orange':['Orange'],
 'Senegal':['Sénégal'],'Volta':['Volta'],'Danube':['Danube'],'Rhine':['Rhine','Rhein'],'Seine':['Seine'],
 'Loire':['Loire'],'Rhône':['Rhône','Rhone'],'Elbe':['Elbe'],'Oder':['Oder'],'Vistula':['Vistula'],'Ebro':['Ebro'],
 'Tagus':['Tagus','Tajo'],'Po':['Po'],'Thames':['Thames'],'Dnieper':['Dnepre','Dnieper'],
 'Ganges':['Ganges'],'Indus':['Indus'],'Mekong':['Mekong'],'Irrawaddy':['Irrawaddy'],'Salween':['Salween','Nu'],
 'Amur':['Amur'],'Lena':['Lena'],'Ob':['Ob'],'Yenisei':['Yenisey'],'Godavari':['Godävari'],
 'Volga':['Volga'],'Ural':['Ural'],'Murray':['Murray'],'Yukon':['Yukon'],'Mackenzie':['Mackenzie'],'Saint Lawrence':['St. Lawrence'],
 'Columbia':['Columbia'],'Colorado':['Colorado'],'Rio Grande':['Rio Grande'],'Orinoco':['Orinoco'],
 'Paraná':['Paraná'],'São Francisco':['São  Francisco'],'Tocantins':['Tocantins'],'Magdalena':['Magdalena']}
extra={'Rhine':['Rhin'],'Nile':['Nil'],'Amazon':['Amazone'],'Danube':['Donau'],'Yangtze':['Chang Jiang','Yangzi','Changjiang'],'Yellow River':['Huang He','Huanghe','Fleuve Jaune'],'Rhône':['Rhone'],'Yenisei':['Yenisei','Ienissei'],'Saint Lawrence':['Saint-Laurent','St Lawrence'],'Mackenzie':['MacKenzie'],'Irrawaddy':['Ayeyarwady'],'Dnieper':['Dnipro'],'Ganges':['Ganga']}
review=json.load(open(Path(__file__).with_name('river-outline-review.json')))
reviewed={r['name']:r['sourceRiverIds'] for r in review['rivers']}
for name,variants in chosen.items():
 matches=[f for f in rivers if f['properties']['rivernum'] in reviewed[name]]
 if not matches:raise ValueError(name+' missing')
 lines=[]
 for f in matches:
  g=f['geometry'];lines.extend(line for line in (g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']]) if len(line)>=2)
 aliases=[name,*variants,*extra.get(name,[])]
 aliases += [a+' River' for a in list(aliases)]+['River '+name]
 items.append({'type':'Feature','properties':{'id':'rivers-'+slug(name),'name':name,'aliases':list(dict.fromkeys(aliases)),'category':'rivers','source':'Natural Earth river centerlines','segments':len(matches)},'geometry':{'type':'MultiLineString','coordinates':rounded(lines)}})
for name,point,aliases,source in [
 ('Bering Strait',[-168.97694,65.75],['Strait of Bering','Détroit de Béring'],'https://www.wikidata.org/wiki/Q11769'),
 ('Strait of Hormuz',[56.25,26.56667],['Hormuz Strait','Ormuz','Détroit d’Ormuz'],'https://www.geonames.org/287878/strait-of-hormuz.html'),
 ('Strait of Dover',[1.45,51],['Dover Strait','Pas de Calais','Détroit de Douvres'],'https://www.wikidata.org/wiki/Q159898'),
 ('Sunda Strait',[105.76972,-5.97028],['Strait of Sunda','Détroit de la Sonde'],'https://www.wikidata.org/wiki/Q192790')]:
 items.append({'type':'Feature','properties':{'id':'straits-'+slug(name),'name':name,'aliases':[name,*aliases],'category':'straits','point':point,'source':source},'geometry':{'type':'Point','coordinates':point}})
# Short forms are accepted only when they identify one feature in the whole catalog.
for f in items:
 p=f['properties'];short=re.sub(r'^(Strait[s]? of |Sea of )| (Sea|Strait|Straits)$','',p['name'],flags=re.I)
 if short!=p['name']:p['aliases'].append(short)
# The source Luzon polygon is a near-degenerate sliver on Taiwan; use a referenced water locator instead.
for f in items:
 if f['properties']['id']=='straits-luzon-strait':
  f['geometry']={'type':'Point','coordinates':[122,21]}
  f['properties']['point']=[122,21]
  f['properties']['source']='https://marineregions.org/gazetteer.php?id=4323&p=details'
items.sort(key=lambda f:(f['properties']['category'],f['properties']['name']))
out={'source':{'name':'Natural Earth 1:10m (public domain), plus five referenced strait locator points','retrieved':'2026-10-11','marine':{'url':'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_geography_marine_polys.geojson','sha256':hashlib.sha256(Path(args.marine).read_bytes()).hexdigest()},'rivers':{'url':'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_rivers_lake_centerlines.geojson','sha256':hashlib.sha256(Path(args.rivers).read_bytes()).hexdigest()},'policy':'Sea and strait areas are generalized label regions, not official maritime boundaries. Rivers are a curated selection of main rivers reaching seas or coastal estuaries (including the Caspian); centerlines are generalized and may omit headwaters/delta branches. Tributaries are excluded. Locator points aid selection.'},'features':items}
Path('site/water-data.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(items),'features', {k:sum(f['properties']['category']==k for f in items) for k in ['seas','rivers','straits']})

# Reapply the French namesake collection when rebuilding the base catalog.
import subprocess
subprocess.run(['node',str(Path(__file__).with_name('merge-french-rivers.cjs'))],check=True)
