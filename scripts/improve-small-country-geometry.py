"""Apply detailed land boundaries. Inputs: Natural Earth GeoJSON and geoBoundaries cache directory.
Keep challenge IDs, aliases, category membership and saved sessions unchanged.
"""
import hashlib,json,pathlib,sys
root=pathlib.Path(__file__).resolve().parents[1]
ne_path=pathlib.Path(sys.argv[1]);gb_dir=pathlib.Path(sys.argv[2])
world=json.loads((root/'site/countries.json').read_text())
ne={f['properties']['ADM0_A3']:f for f in json.loads(ne_path.read_text())['features']}
reviewed={'VAT','MCO','SMR','AND','LIE','NRU','SGP'}
def rounded(x):
 if isinstance(x,list):return [rounded(v) for v in x]
 return round(x,6) if isinstance(x,float) else x
def vertices(g):
 ps=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
 return sum(len(r) for p in ps for r in p)
sources={}
for f in world['countries']:
 p=f['properties'];id=p['id']
 if not p['small']:continue
 if id in reviewed:
  path=gb_dir/(id+'.geojson');meta=json.loads((gb_dir/(id+'-meta.json')).read_text());data=json.loads(path.read_text());assert len(data['features'])==1
  geometry=data['features'][0]['geometry']
  source={'provider':'geoBoundaries gbOpen','boundaryID':meta['boundaryID'],'yearRepresented':meta['boundaryYearRepresented'],'source':meta['boundarySource'],'license':meta['boundaryLicense'],'licenseSource':meta['licenseSource'],'url':meta['gjDownloadURL'],'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
 else:
  geometry=ne[id]['geometry'];source={'provider':'Natural Earth 1:10m Admin 0','license':'Public Domain','url':'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson','sha256':hashlib.sha256(ne_path.read_bytes()).hexdigest()}
 f['geometry']={'type':geometry['type'],'coordinates':rounded(geometry['coordinates'])}
 source['vertices']=vertices(f['geometry']);sources[id]=source
 # The old Monaco locator was outside the detailed land boundary.
 if id=='MCO':p['point']=[7.4246,43.7384]
(root/'site/countries.json').write_text(json.dumps(world,separators=(',',':')))
manifest={'accessed':'2026-10-19','modifications':'Small-country land geometry replaced, coordinates rounded to six decimals, no simplification. Monaco locator corrected to its land area. Country IDs and answer metadata retained.','countries':sources}
(root/'site/country-detail-sources.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('Updated',len(sources),'small-country geometries.')
