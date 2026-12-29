"""Fetch only the selected CC0 assets. Existing verified downloads are reused."""
import urllib.request, json, hashlib, concurrent.futures
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets'
UA = {'User-Agent': 'SKYWREN/1.0 (personal game asset setup)'}
def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120)
def download(item):
    target = OUT / item['path']
    target.parent.mkdir(parents=True, exist_ok=True)
    if not target.exists() or target.stat().st_size != item['bytes']:
        with get(item['url']) as r, target.open('wb') as f:
            while data := r.read(1024 * 1024): f.write(data)
    data = target.read_bytes()
    if len(data) != item['bytes'] or hashlib.md5(data).hexdigest() != item['md5']:
        raise RuntimeError('Download verification failed: '+str(target))
    item['sha256'] = hashlib.sha256(data).hexdigest()
    print('VERIFIED', item['path'], flush=True)
    return item

if __name__ == '__main__':
    selected = {'sky':'kloofendal_48d_partly_cloudy_puresky','brick':'brick_wall_001',
        'stone':'aerial_rocks_02','plaster':'rough_plaster_03','slate':'slate_floor_03',
        'concrete':'concrete_wall_001','asphalt':'asphalt_01','metal':'metal_plate','wood':'wood_planks'}
    jobs=[]
    sources=OUT/'sources'
    sources.mkdir(parents=True,exist_ok=True)
    for category, asset in selected.items():
        page='https://polyhaven.com/a/'+asset
        html=get(page).read().decode()
        if 'CC0' not in html: raise RuntimeError('CC0 absent from '+page)
        (sources/(asset+'.html')).write_text(html,encoding='utf-8')
        info=json.load(get('https://api.polyhaven.com/files/'+asset))
        (sources/(asset+'.json')).write_text(json.dumps(info,indent=2),encoding='utf-8')
        for size in (['2k','4k'] if category=='sky' else ['1k','2k']):
            maps=['hdri'] if category=='sky' else ['Diffuse','nor_gl','arm'] + (['Metal'] if category=='metal' else [])
            for channel in maps:
                formats=info[channel][size]
                ext='hdr' if category=='sky' else 'png' if 'png' in formats else 'jpg'
                entry=formats[ext]
                filename=entry['url'].split('/')[-1]
                jobs.append({'path':f'polyhaven/{category}/{size}/{filename}','url':entry['url'],
                    'bytes':entry['size'],'md5':entry['md5'],'source':page,'license':'CC0-1.0','map':channel})
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        manifest=list(pool.map(download,jobs))
    (OUT/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
    lines=['# Asset credits','', 'Poly Haven asset license: https://polyhaven.com/license (CC0).',
           'Each selected asset page was checked for CC0. Source pages and API metadata are in assets/sources.',
           'Original downloads are kept out of the shipped build unless explicitly imported.','',
           '| Local file | Author/source | License |','|---|---|---|']
    for item in manifest: lines.append(f"| `{item['path']}` | [Poly Haven]({item['source']}) | CC0-1.0 |")
    lines += ['', 'Exact source URLs, byte sizes and checksums: assets/manifest.json.', '',
              '## Original work', '', '`assets/generated/bevel-cube.raw.glb`, `assets/generated/bevel-cube.glb`, `art/bevel-cube.blend` and `art/renders/cube-1.png` through `cube-4.png`: made for SKYWREN by art/bevel-cube.py.', '',
              '## Quaternius', '', 'Download status and per-file credits are recorded below after acquisition.']
    (ROOT/'CREDITS.md').write_text('\n'.join(lines)+'\n',encoding='utf-8')
