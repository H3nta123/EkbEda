"""Builds site/map.js (base city map) and site/map-detail.js (small streets) from OSM dumps in data/raw.
Run: python tools/build_map.py   (raw dumps come from the Overpass queries in README.md)"""
import json, os
ROOT = os.path.join(os.path.dirname(__file__), '..')
RAW, SITE = os.path.join(ROOT, 'data', 'raw'), os.path.join(ROOT, 'site')
load = lambda f: json.load(open(os.path.join(RAW, f), encoding='utf-8'))['elements']

def dp(pts, eps):  # Douglas-Peucker
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]; dx, dy = x2 - x1, y2 - y1; L = (dx*dx + dy*dy) ** .5 or 1e-12
    i, m = 0, 0
    for k in range(1, len(pts) - 1):
        x, y = pts[k]; d = abs(dy*x - dx*y + x2*y1 - y2*x1) / L
        if d > m: i, m = k, d
    return dp(pts[:i+1], eps)[:-1] + dp(pts[i:], eps) if m > eps else [pts[0], pts[-1]]

def enc(g, eps):  # flat int array, 1e-4 deg (~10 m)
    return [v for a, b in dp([(q['lat'], q['lon']) for q in g], eps) for v in (round(a*1e4), round(b*1e4))]

def area(g):
    return abs(sum(a['lon']*b['lat'] - b['lon']*a['lat'] for a, b in zip(g, g[1:] + g[:1]))) / 2

def polys(e, min_area):  # way or relation outer rings
    if e['type'] == 'way' and 'geometry' in e: rings = [e['geometry']]
    else: rings = [m['geometry'] for m in e.get('members', []) if m.get('role') == 'outer' and 'geometry' in m]
    return [enc(g, .00008) for g in rings if area(g) > min_area]

cls = {'motorway': 'm', 'trunk': 'm', 'primary': 'm', 'secondary': 's', 'tertiary': 't'}
M = {'m': [], 's': [], 't': [], 'r': [], 'w': [], 'g': []}
for e in load('ekb.json'):
    t = e.get('tags', {})
    if t.get('highway') in cls and 'geometry' in e: M[cls[t['highway']]].append(enc(e['geometry'], .00008))
    elif t.get('waterway') == 'river' and 'geometry' in e: M['r'].append(enc(e['geometry'], .0001))
    elif t.get('natural') == 'water': M['w'] += polys(e, 2e-6)
D = {'x': []}
for e in load('detail.json'):
    t = e.get('tags', {})
    if 'highway' in t and 'geometry' in e: D['x'].append(enc(e['geometry'], .00006))
    elif t.get('leisure') == 'park' or t.get('landuse') == 'forest' or t.get('natural') == 'wood': M['g'] += polys(e, 4e-6)
M['l'] = [[e['tags']['name'], round(e['lat'], 4), round(e['lon'], 4)] for e in load('places.json') if e['tags'].get('place') == 'suburb'] + [['Центр', 56.838, 60.603]]

for name, var, obj in (('map.js', 'EKB', M), ('map-detail.js', 'EKB_X', D)):
    open(os.path.join(SITE, name), 'w', encoding='utf-8').write(f'window.{var}=' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';')
print({k: len(v) for k, v in {**M, **D}.items()})
