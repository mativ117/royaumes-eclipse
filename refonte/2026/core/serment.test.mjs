/** Actual rules module: timing, spatial gate, atomic outcome and input ownership. */
import assert from 'node:assert/strict';
import { createSerment, applySerment, getSermentRoutes, SermentValidationError } from './serment.mjs';

const position = Object.freeze({ x: 0, y: 0, z: 0 });
let checks = 0;
function test(name, fn) { fn(); checks++; console.log(`PASS ${name}`); }
function apply(state, command) { const result = applySerment(state, command); assert.equal(result.ok, true, result.error); return result; }
function expose(state = createSerment()) { return apply(state, { type: 'posture-hit', amount: state.config.maxPosture, at: state.time }).state; }
function rejectUnchanged(state, command, error) {
  const before = JSON.stringify(state), commandBefore = JSON.stringify(command);
  const result = applySerment(state, command);
  assert.equal(result.ok, false); assert.strictEqual(result.state, state); assert.deepEqual(result.events, []);
  if (error) assert.equal(result.error, error);
  assert.equal(JSON.stringify(state), before); assert.equal(JSON.stringify(command), commandBefore);
  return result;
}

test('Only the confirmed contact at current game time can expose the serment', () => {
  const original = createSerment();
  let state = apply(original, { type: 'advance', to: .4 }).state;
  assert.equal(state.phase, 'bound'); assert.equal(state.guardian.posture, 60);
  rejectUnchanged(state, { type: 'posture-hit', amount: 60, at: .39 }, 'contact-time-mismatch');
  rejectUnchanged(state, { type: 'posture-hit', amount: 60, at: .41 }, 'contact-time-mismatch');
  state = apply(state, { type: 'posture-hit', amount: 35, at: .4 }).state;
  assert.equal(state.phase, 'bound'); assert.equal(state.guardian.posture, 25);
  state = apply(state, { type: 'posture-hit', amount: 25, at: .4 }).state;
  assert.equal(state.phase, 'exposed'); assert.equal(state.exposedUntil, 1.9);
  assert.equal(original.guardian.posture, 60); assert.equal(original.time, 0);
  rejectUnchanged(state, { type: 'posture-hit', amount: 1, at: .4 }, 'guardian-already-exposed');
});

test('Release requires an open window and real 3D proximity, including elevation', () => {
  rejectUnchanged(createSerment(), { type: 'release', actor: position }, 'window-closed');
  const exposed = expose();
  for (const actor of [{ x: 2.401, y: 0, z: 0 }, { x: 0, y: 2.401, z: 0 }, { x: 2, y: 0, z: 2 }]) {
    rejectUnchanged(exposed, { type: 'release', actor }, 'out-of-range');
  }
  const result = apply(exposed, { type: 'release', actor: { x: 2.4, y: 0, z: 0 } });
  assert.equal(result.state.phase, 'released'); assert.equal(result.events.length, 1);
});

test('A moving guardian uses the confirmed current pose without changing the open window', () => {
  const start = expose(), nextPosition = { x: 8, y: 3, z: -6 };
  rejectUnchanged(start, { type: 'guardian-pose', position: nextPosition, at: .1 }, 'contact-time-mismatch');
  const moved = apply(start, { type: 'guardian-pose', position: nextPosition, at: 0 }).state;
  assert.equal(moved.exposedUntil, start.exposedUntil);
  assert.equal(moved.guardian.health, start.guardian.health);
  assert.notStrictEqual(moved.guardian.position, nextPosition);
  assert.equal(Object.isFrozen(nextPosition), false);
  rejectUnchanged(moved, { type: 'release', actor: position }, 'out-of-range');
  const released = apply(moved, { type: 'release', actor: nextPosition }).state;
  rejectUnchanged(released, { type: 'guardian-pose', position, at: 0 }, 'already-resolved');
  rejectUnchanged(start, { type: 'guardian-pose', position: { x: NaN, y: 3, z: -6 }, at: 0 });
});

test('The contact window is inclusive at opening and exclusive at expiry', () => {
  const opened = expose();
  assert.equal(apply(opened, { type: 'release', actor: position }).state.resolution, 'released');
  const justBefore = apply(opened, { type: 'advance', to: 1.5 - 1e-7 }).state;
  assert.equal(apply(justBefore, { type: 'release', actor: position }).state.resolution, 'released');
  const boundary = apply(opened, { type: 'advance', to: 1.5 });
  assert.equal(boundary.state.phase, 'bound'); assert.equal(boundary.state.guardian.posture, 60);
  assert.equal(boundary.state.exposedUntil, null); assert.equal(boundary.events[0].type, 'exposure-expired');
  rejectUnchanged(boundary.state, { type: 'release', actor: position }, 'window-closed');
  rejectUnchanged(opened, { type: 'advance', to: -1 });
});

test('Expiry and outcomes agree across 30/60/120 Hz and one long time step', () => {
  for (const hz of [30, 60, 120]) {
    let state = expose();
    let expired = 0;
    for (let frame = 1; frame <= hz * 2; frame++) {
      const result = apply(state, { type: 'advance', to: frame / hz });
      expired += result.events.filter(event => event.type === 'exposure-expired').length;
      state = result.state;
    }
    assert.equal(state.phase, 'bound'); assert.equal(expired, 1); assert.equal(state.consequenceCount, 0);
  }
  const jump = apply(expose(), { type: 'advance', to: 100 });
  assert.equal(jump.state.phase, 'bound'); assert.equal(jump.events.length, 1);
});

