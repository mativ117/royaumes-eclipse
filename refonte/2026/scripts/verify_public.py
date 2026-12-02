"""Verify every byte of the independently published route and frozen legacy HTML."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import quote
import hashlib, json, time

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / 'refonte/2026'
BASE = 'https://mativ117.github.io/royaumes-eclipse/'
version = (SOURCE / 'VERSION').read_text().strip()
manifest = json.loads((ROOT / 'docs/passage-des-noms/version.json').read_text())
route = BASE + 'docs/passage-des-noms/'

def get(url):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={'Cache-Control': 'no-cache'}), timeout=45) as response:
                return response.read()
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2)

def verify(item):
    name, expected = item
    data = get(route + quote(name, safe='/') + '?v=' + quote(version))
    sha = hashlib.sha256(data).hexdigest()
    assert sha == expected, (name, sha, expected)
    return {'file': name, 'bytes': len(data), 'sha256': sha}

remote_manifest = json.loads(get(route + 'version.json?v=' + quote(version)))
assert remote_manifest == manifest
with ThreadPoolExecutor(max_workers=3) as pool:
    files = list(pool.map(verify, manifest['files'].items()))

shared_files = []
for name in ['characters/lame.glb', 'characters/bergere.glb',
             'creatures/sentinel-v110.glb', 'creatures/oracle-v110.glb',
             'creatures/porter-v110.glb', 'creatures/boss-veilleur-v19.glb']:
    local = (ROOT / 'docs/assets' / name).read_bytes()
    data = get(BASE + 'docs/assets/' + name + '?v=1.10-rc1')
    sha = hashlib.sha256(data).hexdigest()
    assert sha == hashlib.sha256(local).hexdigest(), name
    shared_files.append({'file': 'docs/assets/' + name, 'bytes': len(data), 'sha256': sha})

preserved = json.loads((SOURCE / 'preuves/preservation.json').read_text())
legacy = next(p for p in preserved['preserved'] if p['file'] == 'docs/index.html')
legacy_data = get(BASE + 'docs/index.html?v=1.10-rc1')
assert hashlib.sha256(legacy_data).hexdigest() == legacy['sha256']
publication = json.loads(get(BASE + 'publication.json?v=' + quote(version)))
assert publication['bytes'] < 650_000_000
public_rows = {row['file']: row for row in publication['files']}
for name, sha in manifest['files'].items():
    assert public_rows['docs/passage-des-noms/' + name]['sha256'] == sha, name
report = {
    'version': version, 'checked_at': datetime.now(timezone.utc).isoformat(),
    'status': 'PASS', 'url': route, 'files': files, 'shared_models': shared_files,
    'legacy_html': legacy, 'publication_bytes': publication['bytes'],
    'scope': 'Exact published bytes and legacy HTML; no artistic, balance or device performance claim.'
}
out = SOURCE / 'preuves/public'
out.mkdir(exist_ok=True)
(out / 'integrity.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(f'PASS public integrity: {len(files)} route files, legacy 1.10 HTML unchanged, {publication["bytes"]:,} public bytes.')
