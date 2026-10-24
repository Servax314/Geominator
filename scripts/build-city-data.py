"""Build the extended city collection from a Natural Earth 10m populated-places GeoJSON.
Usage: python scripts/build-city-data.py /path/to/ne_10m_populated_places.geojson
All current capitals are added at runtime using their existing stable IDs and coordinates.
"""
import hashlib,json,math,pathlib,sys,unicodedata
root=pathlib.Path(__file__).resolve().parents[1]
raw=pathlib.Path(sys.argv[1]).read_bytes();source=json.loads(raw)
metadata=json.loads((root/'dist/mode-data.json').read_text())['countries']
threshold=1000000
norm=lambda s: ''.join(c for c in unicodedata.normalize('NFKD',s.lower()) if c.isascii() and c.isalnum())
def distance(a,b):
 x,y=map(math.radians,a);u,v=map(math.radians,b)
 return 6371*2*math.asin(min(1,math.sqrt(math.sin((v-y)/2)**2+math.cos(y)*math.cos(v)*math.sin((u-x)/2)**2)))
rows=[];skipped=[]
for f in source['features']:
 p=f['properties'];pop=p.get('POP_MAX') or 0
 if pop<threshold:continue
 # Remote Amapá namesake duplicates Vila Velha ES's population; omit suspect record.
 if p['NE_ID']==1159148899:continue
 cid={'KOS':'XKX','SDS':'SSD','SAH':'ESH','HKG':'CHN','PRI':'USA'}.get(p['ADM0_A3'],p['ADM0_A3'])
 if cid not in metadata:skipped.append([p['NAME'],cid]);continue
 name=p.get('NAME_EN') or p['NAME'];point=f['geometry']['coordinates']
 aliases=list(dict.fromkeys(a for a in [p['NAME'],p.get('NAMEASCII'),p.get('NAMEALT')] if a))
 capitals=metadata[cid]['capitals']
 if any(distance(point,c['point'])<25 or norm(name) in [norm(a) for a in [c['name'],*c['aliases']]] for c in capitals):continue
 if cid=='USA':aliases+= {'New York City':['New York','NY','NYC'],'San Francisco':['SF'],'Los Angeles':['LA']}.get(name,[])
 rows.append(dict(id='ne:'+str(p['NE_ID']),countryId=cid,name=name,aliases=list(dict.fromkeys(aliases)),point=point,populationEstimate=pop,adminRegion=p.get('ADM1NAME') or ('Hong Kong' if p['ADM0_A3']=='HKG' else 'Puerto Rico' if p['ADM0_A3']=='PRI' else '')))
rows.sort(key=lambda c:(c['countryId'],c['name']))
assert len({c['id'] for c in rows})==len(rows)
result={'source':{'url':'https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/','download':'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places.geojson','sha256':hashlib.sha256(raw).hexdigest(),'retrieved':'2026-10-24','license':'Public domain','policy':'All existing capitals, plus Natural Earth populated places with POP_MAX >= 1,000,000, within the existing 200-country catalog. POP_MAX is a source metropolitan estimate, not a current census. Capital duplicates matched within 25 km or by name. No discretionary size exceptions.','minimumPopulation':threshold,'countryMappings':{'HKG':'CHN','PRI':'USA'},'excludedSourceRecords':[{'id':'ne:1159148899','reason':'Suspect Vila Velha Amapá record repeats the Espírito Santo metropolitan population at a remote namesake location. Omitted pending source correction.','reference':'https://www.ibge.gov.br/biblioteca/visualizacao/dtb/amapa/oiapoque.pdf'}],'excludedOutsideCountryCatalog':skipped},'cities':rows}
(root/'dist/city-data.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(rows),'additional cities;',skipped,'outside country catalog')
