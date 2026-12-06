/** Real GLB geometry/skins/animation CPU checks. Embedded image decoding is
 * omitted in this in-memory parser fixture; GPU/colour review belongs to the
 * root's sequential browser integration, not this test. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import vm from 'node:vm';
import { loadActors, restorePassageAtlasEncoding } from '../web/actors.mjs';
const require = createRequire(import.meta.url), root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const THREE = require(resolve(root, 'vendor/three.min.js'));
globalThis.THREE = THREE; globalThis.window = globalThis; globalThis.self = globalThis;
vm.runInThisContext(await readFile(resolve(root, 'vendor/three-addons.js'), 'utf8'));
const requests = [], progress = [];
function fixture(raw) {
  const size = raw.readUInt32LE(12), doc = JSON.parse(raw.subarray(20, 20 + size).toString()), binary = raw.subarray(20 + size);
  for (const material of doc.materials || []) {
    for (const key of ['normalTexture', 'occlusionTexture', 'emissiveTexture']) delete material[key];
    if (material.pbrMetallicRoughness) { delete material.pbrMetallicRoughness.baseColorTexture; delete material.pbrMetallicRoughness.metallicRoughnessTexture; }
  }
  delete doc.images; delete doc.textures;
  const source = Buffer.from(JSON.stringify(doc)), json = Buffer.alloc(Math.ceil(source.length / 4) * 4, 32); source.copy(json);
  const header = Buffer.from(raw.subarray(0, 20)); header.writeUInt32LE(20 + json.length + binary.length, 8); header.writeUInt32LE(json.length, 12);
  const result = Buffer.concat([header, json, binary]); return result.buffer.slice(result.byteOffset, result.byteOffset + result.byteLength);
}
const fetchFixture = async url => {
  requests.push(url); const file = url.split('?')[0];
  const path=file.startsWith('./assets/cast/')?resolve(root,'refonte/2026',file.slice(2)):resolve(root,'assets',file.split('/fixture/')[1]);
  const bytes = fixture(await readFile(path));
  return { ok: true, arrayBuffer: async () => bytes };
};
const library = await loadActors(THREE, new RoyaumesGLTFLoader(), '/fixture/', { version: 'test', fetch: fetchFixture, onProgress: row => progress.push(row) });
assert.equal(requests.length, 3); assert.equal(progress.length, 3);
assert.equal(library.has('oracle'), false); assert.equal(library.has('porter'), false); assert.equal(library.has('carillonneur'), false);
const scene = new THREE.Scene(), hero = library.spawn('lame', { id: 'hero' }), iria = library.spawn('iria'), sentinel = library.spawn('sentinel');
scene.add(hero.root, iria.root, sentinel.root);
assert.equal(hero.hero, 'lame'); assert.equal(iria.hero, 'bergere'); assert(hero.radius > .3 && hero.height > 2);
assert.equal(hero.timings.dodge.clips.forward, 'evade_forward_v110');
assert(hero.timings.attacks.attack1.hitAt > 0);
const hero2 = library.spawn('lame', { id: 'hero2' }); scene.add(hero2.root);
const skins = actor => { const result = []; actor.visual.traverse(o => { if (o.isSkinnedMesh) result.push(o); }); return result; };
assert(skins(hero).length > 0); assert.notStrictEqual(skins(hero)[0].skeleton, skins(hero2)[0].skeleton);
assert.notStrictEqual(skins(hero)[0].skeleton.bones[0], skins(hero2)[0].skeleton.bones[0]);
assert.strictEqual(skins(hero)[0].geometry, skins(hero2)[0].geometry);
assert.notStrictEqual(skins(hero)[0].material, skins(hero2)[0].material);
function finitePose(actor) {
  scene.updateMatrixWorld(true);
  actor.visual.traverse(o => { assert(o.matrixWorld.elements.every(Number.isFinite), actor.role + ' finite transform'); if (o.isSkinnedMesh) { o.skeleton.update(); const count = o.geometry.attributes.position.count; for (const i of [0, Math.floor(count / 2), count - 1]) assert(o.getVertexPosition(i, new THREE.Vector3()).toArray().every(Number.isFinite)); } });
}
for (const [velocity, gait] of [[{ x: 0, z: -1.2 }, 'walk'], [{ x: 0, z: 1.2 }, 'walk_back'], [{ x: 1.2, z: 0 }, 'strafe_right'], [{ x: -1.2, z: 0 }, 'strafe_left'], [{ x: 0, z: -3 }, 'run']]) {
  for (let i = 0; i < 50; i++) hero.update(1 / 60, { position: { x: 0, y: i / 100, z: -i / 60 }, actualVelocity: velocity, heading: 0, state: 'move', grounded: true });
  assert.equal(hero.animation.lower, gait); assert.equal(hero.root.position.y, .49); finitePose(hero);
}
const velocity = { x: 0, y: 0, z: -2 };
hero.update(1 / 60, { state: 'attack1', actualVelocity: velocity, actionTime: .5, actionDuration: .933, committedUntil: .3, actionSerial: 20 });
assert.equal(hero.animation.upper, 'attack1'); assert.equal(hero.animation.lower, 'run');
hero.update(1 / 60, { state: 'attack1', actualVelocity: velocity, actionTime: .15, actionDuration: .933, committedUntil: .3, actionSerial: 21 });
assert.equal(hero.animation.lower, 'run','Actual movement keeps legs moving during blade commitment');
hero.update(.016,{state:'attack1',actualVelocity:{x:0,z:0},actionTime:.15,actionDuration:.933,actionSerial:22});
assert.equal(hero.animation.lower,'attack1','Stationary attack retains authored planted pose');
for (const direction of ['forward', 'back', 'left', 'right']) {
  hero.update(1 / 60, { state: 'dodge', actualVelocity: velocity, actionTime: .2, actionDuration: .43, dodgeDirection: direction, grounded: true, actionSerial: direction });
  assert.equal(hero.animation.upper, 'evade_' + direction + '_v110'); assert.equal(hero.animation.upper, hero.animation.lower);
  assert.equal(hero.layers[0].actions.get(hero.animation.upper).loop, THREE.LoopOnce); finitePose(hero);
}
hero.update(.016, { state: 'power', actualVelocity: velocity, actionTime: .2, actionDuration: .78, actionSerial: 30 });
assert.equal(hero.animation.upper, 'power_v110'); assert.equal(hero.animation.lower, 'run');
hero.update(.016, { state: 'power', actualVelocity: { x: 0, z: 0 }, actionTime: .2, actionDuration: .78, actionSerial: 30 });
assert.equal(hero.animation.lower, 'power_v110');
// A small analog-speed variation must not restart the leg crossfade each tick.
hero.update(1/60,{state:'move',actualVelocity:{x:0,z:-1.4},heading:0,actionSerial:100});
for(let i=0;i<60;i++){hero.update(1/60,{state:'move',actualVelocity:{x:0,z:i%2?-1.75:-1.85},heading:0,actionSerial:100});assert.equal(hero.animation.lower,'walk');finitePose(hero);}
hero.update(1/60,{state:'move',actualVelocity:{x:0,z:-3},heading:0,actionSerial:100});
const oldGait=hero.layers[1].actions.get('walk'),oldTime=oldGait.time;
hero.update(1/60,{state:'move',actualVelocity:{x:0,z:-3},heading:0,actionSerial:100});assert.notEqual(oldGait.time,oldTime,'Outgoing gait keeps moving during its transition');
const stoppedPhase=hero.animation.phase;for(let i=0;i<20;i++)hero.update(1/60,{state:'idle',actualVelocity:{x:0,z:0},grounded:true,actionSerial:101});assert.equal(hero.animation.phase,stoppedPhase,'A stationary body never advances the distance gait');
hero.update(1/60,{state:'charge',actualVelocity:{x:0,z:-2.2},actionTime:.5,actionDuration:.6,actionSerial:102});assert.equal(hero.animation.upper,'attack3');assert.equal(hero.animation.lower,'run');assert(hero.layers[0].time<.6,'The charged pose stays before blade contact');finitePose(hero);
hero.setPosition(3, 4, 5); hero.update(.016, { state: 'idle', grounded: true });
assert.deepEqual(hero.root.position.toArray(), [3, 4, 5]);
for (const point of Object.values(hero.getWeaponPoints())) assert(point.toArray().every(Number.isFinite));
assert(hero.getHeadPosition().y > 5); finitePose(hero);
assert.equal(hero2.animation.state, 'idle', 'instances retain independent pose state');
sentinel.update(.02, { state: 'charge', actualVelocity: { x: 0, z: -5 }, actionTime: .2, actionDuration: .5, grounded: true });
assert.equal(sentinel.animation.upper, 'attack'); assert.equal(sentinel.animation.lower, 'move'); finitePose(sentinel);
assert(sentinel.hasWeapon); const sentinelWeapon = sentinel.getWeaponPoints(); assert(sentinelWeapon.base.distanceTo(sentinelWeapon.tip) > .3, 'actual skinned glaive endpoint, not body centre');
sentinel.update(.02,{state:'attack',actualVelocity:{x:0,z:0},actionTime:.2,actionDuration:.55,attackHitAt:.2,actionSerial:700});
assert(Math.abs(sentinel.layers[0].time-.21)<1e-6,'Authored weapon contact is sampled at the simulation contact time');
hero.react('impact',{direction:1});hero.update(.04,{state:'guard',actualVelocity:{x:0,z:0},actionSerial:701});assert.equal(hero.animation.reaction,'impact');
for(let i=0;i<30;i++)hero.update(1/60,{state:'guard',actualVelocity:{x:0,z:0},actionSerial:701});assert.equal(hero.animation.reaction,null);finitePose(hero);
const heights = [];
for (let i = 0; i < 90; i++) {
  hero.update(1 / 60, { state: 'move', position: { x: i / 100, y: i / 200, z: 0 }, actualVelocity: { x: .6, y: .3, z: 0 }, heading: -Math.PI / 2, grounded: true, groundHeightAt: x => x * .5 });
  heights.push(hero.root.position.y); finitePose(hero);
}
assert(heights.at(-1) > heights[0]);
await library.ensure('oracle'); await library.ensure('porter'); await library.ensure('carillonneur');
for (const role of ['oracle', 'porter', 'carillonneur']) {
  const actor = library.spawn(role); scene.add(actor.root);
  for (const state of ['idle', 'move', 'windup', 'attack', 'recover', 'hit', 'death', 'released']) { actor.update(.02, { state, actualVelocity:{x:0,y:0,z:-2}, actionTime: .22, actionDuration: .7, grounded: true }); finitePose(actor); assert(actor.clips.has(actor.animation.upper), 'missing clips must use an existing pose'); }
  actor.update(.02,{state:'exposed',grounded:true,actionSerial:800});assert.equal(actor.animation.upper,'exposed','Real vulnerable pose, rather than a frozen recovery');
  assert(actor.family.version===4,'Current route uses its own authored creature, not a frozen legacy export');
  if(role==='carillonneur'){
   actor.update(.02,{state:'windup',actionTime:.3,actionDuration:1.4,telegraph:{pattern:'swing'},actionSerial:801});assert.equal(actor.animation.upper,'windup_swing');
   actor.update(.02,{state:'windup',actionTime:.3,actionDuration:1.4,telegraph:{pattern:'bell-wave'},actionSerial:802});assert.equal(actor.animation.upper,'windup_wave');
  }
}
iria.setPosition(-5.7,0,3.48);
const reachTarget={x:-5.65,y:1.55,z:3.02};
for(let i=0;i<30;i++)iria.update(1/60,{state:'idle',heading:0,grounded:true,reachTarget,reachWeight:1});
assert(iria.reachArm,'Iria has a real articulated right arm');
const hand=iria.reachArm.end.getWorldPosition(new THREE.Vector3()),reachGap=hand.distanceTo(new THREE.Vector3(reachTarget.x,reachTarget.y,reachTarget.z));
assert(reachGap<.13,`Iria hand must touch the actual door, gap ${reachGap}`);finitePose(iria);
assert.equal(iria.animation.upper,'idle','Civilian is not held in a weapon guard');
assert.equal(requests.length, 6);
assert.throws(() => library.spawn('__proto__')); assert.throws(() => library.spawn('constructor'));
const unchangedMap = new THREE.Texture(); unchangedMap.name = 'color'; unchangedMap.colorSpace = THREE.SRGBColorSpace;
const unchangedNormal = new THREE.Texture(); unchangedNormal.colorSpace = THREE.NoColorSpace;
const atlasFixture = new THREE.Group(), material = new THREE.MeshStandardMaterial({ map: unchangedMap, normalMap: unchangedNormal }); atlasFixture.add(new THREE.Mesh(new THREE.BoxGeometry(), material));
assert.equal(restorePassageAtlasEncoding(THREE, atlasFixture, 'oracle'), 0); assert.equal(unchangedMap.colorSpace, THREE.SRGBColorSpace);
assert.equal(restorePassageAtlasEncoding(THREE, atlasFixture, 'lame'), 1); assert.equal(unchangedMap.colorSpace, THREE.LinearSRGBColorSpace); assert.equal(unchangedNormal.colorSpace, THREE.NoColorSpace);
assert.equal(restorePassageAtlasEncoding(THREE, atlasFixture, 'lame'), 0);
let geometryDisposals = 0, actorMaterialDisposals = 0;
const sharedGeometry = skins(hero)[0].geometry; sharedGeometry.addEventListener('dispose', () => geometryDisposals++);
for (const material of hero.ownedMaterials) material.addEventListener('dispose', () => actorMaterialDisposals++);
hero.dispose(); hero.dispose(); assert.equal(geometryDisposals, 0); assert(actorMaterialDisposals > 0); assert.equal(hero.update(.1, {}), false);
library.dispose(); library.dispose(); assert.equal(geometryDisposals, 1); assert.equal(library.stats.instances, 0); assert.equal(library.stats.disposed, true);
await assert.rejects(() => library.ensure('lame')); assert.throws(() => library.spawn('lame'));
console.log('PASS actors CPU: six real GLB sources, lazy loading, independent skins/materials, directional legs, committed/free attack layers, four current dodges, power, grounded 3D snapshots, charge legs, true weapon sockets, scoped atlas repair and ownership-safe disposal. No GPU/visual quality/device cadence claim.');
