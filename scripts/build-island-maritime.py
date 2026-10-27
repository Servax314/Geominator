"""Build lightweight island EEZ outline guides from a Marine Regions WFS snapshot.

Run with Shapely installed. Raw source data stays outside the Site checkout.
The generated layer is an educational, simplified view, not a legal boundary product.
"""
import argparse,hashlib,json
from pathlib import Path
from shapely.geometry import shape,Polygon,MultiPolygon,mapping
from shapely import make_valid,union_all
p=argparse.ArgumentParser();p.add_argument('raw');p.add_argument('selection');p.add_argument('--output',default='site/island-maritime.json');args=p.parse_args()
raw=Path(args.raw).read_bytes();data=json.loads(raw);selection=json.loads(Path(args.selection).read_text());playable=set(selection['playable'])
world=json.loads(Path('site/countries.json').read_text());names={f['properties']['id']:f['properties']['name'] for f in world['countries']}
def polygons(g):
 if g.geom_type=='Polygon':return [g]
 if hasattr(g,'geoms'):return [p for child in g.geoms for p in polygons(child)]
 return []
def rounded(value):
 if isinstance(value,(tuple,list)):return [rounded(x) for x in value]
 return round(value,4)
features=[];sourcepoints=0
for f in data['features']:
 a=f['properties'];g=make_valid(shape(f['geometry']))
 # EEZ water polygons have detailed land holes. Draw only their external footprints;
 # existing land geometry is retained above them, so shorelines remain visible.
 shells=[Polygon(poly.exterior) for poly in polygons(g)]
 g=union_all(shells).simplify(.03,preserve_topology=True)
 if not g.is_valid:g=make_valid(g)
 ps=polygons(g);g=MultiPolygon(ps) if len(ps)>1 else ps[0]
 geo=json.loads(json.dumps(mapping(g)));geo['coordinates']=rounded(geo['coordinates'])
 if not shape(geo).is_valid:
  fixed=make_valid(shape(geo));parts=polygons(fixed);geo=json.loads(json.dumps(mapping(MultiPolygon(parts) if len(parts)>1 else parts[0])))
 territory=a['iso_ter1'];country=territory if territory in playable and all(not a.get(k) or a[k]==territory for k in ['iso_ter2','iso_ter3']) else None
 features.append({'type':'Feature','properties':{'id':'eez-'+str(a['mrgid']),'mrgid':a['mrgid'],'territory':a['territory1'],'territoryCode':territory,'countryId':country,'countryName':names.get(country),'sovereign':a['sovereign1'],'sovereignCode':a['iso_sov1'],'kind':a['pol_type'],'sharedWith':[a[k] for k in ['iso_ter2','iso_ter3'] if a.get(k)]},'geometry':geo})
features.sort(key=lambda f:f['properties']['mrgid'])
covered=sorted({f['properties']['countryId'] for f in features if f['properties']['countryId']})
missing=sorted(playable-set(covered))
if missing:raise ValueError('Missing island countries: '+','.join(missing))
out={'type':'FeatureCollection','source':{'title':'Marine Regions EEZ island outline guides','publisher':'Flanders Marine Institute (VLIZ)','dataset':'Live MarineRegions:eez WFS layer, Maritime Boundaries v12-based','retrieved':'2026-10-19','url':selection['url'],'methodology':'https://www.marineregions.org/eezmethodology.php','citation':'Flanders Marine Institute (2026). MarineRegions.org, EEZ WFS layer. Accessed 2026-10-19.','license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/','rawSha256':hashlib.sha256(raw).hexdigest(),'modifications':'Reviewed island-country and context-territory selection; repaired geometry; filled land holes for outer footprint guides; simplified at 0.03 degrees preserving topology and rounded to 4 decimals. Land is rendered separately above the guides.','notice':'Educational EEZ guides, not land/sovereignty borders or a legal/navigational product. Overlapping claims and joint regimes retain source classification.','playableCountryIds':covered,'contextTerritories':sorted({f['properties']['territory'] for f in features if not f['properties']['countryId']})},'features':features}
encoded=json.dumps(out,ensure_ascii=False,separators=(',',':'));Path(args.output).write_text(encoded)
print(f'{len(features)} EEZ outlines / {len(covered)} playable island countries / {len(out["source"]["contextTerritories"])} context areas / {len(encoded.encode())} bytes')
