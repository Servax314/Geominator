"""Build the strict ISO collection. Inputs: Natural Earth map units, populated places.
The base 200-entry source files are never rewritten. Sources/provenance are bundled.
"""
import copy,hashlib,json,math,pathlib,sys,unicodedata
root=pathlib.Path(__file__).resolve().parents[1]
load=lambda p:json.loads(pathlib.Path(p).read_text())
world=load(root/'site/countries.json');base={f['properties']['id']:f for f in world['countries']};metadata=load(root/'site/mode-data.json');basecities=load(root/'site/city-data.json')
raw=load(root/'data/country-metadata-source.json');iso={c['cca3']:c for c in raw if c['status']=='officially-assigned'};assert len(iso)==249
units=load(sys.argv[1])['features'];places=load(sys.argv[2])['features'];rest=load(root/'data/iso-capital-coordinates.json')
norm=lambda s:''.join(c for c in unicodedata.normalize('NFKD',str(s).lower()) if c.isascii() and c.isalnum())
def km(a,b):
 x,y,u,v=map(math.radians,[*a,*b]);return 6371*2*math.asin(min(1,math.sqrt(math.sin((v-y)/2)**2+math.cos(y)*math.cos(v)*math.sin((u-x)/2)**2)))
def simplify(ring,tol=.004):
 if len(ring)<=8:return [[round(x,4),round(y,4)] for x,y,*_ in ring]
 def rdp(points):
  if len(points)<3:return points
  a,b=points[0],points[-1];dx,dy=b[0]-a[0],b[1]-a[1];den=dx*dx+dy*dy
  def dist(p):
   t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/den)) if den else 0
   return (p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dy)**2
  i=max(range(1,len(points)-1),key=lambda i:dist(points[i]))
  if dist(points[i])<=tol*tol:return [a,b]
  return rdp(points[:i+1])[:-1]+rdp(points[i:])
 # Split closed rings at a distant vertex; retain tiny-island outlines unchanged.
 mid=max(range(len(ring)-1),key=lambda i:(ring[i][0]-ring[0][0])**2+(ring[i][1]-ring[0][1])**2)
 points=rdp(ring[:mid+1])[:-1]+rdp(ring[mid:]);points=points if len(points)>=4 else ring
 return [[round(x,4),round(y,4)] for x,y,*_ in points]
def geometry(parts):
 polygons=[]
 for f in parts:
  g=f['geometry'];polygons += g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
 return {'type':'MultiPolygon','coordinates':[[simplify(r) for r in polygon] for polygon in polygons]}
groups={c:[] for c in iso}
for f in units:
 p=f['properties'];cid='UMI' if p['ADM0_A3']=='UMI' else 'SJM' if p['GU_A3']=='NJM' else p['ISO_A3_EH']
 if cid in groups:groups[cid].append(f)
# Keep existing detailed silhouettes except where splitting an aggregate is necessary.
changed_geometry=['FRA','NOR','NLD']
features=[];outmeta={'source':copy.deepcopy(metadata['source']),'countries':{}};notes={};missing=[]
no_capital={'ATA','ATF','BVT','HMD','UMI','IOT','TKL','BES','HKG','MAC'}
manual={'MSR':[('Brades',[-62.210,16.791])],'SGS':[('King Edward Point',[-36.498,-54.283])]}
cityaliases={'GUM':['Agana'],'GGY':['Saint Peter Port'],'REU':['St.-Denis'],'TCA':['Grand Turk']}
for cid,c in sorted(iso.items()):
 if cid in base:
  f=copy.deepcopy(base[cid]);m=copy.deepcopy(metadata['countries'][cid])
  if cid in changed_geometry:f['geometry']=geometry(groups[cid])
 else:
  if not groups[cid]:raise ValueError('Missing geometry '+cid)
  point=[c['latlng'][1],c['latlng'][0]]
  aliases=[c['name']['common'],c['name']['official'],*c['altSpellings'],c.get('translations',{}).get('fra',{}).get('common','')]
  f={'type':'Feature','properties':{'id':cid,'name':c['name']['common'],'aliases':list(dict.fromkeys(a for a in aliases if a)),'flag':c['flag'],'region':'North America' if c['region']=='Americas' and c['subregion']!='South America' else 'South America' if c['region']=='Americas' else c['region'],'point':point,'small':c['area']<500,'isIsland':cid in ['MAF','SXM','GRL'] or not c['borders'] and cid!='ATA'},'geometry':geometry(groups[cid])}
  m={'borders':[b for b in c['borders'] if b in iso], 'capitals':[], 'note':'A territory’s capital or administrative centre; inclusion does not imply sovereignty.'}
  if cid not in no_capital:
   names=manual.get(cid) or [(name,None) for name in c['capital']]
   for name,pt in names:
    candidates=[p for p in places if norm(name) in [norm(p['properties'].get(k) or '') for k in ['NAME','NAME_EN','NAMEASCII','NAMEALT']] or p['properties']['NAME'] in cityaliases.get(cid,[])]
    candidates=sorted(candidates,key=lambda p:km(point,p['geometry']['coordinates']))
    if pt is None and candidates and km(point,candidates[0]['geometry']['coordinates'])<800:pt=candidates[0]['geometry']['coordinates']
    if pt is None:
     ll=rest.get(cid,{}).get('capitalInfo',{}).get('latlng',[])
     if len(ll)==2:pt=[ll[1],ll[0]]
    if pt is not None and km(point,pt)<1200:m['capitals'].append({'name':name,'aliases':list(dict.fromkeys([name,*cityaliases.get(cid,[])])),'point':pt})
    else:missing.append([cid,name])
  if cid=='MSR':m['note']='Brades is the current seat of government. Plymouth is the historical capital.'
  if not m['capitals']:m['note']='No single capital or verified administrative-centre question is included. This area remains playable in Countries and Flags.'
 features.append(f);outmeta['countries'][cid]=m
