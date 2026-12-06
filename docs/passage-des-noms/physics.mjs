/**
 * Rapier 0.21 kinematic capsule controller. All actor positions are FEET in
 * metres, Y up. Collision state is explicit and never reads render visibility.
 * Character/root intent remains game-owned; this adapter resolves translation.
 */
import RAPIER from './vendor/rapier/rapier.mjs?v=2.0-sequence-6';
let ready;
const UP = Object.freeze({ x: 0, y: 1, z: 0 });
const IDENTITY = Object.freeze({ x: 0, y: 0, z: 0, w: 1 });
function finite(value, label) { if (typeof value !== 'number' || (!Number.isFinite(value) || Math.abs(value) > 1_000_000)) throw new TypeError(`Invalid ${label}`); return value; }
function vector(value, label = 'vector') {
  const p = Array.isArray(value) ? { x: value[0], y: value[1], z: value[2] } : value;
  if (!p || typeof p !== 'object') throw new TypeError(`Invalid ${label}`);
  return { x: finite(p.x, label + '.x'), y: finite(p.y, label + '.y'), z: finite(p.z, label + '.z') };
}
function identifier(id) { if (typeof id !== 'string' || !id.length || id.length > 100) throw new TypeError('Invalid collider/actor id'); return id; }
function deltaTime(dt) { finite(dt, 'dt'); if (dt <= 0 || dt > .1) throw new RangeError('Physics dt must be in (0, .1]'); return dt; }
function rotation(value) {
  if (value === undefined) return { ...IDENTITY };
  const q = Array.isArray(value) ? { x: value[0], y: value[1], z: value[2], w: value[3] } : value;
  const r = { ...vector(q, 'rotation'), w: finite(q.w, 'rotation.w') }, n = Math.hypot(r.x, r.y, r.z, r.w);
  if (n < 1e-8) throw new TypeError('Zero rotation quaternion');
  return { x: r.x / n, y: r.y / n, z: r.z / n, w: r.w / n };
}

/**
 * await createPhysics({colliders:[{id,type:'box',position:[x,y,z],
 *   halfExtents:[hx,hy,hz],rotation?:[x,y,z,w],enabled?:boolean,role?:string}]})
 *
 * Frame order: moveActor(each actor, desiredVelocity, dt), then step(dt).
 * Query and controller operations refresh changed collider positions as needed.
 * No render frames, network calls, global game state or scene objects are used.
 */
