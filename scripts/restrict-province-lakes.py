"""Keep major lakes inside Province country boundaries.

Run after build-france-province-data.py: PYTHONPATH=/path/to/shapely python
scripts/restrict-province-lakes.py [input lakes.json]. Requires Shapely 2.x only
at data-build time. Input is the recorded Natural Earth lake snapshot/derivative.
Major means source lake area >=100 km² for the US, >=20 km² for France.
Shared lakes retain only their selected-country portion. No game data is changed.
"""
import hashlib,json,math,pathlib,sys
from shapely.geometry import shape,mapping,MultiPolygon,Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
from shapely import make_valid
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'site/provinces/lakes.json'
data=json.loads(pathlib.Path(sys.argv[1]).read_text() if len(sys.argv)>1 else OUT.read_text())
def spherical_area(g):
 # Area is supplied by the recorded D3 spherical-area measurement, or calculated
 # for the original source snapshot using the same spherical trapezoid integral.
 total=0
 polygons=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
 for rings in polygons:
  areas=[]
  for ring in rings:
   areas.append(abs(sum(math.radians(b[0]-a[0])*(2+math.sin(math.radians(a[1]))+math.sin(math.radians(b[1]))) for a,b in zip(ring,ring[1:])))*6371.0088**2/2)
  total+=areas[0]-sum(areas[1:])
 return total
def polygons(g):
 if g.is_empty:return []
 if isinstance(g,Polygon):return [g]
 return [p for part in getattr(g,'geoms',[]) for p in polygons(part)]
result=[]
for country,threshold in [('USA',100),('FRA',20)]:
 regions=json.loads((ROOT/f'site/provinces/{country}.json').read_text())['features']
 # Region contours follow shorelines in some boundary lakes (notably Geneva).
 # Use the existing national political boundary for the territorial water split.
 national=json.loads((ROOT/'site/country-collections.json').read_text())['world']['countries']
 mask=next(f for f in national if f['properties']['id']==country)
 territory=make_valid(shape(mask['geometry']))
 if country=='FRA':territory=unary_union([territory,*[make_valid(shape(f['geometry'])) for f in regions if f['properties'].get('overseas')]])
 for lake in data['features']:
  p=lake['properties']
  if country not in p['countryIds']:continue
  area=p.get('sourceAreaKm2',spherical_area(lake['geometry']))
  if area<threshold:continue
  clipped=make_valid(shape(lake['geometry'])).intersection(territory)
  parts=polygons(clipped)
  if not parts:continue
  clipped_area=sum(spherical_area(mapping(x)) for x in parts)
  if clipped_area<threshold:continue
  geo=parts[0] if len(parts)==1 else MultiPolygon(parts)
  geo=orient(geo,sign=-1) if isinstance(geo,Polygon) else MultiPolygon([orient(x,sign=-1) for x in geo.geoms])
  assert geo.difference(territory).area<1e-10
  result.append({'type':'Feature','id':lake['id'].split(':country:')[0]+':country:'+country,'properties':{**p,'countryIds':[country],'sourceAreaKm2':round(area,3),'minimumAreaKm2':threshold,'territoryAreaKm2':round(clipped_area,3)},'geometry':mapping(geo)})
data['source']['policy']='Major lakes clipped to the existing national political boundaries, including territorial portions of shared lakes. France overseas region masks supplement the metropolitan national boundary. Minimum lake area within the selected territory: USA 100 km²; France 20 km². Lakes wholly outside the territory are excluded. countryIds denotes territorial intersection. Shapely 2.x polygon intersection; clockwise exteriors for D3. Decorative map data only.'
data['source']['nationalBoundaryInput']={'file':'site/country-collections.json','sha256':hashlib.sha256((ROOT/'site/country-collections.json').read_bytes()).hexdigest()}
data['source']['territorySources']={c:json.loads((ROOT/f'site/provinces/{c}.json').read_text())['source']['boundaries'] for c in ['USA','FRA']}
data['features']=result
OUT.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
for country in ['USA','FRA']:print(country,len([f for f in result if country in f['properties']['countryIds']]),'territory-clipped major lakes')
