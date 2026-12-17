"""Builds public/places.json: every named cafe, coffee shop and restaurant in Ekaterinburg from data/raw/venues.json (OSM)."""
import json, os, re
ROOT = os.path.join(os.path.dirname(__file__), '..')
src = json.load(open(os.path.join(ROOT, 'data', 'raw', 'venues.json'), encoding='utf-8'))['elements']

COFFEE = re.compile(r'coffee|кофе|кофi|espresso|эспрессо|cofix|даблби|double ?b|drinkit|старбакс|starbucks|surf|бариста|barista', re.I)
CUISINE = {'coffee_shop': 'кофе', 'georgian': 'грузинская', 'pizza': 'пицца', 'sushi': 'суши', 'vietnamese': 'вьетнамская',
           'japanese': 'японская', 'italian': 'итальянская', 'asian': 'азиатская', 'regional': 'уральская', 'russian': 'русская',
           'international': 'интернациональная', 'chinese': 'китайская', 'bakery': 'выпечка', 'burger': 'бургеры',
           'ice_cream': 'мороженое', 'serbian': 'сербская', 'kebab': 'кебаб', 'seafood': 'морепродукты', 'armenian': 'армянская',
           'uzbek': 'узбекская', 'french': 'французская', 'korean': 'корейская', 'indian': 'индийская', 'thai': 'тайская',
           'steak_house': 'стейки', 'american': 'американская', 'mexican': 'мексиканская', 'european': 'европейская',
           'tea': 'чай', 'cake': 'десерты', 'dessert': 'десерты', 'breakfast': 'завтраки', 'pancake': 'блины',
           'azerbaijani': 'азербайджанская', 'caucasian': 'кавказская', 'ramen': 'рамен', 'noodle': 'лапша', 'beer': 'пиво'}

out, seen = [], set()
for e in src:
    t = e['tags']
    if t.get('addr:city', 'Екатеринбург') != 'Екатеринбург': continue
    lat, lon = (e['lat'], e['lon']) if e['type'] == 'node' else (e['center']['lat'], e['center']['lon'])
    key = (t['name'].lower(), round(lat, 3), round(lon, 3))
    if key in seen: continue  # same venue mapped as node and building
    seen.add(key)
    cu = [c.strip() for c in t.get('cuisine', '').split(';') if c.strip()]
    kind = 'rest' if t['amenity'] == 'restaurant' else 'coffee' if 'coffee_shop' in cu or COFFEE.search(t['name']) else 'cafe'
    addr = ' '.join(x for x in (t.get('addr:street', ''), t.get('addr:housenumber', '')) if x)
    p = {'id': e['type'][0] + str(e['id']), 'n': t['name'], 'c': kind, 'y': round(lat, 6), 'x': round(lon, 6)}
    if addr: p['a'] = addr
    if t.get('opening_hours'): p['h'] = t['opening_hours']
    k = ', '.join(dict.fromkeys(CUISINE[c] for c in cu if c in CUISINE))
    if k: p['k'] = k
    w = t.get('website') or t.get('contact:website') or ''
    if w.startswith('https://'): p['w'] = w
    out.append(p)

out.sort(key=lambda p: p['n'].lower())
assert len({p['id'] for p in out}) == len(out), 'ids must be unique: reviews are keyed by them'
with open(os.path.join(ROOT, 'public', 'places.json'), 'w', encoding='utf-8') as f:
    f.write('[\n' + ',\n'.join(json.dumps(p, ensure_ascii=False, separators=(',', ':')) for p in out) + '\n]\n')
print(len(out), {k: sum(p['c'] == k for p in out) for k in ('coffee', 'cafe', 'rest')})