test('Release changes the guardian, person and bridge atomically exactly once', () => {
  const source = expose(), result = apply(source, { type: 'release', actor: position }), final = result.state;
  assert.deepEqual({ phase: final.phase, alive: final.guardian.alive, pacified: final.guardian.pacified,
    recognized: final.person.nameRecognized, status: final.person.status, bridge: final.passage.bridge,
    count: final.consequenceCount, resolution: final.resolution },
  { phase: 'released', alive: true, pacified: true, recognized: true, status: 'safe', bridge: 'safe', count: 1, resolution: 'released' });
  assert.equal(result.events.length, 1); assert.equal(result.events[0].type, 'serment-released');
  for (const command of [{ type: 'release', actor: position }, { type: 'damage', amount: 120, at: 0 }, { type: 'posture-hit', amount: 60, at: 0 }]) rejectUnchanged(final, command, 'already-resolved');
  assert.equal(source.person.status, 'bound'); assert.equal(source.guardian.pacified, false);
  assert.ok(Object.isFrozen(final) && Object.isFrozen(final.guardian.position) && Object.isFrozen(result.events[0]));
  assert.throws(() => { final.person.status = 'bound'; }, TypeError);
});

test('Lethal damage without release breaks the tie once, even during exposure', () => {
  for (const start of [createSerment(), expose()]) {
    const injured = apply(start, { type: 'damage', amount: 30, at: 0 }).state;
    assert.equal(injured.resolution, null); assert.equal(injured.person.status, 'bound');
    const result = apply(injured, { type: 'damage', amount: 120, at: 0 }), final = result.state;
    assert.equal(final.resolution, 'broken'); assert.equal(final.guardian.health, 0);
    assert.equal(final.guardian.alive, false); assert.equal(final.guardian.pacified, false);
    assert.equal(final.person.nameRecognized, false); assert.equal(final.person.status, 'at-risk');
    assert.equal(final.passage.bridge, 'closed'); assert.equal(final.consequenceCount, 1);
    assert.equal(final.exposedUntil, null); assert.equal(result.events.length, 1);
    rejectUnchanged(final, { type: 'damage', amount: 120, at: 0 }, 'already-resolved');
  }
});

test('Both resolutions leave an accessible route; their consequences remain distinct', () => {
  const start = expose();
  const released = apply(start, { type: 'release', actor: position }).state;
  const broken = apply(start, { type: 'damage', amount: 120, at: 0 }).state;
  assert.deepEqual(getSermentRoutes(released), { bridge: true, detour: true });
  assert.deepEqual(getSermentRoutes(broken), { bridge: false, detour: true });
  for (const state of [createSerment(), start, released, broken]) assert.ok(Object.values(getSermentRoutes(state)).some(Boolean));
  assert.notDeepEqual(released.person, broken.person);
});

test('Malformed commands and state are rejected without mutation or getter execution', () => {
  const state = expose();
  for (const amount of [NaN, Infinity, -Infinity, -1, 0, '60', null]) rejectUnchanged(state, { type: 'damage', amount, at: 0 });
  for (const to of [NaN, Infinity, -1, '1']) rejectUnchanged(state, { type: 'advance', to });
  for (const command of [null, [], {}, { type: 'unknown' }, { type: 'release', actor: { x: NaN, y: 0, z: 0 } }, { type: 'release', actor: { x: 0, y: 0, z: 0, more: true } }, { type: 'advance', to: 1, more: true }]) rejectUnchanged(state, command);
  let getterCalls = 0;
  const command = {}; Object.defineProperty(command, 'type', { get() { getterCalls++; return 'release'; } });
  assert.equal(applySerment(state, command).ok, false); assert.equal(getterCalls, 0);
  const foreign = JSON.parse(JSON.stringify(state)); foreign.schemaVersion = 2;
  rejectUnchanged(foreign, { type: 'advance', to: 1 });
  foreign.schemaVersion = 1; foreign.passage.detourOpen = false;
  rejectUnchanged(foreign, { type: 'advance', to: 1 });
  assert.throws(() => createSerment({ maxHealth: NaN }), SermentValidationError);
  assert.throws(() => createSerment({ unrecognized: true }), SermentValidationError);
});

test('Successful commands neither freeze nor rewrite caller-owned mutable data', () => {
  const state = JSON.parse(JSON.stringify(expose()));
  const command = { type: 'release', actor: { x: 0, y: 0, z: 0 } };
  const before = JSON.stringify(state), inputBefore = JSON.stringify(command);
  const result = apply(state, command);
  assert.equal(JSON.stringify(state), before); assert.equal(JSON.stringify(command), inputBefore);
  assert.equal(Object.isFrozen(state), false); assert.equal(Object.isFrozen(command.actor), false);
  assert.notStrictEqual(result.state.guardian, state.guardian);
});
console.log(`PASS ${checks} meaningful rule groups. No renderer, network, movement animation or AAA assessment.`);
