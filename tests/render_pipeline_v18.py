"""CPU audit of actual embedded atlas pixels, loading contracts and render state.

Pillow decodes the existing GLB image bytes. The real Three/glTF parser loads
their materials with a tiny CPU texture fixture; no browser, WebGL or FPS claim.
"""
from pathlib import Path
import ast
import base64
import io
import json
import struct
import subprocess
from PIL import Image, ImageStat

ROOT = Path(__file__).resolve().parents[1]


def source_literal(path, name):
    for node in ast.parse((ROOT / path).read_text()).body:
        if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == name for t in node.targets):
            return ast.literal_eval(node.value)
    raise AssertionError(name)


def linear(srgb):
    return srgb / 12.92 if srgb <= .04045 else ((srgb + .055) / 1.055) ** 2.4


roster = source_literal('scripts/upgrade_roster_art.py', 'PALETTES')
roster['lame'] = source_literal('scripts/author_lame_reference.py', 'COLORS')
creature_colors = [(.29, .31, .34), (.51, .53, .55), (.39, .25, .12), (.22, .12, .12), (.95, .39, .075), (.20, .23, .27)]
cases = [(name, f'assets/characters/{name}.glb', palette, 4, [0, 1, 4]) for name, palette in roster.items()]
cases += [
    ('archer', 'assets/creatures/archer-thorn.glb', creature_colors, 3, [0, 1, 5]),
    ('shade', 'assets/creatures/shade-manta.glb', [tuple(c * scale for c, scale in zip(color, [.88, .96, 1.07])) for color in creature_colors], 3, [0, 1, 5]),
    ('warden', 'assets/creatures/obsidian-warden.glb', source_literal('scripts/author_creature_reference.py', 'colors'), 2, [0, 1, 2]),
]
fixtures, report = [], []
for asset_id, filename, palette, columns, tiles in cases:
    raw = (ROOT / filename).read_bytes()
    json_size = struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:20 + json_size])
    binary_offset = 20 + json_size + 8
    images = []
    decoded = []
    for source in doc['images']:
        view = doc['bufferViews'][source['bufferView']]
        start = binary_offset + view.get('byteOffset', 0)
        image = Image.open(io.BytesIO(raw[start:start + view['byteLength']])).convert('RGB')
        decoded.append(image)
        images.append({'name': source['name'], 'pixel': list(image.getpixel((image.width // 2, image.height // 2)))})
    material = doc['materials'][0]['pbrMetallicRoughness']
    texture = doc['textures'][material['baseColorTexture']['index']]
    atlas = decoded[texture['source']]
    samples = []
    for tile in tiles:
        x = (tile % columns + .1) * atlas.width / columns
        y = (1 - tile // columns + .1) * atlas.height / 2
        patch = atlas.crop((int(x), int(y), int(x + .8 * atlas.width / columns), int(y + .8 * atlas.height / 2)))
        stored = [value / 255 for value in ImageStat.Stat(patch).median]
        intended = [linear(value) for value in palette[tile]]
        # Existing bytes match linear palette values, not the glTF-required sRGB
        # encoding. This assertion must be revisited when the exports are fixed.
        assert max(abs(actual - expected) for actual, expected in zip(stored, intended)) < .026, (asset_id, tile, stored, intended)
        assert sum(abs(a - b) for a, b in zip(stored, intended)) < sum(abs(a - b) for a, b in zip(stored, palette[tile])), (asset_id, tile)
        samples.append({'tile': tile, 'embedded_linear': stored, 'intended_linear': intended, 'old_second_decode': [linear(v) for v in stored]})
    report.append({'asset': asset_id, 'samples': samples})
    if asset_id in ['lame', 'rempart', 'archer', 'shade', 'warden']:
        fixtures.append({'id': asset_id, 'raw': base64.b64encode(raw).decode(), 'images': images})

NODE = r'''
const fs=require('fs'),vm=require('vm'),assert=require('assert');
global.window=global;global.self=global;global.THREE=require('./vendor/three.min.js');
vm.runInThisContext(fs.readFileSync('vendor/three-addons.js','utf8'));
vm.runInThisContext(fs.readFileSync('src/material-surfaces.js','utf8'));
vm.runInThisContext(fs.readFileSync('src/presentation.js','utf8'));
async function checkAsset(fixture){
 const loader=new RoyaumesGLTFLoader(),textureCache=new Map();
 loader.register(parser=>({name:'CPU_DECODED_EMBEDDED_IMAGES',loadTexture(index){
  const definition=parser.json.textures[index],key=definition.source+':'+definition.sampler;if(textureCache.has(key))return Promise.resolve(textureCache.get(key));
  const source=fixture.images[definition.source],texture=new THREE.DataTexture(new Uint8Array([...source.pixel,255]),1,1,THREE.RGBAFormat);
  texture.name=source.name;textureCache.set(key,texture);return Promise.resolve(texture);
 }}));
 const raw=Buffer.from(fixture.raw,'base64');const asset=await new Promise((resolve,reject)=>loader.parse(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'',resolve,reject));
 const materials=new Set();asset.scene.traverse(o=>{if(o.isMesh)for(const m of(Array.isArray(o.material)?o.material:[o.material]))materials.add(m);});
 const before=[...materials].map(m=>({m,map:m.map,mapVersion:m.map.version,normal:m.normalMap,rough:m.roughnessMap,metal:m.metalnessMap,color:m.color.clone(),roughness:m.roughness,metalness:m.metalness,normalScale:m.normalScale.clone()}));
 assert(before.length>=4&&before.every(b=>b.map.colorSpace===THREE.SRGBColorSpace),'Real glTF base-colour loader defaults');
 assert(restoreAuthoredAtlasEncoding(asset.scene,'unknown')===0&&before.every(b=>b.map.colorSpace===THREE.SRGBColorSpace),'Unknown asset must not be retagged');
 assert(restoreAuthoredAtlasEncoding(asset.scene,fixture.id)===1,'One shared original colour atlas per asset');
 for(const b of before){const m=b.m;assert(m.map===b.map&&m.map.colorSpace===THREE.LinearSRGBColorSpace&&m.map.version===b.mapVersion+1,'Correct only the measured colour texture upload');assert(m.normalMap===b.normal&&m.roughnessMap===b.rough&&m.metalnessMap===b.metal&&m.color.equals(b.color)&&m.roughness===b.roughness&&m.metalness===b.metalness&&m.normalScale.equals(b.normalScale),'Preserve authored PBR values/maps');assert(m.normalMap.colorSpace===THREE.NoColorSpace&&m.roughnessMap.colorSpace===THREE.NoColorSpace,'Data textures remain non-colour');}
 assert(restoreAuthoredAtlasEncoding(asset.scene,fixture.id)===0,'Do not reupload on repeat calls');
 const foreign=new THREE.Texture();foreign.name='photograph';foreign.colorSpace=THREE.SRGBColorSpace;const foreignMaterial=new THREE.MeshStandardMaterial({map:foreign}),foreignMesh=new THREE.Mesh(new THREE.BoxGeometry(),foreignMaterial);asset.scene.add(foreignMesh);assert(restoreAuthoredAtlasEncoding(asset.scene,fixture.id)===0&&foreign.colorSpace===THREE.SRGBColorSpace,'External or photographic maps must retain their sRGB encoding');
}
function checkPipeline(){
 global.innerWidth=640;global.innerHeight=400;global.quality='standard';global.localProfile={settings:{reduced:false}};global.scene=new THREE.Scene();global.camera=new THREE.PerspectiveCamera();
 const initialTone=THREE.ACESFilmicToneMapping;let current=null,calls=[],failAt=-1;
 global.renderer={capabilities:{isWebGL2:true},extensions:{has:()=>true},toneMapping:initialTone,toneMappingExposure:1.08,info:{render:{calls:1}},getRenderTarget:()=>current,setRenderTarget:target=>{current=target;},getPixelRatio:()=>1,render:(s,c)=>{calls.push({s,target:current,tone:renderer.toneMapping});if(calls.length===failAt)throw Error('simulated render failure');}};
 vm.runInThisContext('presentation={pipeline:makePresentationPipeline(),stats:{}}');
 const pipeline=vm.runInThisContext('presentation.pipeline');renderPresentation();
 assert(calls.length===4&&calls.slice(0,3).every(c=>c.tone===THREE.NoToneMapping)&&calls[3].tone===initialTone,'Linear scene/bloom and native final ACES');
 assert(calls[3].target===null&&renderer.toneMapping===initialTone&&current===null,'Restore output state');
 assert(pipeline.composite.toneMapped&&(pipeline.composite.fragmentShader.match(/#include <tonemapping_fragment>/g)||[]).length===1&&(pipeline.composite.fragmentShader.match(/#include <colorspace_fragment>/g)||[]).length===1,'Use the same exact runtime tone/display transforms as direct rendering');
 assert(pipeline.sceneTarget.texture.colorSpace===THREE.NoColorSpace&&pipeline.bloomA.texture.colorSpace===THREE.NoColorSpace&&pipeline.bloomB.texture.colorSpace===THREE.NoColorSpace,'No display encoding in intermediate targets');
 for(const fallback of ['light','ldr']){calls=[];quality=fallback==='light'?'light':'standard';pipeline.hdr=fallback!=='ldr';renderPresentation();assert(calls.length===1&&calls[0].s===scene&&calls[0].tone===initialTone&&vm.runInThisContext('presentation.stats.postPasses')===0,'Direct ACES fallback without clipped linear LDR');}
 quality='standard';pipeline.hdr=true;
 for(failAt=1;failAt<=4;failAt++){calls=[];const previous=new THREE.WebGLRenderTarget(2,2);current=previous;assert.throws(renderPresentation,/simulated render failure/);assert(renderer.toneMapping===initialTone&&current===previous,'Restore caller target/tone after any failed pass');previous.dispose();}
}
(async()=>{for(const fixture of JSON.parse(fs.readFileSync(0,'utf8')))await checkAsset(fixture);checkPipeline();console.log('PASS CPU: real GLB material loading, 14 measured atlas encodings, five parsed actor roots, exact-map preservation, idempotent scoped correction, linear HDR/final native display transform, LDR/Light bypass and error-state restoration. No WebGL/FPS/artistic claim.');})().catch(e=>{console.error(e.stack);process.exitCode=1;});
'''
result = subprocess.run(['node', '-e', NODE], input=json.dumps(fixtures), text=True, capture_output=True, cwd=ROOT)
assert result.returncode == 0, result.stderr + result.stdout
Path('/tmp/royaumes-render-pipeline-v18-report.json').write_text(json.dumps(report, indent=2) + '\n')
print(result.stdout.strip())