export async function createPhysics(definition = {}, options = {}) {
  ready ??= RAPIER.init(); await ready;
  if (!Array.isArray(definition.colliders ?? [])) throw new TypeError('colliders must be an array');
  if ((definition.colliders ?? []).length > 4096) throw new RangeError('Too many scene colliders');
  const gravity = finite(options.gravity ?? -18, 'gravity');
  if (gravity > 0 || gravity < -100) throw new RangeError('Gravity must be within [-100, 0]');
  const settings = { stepHeight: options.stepHeight ?? .32, stepMinWidth: options.stepMinWidth ?? .22, snapDistance: options.snapDistance ?? .3, maxSlope: options.maxSlope ?? Math.PI / 4, slideSlope: options.slideSlope ?? Math.PI / 4 };
  for (const [key, value] of Object.entries(settings)) { finite(value, key); if (value < 0 || value > (key.endsWith('Slope') ? Math.PI / 2 : 2)) throw new RangeError('Invalid controller setting: ' + key); }
  const world = new RAPIER.World({ x: 0, y: gravity, z: 0 });
  const staticColliders = new Map(), actors = new Map(), metadata = new Map(), balls = new Map();
  let dirty = false, disposed = false, steps = 0, queryRefreshes = 0;
  const alive = () => { if (disposed) throw new Error('Physics world disposed'); };
  function sync() {
    if (!dirty) return;
    // All bodies in this scene are static/kinematic capsules: this tiny step
    // refreshes Rapier's actual broadphase without advancing game time/gravity.
    const old = world.timestep; world.timestep = 1e-8; world.step(); world.timestep = old;
    dirty = false; queryRefreshes++;
  }
  function addCollider(record) {
    alive(); const id = identifier(record.id);
    if (staticColliders.has(id) || actors.has(id)) throw new Error('Duplicate physics id: ' + id);
    if (record.type && record.type !== 'box') throw new TypeError('Unsupported collider type: ' + record.type);
    const p = vector(record.position ?? [0, 0, 0]), h = vector(record.halfExtents, 'halfExtents');
    if (Math.min(h.x, h.y, h.z) <= 0) throw new RangeError('Collider half extents must be positive');
    if (record.enabled !== undefined && typeof record.enabled !== 'boolean') throw new TypeError('enabled must be boolean');
    const descriptor = RAPIER.ColliderDesc.cuboid(h.x, h.y, h.z).setTranslation(p.x, p.y, p.z).setRotation(rotation(record.rotation)).setFriction(.6).setEnabled(record.enabled !== false);
    const collider = world.createCollider(descriptor);
    staticColliders.set(id, collider); metadata.set(collider.handle, { colliderId: id, actorId: null, role: record.role ?? null }); dirty = true;
    return id;
  }
  try { for (const record of definition.colliders ?? []) addCollider(record); }
  catch (error) { world.free(); disposed = true; throw error; }
  function actor(id) { alive(); const a = actors.get(id); if (!a) throw new Error('Unknown actor: ' + id); return a; }
  function snapshot(a) {
    const p = a.collider.translation();
    return { id: a.id, position: { x: p.x, y: p.y - a.center, z: p.z }, velocity: { ...a.velocity }, grounded: a.grounded, actualDistance: a.actualDistance, radius: a.radius, height: a.height };
  }
  function addActor(record) {
    alive(); const id = identifier(record.id);
    if (actors.size >= 128) throw new RangeError('Too many capsule actors');
    if (actors.has(id) || staticColliders.has(id)) throw new Error('Duplicate physics id: ' + id);
    const feet = vector(record.position ?? [0, 0, 0]), radius = finite(record.radius ?? .34, 'radius'), height = finite(record.height ?? 1.9, 'height');
    if (radius <= 0 || radius > 5 || height > 10 || height < 2 * radius) throw new RangeError('Invalid capsule dimensions');
    const center = height / 2, shapeHalfHeight = (height - radius * 2) / 2;
    const collider = world.createCollider(RAPIER.ColliderDesc.capsule(shapeHalfHeight, radius).setTranslation(feet.x, feet.y + center, feet.z).setFriction(0));
    const controller = world.createCharacterController(.012);
    controller.setUp(UP); controller.setSlideEnabled(true); controller.setApplyImpulsesToDynamicBodies(false);
    controller.enableAutostep(settings.stepHeight, settings.stepMinWidth, false);
    controller.enableSnapToGround(settings.snapDistance);
    controller.setMaxSlopeClimbAngle(settings.maxSlope);
    controller.setMinSlopeSlideAngle(settings.slideSlope);
    const a = { id, collider, controller, radius, height, center, verticalVelocity: 0, grounded: false, velocity: { x: 0, y: 0, z: 0 }, actualDistance: 0 };
    actors.set(id, a); metadata.set(collider.handle, { colliderId: id, actorId: id, role: 'actor' }); dirty = true;
    return snapshot(a);
  }
  function moveActor(id, desiredVelocity, dt, movementOptions = {}) {
    const a = actor(id), v = vector(desiredVelocity, 'desiredVelocity'); deltaTime(dt);
    if (Math.hypot(v.x, v.y, v.z) > 100) throw new RangeError('Actor intent speed exceeds 100m/s');
    sync();
    // Keep supported horizontal motion horizontal: repeated artificial downward
    // velocity makes Rapier cast the capsule into its floor and can introduce
    // intermittent slowing. The controller's support/snap still follows slopes.
    // Positive Y is an explicit jump/launch request, not the actor's current
    // world height. A zero request retains gravity and correct ledge falling.
    if (movementOptions.verticalVelocity !== undefined) a.verticalVelocity = finite(movementOptions.verticalVelocity, 'verticalVelocity');
    else if (v.y !== 0) a.verticalVelocity = v.y;
    if (a.grounded && v.y === 0 && movementOptions.verticalVelocity === undefined) a.verticalVelocity = 0;
    else a.verticalVelocity = Math.max(-35, a.verticalVelocity + gravity * dt);
    const desired = { x: v.x * dt, y: a.verticalVelocity * dt, z: v.z * dt }, before = a.collider.translation();
    a.controller.computeColliderMovement(a.collider, desired, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, undefined, c => c.handle !== a.collider.handle);
    const m = a.controller.computedMovement();
    a.collider.setTranslation({ x: before.x + m.x, y: before.y + m.y, z: before.z + m.z });
    a.grounded = a.controller.computedGrounded();
    if (a.grounded && a.verticalVelocity < 0) a.verticalVelocity = 0;
    a.velocity = { x: m.x / dt, y: m.y / dt, z: m.z / dt }; a.actualDistance = Math.hypot(m.x, m.z); dirty = true;
    return snapshot(a);
  }
  function resetActor(id, position) {
    const a = actor(id), p = vector(position, 'position');
    a.collider.setTranslation({ x: p.x, y: p.y + a.center, z: p.z }); a.grounded = false; a.verticalVelocity = 0; a.velocity = { x: 0, y: 0, z: 0 }; a.actualDistance = 0; dirty = true;
    return snapshot(a);
  }
  function removeActor(id) {
    const a = actor(id); world.removeCharacterController(a.controller); metadata.delete(a.collider.handle); world.removeCollider(a.collider, true); actors.delete(id); dirty = true;
  }
  function setColliderEnabled(id, enabled) {
    alive(); if (typeof enabled !== 'boolean') throw new TypeError('enabled must be boolean');
    const c = staticColliders.get(id); if (!c) throw new Error('Unknown scene collider: ' + id);
    c.setEnabled(enabled); dirty = true;
  }
  function queryFilter(options) {
    const excluded = new Set(Array.isArray(options.excludeActors) ? options.excludeActors : []); if (options.excludeActor) excluded.add(options.excludeActor);
    const roles=new Set(options.excludeRoles||[]),ids=new Set(options.excludeColliders||[]);
    return c => { const m = metadata.get(c.handle); return (!(options.obstaclesOnly || options.excludeActors === true) || !m?.actorId) && !excluded.has(m?.actorId) && !roles.has(m?.role) && !ids.has(m?.colliderId); };
  }
  function cast(fromValue, toValue, radius, options = {}) {
    alive(); const from = vector(fromValue), to = vector(toValue), d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z }, length = Math.hypot(d.x, d.y, d.z);
    if (length < 1e-8) return null; sync();
    let hit;
    if (radius > 0) {
      let ball = balls.get(radius); if (!ball) { ball = new RAPIER.Ball(radius); balls.set(radius, ball); }
      hit = world.castShape(from, IDENTITY, d, ball, 0, 1, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, undefined, queryFilter(options));
    } else hit = world.castRayAndGetNormal(new RAPIER.Ray(from, d), 1, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, undefined, queryFilter(options));
    if (!hit) return null;
    const fraction = Math.max(0, Math.min(1, hit.time_of_impact ?? hit.timeOfImpact)), m = metadata.get(hit.collider.handle);
    return { colliderId: m?.colliderId ?? null, actorId: m?.actorId ?? null, role: m?.role ?? null, fraction, distance: fraction * length, point: { x: from.x + d.x * fraction, y: from.y + d.y * fraction, z: from.z + d.z * fraction }, normal: { ...(hit.normal1 ?? hit.normal ?? UP) } };
  }
  function sweepSphere(from, to, radius = .1, options = {}) { finite(radius, 'radius'); if (radius <= 0 || radius > 10) throw new RangeError('Sweep radius must be in (0, 10]'); return cast(from, to, radius, options); }
  function step(dt) { alive(); deltaTime(dt); world.timestep = dt; world.step(); dirty = false; steps++; }
  function dispose() {
    if (disposed) return;
    for (const a of actors.values()) world.removeCharacterController(a.controller);
    actors.clear(); staticColliders.clear(); metadata.clear(); balls.clear(); world.free(); disposed = true;
  }
  return Object.freeze({ addCollider, addActor, moveActor, resetActor, removeActor, setColliderEnabled,
    getActor: id => snapshot(actor(id)),
    raycast: (from, to, options = {}) => cast(from, to, 0, options), sweepSphere,
    step, dispose, stats: () => ({ disposed, actors: actors.size, colliders: metadata.size, steps, queryRefreshes, engine: 'Rapier 0.21.0' }) });
}
