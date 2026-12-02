"""Package the current editable project; preserve older releases separately.

The complete repository (including historical ZIPs) is available through GitHub's
generated source archive. Duplicating its history into every new release grows
past GitHub's 100 MiB per-file limit and is unnecessary for playing/editing it.
"""
from pathlib import Path
import base64
import hashlib
import json
import os
import zipfile

from html_security import secure_html
from materialize_assets import materialize_assets, deduplicated_model_copies

ROOT = Path(__file__).resolve().parents[1]
MAX_PACKAGE_BYTES = 104_000_000  # Below GitHub's hard 100 MiB / 104,857,600-byte limit.
SOURCE_ARCHIVE = 'https://github.com/mativ117/royaumes-eclipse/archive/refs/heads/main.zip'
RAW_SOURCE_BASE = 'https://raw.githubusercontent.com/mativ117/royaumes-eclipse/main/'
PAGES_BASE = 'https://mativ117.github.io/royaumes-eclipse/'


def release_path(version):
    return ROOT / 'historique/livraisons-zip' / f'royaumes-eclipse-{version}-projet.zip'


def legacy_startup_proofs(root=None):
    """Only redundant 1.9.1 startup PNGs; retain every repository file."""
    root = ROOT if root is None else Path(root).resolve()
    return sorted({f for f in (root / 'docs/previews').glob('r191-*.png') if f.is_file()}
                  | {f for f in (root / 'design/preuves/1.9.1').rglob('*.png') if f.is_file()})


def legacy_proof_omissions(root=None):
    root = ROOT if root is None else Path(root).resolve()
    rows = []
    for path in legacy_startup_proofs(root):
        relative = path.relative_to(root).as_posix()
        data = path.read_bytes()
        rows.append({'file': relative, 'bytes': len(data),
                     'sha256': hashlib.sha256(data).hexdigest(),
                     'reason': 'Historical 1.9.1 startup PNG retained in repository and Pages',
                     'source_url': RAW_SOURCE_BASE + relative,
                     'pages_url': PAGES_BASE + relative})
    return rows


def project_files(root=None):
    root = ROOT if root is None else Path(root).resolve()
    files = []
    for folder in ['.github', 'src', 'docs', 'assets', 'vendor', 'scripts', 'tests', 'design']:
        files.extend(f for f in (root / folder).rglob('*')
                     if f.is_file() and '__pycache__' not in f.parts
                     and not f.name.endswith(('.blend1', '.blend2', '.pyc')))
    for name in ['AGENTS.md', 'README.md', 'VERSION', 'index.html',
                 'cathedrale-v03.html', '.nojekyll', '.gitignore']:
        if (root / name).exists():
            files.append(root / name)
    unique = sorted(set(files))
    omitted = {root / row['file'] for row in deduplicated_model_copies(root, unique)}
    omitted.update(legacy_startup_proofs(root))
    return [f for f in unique if f not in omitted]


def write(z, name, data):
    info = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
    info.compress_type = zipfile.ZIP_DEFLATED
    info.external_attr = 0o644 << 16
    z.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)