assert not missing,missing
# ISO-level boundaries replace aggregate sovereign answers. UK bases remain UK.
borders={c:set(m['borders'])&set(iso) for c,m in outmeta['countries'].items()}
def remove(a,b):borders[a].discard(b);borders[b].discard(a)
def link(a,b):borders[a].add(b);borders[b].add(a)
for a,b in [('FRA','BRA'),('FRA','SUR'),('FRA','NLD'),('GBR','ESP'),('DNK','CAN')]:remove(a,b)
for a,b in [('GUF','BRA'),('GUF','SUR'),('MAF','SXM'),('GIB','ESP'),('GRL','CAN'),('HKG','CHN'),('MAC','CHN'),('GBR','CYP')]:link(a,b)
for a in borders:
 for b in list(borders[a]):borders[b].add(a)
for cid,m in outmeta['countries'].items():m['borders']=sorted(borders[cid])
# Context must never overpaint a newly playable territory. Names come from matched map units.
playable_names={f['properties']['NAME'] for cid in iso for f in groups[cid]}|{f['properties']['GEOUNIT'] for cid in iso for f in groups[cid]}
background=[{'type':'Feature','properties':{'name':f['properties']['name']},'geometry':copy.deepcopy(f['geometry'])} for f in world['countries'] if f['properties']['id'] not in iso]+[copy.deepcopy(f) for f in world['background'] if f['properties']['name'] not in playable_names and f['properties']['name'] not in ['Aland','Indian Ocean Territories','United States Minor Outlying Islands']]
# Preserve all existing cities/IDs, changing ownership only in this collection.
iso_features={f['properties']['id']:f for f in features};cityrows=copy.deepcopy(basecities['cities']);placebyid={'ne:'+str(f['properties']['NE_ID']):f for f in places}
for city in cityrows:
 p=placebyid.get(city['id'],{}).get('properties',{});cid=p.get('ADM0_A3')
 if cid in ['HKG','PRI']:city['countryId']=cid
# Deduplicate newly available capitals against existing million-plus city targets.
capitals=[(cid,c) for cid,m in outmeta['countries'].items() for c in m['capitals']]
cityrows=[city for city in cityrows if not any(cid==city['countryId'] and km(city['point'],cap['point'])<25 for cid,cap in capitals)]
# New ISO-only metropolitan entries follow the existing >=1M rule.
known={city['id'] for city in cityrows}
for f in places:
 p=f['properties'];cid=p['ADM0_A3'];id='ne:'+str(p['NE_ID'])
 if cid not in iso or cid in base or id in known or p['POP_MAX']<1000000 or cid in ['HKG','PRI']:continue
 if any(c==cid and km(f['geometry']['coordinates'],cap['point'])<25 for c,cap in capitals):continue
 cityrows.append({'id':id,'countryId':cid,'name':p.get('NAME_EN') or p['NAME'],'aliases':[p['NAME'],p.get('NAMEASCII') or p['NAME']],'point':f['geometry']['coordinates'],'populationEstimate':p['POP_MAX'],'adminRegion':p.get('ADM1NAME') or ''})
