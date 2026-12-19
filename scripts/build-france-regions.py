"""Build the geographic régions from COG and IGN, using the existing chef-lieu coordinates.
Usage: python3 scripts/build-france-regions.py SOURCE_DIRECTORY [--download]
"""
import csv
import gzip
import hashlib
import json
from pathlib import Path
import sys
import urllib.request

out = Path(__file__).resolve().parents[1] / 'site/provinces'
src = Path(sys.argv[1])
urls = {
    'regions.csv': 'https://www.insee.fr/fr/statistiques/fichier/8740222/v_region_2026.csv',
    'departements.csv': 'https://www.insee.fr/fr/statistiques/fichier/8740222/v_departement_2026.csv',
    'regions.geojson.gz': 'https://contours-administratifs.s3.rbx.io.cloud.ovh.net/2026/geojson/regions-100m.geojson.gz',
}
if '--download' in sys.argv:
    src.mkdir(exist_ok=True, parents=True)
    for name, url in urls.items():
        (src / name).write_bytes(urllib.request.urlopen(url, timeout=90).read())

def table(name):
    with (src / name).open(encoding='utf-8-sig', newline='') as file:
        return list(csv.DictReader(file))

def polygon(rings):
    result = []
    for i, ring in enumerate(rings):
        pts = [[round(x, 5), round(y, 5)] for x, y, *_ in ring]
        area = sum(a[0]*b[1] - b[0]*a[1] for a, b in zip(pts, pts[1:]))
        if (area > 0) == (i == 0):
            pts.reverse()
        result.append(pts)
    return result

departments = table('departements.csv')
regions = table('regions.csv')
with gzip.open(src / 'regions.geojson.gz') as file:
    shapes = {f['properties']['code']: f['geometry'] for f in json.load(file)['features']}
base = json.loads((out / 'FRA.json').read_bytes())
capitals = {c['sourceId']: c for f in base['features'] for c in f['properties']['capitals']}
assert len(regions) == 18 and len(departments) == 101
assert {d['REG'] for d in departments} == {r['REG'] for r in regions}
assert {d['DEP'] for d in departments} == {f['properties']['code'] for f in base['features']}
aliases = {'03':['French Guiana'], '04':['Réunion'], '11':['IDF'], '28':['Normandy'],
           '53':['Brittany'], '93':['PACA'], '94':['Corsica']}
features = []
for r in regions:
    code = r['REG']
    fid = 'FR-REG-' + code
    shape = shapes[code]
    assert shape['type'] in ('Polygon', 'MultiPolygon')
    coords = shape['coordinates']
    geom = {'type': shape['type'], 'coordinates': polygon(coords) if shape['type']=='Polygon' else [polygon(p) for p in coords]}
    cap = capitals['insee:' + r['CHEFLIEU']]
    members = [d['DEP'] for d in departments if d['REG'] == code]
    props = {'id': fid, 'type': 'Region', 'name': r['NCCENR'], 'aliases': aliases.get(code, []),
             'departmentCodes': members, 'overseas': all(len(d)==3 for d in members),
             'point': cap['point'], 'capitals': [cap]}
    features.append({'type':'Feature', 'id':fid, 'properties':props, 'geometry':geom})

source = {
    'boundaries': 'https://www.data.gouv.fr/datasets/contours-administratifs',
    'classification': 'https://www.insee.fr/fr/information/8740222',
    'license': 'ODbL 1.0 (IGN boundaries), Licence Ouverte 2.0 (INSEE / Geo API)',
    'licenseUrl': 'https://opendatacommons.org/licenses/odbl/1-0/',
    'policy': '18 geographic regions in COG 2026. Join departments by REG and chef-lieu by commune ID to FRA.json. Exclude non-region overseas collectivities in the IGN file. Clockwise exteriors for D3, five decimal places. Rebuild with scripts/build-france-regions.py.',
    'inputs': {name: {'url':url, 'sha256':hashlib.sha256((src/name).read_bytes()).hexdigest()} for name,url in urls.items()},
}
result = {'type':'FeatureCollection', 'source':source, 'features':sorted(features,key=lambda f:f['properties']['name'])}
(out / 'FRA-regions.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n', encoding='utf-8')
