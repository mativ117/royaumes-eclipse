/**
 * Passage des noms: actors consume presentation snapshots; they never move a
 * physics body or assign damage. Human rigs are immutable; the cast is local.
 * THREE and a glTF loader are injected, without CDN or engine-global game state.
 */
import {createPerformance} from './performance.mjs?v=2.0-sequence-6';
const SOURCES = Object.freeze({
  lame: { file: 'characters/lame.glb', hero: 'lame' },
  bergere: { file: 'characters/bergere.glb', hero: 'bergere' },
  sentinel: { file: './assets/cast/sentinel.glb', local: true },
  oracle: { file: './assets/cast/oracle.glb', local: true },
  porter: { file: './assets/cast/porter.glb', local: true },
  carillonneur: { file: './assets/cast/bell.glb', local: true },
});
const ROLES = Object.freeze({
  lame: { source: 'lame', scale: 1.07, radius: .42, height: 2.12 },
  player: { source: 'lame', scale: 1.07, radius: .42, height: 2.12 },
  bergere: { source: 'bergere', scale: 1.07, radius: .40, height: 2.08 },
  iria: { source: 'bergere', scale: .98, radius: .37, height: 1.95, tint: '#bca982' },
  sorel: { source: 'bergere', scale: 1.08, radius: .40, height: 2.13, tint: '#77908e' },
  sentinel: { source: 'sentinel', scale: 1.0, radius: .56, height: 2.28 },
  oracle: { source: 'oracle', scale: 1.0, radius: .44, height: 2.5 },
  porter: { source: 'porter', scale: 1.35, radius: .97, height: 2.8 },
  carillonneur: { source: 'carillonneur', scale: 1.15, radius: 1.05, height: 3.2 },
});
const GAITS = ['walk', 'run', 'walk_back', 'strafe_left', 'strafe_right'];
const LOWER = /^(root|pelvis|thigh[LR]|shin[LR]|foot[LR])$/;
const ONCE = /^(attack.*|windup.*|recover|hit|death|interact|shield|start|stop|turn_left|turn_right|power.*|evade_.*|leap)$/;
const TAU = Math.PI * 2;
const finite = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const wrap = n => Math.atan2(Math.sin(n), Math.cos(n));
const safeDt = dt => clamp(finite(dt), 0, .1);
function extra(root, key) {
  let value = null;
  root.traverse(o => { if (!value && o.userData?.[key]) value = o.userData[key]; });
  try { return typeof value === 'string' ? JSON.parse(value) : value; } catch { return null; }
}
function cloneRig(THREE, source) {
  const root = source.clone(true), pairs = new Map(), skeletons = new Map();
  const pair = (a, b) => { pairs.set(a, b); a.children.forEach((child, i) => pair(child, b.children[i])); };
  pair(source, root);
  source.traverse(o => {
    if (!o.isSkinnedMesh) return;
    if (!skeletons.has(o.skeleton)) skeletons.set(o.skeleton, new THREE.Skeleton(
      o.skeleton.bones.map(b => pairs.get(b)), o.skeleton.boneInverses.map(m => m.clone())));
    pairs.get(o).bind(skeletons.get(o.skeleton), o.bindMatrix.clone());
  });
  return root;
}
/** The two reused human atlases have already-linear bytes; new creatures do not. */
export function restorePassageAtlasEncoding(THREE, root, source) {
  if (!['lame', 'bergere'].includes(source)) return 0;
  const textures = new Set();
  root.traverse(o => {
    if (!o.isMesh) return;
    for (const material of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!material?.isMeshStandardMaterial || material.map?.name !== 'color') continue;
      if (material.map.colorSpace !== THREE.LinearSRGBColorSpace) {
        material.map.colorSpace = THREE.LinearSRGBColorSpace;
        material.map.needsUpdate = material.needsUpdate = true; textures.add(material.map);
      }
    }
  });
  return textures.size;
}
function disposeTemplate(template) {
  const geometries = new Set(), materials = new Set(), textures = new Set(), skeletons = new Set();
  template.scene.traverse(o => {
    if (o.geometry) geometries.add(o.geometry);
    if (o.skeleton) skeletons.add(o.skeleton);
    if (!o.isMesh) return;
    for (const material of Array.isArray(o.material) ? o.material : [o.material]) {
      materials.add(material);
      for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (material[key]) textures.add(material[key]);
    }
  });
  for (const s of skeletons) s.dispose();
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
  for (const t of textures) t.dispose();
}
function bone(root, name) { let found = root.getObjectByName(name) || root.getObjectByName(name.replaceAll('.', '')); if (!found) { const normalized = name.replace(/[._]/g, ''); root.traverse(o => { if (!found && o.name.replace(/[._]/g, '') === normalized) found = o; }); } return found; }
function isLower(THREE, track) { return LOWER.test(THREE.PropertyBinding.parseTrackName(track.name).nodeName.replace(/[._]/g, '')); }
function contactAt(intervals, phase) {
  return (intervals || []).some(([a, b]) => a <= b ? phase >= a && phase < b : phase >= a || phase < b);
}
function solveLimb(THREE, limb, target, pole, weight, orientation) {
  const h = limb.upper.getWorldPosition(new THREE.Vector3()), f = limb.end.getWorldPosition(new THREE.Vector3());
  const axis = target.clone().sub(h), length = axis.length();
  if (length < .001) return;
  axis.divideScalar(length);
  const d = Math.min(length, limb.a + limb.b - .003), x = (limb.a * limb.a - limb.b * limb.b + d * d) / (2 * d);
  const y = Math.sqrt(Math.max(0, limb.a * limb.a - x * x));
  const bend = pole.clone().addScaledVector(axis, -pole.dot(axis));
  if (bend.lengthSq() < .001) bend.set(0, 0, 1);
  bend.normalize();
  const knee = h.clone().addScaledVector(axis, x).addScaledVector(bend, y), end = h.clone().addScaledVector(axis, d);
  const point = (joint, child, goal) => {
    const origin = joint.getWorldPosition(new THREE.Vector3()), from = child.getWorldPosition(new THREE.Vector3()).sub(origin).normalize(), to = goal.clone().sub(origin).normalize();
    const delta = new THREE.Quaternion().setFromUnitVectors(from, to), world = joint.getWorldQuaternion(new THREE.Quaternion()), inverse = joint.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    const desired = inverse.multiply(delta.multiply(world)); joint.quaternion.slerp(desired, weight); joint.updateWorldMatrix(false, true);
  };
  point(limb.upper, limb.middle, knee); point(limb.middle, limb.end, end);
  if (orientation) {
    const inverse = limb.end.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    limb.end.quaternion.slerp(inverse.multiply(orientation), weight); limb.end.updateWorldMatrix(false, true);
  }
}
class PassageActor {
  constructor(THREE, template, role, options, onDispose) {
    this.THREE = THREE; this.role = role; this.source = ROLES[role].source; this.hero = SOURCES[this.source].hero || null;
    this.id = options.id || role; this.disposed = false; this.clock = 0; this.phase = 0; this.lastMoving = false; this.lastHeading = null;
    this.root = new THREE.Group(); this.root.name = `PassageActor_${this.id}`;
    this.visual = cloneRig(THREE, template.scene); this.visual.rotation.set(0, Math.PI, 0);
    this.scale = finite(options.scale, ROLES[role].scale); if (this.scale <= 0 || this.scale > 3) throw new RangeError('Actor scale out of range');
    this.visual.scale.setScalar(this.scale); this.root.add(this.visual);
    this.radius = ROLES[role].radius * this.scale / ROLES[role].scale;
    this.height = ROLES[role].height * this.scale / ROLES[role].scale;
    this.motion = extra(this.visual, 'motionCalibration'); this.combatMotion = extra(this.visual, 'combatMotionV110'); this.family = extra(this.visual, 'enemyFamilyV110') || extra(this.visual, 'bossProductionV19');
    this.visual.position.y = -finite(this.motion?.soleClearance, this.hero === 'lame' ? .025 : 0) * this.scale;
    this.ownedMaterials = new Set(); const copies = new Map();
    this.visual.traverse(o => {
      if (!o.isMesh) return;
      const copy = m => {
        if (!copies.has(m)) {
          const material = m.clone(), tint = options.tint || ROLES[role].tint;
          if (tint && /brocade|silk|enamel/i.test(m.name)) material.color.set(tint);
          material.envMapIntensity = .65; copies.set(m, material); this.ownedMaterials.add(material);
        }
        return copies.get(m);
      };
      o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material);
      o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    });
    if (options.hideWeapon) this.visual.getObjectByName(`${this.source}_Weapon`)?.traverse(o => { o.visible = false; });
    this.mixer = new THREE.AnimationMixer(this.visual); this.clips = new Map(template.animations.map(c => [c.name, c]));
    this.split = !!this.hero || this.source === 'sentinel';
    this.layers = this.split ? [this._layer('upper', false), this._layer('lower', true)] : [this._layer('body', null)];
    this.pose = []; this.visual.traverse(o => { if (o.isBone) this.pose.push({ bone: o, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }); });
    this.animation = { upper: '', lower: '', phase: 0, footstepSerial: 0, footstepSide: null };
    this.onFootstep = options.onFootstep || null; this.onDispose = onDispose;
    this.bladeTip = bone(this.visual, 'blade_tip'); this.bladeBase = bone(this.visual, 'blade_base') || bone(this.visual, 'bladebase') || bone(this.visual, 'hand.R');
    this.head = bone(this.visual, 'head') || this.visual;
    this.performance=createPerformance();
    this.acted={chest:bone(this.visual,'chest'),spine:bone(this.visual,'spine'),neck:bone(this.visual,'neck'),head:bone(this.visual,'head'),pelvis:bone(this.visual,'pelvis'),arm:bone(this.visual,this.hero?'upper_arm.L':'upper_L')};
    this.actedEuler=new THREE.Euler();this.actedQuaternion=new THREE.Quaternion();
    this.timings = Object.freeze({ attacks: this.motion?.attacks || {}, dodge: this.combatMotion?.dodge || this.motion?.dodge || {}, power: this.combatMotion?.power || this.motion?.power || {}, enemy: this.family || {} });
    this.legs = [];
    this.update(0, { state: 'idle', grounded: true }); this._initLegs(); this._initWeaponTip();
    const upper=bone(this.visual,'upper_arm.R'),middle=bone(this.visual,'forearm.R'),end=bone(this.visual,'hand.R');
    if(upper&&middle&&end){this.root.updateMatrixWorld(true);const p=upper.getWorldPosition(new THREE.Vector3()),q=middle.getWorldPosition(new THREE.Vector3()),r=end.getWorldPosition(new THREE.Vector3());this.reachArm={upper,middle,end,a:p.distanceTo(q),b:q.distanceTo(r)};}
    this.animator = { update: (dt, snapshot) => this.update(dt, snapshot), getState: () => ({ ...this.animation }) };
  }
  _layer(id, lower) {
    const layer = { id, actions: new Map(), name: '', previous: '', transition: .12, elapsed: 0, previousTime: 0, time: 0 };
    for (const [name, clip] of this.clips) {
      const tracks = lower === null ? clip.tracks : clip.tracks.filter(t => isLower(this.THREE, t) === lower);
      if (!tracks.length) continue;
      const action = this.mixer.clipAction(new this.THREE.AnimationClip(`${id}_${name}`, clip.duration, tracks));
      action.setLoop(ONCE.test(name) ? this.THREE.LoopOnce : this.THREE.LoopRepeat, ONCE.test(name) ? 1 : Infinity);
      action.clampWhenFinished = true; action.paused = true; action.play(); action.setEffectiveWeight(0); layer.actions.set(name, action);
    }
    return layer;
  }
  _initLegs() {
    if (!this.split) return;
    this.root.updateMatrixWorld(true);
    for (const side of ['L', 'R']) {
      const upper = bone(this.visual, `thigh.${side}`), middle = bone(this.visual, `shin.${side}`), end = bone(this.visual, `foot.${side}`);
      if (!upper || !middle || !end) continue;
      const h = upper.getWorldPosition(new this.THREE.Vector3()), k = middle.getWorldPosition(new this.THREE.Vector3()), f = end.getWorldPosition(new this.THREE.Vector3());
      this.legs.push({ side, upper, middle, end, a: h.distanceTo(k), b: k.distanceTo(f), clearance: f.y - this.root.position.y, anchor: f.clone(), orientation: end.getWorldQuaternion(new this.THREE.Quaternion()), contact: false, weight: 0 });
    }
  }
  _initWeaponTip() {
    this.weaponVertex = null; this.hasWeapon = !!this.bladeTip;
    if (this.bladeTip) return;
    const weapon = bone(this.visual, 'weapon'); if (!weapon) return;
    const origin = weapon.getWorldPosition(new this.THREE.Vector3()); let best = .01;
    this.visual.traverse(mesh => {
      if (!mesh.isSkinnedMesh) return;
      const index = mesh.skeleton.bones.indexOf(weapon), joints = mesh.geometry.attributes.skinIndex, weights = mesh.geometry.attributes.skinWeight;
      if (index < 0 || !joints || !weights) return;
      mesh.skeleton.update();
      for (let i = 0; i < joints.count; i++) {
        let influence = 0; for (let k = 0; k < 4; k++) if (joints.getComponent(i, k) === index) influence += weights.getComponent(i, k);
        if (influence < .85) continue;
        const point = mesh.getVertexPosition(i, new this.THREE.Vector3()).applyMatrix4(mesh.matrixWorld), distance = point.distanceToSquared(origin);
        if (distance > best) { best = distance; this.weaponVertex = { mesh, index: i }; }
      }
    });
    this.hasWeapon = !!this.weaponVertex;
  }
  setPosition(x, y, z) {
    if (x && typeof x === 'object') { z = x.z; y = x.y; x = x.x; }
    const next = new this.THREE.Vector3(finite(x), finite(y), finite(z));
    if (this.root.position.distanceToSquared(next) > 2.25) for (const leg of this.legs) { leg.contact = false; leg.weight = 0; }
    this.root.position.copy(next); return this;
  }
  _play(layer, name, time, dt, restart) {
    if (!layer.actions.has(name)) name = layer.actions.has('idle') ? 'idle' : layer.actions.keys().next().value;
    if (layer.name !== name || restart) { layer.previous = layer.name !== name ? layer.name : ''; layer.previousTime = layer.time; layer.name = name; layer.elapsed = 0; }
    layer.elapsed += dt; layer.time = Math.max(0, finite(time));
    const blend=clamp(layer.elapsed/layer.transition,0,1),weight=blend*blend*(3-2*blend);
    for (const [id, action] of layer.actions) {
      const clip = action.getClip(), selected = id === layer.name, previous = id === layer.previous && layer.previous !== layer.name;
      action.enabled = selected || previous;
      action.setEffectiveWeight(selected ? layer.previous ? weight : 1 : previous ? 1 - weight : 0);
      action.time = selected ? ONCE.test(name) ? Math.min(layer.time, clip.duration - .000001) : layer.time % clip.duration : previous ? (GAITS.includes(id)||id==='move') ? ((this.phase+finite(this.motion?.gaits?.[id]?.phaseOrigin))%1)*clip.duration : Math.min(layer.previousTime,clip.duration-.000001) : 0;
    }
  }
  _gait(speed, velocity, heading) {
    if (!this.hero) return speed > .08 ? 'move' : 'idle';
    const last=this.lastGait||'guard';
    if (speed < (this.lastMoving?.08:.14)) return this.lastGait=this.clips.has('guard')?'guard':'idle';
    const forward=(-Math.sin(heading)*velocity.x-Math.cos(heading)*velocity.z)/speed;
    const right=(Math.cos(heading)*velocity.x-Math.sin(heading)*velocity.z)/speed;
    if (forward < (last==='walk_back'?-.35:-.55)&&this.clips.has('walk_back')) return this.lastGait='walk_back';
    if(Math.abs(right)>(last.startsWith('strafe_')?.64:.78))return this.lastGait=right>0?'strafe_right':'strafe_left';
    return this.lastGait=speed>(last==='run'?1.6:1.95)?'run':'walk';
  }

  react(kind,options){return this.performance.react(kind,options);}
  _act(dt,snapshot,heading,velocity){
    const p=this.performance.sample(dt,{heading,velocity,state:snapshot.state,actionTime:snapshot.actionTime});
    const add=(b,x=0,y=0,z=0)=>{if(!b)return;this.actedEuler.set(x,y,z);this.actedQuaternion.setFromEuler(this.actedEuler);b.quaternion.multiply(this.actedQuaternion);};
    add(this.acted.chest,p.leanX+p.hit+p.collapse*.32,p.twist,p.leanZ-p.turn);
    add(this.acted.spine,p.collapse*.28,p.twist*.35,p.leanZ*.3);
    add(this.acted.head,-p.hit*.35+p.collapse*.22,-p.twist*.25,p.turn*.4);
    add(this.acted.arm,p.brace,0,p.brace*.35);
    if(this.hero)add(this.acted.pelvis,p.collapse*.2,0,p.collapse*.32);
    this.animation.reaction=p.kind;this.root.updateMatrixWorld(true);
  }

  update(dt, snapshot = {}) {
    if (this.disposed) return false;
    if (dt && typeof dt === 'object') { snapshot = dt; dt = snapshot.dt; }
    dt = safeDt(dt); this.clock += dt;
    if (snapshot.position) this.setPosition(snapshot.position);
    const heading = finite(snapshot.heading, this.root.rotation.y), velocity = snapshot.actualVelocity || { x: 0, y: 0, z: 0 };
    const speed = Math.hypot(finite(velocity.x), finite(velocity.z)); this.root.rotation.y = heading;
    const gait = this._gait(speed, velocity, heading), moving = speed >= .12;
    let state = snapshot.state || (moving ? 'move' : 'idle');
    if (state === 'moving' || state === 'locomotion') state = 'move';
    let upper = gait, lower = gait, fullBody = false, explicitTime = null;
    if (this.hero && state === 'attack') state = 'attack' + clamp(Math.round(finite(snapshot.combo, 1)), 1, 3);
    const serial = snapshot.actionSerial ?? `${state}:${snapshot.actionStartedAt ?? ''}`;
    const restart = this.lastActionSerial !== serial; this.lastActionSerial = serial;
    this.actionClock = restart ? 0 : finite(this.actionClock) + dt;
    const actionTime = Math.max(0, finite(snapshot.actionTime, this.actionClock)), actionDuration = finite(snapshot.actionDuration);
    const onceTime = name => actionDuration > 0 ? actionTime / actionDuration * (this.clips.get(name)?.duration || actionDuration) : actionTime;
    if (this.hero) {
      if(state==='charge'){upper='attack3';lower=moving?gait:upper;fullBody=!moving;explicitTime=.10+Math.min(1,actionTime/.4)*.24;} else if (/^attack[123]$/.test(state)) {
        upper = state; fullBody = snapshot.fullBody === true || !moving; lower = fullBody ? state : gait; explicitTime = onceTime(state);
      } else if (state === 'dodge' || state === 'evade') {
        const direction = ['forward', 'back', 'left', 'right'].includes(snapshot.dodgeDirection) ? snapshot.dodgeDirection : 'forward';
        upper = lower = this.combatMotion?.dodge?.clips?.[direction] || `evade_${direction}`; fullBody = true; explicitTime = onceTime(upper);
      } else if (['power', 'interact', 'hit', 'parry', 'guard', 'death', 'dead'].includes(state)) {
        upper = state === 'power' ? this.combatMotion?.power?.clip || 'power' : state === 'parry' || state === 'guard' ? 'shield' : state === 'death' || state === 'dead' ? 'hit' : state;
        fullBody = !moving || ['hit', 'death', 'dead'].includes(state); lower = fullBody ? upper : gait; explicitTime = onceTime(upper);
        if (state === 'guard') explicitTime = Math.min(this.clips.get(upper)?.duration * .4 || .3, actionTime);
      }
    } else {
      if (state === 'exposed') { upper = lower = this.clips.has('exposed') ? 'exposed' : 'hit'; }
      else if (state === 'released' || state === 'pacified') upper = lower = 'idle';
      else upper = lower = this.clips.has(state) ? state : gait;
      const variant=state+'_'+(snapshot.telegraph?.pattern==='swing'?'swing':'wave');
      if(this.source==='carillonneur'&&this.clips.has(variant))upper=lower=variant;
      fullBody = true; if (!['move', 'idle'].includes(upper)) explicitTime = onceTime(upper);
      if (state==='exposed') explicitTime = this.clock % (this.clips.get(upper)?.duration || 1.4);
      if (this.split && speed > .12 && ['attack', 'charge'].includes(state)) { upper = 'attack'; lower = 'move'; fullBody = false; explicitTime = onceTime('attack'); }
      if(state==='attack'&&Number.isFinite(snapshot.attackHitAt)&&actionDuration>0){
        const clip=this.clips.get(upper),contact=finite(this.family?.attack_contact_at,.21),duration=clip?.duration||.5,hit=snapshot.attackHitAt;
        explicitTime=actionTime<=hit?actionTime/Math.max(.001,hit)*contact:contact+(actionTime-hit)/Math.max(.001,actionDuration-hit)*(duration-contact);
      }
    }
    if(['iria','sorel'].includes(this.role)&&state==='idle'&&!moving){upper=lower='idle';fullBody=true;explicitTime=null;}
    const cycleDistance = this.hero ? finite(this.motion?.gaits?.[gait]?.cycleDistance, gait === 'run' ? 1.5 : 1.2) * this.scale : finite(this.family?.move_cycle_distance, 1.8) * this.scale;
    this.phase = (this.phase + speed * dt / Math.max(.2, cycleDistance)) % 1;
    const supported = name => this.clips.has(name) ? name : this.clips.has('idle') ? 'idle' : this.clips.keys().next().value;
    upper = supported(upper); lower = supported(lower);
    const sampleTime = name => {
      if (explicitTime !== null && (name === upper || fullBody && name === lower)) return explicitTime;
      if (GAITS.includes(name) || name === 'move') return ((this.phase + finite(this.motion?.gaits?.[name]?.phaseOrigin)) % 1) * this.clips.get(name).duration;
      return this.clock;
    };
    for (const pose of this.pose) { pose.bone.position.copy(pose.p); pose.bone.quaternion.copy(pose.q); pose.bone.scale.copy(pose.s); }
    this._play(this.layers[0], upper, sampleTime(upper), dt, restart && explicitTime !== null);
    if (this.split) this._play(this.layers[1], lower, sampleTime(lower), dt, restart && fullBody);
    this.mixer.update(0);
    for (const pose of this.pose) { pose.p.copy(pose.bone.position); pose.q.copy(pose.bone.quaternion); pose.s.copy(pose.bone.scale); }
    this._act(dt,snapshot,heading,velocity);
    this.root.updateMatrixWorld(true);
    this._plantFeet(dt, lower, snapshot, heading, speed, fullBody);
    if(this.reachArm&&snapshot.reachTarget&&snapshot.reachWeight>0){const t=snapshot.reachTarget;solveLimb(this.THREE,this.reachArm,new this.THREE.Vector3(t.x,t.y,t.z),new this.THREE.Vector3(1,-.3,.25),clamp(snapshot.reachWeight,0,1));}
    this.animation.upper = upper; this.animation.lower = lower; this.animation.phase = this.phase;
    this.animation.state = state; this.animation.speed = speed;
    this.visual.rotation.z = 0;
    this.lastMoving = moving; this.lastHeading = heading;
    return true;
  }
  _plantFeet(dt, lower, snapshot, heading, speed, fullBody) {
    if (!this.split) return;
    const canPlant = snapshot.grounded !== false && !['dodge', 'evade', 'leap', 'death', 'dead'].includes(snapshot.state) && (!fullBody || speed < .12);
    const phase = (this.phase + finite(this.motion?.gaits?.[lower]?.phaseOrigin)) % 1, groundAt = typeof snapshot.groundHeightAt === 'function' ? snapshot.groundHeightAt : null;
    for (const leg of this.legs) {
      const intervals = this.hero ? this.motion?.gaits?.[lower]?.contacts?.[leg.side] : [leg.side === 'L' ? [0, .5] : [.5, 1]];
      const contact = canPlant && (speed < .12 || contactAt(intervals, phase));
      const foot = leg.end.getWorldPosition(new this.THREE.Vector3());
      if (contact && !leg.contact) {
        leg.anchor.copy(foot); leg.orientation.copy(leg.end.getWorldQuaternion(new this.THREE.Quaternion()));
        if (speed >= .12) {
          this.animation.footstepSerial++; this.animation.footstepSide = leg.side;
          this.onFootstep?.({ actor: this.id, side: leg.side, position: foot.clone(), speed });
        }
      }
      leg.contact = contact;
      leg.weight += ((contact ? 1 : 0) - leg.weight) * (1 - Math.exp(-dt * 25));
      if (!contact) leg.anchor.copy(foot);
      let ground = this.root.position.y;
      if (groundAt) { const result = groundAt(leg.anchor.x, leg.anchor.z, this.root.position.y + .8); if (Number.isFinite(result)) ground = result; else if (Number.isFinite(result?.height)) ground = result.height; }
      leg.anchor.y = ground + leg.clearance;
      const hip = leg.upper.getWorldPosition(new this.THREE.Vector3());
      if (hip.distanceTo(leg.anchor) > (leg.a + leg.b) * .985) { leg.weight *= .4; leg.anchor.copy(foot); leg.contact = false; }
      if (leg.weight > .025) solveLimb(this.THREE, leg, leg.anchor, new this.THREE.Vector3(-Math.sin(heading), 0, -Math.cos(heading)), leg.weight, leg.orientation);
    }
    this.root.updateMatrixWorld(true);
  }
  getWeaponPoints() {
    this.root.updateMatrixWorld(true); const T = this.THREE;
    let tip;
    if (this.weaponVertex) { const { mesh, index } = this.weaponVertex; mesh.skeleton.update(); tip = mesh.getVertexPosition(index, new T.Vector3()).applyMatrix4(mesh.matrixWorld); }
    else tip = (this.bladeTip || this.bladeBase || this.visual).getWorldPosition(new T.Vector3());
    return { base: (this.bladeBase || this.visual).getWorldPosition(new T.Vector3()), tip };
  }
  getHeadPosition() { this.root.updateMatrixWorld(true); return this.head.getWorldPosition(new this.THREE.Vector3()); }
  dispose() {
    if (this.disposed) return;
    this.disposed = true; this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.visual); this.root.removeFromParent();
    const skeletons = new Set(); this.visual.traverse(o => { if (o.skeleton) skeletons.add(o.skeleton); });
    for (const skeleton of skeletons) skeleton.dispose();
    for (const material of this.ownedMaterials) material.dispose();
    this.onDispose(this);
  }
}