coastal=load(root/'data/iso-coastal-waters.json')
for cid,waters in coastal['countries'].items():outmeta['countries'][cid]['coastalWaters']=waters
# Membership and explicit categories are separate from base snapshots.
categories={'islands':[],'landlocked':[]}
# Read legacy membership from Node, retaining its reviewed corrections.
import subprocess
cats=json.loads(subprocess.check_output(['node','-e',"process.stdout.write(JSON.stringify(require('./site/categories.js')))"],cwd=root))
for cat in cats:categories[cat['id']]=[c for c in cat['countryIds'] if c in iso]
for cid in set(iso)-set(base):
 if iso[cid]['landlocked']:categories['landlocked'].append(cid)
 elif not borders[cid] and cid!='ATA':categories['islands'].append(cid)
# France/UK/Denmark lose some borders but retain others; existing base categories remain sound.
# Several coded areas use the same national flag. Do not make an indistinguishable
# flag-only question demand one arbitrary territory name.
flag_groups=[['FRA','MAF'],['NOR','SJM','BVT'],['USA','UMI'],['AUS','HMD']]
for ids in flag_groups:
 flag=iso_features[ids[0]]['properties']['flag']
 names=[iso_features[id]['properties']['name'] for id in ids]
 for id in ids:
  props=iso_features[id]['properties'];props['flag']=flag;props['flagGroup']=ids;props['flagNames']=names
  if id!=ids[0]:props['flagRepresentative']=ids[0]
for cid,entry in load(root/'data/territory-flags.json')['areas'].items():
 iso_features[cid]['properties']['flagNote']=entry['note']
 iso_features[cid]['properties']['flag']=''.join(chr(0x1f1e6+ord(ch)-97) for ch in entry['code'])
for cid,entry in load(root/'data/iso-flag-audit.json')['areas'].items():
 if entry.get('note'):iso_features[cid]['properties']['flagNote']=entry['note']
source={'retrieved':'2026-10-29','membership':'mledoze/countries status=officially-assigned (249); Kosovo has a user-assigned code and remains Base-only. Wales is ISO 3166-2, not ISO 3166-1.','metadata':'https://github.com/mledoze/countries','geometry':'https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_admin_0_map_units.geojson','places':'https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_populated_places.geojson','capitalCoordinates':'https://github.com/restcountries/restcountries/blob/master/src/main/resources/countriesV3.1.json','licenses':'Metadata ODbL; Natural Earth public domain; REST Countries coordinate snapshot MPL-2.0.','hashes':{pathlib.Path(p).name:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest() for p in [sys.argv[1],sys.argv[2],root/'data/country-metadata-source.json',root/'data/iso-capital-coordinates.json']},'capitalPolicy':'Verified capital/administrative-centre targets only. Excludes areas without a capital, rotating seats, uninhabited areas and unverified research/military bases.','corrections':['Join Jan Mayen to Svalbard under SJM; group all nine US minor outlying units under UMI.','Use Brades as Montserrat government seat (https://www.gov.ms/contact-us/).','Do not treat historical City of Victoria as a present-day capital of Hong Kong.','Keep reviewed Base details; split France, Netherlands and Norway for ISO geometry.','Boundary graph uses ISO-level neighbours: French Guiana–Brazil/Suriname, Greenland–Canada, Saint Martin–Sint Maarten, Gibraltar–Spain.']}
outmeta['source']['territoryOwners']={k:v for k,v in outmeta['source']['territoryOwners'].items() if k not in playable_names};outmeta['source']['borderPolicy']='ISO collection units, including their retained overseas parts; no maritime borders, bridges or causeways.'
maritime_names={f['properties']['GEOUNIT']:cid for cid in iso for f in groups[cid]};maritime_names.update({f['properties']['name']:f['properties']['id'] for f in features})
result={'source':source,'maritimeNames':maritime_names,'world':{'countries':features,'background':background},'metadata':outmeta,'cities':cityrows,'categories':categories,'geometryChanged':changed_geometry,'ids':sorted(iso),'extraIds':sorted(set(iso)-set(base))}
(root/'site/country-collections.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
print('ISO:',len(features),'areas;',sum(bool(m['capitals']) for m in outmeta['countries'].values()),'with capital/centre questions;',len(cityrows),'major cities;',len(background),'context areas')
