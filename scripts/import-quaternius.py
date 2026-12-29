import zipfile, shutil, hashlib, json
from pathlib import Path

root=Path(__file__).resolve().parent.parent
downloads=Path.home()/'Downloads'
items=[('Universal Base Characters[Standard].zip','base-characters','https://quaternius.com/packs/universalbasecharacters.html'),
       ('Universal Animation Library[Standard].zip','animations','https://quaternius.com/packs/universalanimationlibrary.html')]
manifest=[]
lines=['','## Quaternius CC0 Standard packs','',
       'Licenses checked on each official pack page; free Standard editions downloaded through the official itch.io no-payment flow.',
       'Archive contents listed individually below. No paid Pro/Source content is assumed available.','',
       '| File under assets/quaternius | Source | License |','|---|---|---|']
for archive_name,folder,url in items:
    dest=root/'assets'/'quaternius'/folder
    dest.mkdir(parents=True,exist_ok=True)
    target=dest/archive_name
    shutil.copy2(downloads/archive_name,target)
    with zipfile.ZipFile(target) as z:
        bad=z.testzip()
        if bad: raise RuntimeError('Corrupt archive: '+bad)
        for name in z.namelist():
            if not (dest/name).resolve().is_relative_to(dest.resolve()): raise RuntimeError('Unsafe ZIP path')
        z.extractall(dest)
    for file in sorted(dest.rglob('*')):
        if not file.is_file(): continue
        relative=file.relative_to(root/'assets'/'quaternius').as_posix()
        manifest.append({'path':relative,'source':url,'license':'CC0-1.0','bytes':file.stat().st_size,'sha256':hashlib.sha256(file.read_bytes()).hexdigest()})
        lines.append(f'| `{relative}` | [Quaternius]({url}) | CC0-1.0 |')
    print('ZIP_VERIFIED_AND_EXTRACTED',archive_name,flush=True)
(root/'assets'/'quaternius'/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
with (root/'CREDITS.md').open('a',encoding='utf-8') as f: f.write('\n'.join(lines)+'\n')
