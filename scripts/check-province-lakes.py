"""Validate territorial containment and major-lake cutoffs. Requires Shapely 2.x."""
import json,pathlib
from shapely import make_valid
from shapely.geometry import shape,Point
from shapely.ops import unary_union
ROOT=pathlib.Path(__file__).resolve().parents[1]
lakes=json.loads((ROOT/'site/provinces/lakes.json').read_text())['features']
national=json.loads((ROOT/'site/country-collections.json').read_text())['world']['countries']
for country,threshold in [('USA',100),('FRA',20)]:
 territory=make_valid(shape(next(f for f in national if f['properties']['id']==country)['geometry']))
 if country=='FRA':
  regions=json.loads((ROOT/'site/provinces/FRA.json').read_text())['features']
  territory=unary_union([territory,*[make_valid(shape(f['geometry'])) for f in regions if f['properties'].get('overseas')]])
 selected=[f for f in lakes if f['properties']['countryIds']==[country]]
 assert selected
 for f in selected:
  assert f['properties']['territoryAreaKm2']>=threshold,f['id']
  assert make_valid(shape(f['geometry'])).difference(territory).area<1e-9,f['id']
# Actual water points on opposite sides of shared lakes: only domestic portion.
usa=unary_union([shape(f['geometry']) for f in lakes if f['properties']['countryIds']==['USA']])
france=unary_union([shape(f['geometry']) for f in lakes if f['properties']['countryIds']==['FRA']])
assert usa.contains(Point(-87,44)),'Lake Michigan stays visible'
assert not usa.contains(Point(-88,50)),'Canadian lakes absent'
assert not france.contains(Point(9.4,47.6)),'Lake Constance absent'
assert not france.contains(Point(6.7,46.48)),'Swiss Lake Geneva portion absent'
assert france.contains(Point(6.5,46.41)),'French Lake Geneva portion retained'
print('Lake policy passed: major area thresholds, all geometry inside national territory, foreign lakes and Swiss Geneva excluded, domestic major waters retained.')
