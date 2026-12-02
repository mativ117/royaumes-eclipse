/**
 * Proposition de règles pour la refonte 2026. Aucune dépendance au rendu.
 * Ce noyau traite des contacts confirmés par un futur moteur, pas des collisions.
 * Temps en secondes, distances en unités du monde. Aucune E/S ni réseau.
 */
export const SERMENT_SCHEMA_VERSION = 1;
const MAX_TIME = 1_000_000_000;
const MAX_VALUE = 10_000;
const DEFAULTS = Object.freeze({
  id: 'carillon-001', guardianId: 'gardien-carillon', personId: 'lise',
  personName: 'Lise', passageId: 'passerelle-du-carillon',
  guardianPosition: Object.freeze({ x: 0, y: 0, z: 0 }),
  maxHealth: 120, maxPosture: 60, exposedDuration: 1.5, releaseRange: 2.4,
});

export class SermentValidationError extends Error {
  constructor(code) { super(`Serment invalide : ${code}`); this.name = 'SermentValidationError'; this.code = code; }
}
function reject(code) { throw new SermentValidationError(code); }
function record(value, keys, required = keys) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) reject('record');
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) reject('prototype');
  const own = Reflect.ownKeys(value);
  if (own.length > keys.length || own.some(key => typeof key !== 'string' || !keys.includes(key))) reject('fields');
  for (const key of own) if (!Object.hasOwn(Object.getOwnPropertyDescriptor(value, key), 'value')) reject('accessor');
  for (const key of required) if (!Object.hasOwn(value, key)) reject('missing-field');
  return value;
}
function number(value, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) reject('number');
  return value;
}
function text(value) {
  if (typeof value !== 'string' || value.length < 1 || value.length > 80 || /[\u0000-\u001f]/u.test(value)) reject('text');
  return value;
}
function point(value) {
  record(value, ['x', 'y', 'z']);
  for (const axis of ['x', 'y', 'z']) number(value[axis], -1_000_000, 1_000_000);
  return value;
}
function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const key of Object.keys(value)) freeze(value[key]);
    Object.freeze(value);
  }
  return value;
}
function validateState(state) {
  record(state, ['schemaVersion', 'id', 'time', 'phase', 'exposedUntil', 'config', 'guardian', 'person', 'passage', 'resolution', 'consequenceCount']);
  if (state.schemaVersion !== SERMENT_SCHEMA_VERSION) reject('schema-version');
  text(state.id); number(state.time, 0, MAX_TIME);
  if (!['bound', 'exposed', 'released', 'broken'].includes(state.phase)) reject('phase');
  record(state.config, ['maxHealth', 'maxPosture', 'exposedDuration', 'releaseRange']);
  number(state.config.maxHealth, 1, MAX_VALUE); number(state.config.maxPosture, 1, MAX_VALUE);
  number(state.config.exposedDuration, .05, 60); number(state.config.releaseRange, .1, 20);
  record(state.guardian, ['id', 'position', 'health', 'posture', 'alive', 'pacified']);
  text(state.guardian.id); point(state.guardian.position);
  number(state.guardian.health, 0, state.config.maxHealth); number(state.guardian.posture, 0, state.config.maxPosture);
  if (typeof state.guardian.alive !== 'boolean' || typeof state.guardian.pacified !== 'boolean') reject('guardian-boolean');
  record(state.person, ['id', 'name', 'nameRecognized', 'status']); text(state.person.id); text(state.person.name);
  if (typeof state.person.nameRecognized !== 'boolean') reject('person-boolean');
  record(state.passage, ['id', 'bridge', 'detourOpen']); text(state.passage.id);
  if (state.passage.detourOpen !== true) reject('no-safe-detour');
  const final = state.phase === 'released' || state.phase === 'broken';
  if (state.consequenceCount !== (final ? 1 : 0) || state.resolution !== (final ? state.phase : null)) reject('resolution');
  if (state.phase === 'exposed') {
    number(state.exposedUntil, 0, MAX_TIME);
    if (!(state.exposedUntil > state.time) || state.exposedUntil - state.time > state.config.exposedDuration + 1e-7 || state.guardian.posture !== 0) reject('exposure');
  } else if (state.exposedUntil !== null) reject('unexpected-exposure');
  if (state.phase === 'bound' && state.guardian.posture <= 0) reject('bound-posture');
  if (state.phase === 'released') {
    if (!state.guardian.alive || state.guardian.health <= 0 || !state.guardian.pacified || !state.person.nameRecognized || state.person.status !== 'safe' || state.passage.bridge !== 'safe') reject('release-consequences');
  } else if (state.phase === 'broken') {
    if (state.guardian.alive || state.guardian.pacified || state.guardian.health !== 0 || state.guardian.posture !== 0 || state.person.nameRecognized || state.person.status !== 'at-risk' || state.passage.bridge !== 'closed') reject('broken-consequences');
  } else if (!state.guardian.alive || state.guardian.pacified || state.guardian.health <= 0 || state.person.nameRecognized || state.person.status !== 'bound' || state.passage.bridge !== 'closed') reject('bound-consequences');
  return state;
}
function copy(state) {
  return { ...state, config: { ...state.config }, guardian: { ...state.guardian, position: { ...state.guardian.position } }, person: { ...state.person }, passage: { ...state.passage } };
}
function result(state, events = []) { validateState(state); return freeze({ ok: true, state: freeze(state), events }); }
function failure(state, code) { return Object.freeze({ ok: false, state, events: Object.freeze([]), error: code }); }

