import urllib.request, re, json
from pathlib import Path

out = Path('assets/sources')
out.mkdir(parents=True, exist_ok=True)
for name in ['universalbasecharacters', 'universalanimationlibrary']:
    url = f'https://quaternius.com/packs/{name}.html'
    html = urllib.request.urlopen(url).read().decode()
    (out / f'{name}.html').write_text(html, encoding='utf-8')
    print(name, '\n', '\n'.join(re.findall(r'href=[\"\x27]([^\"\x27]+)', html)))
for kind in ['hdris', 'textures']:
    data = json.load(urllib.request.urlopen(f'https://api.polyhaven.com/assets?t={kind}'))
    (out / f'{kind}.json').write_text(json.dumps(data), encoding='utf-8')
    words = ['sunset','golden','evening'] if kind == 'hdris' else ['brick','stone','plaster','slate','concrete','asphalt','metal','wood']
    for word in words:
        print(word, [k for k in data if word in k][:25])
