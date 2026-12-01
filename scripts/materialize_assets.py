"""Restore missing editable GLB exports from the identical playable copies.

The release ZIP stores character/creature exports once, under docs/assets. A
normal build materializes missing canonical assets without replacing local work.
No downloads, external tools or changes to existing exports are involved.
"""
from pathlib import Path
import argparse
import hashlib
import json
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
ASSET_GROUPS = (('characters', 'models'), ('creatures', 'creatures'))


def _safe_asset_name(name):
    if not isinstance(name, str) or Path(name).name != name or '/' in name or '\\' in name or not name.endswith('.glb'):
        raise ValueError(f'Invalid GLB name in docs/version.json: {name!r}')
    return name


def _check_regular_path(path, root):
    """Never follow archive-supplied symlinks while restoring source exports."""
    relative = path.relative_to(root)
    cursor = root
    for part in relative.parts:
        cursor = cursor / part
        if cursor.is_symlink():
            raise ValueError(f'Refusing symbolic link in asset path: {cursor}')
    if path.exists() and not path.is_file():
        raise ValueError(f'Asset path is not a regular file: {path}')


def _expected_assets(root):
    manifest = root / 'docs/version.json'
    metadata = json.loads(manifest.read_text()) if manifest.exists() else {}
    for folder, key in ASSET_GROUPS:
        entries = metadata.get(key)
        if entries is None:
            entries = {f.name: None for f in (root / 'docs/assets' / folder).glob('*.glb')}
        if not isinstance(entries, dict):
            raise ValueError(f'Invalid {key} inventory in docs/version.json')
        for name, digest in sorted(entries.items()):
            _safe_asset_name(name)
            if digest is not None and (not isinstance(digest, str) or not re.fullmatch('[0-9a-f]{64}', digest)):
                raise ValueError(f'Invalid SHA-256 for {name} in docs/version.json')
            yield folder, name, digest


def materialize_assets(root=ROOT):
    """Restore absent exports, verifying the published inventory before copying.

    Existing canonical files are deliberately not hash-checked against the old
    build: they may be the artist's newer work. The packaging/build validators
    remain responsible for checking the completed build against those exports.
    """
    root = Path(root).resolve()
    restored = []
    for folder, name, digest in _expected_assets(root):
        canonical = root / 'assets' / folder / name
        published = root / 'docs/assets' / folder / name
        _check_regular_path(canonical, root)
        if canonical.exists():
            continue
        _check_regular_path(published, root)
        if not published.exists():
            raise FileNotFoundError(
                f'Missing GLB export {canonical.relative_to(root)} and its playable copy '
                f'{published.relative_to(root)}. Restore this asset from the project archive.')
        actual = hashlib.sha256(published.read_bytes()).hexdigest()
        if digest is not None and actual != digest:
            raise ValueError(f'Playable copy does not match docs/version.json: {published.relative_to(root)}')
        canonical.parent.mkdir(parents=True, exist_ok=True)
        # Exclusive creation also protects an export written by another process
        # after the existence check. A failed copy never leaves a partial asset.
        try:
            target = canonical.open('xb')
        except FileExistsError:
            continue
        try:
            with target, published.open('rb') as source:
                shutil.copyfileobj(source, target)
        except BaseException:
            canonical.unlink(missing_ok=True)
            raise
        restored.append({'file': canonical.relative_to(root).as_posix(),
                         'from': published.relative_to(root).as_posix(),
                         'sha256': actual, 'bytes': published.stat().st_size})
    return restored


def deduplicated_model_copies(root=ROOT, files=None):
    """Describe canonical GLBs that have an identical packaged playable copy."""
    root = Path(root).resolve()
    allowed = None if files is None else set(files)
    copies = []
    for folder, _ in ASSET_GROUPS:
        for canonical in sorted((root / 'assets' / folder).glob('*.glb')):
            published = root / 'docs/assets' / folder / canonical.name
            if allowed is not None and (canonical not in allowed or published not in allowed):
                continue
            _check_regular_path(canonical, root)
            _check_regular_path(published, root)
            if not published.exists() or canonical.stat().st_size != published.stat().st_size:
                continue
            digest = hashlib.sha256(canonical.read_bytes()).hexdigest()
            if digest != hashlib.sha256(published.read_bytes()).hexdigest():
                continue
            copies.append({'file': canonical.relative_to(root).as_posix(),
                           'from': published.relative_to(root).as_posix(),
                           'sha256': digest, 'bytes': canonical.stat().st_size})
    return copies


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=ROOT)
    args = parser.parse_args()
    restored = materialize_assets(args.root)
    print(f'Restored {len(restored)} missing canonical GLB export(s); existing files preserved.')
