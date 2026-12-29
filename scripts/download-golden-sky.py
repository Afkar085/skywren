import urllib.request,json,hashlib,pathlib
root=pathlib.Path('.')
a='syferfontein_6d_clear_puresky'
page='https://polyhaven.com/a/'+a
headers={'User-Agent':'SKYWREN/1.0'}
def read(url): return urllib.request.urlopen(urllib.request.Request(url,headers=headers),timeout=120)
html=read(page).read().decode()
assert 'CC0' in html
(root/'assets/sources'/f'{a}.html').write_text(html,encoding='utf8')
d=json.load(read('https://api.polyhaven.com/files/'+a))
(root/'assets/sources'/f'{a}.json').write_text(json.dumps(d,indent=2),encoding='utf8')
manifest=json.loads((root/'assets/manifest.json').read_text())
for size in ['2k','4k']:
 info=d['hdri'][size]['hdr']; path=root/'assets/polyhaven/sky'/size/info['url'].split('/')[-1]
 with read(info['url']) as r,path.open('wb') as f:
  while block:=r.read(1024*1024): f.write(block)
 data=path.read_bytes(); assert len(data)==info['size'] and hashlib.md5(data).hexdigest()==info['md5']
 item={'path':path.relative_to(root/'assets').as_posix(),'url':info['url'],'bytes':info['size'],'md5':info['md5'],'sha256':hashlib.sha256(data).hexdigest(),'source':page,'license':'CC0-1.0','map':'hdri'}
 manifest.append(item)
 with (root/'CREDITS.md').open('a',encoding='utf8') as f: f.write(f'\n- `{item["path"]}` — [Greg Zaal / Jarod Guest, Poly Haven]({page}), CC0-1.0. Golden-hour sky.\n')
 print('VERIFIED',path,flush=True)
(root/'assets/manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf8')
