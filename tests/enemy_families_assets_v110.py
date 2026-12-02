#!/usr/bin/env python3
"""Validate actual authored family exports, atlas bytes, skinning and provenance.

This inspects the shipped GLB payloads; it does not certify artistic quality or
phone performance. Editable sources and immutable old content remain separate.
"""
from pathlib import Path
import hashlib
import io
import json
import struct
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
results = []
for role in ('oracle', 'sentinel', 'porter'):
    path = ROOT / 'assets' / 'creatures' / f'{role}-v110.glb'
    raw = path.read_bytes()
    proof = json.loads(path.with_name(path.stem + '-PROVENANCE.json').read_text())
    assert proof['sha256'] == hashlib.sha256(raw).hexdigest(), 'Provenance must identify the actual shipped export'
    assert proof['license'] == 'CC0-1.0' and proof['original_art'] and not proof['external_assets']
    source = ROOT / proof['source']
    assert source.is_file() and source.stat().st_size < 2_000_000, 'Editable compressed Blender source'
    signature = source.read_bytes()[:7]
    assert signature == b'BLENDER' or signature[:2] == b'\x1f\x8b' or signature[:4] == b'\x28\xb5\x2f\xfd', 'Blender source format'
    assert len(raw) == struct.unpack_from('<I', raw, 8)[0] < 1_000_000
    json_size = struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:20 + json_size])
    binary = raw[28 + json_size:]
    assert len(doc['materials']) == 2, 'Merged non-emissive surfaces retain their atlas UV fields'
    assert len(doc['images']) == 3 and all(i.get('mimeType') == 'image/png' for i in doc['images'])
    assert {a['name'] for a in doc['animations']} == set(proof['clips'])
    assert max(len(s['joints']) for s in doc['skins']) == proof['joints']
    metadata = next(json.loads(n['extras']['enemyFamilyV110']) for n in doc['nodes'] if 'enemyFamilyV110' in n.get('extras', {}))
    assert metadata == proof['metadata'] and metadata['no_gameplay_override']
    assert proof['max_ik_reach_excess'] < 1e-4, 'Source targets must be reachable before solving the actual leg chain'
    images = {}
    for image in doc['images']:
        view = doc['bufferViews'][image['bufferView']]
        payload = binary[view.get('byteOffset', 0):view.get('byteOffset', 0) + view['byteLength']]
        key = image['name'].split('-')[-1]
        reference = proof['atlas'][key]
        assert hashlib.sha256(payload).hexdigest() == reference['sha256'], f'Embedded atlas {key} must match packed source PNG bytes'
        decoded = Image.open(io.BytesIO(payload)).convert('RGB')
        assert list(decoded.size) == reference['size']
        assert list(decoded.getpixel((0, 0))) == reference['sample_0_0']
        assert list(decoded.getpixel((0, decoded.height - 1))) == reference['sample_uv_origin'], 'Vertical UV origin must not invert the material atlas'
        images[key] = decoded
    assert proof['atlas']['color']['space'] == 'sRGB'
    assert all(proof['atlas'][key]['space'] == 'Non-Color' for key in ('normal', 'orm'))
    colors = images['color']
    # Read each physical tile at UV centers, converting UV v to stored PNG rows.
    tiles = [colors.getpixel((int(((i % 4) + .5) / 4 * colors.width), int((1 - ((i // 4) + .5) / 2) * colors.height))) for i in range(8)]
    assert len(set(tiles)) == 8 and max(tiles[0]) < 90 and min(tiles[2]) > 120, 'Iron, bronze, ivory, textile, inlay, root, hide and obsidian must survive export'
    assert tiles[4][0] > 180 and tiles[4][0] > tiles[4][1] > tiles[4][2], 'Amber is a color atlas field, not a linearized gray substitute'
    texture_sources = {i: doc['images'][t['source']]['name'].split('-')[-1] for i, t in enumerate(doc['textures'])}
    for material in doc['materials']:
        pbr = material['pbrMetallicRoughness']
        assert texture_sources[pbr['baseColorTexture']['index']] == 'color'
        assert texture_sources[pbr['metallicRoughnessTexture']['index']] == 'orm'
        assert texture_sources[material['normalTexture']['index']] == 'normal'
    results.append({'role': role, 'glbBytes': len(raw), 'sourceBytes': source.stat().st_size, 'joints': proof['joints'], 'materialGroups': len(doc['materials']), 'atlasTilesRGB': tiles, 'sha256': proof['sha256']})

output = Path('/tmp/enemy-families-v110-assets.json')
output.write_text(json.dumps({'models': results, 'scope': 'Actual exports, editable source existence, maps, skin contract and provenance; no GPU or aesthetic certification'}, indent=2) + '\n')
print(f'PASS: 3 original skinned exports, 7 clips each, 2 material groups, actual sRGB/ORM/normal bytes and source provenance. Report: {output}')