/**
 * Await only the roles needed to enter the scene. Other sources remain lazy.
 * `fetch` may be injected by a CPU fixture; real browser loading is same-origin.
 */
export async function loadActors(THREE, loader, baseURL = '../assets/', options = {}) {
  if (!THREE?.AnimationMixer || !loader) throw new TypeError('Three and a glTF loader are required');
  const parseLoader = typeof loader === 'function' ? new loader() : loader;
  if (typeof parseLoader.parse !== 'function') throw new TypeError('Invalid glTF loader');
  const loaded = new Map(), pending = new Map(), instances = new Set(); let disposed = false, created = 0, disposedInstances = 0;
  const roleSource = role => { if (!Object.hasOwn(ROLES, role)) throw new TypeError(`Unknown passage role: ${String(role)}`); return ROLES[role].source; };
  const ensure = async role => {
    const source = roleSource(role);
    if (disposed) throw new Error('Actor library disposed');
    if (loaded.has(source)) return loaded.get(source);
    if (pending.has(source)) return pending.get(source);
    const task = (async () => {
      const file = SOURCES[source].file, url = (SOURCES[source].local ? file : baseURL.replace(/\/?$/, '/') + file) + (options.version ? '?v=' + encodeURIComponent(SOURCES[source].local?'2.0-sequence-4':options.version) : '');
      const response = await (options.fetch || globalThis.fetch)(url); if (!response.ok) throw new Error(`Modèle indisponible : ${source}`);
      const bytes = await response.arrayBuffer();
      const gltf = await new Promise((resolve, reject) => parseLoader.parse(bytes, '', resolve, reject));
      restorePassageAtlasEncoding(THREE, gltf.scene, source);
      if (disposed) { disposeTemplate(gltf); throw new Error('Actor library disposed during load'); }
      loaded.set(source, gltf); options.onProgress?.({ source, ready: loaded.size }); return gltf;
    })();
    pending.set(source, task);
    try { return await task; } finally { pending.delete(source); }
  };
  const library = {
    ensure,
    has(role) { return loaded.has(roleSource(role)); },
    spawn(role, config = {}) {
      const source = roleSource(role); if (disposed) throw new Error('Actor library disposed');
      if (!loaded.has(source)) throw new Error(`Call await library.ensure('${role}') before spawning`);
      const actor = new PassageActor(THREE, loaded.get(source), role, config, instance => { instances.delete(instance); disposedInstances++; });
      instances.add(actor); created++; return actor;
    },
    get stats() { return { loadedSources: [...loaded.keys()], instances: instances.size, created, disposedInstances, pending: pending.size, disposed }; },
    dispose() {
      if (disposed) return; disposed = true;
      for (const actor of [...instances]) actor.dispose();
      for (const template of loaded.values()) disposeTemplate(template);
      loaded.clear();
    },
  };
  try { await Promise.all((options.initial || ['lame', 'iria', 'sentinel']).map(ensure)); }
  catch (error) { library.dispose(); throw error; }
  return library;
}
