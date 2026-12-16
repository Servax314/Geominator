"""Rebuild Study water associations from the bundled maps (Shapely 2.x, data-build only).

Water features crossing a border belong to each intersected country. A 0.08-degree
coastline tolerance accommodates the different source map resolutions. Existing
reviewed coastal-sea associations and French department-river records supplement
geometric intersections. No new quiz targets or political classifications are made.
"""
import hashlib,json
from pathlib import Path
from shapely.geometry import shape
from shapely import make_valid
root=Path(__file__).resolve().parents[1]/'site'
read=lambda name:json.loads((root/name).read_text())
world={f['properties']['id']:f for f in read('countries.json')['countries']}
world.update({f['properties']['id']:f for f in read('country-collections.json')['world']['countries']})
coasts=read('coastal-data.json')['countries']
shapes={id:make_valid(shape(f['geometry'])).buffer(0.08) for id,f in world.items()}
result={}
for f in read('water-data.json')['features']:
 p=f['properties'];water=make_valid(shape(f['geometry']))
 countries={id for id,g in shapes.items() if g.intersects(water)}
 countries.update(id for id,c in coasts.items() if p['id'] in c.get('coastalWaters',[]))
 if p.get('frenchDepartmentRiver'):countries.add('FRA')
 result[p['id']]=sorted(countries)
inputs=['countries.json','country-collections.json','coastal-data.json','water-data.json']
data={'source':{'method':__doc__.strip(),'inputs':{f:hashlib.sha256((root/f).read_bytes()).hexdigest() for f in inputs}},'countriesByWater':result}
(root/'study-water-countries.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
print(f'Indexed {len(result)} water features for Study country and continent filters.')
