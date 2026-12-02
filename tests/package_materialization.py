"""CPU release extraction: single GLB copy, editable sources, exact restoration."""
from pathlib import Path
import hashlib
import io
import json
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from materialize_assets import materialize_assets, deduplicated_model_copies
from package_release import project_files, write, legacy_proof_omissions


def put(root, name, data):
    path = root / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    return path


def sha(data):
    return hashlib.sha256(data).hexdigest()


with tempfile.TemporaryDirectory() as temp:
    root = Path(temp) / 'project'
    root.mkdir()
    original = {'characters/lame.glb': b'hero-export-1', 'creatures/boss.glb': b'boss-export-2'}
    for name, data in original.items():
        put(root, 'assets/' + name, data)
        put(root, 'docs/assets/' + name, data)
    put(root, 'docs/version.json', json.dumps({
        'models': {'lame.glb': sha(original['characters/lame.glb'])},
        'creatures': {'boss.glb': sha(original['creatures/boss.glb'])},
    }).encode())
    for name in ['assets/source/lame.blend', 'assets/source/boss.blend',
                 'assets/characters/lame-PROVENANCE.json', 'assets/LICENSE.md',
                 'assets/animations/reference.glb', 'docs/index.html',
                 'scripts/materialize_assets.py', 'scripts/build.py',
                 '.github/workflows/pages.yml', 'VERSION']:
        put(root, name, ('editable-source:' + name).encode())
    put(root, 'assets/source/ignored.blend1', b'backup')
    legacy = ['docs/previews/r191-phone-after.png', 'design/preuves/1.9.1/public/startup.png']
    retained = ['docs/previews/r110-phone-after.png', 'docs/previews/r10-hud-before.jpg',
                'docs/previews/r191-archive.jpg', 'design/preuves/1.9.1/startup.json',
                'design/preuves/1.10/startup.png', 'design/preuves/1.9/startup.png']
    for name in legacy + retained:
        put(root, name, ('proof:' + name).encode())
    put(root, 'historique/old.zip', b'archive preserved outside current ZIP')
    before = (root / 'historique/old.zip').read_bytes()
    assert materialize_assets(root) == [], 'Never rewrite existing exports'
    rows = deduplicated_model_copies(root)
    assert len(rows) == 2
    files = project_files(root)
    names = {p.relative_to(root).as_posix() for p in files}
    assert all('assets/' + name not in names for name in original)
    assert all('docs/assets/' + name in names for name in original)
    assert 'assets/animations/reference.glb' in names, 'Reference animations are original source, not a runtime duplicate'
    assert 'assets/source/lame.blend' in names and 'assets/source/boss.blend' in names
    assert 'assets/characters/lame-PROVENANCE.json' in names and 'assets/LICENSE.md' in names
    assert '.github/workflows/pages.yml' in names and 'scripts/materialize_assets.py' in names
    assert not any(name.startswith('historique/') or name.endswith('.blend1') for name in names)
    assert all(name not in names and (root / name).is_file() for name in legacy)
    assert all(name in names for name in retained), 'No other proof, current media or source can be externalized'
    omissions = legacy_proof_omissions(root)
    assert {row['file'] for row in omissions} == set(legacy)
    for row in omissions:
        original_proof = (root / row['file']).read_bytes()
        assert row['bytes'] == len(original_proof) and row['sha256'] == sha(original_proof)
        assert row['source_url'].endswith('/main/' + row['file'])
        assert row['pages_url'] == 'https://mativ117.github.io/royaumes-eclipse/' + row['file']
    data = io.BytesIO()
    with zipfile.ZipFile(data, 'w') as archive:
        for path in files:
            write(archive, path.relative_to(root).as_posix(), path.read_bytes())
    restored = Path(temp) / 'extracted'
    with zipfile.ZipFile(io.BytesIO(data.getvalue())) as archive:
        archive.extractall(restored)
    assert (restored / 'docs/index.html').exists(), 'Extracted game is available immediately'
    copies = materialize_assets(restored)
    assert len(copies) == 2
    for name, value in original.items():
        assert (restored / 'assets' / name).read_bytes() == value
    assert materialize_assets(restored) == [], 'Repeated build is idempotent'
    assert (root / 'historique/old.zip').read_bytes() == before

    # Artist's newer edit must survive even though it differs from the build.
    edited = restored / 'assets/characters/lame.glb'
    edited.write_bytes(b'new artist work')
    assert materialize_assets(restored) == []
    assert edited.read_bytes() == b'new artist work'
    assert len(deduplicated_model_copies(restored)) == 1
    assert edited in project_files(restored), 'Different exports must both be kept'

    # Missing both copies reports the actual asset rather than a later obscure read.
    missing = restored / 'assets/creatures/boss.glb'
    missing.unlink()
    published = restored / 'docs/assets/creatures/boss.glb'
    published.unlink()
    try:
        materialize_assets(restored)
        raise AssertionError('Missing both copies must fail')
    except FileNotFoundError as error:
        assert 'assets/creatures/boss.glb' in str(error)
    published.write_bytes(b'corrupt export')
    try:
        materialize_assets(restored)
        raise AssertionError('Corrupt playable copy must not enter editable source')
    except ValueError as error:
        assert 'docs/version.json' in str(error)
    assert not missing.exists()
    published.unlink()
    outside = put(Path(temp), 'outside.glb', original['creatures/boss.glb'])
    published.symlink_to(outside)
    try:
        materialize_assets(restored)
        raise AssertionError('Do not follow symlinks from an extracted archive')
    except ValueError as error:
        assert 'symbolic link' in str(error)
    published.unlink()
    metadata = json.loads((restored / 'docs/version.json').read_text())
    metadata['creatures'] = {'../outside.glb': sha(b'bad')}
    (restored / 'docs/version.json').write_text(json.dumps(metadata))
    try:
        materialize_assets(restored)
        raise AssertionError('Manifest inventory must use safe leaf names')
    except ValueError as error:
        assert 'Invalid GLB name' in str(error)

print('PASS package materialization: one identical runtime GLB copy, editable source/provenance retained, exact/idempotent restoration, no overwrite, corruption/symlink/path rejection, immutable old archive.')
