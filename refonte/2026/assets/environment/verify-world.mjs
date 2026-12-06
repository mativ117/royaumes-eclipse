/** CPU-only scene manufacturing check. No browser/GPU/performance/art claim. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import { buildPassageWorld, createPassageDefinition } from '../../web/world.mjs';
const require = createRequire(import.meta.url), T = require('../../../../vendor/three.min.js');
const THREE = { ...T, TextureLoader: class { load(_url, done) { const t = new T.Texture({ width: 1, height: 1, complete: true }); queueMicrotask(() => done(t)); return t; } } };
globalThis.THREE=T;globalThis.window=globalThis;globalThis.self=globalThis;vm.runInThisContext(await readFile(new URL('../../../../vendor/three-addons.js',import.meta.url),'utf8'));
const portal=await readFile(new URL('./porte-des-noms.glb',import.meta.url)),gltfLoader={load(_url,done,_progress,fail){new RoyaumesGLTFLoader().parse(portal.buffer.slice(portal.byteOffset,portal.byteOffset+portal.byteLength),'',done,fail);}};
const spec = createPassageDefinition();
const ids = new Set();
for (const c of spec.colliders) {
  assert(!ids.has(c.id)); ids.add(c.id);
  assert(c.type === 'box' && c.position.every(Number.isFinite) && c.halfExtents.every(x => Number.isFinite(x) && x > 0));
  assert(Math.abs(Math.hypot(...c.rotation) - 1) < 1e-10);
  const visual = spec.boxes.find(v => v.id === c.id); assert(visual);
  assert.deepEqual(visual.position, c.position); assert.deepEqual(visual.size.map(x => x / 2), c.halfExtents); assert.deepEqual(visual.rotation, c.rotation);
}
assert(spec.colliders.filter(c => c.role === 'step').length === 16);
const ramp = spec.colliders.find(c => c.role === 'ramp'); assert(ramp.rotation[0] > 0);
const mat = new T.Matrix4().compose(new T.Vector3(...ramp.position), new T.Quaternion(...ramp.rotation), new T.Vector3(1, 1, 1));
const near = new T.Vector3(0, ramp.halfExtents[1], ramp.halfExtents[2]).applyMatrix4(mat), far = new T.Vector3(0, ramp.halfExtents[1], -ramp.halfExtents[2]).applyMatrix4(mat);
assert(Math.abs(near.y) < 1e-8 && Math.abs(far.y - 3) < 1e-8);
// Every authored route point has actual support. No xz-only fake height support.
function supported(p) {
  return spec.colliders.filter(c => !['gate', 'exit-gate', 'bridge-rail'].includes(c.role)).some(c => {
    const m = new T.Matrix4().compose(new T.Vector3(...c.position), new T.Quaternion(...c.rotation), new T.Vector3(1,1,1));
    const local = new T.Vector3(p.x, p.y, p.z).applyMatrix4(m.clone().invert());
    return Math.abs(local.x) <= c.halfExtents[0] + .02 && Math.abs(local.z) <= c.halfExtents[2] + .02 && Math.abs(local.y - c.halfExtents[1]) < .12;
  });
}
for (const [name, path] of Object.entries(spec.navPaths)) for (const p of path) assert(supported(p), `${name} point lacks real support ${JSON.stringify(p)}`);
const scene = new T.Scene(), api = buildPassageWorld(THREE, scene,{gltfLoader});
assert((await api.ready).every(Boolean));
let triangles = 0, meshCount = 0;
api.root.traverse(o => { if (!o.isMesh) return; meshCount++; const p = o.geometry.attributes.position; for (const x of p.array) assert(Number.isFinite(x)); triangles += (o.geometry.index?.count || p.count) / 3; });
assert(meshCount <= 40, meshCount); // 10 GLB primitives, shared static skyline batches.
assert.equal(api.setNameDoorState('closed')[0].enabled,true);
assert.equal(api.setNameDoorState('released')[0].enabled,false);
for(let i=0;i<180;i++)api.update(1/60);assert(api.nameDoorAperture>.99,'Authored leaves really open');
assert.equal(api.setNameDoorState('broken')[0].enabled,true);
for (const state of ['released', 'broken', 'bound']) {
  const changes = api.setBridgeState(state), deck = changes.find(c => c.id === 'bridge-deck'), gate = changes.find(c => c.id === 'bridge-gate');
  assert.equal(deck.enabled, state !== 'broken'); assert.equal(gate.enabled, state !== 'released');
  assert.equal(api.root.getObjectByName('physical bridge').visible, deck.enabled);
  assert.equal(api.root.getObjectByName('bridge locking gate').visible, gate.enabled);
  for (const id of ['detour-entry', 'detour-walk', 'detour-exit']) assert.equal(api.colliders.find(c => c.id === id).enabled, true);
}
assert.equal(api.setExitOpen(true)[0].enabled, false); assert.equal(api.setExitOpen(false)[0].enabled, true);
api.update(1 / 30, { player: { x: 1, y: 3, z: -30 } }); api.setQuality('light'); api.update(1 / 60); api.setQuality('standard');
api.dispose(); api.dispose(); assert.equal(scene.children.length, 0);
console.log(JSON.stringify({ status: 'PASS', colliders: spec.colliders.length, meshes: meshCount, triangles, ramp: { near: near.toArray(), far: far.toArray() }, scope: 'CPU geometry, matching box transforms, route support, bridge visibility/collider states, quality and cleanup. Not GPU, device performance, aesthetics or playtime.' }, null, 2));