export function createSerment(options = {}) {
  record(options, Object.keys(DEFAULTS), []);
  const config = { ...DEFAULTS, ...options };
  for (const key of ['id', 'guardianId', 'personId', 'personName', 'passageId']) text(config[key]);
  point(config.guardianPosition);
  const state = {
    schemaVersion: SERMENT_SCHEMA_VERSION, id: config.id, time: 0, phase: 'bound', exposedUntil: null,
    config: { maxHealth: config.maxHealth, maxPosture: config.maxPosture, exposedDuration: config.exposedDuration, releaseRange: config.releaseRange },
    guardian: { id: config.guardianId, position: { ...config.guardianPosition }, health: config.maxHealth, posture: config.maxPosture, alive: true, pacified: false },
    person: { id: config.personId, name: config.personName, nameRecognized: false, status: 'bound' },
    passage: { id: config.passageId, bridge: 'closed', detourOpen: true },
    resolution: null, consequenceCount: 0,
  };
  validateState(state); return freeze(state);
}

/**
 * Return a new validated state, or the exact original on a rejected command.
 * `at` must be the current game time: delayed/anticipated contact delivery fails.
 * This boundary is local rules validation, not network authorization or anticheat.
 */
export function applySerment(state, command) {
  try { validateState(state); }
  catch (error) { if (error instanceof SermentValidationError) return failure(state, `invalid-state:${error.code}`); throw error; }
  try {
    if (!command || typeof command !== 'object') reject('command');
    // Inspect descriptors before reading type, to avoid evaluating an accessor.
    const descriptor = Object.getOwnPropertyDescriptor(command, 'type');
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) reject('command-type');
    const type = descriptor.value;
    if (type === 'advance') {
      record(command, ['type', 'to']); number(command.to, state.time, MAX_TIME);
      if (command.to === state.time) return result(copy(state));
      const next = copy(state); next.time = command.to;
      if (next.phase === 'exposed' && next.time >= next.exposedUntil) {
        next.phase = 'bound'; next.exposedUntil = null; next.guardian.posture = next.config.maxPosture;
        return result(next, [{ type: 'exposure-expired', sermentId: next.id }]);
      }
      return result(next);
    }
    if (type === 'guardian-pose') {
      record(command, ['type', 'position', 'at']); point(command.position); number(command.at, 0, MAX_TIME);
      if (command.at !== state.time) return failure(state, 'contact-time-mismatch');
      if (state.resolution !== null) return failure(state, 'already-resolved');
      const next = copy(state); next.guardian.position = { ...command.position }; return result(next);
    }
    if (!['posture-hit', 'damage', 'release'].includes(type)) reject('command-type');
    if (state.resolution !== null) return failure(state, 'already-resolved');
    if (type === 'release') {
      record(command, ['type', 'actor']); point(command.actor);
      if (state.phase !== 'exposed' || !(state.time < state.exposedUntil)) return failure(state, 'window-closed');
      const g = state.guardian.position;
      if (Math.hypot(command.actor.x - g.x, command.actor.y - g.y, command.actor.z - g.z) > state.config.releaseRange) return failure(state, 'out-of-range');
      const next = copy(state); next.phase = next.resolution = 'released'; next.exposedUntil = null; next.consequenceCount = 1;
      next.guardian.pacified = true; next.person.nameRecognized = true; next.person.status = 'safe'; next.passage.bridge = 'safe';
      return result(next, [{ type: 'serment-released', sermentId: next.id, personId: next.person.id, guardianId: next.guardian.id, passageId: next.passage.id }]);
    }
    record(command, ['type', 'amount', 'at']); number(command.amount, Number.MIN_VALUE, MAX_VALUE); number(command.at, 0, MAX_TIME);
    if (command.at !== state.time) return failure(state, 'contact-time-mismatch');
    if (type === 'posture-hit') {
      if (state.phase !== 'bound') return failure(state, 'guardian-already-exposed');
      const next = copy(state); next.guardian.posture = Math.max(0, next.guardian.posture - command.amount);
      if (next.guardian.posture === 0) {
        if (next.time + next.config.exposedDuration > MAX_TIME) return failure(state, 'clock-limit');
        next.phase = 'exposed'; next.exposedUntil = next.time + next.config.exposedDuration;
        return result(next, [{ type: 'serment-exposed', sermentId: next.id, until: next.exposedUntil }]);
      }
      return result(next, [{ type: 'guardian-posture-hit', guardianId: next.guardian.id, amount: state.guardian.posture - next.guardian.posture }]);
    }
    const next = copy(state); next.guardian.health = Math.max(0, next.guardian.health - command.amount);
    if (next.guardian.health === 0) {
      next.phase = next.resolution = 'broken'; next.exposedUntil = null; next.consequenceCount = 1;
      next.guardian.alive = false; next.guardian.posture = 0; next.person.status = 'at-risk'; next.passage.bridge = 'closed';
      return result(next, [{ type: 'serment-broken', sermentId: next.id, personId: next.person.id, guardianId: next.guardian.id, passageId: next.passage.id }]);
    }
    return result(next, [{ type: 'guardian-damaged', guardianId: next.guardian.id, amount: state.guardian.health - next.guardian.health }]);
  } catch (error) {
    if (error instanceof SermentValidationError) return failure(state, `invalid-command:${error.code}`);
    throw error;
  }
}

export function getSermentRoutes(state) {
  validateState(state);
  return Object.freeze({ bridge: state.passage.bridge === 'safe', detour: state.passage.detourOpen });
}
