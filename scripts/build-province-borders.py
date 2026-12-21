"""Rebuild the small world-map line layer from Province polygons (Shapely 2.x)."""
from collections import Counter
import json
from pathlib import Path
from shapely.ops import linemerge

site = Path(__file__).resolve().parents[1] / 'site'


def interior(name):
    counts = Counter()
    data = json.loads((site / 'provinces' / (name + '.json')).read_bytes())
    for feature in data['features']:
        geom = feature['geometry']
        polygons = geom['coordinates']
        if geom['type'] == 'Polygon':
            polygons = [polygons]
        for polygon in polygons:
            for ring in polygon:
                for a, b in zip(ring, ring[1:]):
                    if a != b:
                        counts[tuple(sorted((tuple(a), tuple(b))))] += 1
    return {edge for edge, count in counts.items() if count == 2}


def lines(edges):
    # Join before simplifying to keep junctions together. At 20x, 0.008° is <0.5px.
    merged = linemerge(sorted(edges))
    paths = []
    for line in merged.geoms:
        points = [[round(x, 4), round(y, 4)] for x, y in line.simplify(0.008).coords]
        if len(points) >= 2 and points[0] != points[-1] or len(set(map(tuple, points))) >= 3:
            paths.append(points)
    return {'type': 'MultiLineString', 'coordinates': paths}


regions = interior('FRA-regions')
departments = interior('FRA')
assert regions <= departments
result = {
    'source': 'Shared edges from provinces/USA.json (Natural Earth, public domain) and provinces/FRA*.json (IGN 2026, ODbL 1.0, https://www.data.gouv.fr/datasets/contours-administratifs). See scripts/build-province-borders.py.',
    'states': lines(interior('USA')),
    'regions': lines(regions),
    'departments': lines(departments - regions),
}
(site / 'province-borders.json').write_text(json.dumps(result, separators=(',', ':')) + '\n')