def package_release():
    materialize_assets(ROOT)
    version = (ROOT / 'VERSION').read_text().strip()
    html = (ROOT / 'docs/index.html').read_text()
    built = json.loads((ROOT / 'docs/version.json').read_text())
    assert built['version'] == version, 'Run scripts/build.py before packaging'
    model_files = sorted((ROOT / 'assets/characters').glob('*.glb'))
    for f in model_files:
        assert hashlib.sha256(f.read_bytes()).hexdigest() == built['models'][f.name], (
            f'{f.name} changed since build; rebuild after all asset exports finish')

    models = {f.stem: base64.b64encode(f.read_bytes()).decode() for f in model_files}
    start = html.index('const ROYAUMES_CHARACTER_DATA=')
    end = html.index(';\n', start) + 1
    snapshot = html[:start] + 'const ROYAUMES_CHARACTER_DATA=' + json.dumps(
        models, separators=(',', ':')) + ';' + html[end:]
    for f in sorted((ROOT/'assets/creatures').glob('*.glb')):
        assert hashlib.sha256(f.read_bytes()).hexdigest()==built['creatures'][f.name], 'Creature changed since build'
    enemies={role:base64.b64encode((ROOT/'assets/creatures'/name).read_bytes()).decode() for role,name in [('archer','archer-thorn.glb'),('shade','shade-manta.glb')]}
    marker='const ROYAUMES_ENEMY_DIRECTION_DATA='
    start=snapshot.index(marker);end=snapshot.index(';\n',start)+1
    snapshot=snapshot[:start]+marker+json.dumps(enemies,separators=(',',':'))+';'+snapshot[end:]
    bosses={role:base64.b64encode((ROOT/'assets/creatures'/name).read_bytes()).decode() for role,name in [('bell','boss-veilleur-v19.glb'),('root','boss-souverain-v19.glb'),('abyss','boss-mange-aube-v19.glb')]}
    marker='const ROYAUMES_BOSS_DATA='
    start=snapshot.index(marker);end=snapshot.index(';\n',start)+1
    snapshot=snapshot[:start]+marker+json.dumps(bosses,separators=(',',':'))+';'+snapshot[end:]
    families={role:base64.b64encode((ROOT/'assets/creatures'/name).read_bytes()).decode() for role,name in [('oracle','oracle-v110.glb'),('sentinel','sentinel-v110.glb'),('porter','porter-v110.glb')]}
    marker='const ROYAUMES_FAMILY_DATA='
    start=snapshot.index(marker);end=snapshot.index(';\n',start)+1
    snapshot=snapshot[:start]+marker+json.dumps(families,separators=(',',':'))+';'+snapshot[end:]
    icon = base64.b64encode((ROOT / 'docs/favicon.svg').read_bytes()).decode()
    snapshot = snapshot.replace('href="./favicon.svg"',
                                'href="data:image/svg+xml;base64,' + icon + '"')
    snapshot = secure_html(snapshot)  # Script changed: its original CSP hash is stale.
    history = ROOT / 'historique'
    history.mkdir(exist_ok=True)
    (history / f'royaumes-v{version}.html').write_text(snapshot)

    output = release_path(version)
    output.parent.mkdir(exist_ok=True)
    temporary = output.with_suffix('.zip.tmp')
    files = project_files()
    manifest = {
        'version': version,
        'scope': 'Current playable and editable project; historical snapshots, ZIPs and listed 1.9.1 startup PNGs stay in repository',
        'history': SOURCE_ARCHIVE,
        'omissions': legacy_proof_omissions(ROOT),
        'launch': 'python -m http.server 8000 --directory docs',
        'asset_storage': {
            'layout': 'One identical GLB export under docs/assets; editable sources and provenance retained',
            'restore': 'python scripts/materialize_assets.py',
            'build_restores_missing': True,
            'copies': deduplicated_model_copies(ROOT),
        },
        'files': [
            {'file': f.relative_to(ROOT).as_posix(), 'bytes': f.stat().st_size,
             'sha256': hashlib.sha256(f.read_bytes()).hexdigest()} for f in files
        ],
    }
    try:
        with zipfile.ZipFile(temporary, 'w') as z:
            for f in files:
                write(z, f.relative_to(ROOT).as_posix(), f.read_bytes())
            write(z, 'PAQUET.json', (json.dumps(manifest, indent=2, ensure_ascii=False) + '\n').encode())
        if temporary.stat().st_size > MAX_PACKAGE_BYTES:
            raise RuntimeError('Project package exceeds 104,000,000 bytes; no existing ZIP was overwritten. '
                               'Use GitHub generated source archive for the complete repository.')
        os.replace(temporary, output)
    finally:
        temporary.unlink(missing_ok=True)

    inventory = [
        {'file': f.relative_to(ROOT).as_posix(), 'bytes': f.stat().st_size,
         'sha256': hashlib.sha256(f.read_bytes()).hexdigest()}
        for f in sorted(history.rglob('*'))
        if f.is_file() and f.name != 'INVENTAIRE.json'
    ]
    (history / 'INVENTAIRE.json').write_text(json.dumps(inventory, indent=2, ensure_ascii=False) + '\n')
    print(f'Packaged {output.relative_to(ROOT)} ({output.stat().st_size:,} bytes); '
          f'{len(models)} heroes, {len(enemies)} enemy roles, {len(bosses)} bosses and '
          f'{len(families)} creature families embedded. Full repository/history: {SOURCE_ARCHIVE}')


if __name__ == '__main__':
    package_release()
