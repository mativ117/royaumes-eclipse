/** Passage des noms — original sampled offline score, local files only.
 * Runtime owns audio resources only; combat/quests remain the simulation's job.
 */
const MAX_VOICES = 16;
const RESOLUTIONS = new Set([null, 'released', 'broken', 'victory']);
const STEM_LEVEL = Object.freeze({ exploration: .32, tension: .19, percussion: .25 });
const EVENTS = Object.freeze({
  'name-call':['name-call-1'],'door-refuse':['door-refuse-1'],mechanism:['mechanism-1'],'carillon-call':['carillon-call-1'],
  step: ['step-stone-1', 'step-stone-2'],
  'step-wood': ['step-wood-1', 'step-wood-2'],
  attack: ['miss-1', 'miss-2'], miss: ['miss-1', 'miss-2'],
  hit: ['metal-hit-1', 'metal-hit-2'], contact: ['metal-hit-1', 'metal-hit-2'],
  'stone-hit': ['stone-hit-1', 'stone-hit-2'],
  block: ['block-1', 'block-2'], parry: ['block-2', 'block-1'],
  dodge: ['dodge-1', 'dodge-2'], hurt: ['hurt-1'], power: ['power-1'], warning: ['warning-1'],
  release: ['release-1'], broken: ['broken-1'], interact: ['interact-1'], victory: ['victory-1'],
});
const finite = n => typeof n === 'number' && Number.isFinite(n);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
function vector(value) {
  const data = Array.isArray(value) ? value : value && [value.x, value.y, value.z];
  return data?.length >= 3 && data.slice(0, 3).every(finite) ? data.slice(0, 3) : null;
}
// One confirmed event -> one sampled voice. Profiles never schedule a second
// impact: an attack/miss remains a cloth/air gesture, contact owns the impact.
function soundProfile(key, options, variation) {
  const heavy = options.kind === 'heavy';
  const projectile = options.kind === 'projectile' || options.kind === 'shot';
  let rate = 1, gain = key.startsWith('step') ? .6 : key === 'warning' ? .8 : .9, filter = null;
  if (key === 'attack') {
    rate = heavy ? .74 : 1.08; gain = heavy ? 1.02 : .76;
    filter = { type: 'lowpass', frequency: heavy ? 4100 : 7600, q: .55 };
  } else if (key === 'miss') {
    rate = heavy ? .85 : 1.2; gain = heavy ? .68 : .48;
    filter = { type: 'bandpass', frequency: heavy ? 1400 : 2700, q: .48 };
  } else if (key === 'hit' || key === 'stone-hit') {
    rate = heavy ? .81 : projectile ? 1.15 : 1.02; gain = heavy ? 1.04 : projectile ? .78 : .84;
    filter = { type: 'lowpass', frequency: heavy ? 3900 : projectile ? 8500 : 6500, q: .65 };
    if (options.material === 'wood') { rate *= .87; filter.frequency = 1750; }
    else if (options.material === 'stone') { rate *= .92; filter.frequency = heavy ? 3100 : 4900; }
  } else if (key === 'block') {
    rate = .8; gain = .7; filter = { type: 'lowpass', frequency: 1850, q: .6 };
  } else if (key === 'parry') {
    rate = 1.24; gain = 1.02; filter = { type: 'highpass', frequency: 620, q: .68 };
  } else if (key === 'power') {
    rate = .87; gain = .86; filter = { type: 'lowpass', frequency: 5100, q: .6 };
  } else if (key === 'warning') {
    const roles = { sentinel: .92, oracle: 1.28, porter: .68, carillonneur: .78, boss: .78 };
    rate = Object.hasOwn(roles, options.sourceRole) ? roles[options.sourceRole] : 1;
    filter = { type: 'lowpass', frequency: options.sourceRole === 'oracle' ? 7700 : options.sourceRole === 'porter' ? 2800 : 5600, q: .7 };
  } else if (key === 'hurt') {
    rate = options.sourceRole === 'porter' ? .86 : projectile ? 1.08 : 1;
    filter = { type: 'lowpass', frequency: projectile ? 5900 : 3900, q: .6 };
  }
  if (key.startsWith('step') || key === 'attack' || key === 'miss' || key === 'hit' || key === 'stone-hit') rate *= .985 + (variation % 3) * .015;
  // New callers should supply damage separately; tolerate the first adapter's
  // intensity=HP convention without turning every hit into maximum volume.
  const damage = finite(options.damage) ? options.damage : finite(options.intensity) && options.intensity > 1.5 ? options.intensity : null;
  const strength = damage !== null ? clamp(Math.sqrt(Math.max(0, damage) / 40), .45, 1.35) : clamp(finite(options.intensity) ? options.intensity : 1, .05, 1.5);
  return { rate: clamp(rate, .6, 1.5), gain: Math.min(1.45, gain * strength), filter };
}
function changedVector(value, previous, normalize = false) {
  if (!value || typeof value !== 'object') return null;
  let x = Array.isArray(value) ? value[0] : value.x, y = Array.isArray(value) ? value[1] : value.y, z = Array.isArray(value) ? value[2] : value.z;
  if (!finite(x) || !finite(y) || !finite(z)) return null;
  if (normalize) { const n = Math.hypot(x, y, z); if (n < 1e-8) return null; x /= n; y /= n; z /= n; }
  const epsilon = normalize ? 1e-5 : 1e-3;
  if (previous && Math.abs(x - previous[0]) < epsilon && Math.abs(y - previous[1]) < epsilon && Math.abs(z - previous[2]) < epsilon) return null;
  return [x, y, z];
}
function validFile(file) { return typeof file === 'string' && /^[a-z0-9][a-z0-9.-]+\.(ogg|mp3)$/i.test(file); }
function setParam(parameter, value, now, ramp = .025) {
  parameter.cancelScheduledValues(now); parameter.setTargetAtTime(value, now, ramp);
}
function safeProgress(callback, value) { try { callback?.(value); } catch { /* Loading UI is not audio authority. */ } }

export async function createPassageAudio({ baseURL = './assets/audio/', onProgress, contextFactory } = {}) {
  const locationBase = globalThis.location?.href || 'http://localhost/';
  const base = new URL(baseURL, locationBase);
  const manifestResponse = await fetch(new URL('manifest.json', base));
  if (!manifestResponse.ok) throw new Error('Partition audio indisponible');
  const manifest = await manifestResponse.json();
  if (manifest.schemaVersion !== 1 || !manifest.stems || !manifest.effects) throw new Error('Partition audio invalide');
  const entries = { ...manifest.stems, ...manifest.effects };
  for (const [id, entry] of Object.entries(entries)) {
    if (!/^[a-z0-9-]+$/.test(id) || !Array.isArray(entry.files) || !entry.files.length || entry.files.some(f => !validFile(f.file))) throw new Error('Fichier audio invalide');
  }
  let context = null, master = null, music = null, sfx = null, compressor = null, duck = null;
  let disposed = false, unlocking = null, volume = .7, muted = false, musicEpoch = 0;
  let state = { combat: false, tension: 0, resolution: null, paused: true };
  let lastResolution = null, sequence = 0, lastListenerPosition = null, lastListenerForward = null, duckUntil = 0, duckDepth = 1;
  const buffers = new Map(), stems = new Map(), voices = new Set(), targets = new Map(), lastPlay = new Map(), variants = new Map();
  const stats = { loaded: 0, failed: [], played: 0, dropped: 0, peakVoices: 0, activeVoices: 0, disposed: false, state: 'locked', formats: {}, listenerUpdates: 0, mixUpdates: 0, activeFilters: 0, peakFilters: 0 };

  function updateMix() {
    if (!context || disposed) return;
    const now = context.currentTime; stats.mixUpdates++;
    const gains = {
      exploration: STEM_LEVEL.exploration * (state.combat ? .72 : 1),
      tension: STEM_LEVEL.tension * clamp(Math.max(state.combat ? .65 : 0, Number(state.tension) || 0), 0, 1),
      percussion: STEM_LEVEL.percussion * (state.combat ? .9 : .08),
    };
    if ((state.resolution === 'released' && !state.combat) || state.resolution === 'victory') { gains.tension = 0; gains.percussion = 0; gains.exploration *= .75; }
    if (state.resolution === 'broken') { gains.tension = STEM_LEVEL.tension * .8; gains.percussion *= .55; }
    for (const [id, item] of stems) {
      const target = gains[id] || 0;
      if (Math.abs((targets.get(id) ?? -1) - target) < .003) continue;
      setParam(item.gain.gain, target, now, state.combat ? .35 : 1.15); targets.set(id, target);
    }
    const level = muted ? 0 : volume;
    if (targets.get('master') !== level) { setParam(master.gain, level, now, .025); targets.set('master', level); }
  }
  function dropVoice(voice) {
    if (!voices.has(voice)) return;
    voices.delete(voice);
    if (voice.filtered) stats.activeFilters--;
    try { voice.source.stop(); } catch { /* A natural ending may have won the race. */ }
    for (const node of voice.nodes) try { node.disconnect(); } catch { /* Own nodes only. */ }
    stats.activeVoices = voices.size;
  }
  function updateListener(next) {
    if (!context) return;
    const listener = context.listener, position = changedVector(next.listenerPosition, lastListenerPosition), forward = changedVector(next.listenerForward, lastListenerForward, true);
    if (position) {
      if (listener.positionX) { listener.positionX.value = position[0]; listener.positionY.value = position[1]; listener.positionZ.value = position[2]; } else listener.setPosition(...position);
      lastListenerPosition = position; stats.listenerUpdates++;
    }
    if (forward) {
      if (listener.forwardX) { listener.forwardX.value = forward[0]; listener.forwardY.value = forward[1]; listener.forwardZ.value = forward[2]; listener.upX.value = 0; listener.upY.value = 1; listener.upZ.value = 0; } else listener.setOrientation(...forward, 0, 1, 0);
      lastListenerForward = forward; stats.listenerUpdates++;
    }
  }
  function duckMusic(depth, seconds) {
    const now = context.currentTime;
    if (now >= duckUntil) duckDepth = 1;
    duckDepth = Math.min(duckDepth, depth); duckUntil = Math.max(duckUntil, now + seconds);
    duck.gain.cancelScheduledValues(now); duck.gain.setTargetAtTime(duckDepth, now, .018); duck.gain.setTargetAtTime(1, duckUntil, .22);
  }
  function startStems() {
    if (disposed || !context || stems.size) return;
    musicEpoch = context.currentTime + .025;
    for (const id of Object.keys(STEM_LEVEL)) {
      const buffer = buffers.get(id); if (!buffer) continue;
      const source = context.createBufferSource(), gain = context.createGain();
      source.buffer = buffer; source.loop = true; source.loopStart = 0; source.loopEnd = Math.min(manifest.loopSeconds || 48, buffer.duration);
      gain.gain.value = 0; source.connect(gain); gain.connect(music); source.start(musicEpoch, 0);
      stems.set(id, { source, gain });
    }
    updateMix();
  }
  async function loadEntry(id, entry) {
    for (const file of entry.files) {
      try {
        const response = await fetch(new URL(file.file, base));
        if (!response.ok) throw new Error('Audio HTTP ' + response.status);
        const bytes = await response.arrayBuffer();
        const buffer = await context.decodeAudioData(bytes);
        if (disposed) return;
        buffers.set(id, buffer); stats.formats[id] = file.mime; stats.loaded++;
        if(Object.keys(STEM_LEVEL).every(key=>buffers.has(key)))startStems();
        safeProgress(onProgress, { loaded: stats.loaded, total: Object.keys(entries).length, label: id }); return;
      } catch (error) { if (disposed) return; /* A MP3 fallback follows the optional Ogg decode. */ }
    }
    stats.failed.push(id); safeProgress(onProgress, { loaded: stats.loaded, total: Object.keys(entries).length, label: id, error: 'decode' });
  }
  async function unlock() {
    if (disposed) return false;
    if (unlocking) { if (context && context.state !== 'running' && context.state !== 'closed' && !state.paused) await context.resume().catch(() => {}); return unlocking; }
    const Constructor = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Constructor && !contextFactory) { stats.state = 'unsupported'; return false; }
    try {
      // Called only by the user's Start/Unmute gesture, never by module import.
      context = contextFactory ? contextFactory() : new Constructor({ latencyHint: 'interactive' });
      master = context.createGain(); compressor = context.createDynamicsCompressor(); music = context.createGain(); sfx = context.createGain(); duck = context.createGain();
      compressor.threshold.value = -12; compressor.knee.value = 9; compressor.ratio.value = 3; compressor.attack.value = .008; compressor.release.value = .18;
      master.gain.value = muted ? 0 : volume; duck.gain.value = 1; music.connect(duck); duck.connect(compressor); sfx.connect(compressor); compressor.connect(master); master.connect(context.destination);
      updateListener(state);
      const resumed = context.resume();
      unlocking = (async () => {
        await resumed;
        const priority=['name-call-1','door-refuse-1','step-stone-1','warning-1','exploration','metal-hit-1','block-1','tension','percussion'];
        const rank=id=>priority.includes(id)?priority.indexOf(id):100;
        const jobs = Object.entries(entries).sort((a,b)=>rank(a[0])-rank(b[0])); let next = 0;
        await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, async () => { while (next < jobs.length && !disposed) { const [id, entry] = jobs[next++]; await loadEntry(id, entry); } }));
        if (disposed) return false;
        if (!buffers.size) { stats.state = 'unavailable'; await context.suspend(); return false; }
        stats.state = stats.failed.length ? 'ready-with-fallbacks' : 'ready'; startStems();
        if (state.paused) await context.suspend(); return true;
      })().catch(() => { if (!disposed) stats.state = 'unavailable'; return false; });
      return unlocking;
    } catch { stats.state = 'unavailable'; return false; }
  }
  function play(event, options = {}) {
    if (disposed || !context || context.state !== 'running' || state.paused || muted || volume <= 0) return false;
    if (typeof event !== 'string' || !options || typeof options !== 'object') return false;
    const aliases = { footstep: 'step', impact: 'hit', contact: 'hit', guard: 'block', evade: 'dodge', 'serment-released': 'release', 'serment-broken': 'broken' };
    let key = Object.hasOwn(aliases, event) ? aliases[event] : event;
    if (key === 'step' && options.material === 'wood') key = 'step-wood';
    if (key === 'hit' && (options.material === 'stone' || options.material === 'wood')) key = 'stone-hit';
    const choices = Object.hasOwn(EVENTS, key) ? EVENTS[key] : null; if (!choices || options.intensity === 0) return false;
    if (['hit', 'stone-hit', 'hurt'].includes(key) && Object.hasOwn(options, 'damage') && (!finite(options.damage) || options.damage <= 0)) return false;
    const now = context.currentTime, interval = key.startsWith('step') ? .075 : key === 'warning' ? .22 : .018;
    const actorKey = typeof options.actorId === 'string' ? options.actorId.slice(0, 80) : typeof options.sourceRole === 'string' ? options.sourceRole.slice(0, 40) : '';
    const stamp = key + ':' + actorKey;
    if (now - (lastPlay.get(stamp) ?? -Infinity) < interval) return false;
    const index = variants.get(key) || 0, id = choices[index % choices.length], buffer = buffers.get(id);
    if (!buffer) return false;
    const priority = ['warning', 'hurt', 'release', 'broken', 'victory'].includes(key) ? 3 : key.startsWith('step') ? 0 : key === 'interact' || key === 'parry' ? 2 : 1;
    if (voices.size >= MAX_VOICES) {
      const replace = [...voices].sort((a, b) => a.priority - b.priority || a.serial - b.serial)[0];
      if (replace.priority > priority) { stats.dropped++; return false; }
      dropVoice(replace); stats.dropped++;
    }
    lastPlay.set(stamp, now); variants.set(key, index + 1);
    const source = context.createBufferSource(), gain = context.createGain(), nodes = [source, gain];
    const profile = soundProfile(key, options, index);
    source.buffer = buffer; source.playbackRate.value = profile.rate; gain.gain.value = profile.gain;
    let filtered = false;
    if (profile.filter && typeof context.createBiquadFilter === 'function') {
      const filter = context.createBiquadFilter(); filter.type = profile.filter.type; filter.frequency.value = profile.filter.frequency; filter.Q.value = profile.filter.q;
      source.connect(filter); filter.connect(gain); nodes.push(filter); filtered = true;
    } else source.connect(gain);
    const position = vector(options.position);
    if (position) {
      const panner = context.createPanner(); panner.panningModel = 'equalpower'; panner.distanceModel = 'inverse'; panner.refDistance = 2.6; panner.maxDistance = 45; panner.rolloffFactor = 1.25;
      if (panner.positionX) { panner.positionX.value = position[0]; panner.positionY.value = position[1]; panner.positionZ.value = position[2]; } else panner.setPosition(...position);
      gain.connect(panner); panner.connect(sfx); nodes.push(panner);
    } else gain.connect(sfx);
    const voice = { source, nodes, priority, filtered, serial: sequence++ }; voices.add(voice);
    if (filtered) { stats.activeFilters++; stats.peakFilters = Math.max(stats.peakFilters, stats.activeFilters); }
    source.onended = () => dropVoice(voice); source.start(now);
    stats.played++; stats.activeVoices = voices.size; stats.peakVoices = Math.max(stats.peakVoices, voices.size);
    if (priority >= 3) duckMusic(.46, .38); else if (key === 'parry') duckMusic(.65, .14);
    return true;
  }
  function setState(next = {}) {
    if (disposed || !next || typeof next !== 'object') return;
    const previousPaused = state.paused;
    const combat = next.combat === undefined ? state.combat : !!next.combat;
    const tension = finite(next.tension) ? clamp(next.tension, 0, 1) : state.tension;
    const paused = next.paused === undefined ? state.paused : !!next.paused;
    const resolution = Object.hasOwn(next, 'resolution') && RESOLUTIONS.has(next.resolution) ? next.resolution : state.resolution;
    const mixChanged = combat !== state.combat || tension !== state.tension || resolution !== state.resolution;
    state.combat = combat; state.tension = tension; state.paused = paused; state.resolution = resolution;
    if (next.listenerPosition !== undefined) state.listenerPosition = next.listenerPosition;
    if (next.listenerForward !== undefined) state.listenerForward = next.listenerForward;
    if (context) {
      updateListener(next);
      if (mixChanged) updateMix();
      if (paused && !previousPaused) { for (const voice of [...voices]) dropVoice(voice); context.suspend().catch(() => {}); }
      else if (!paused && previousPaused && unlocking) context.resume().catch(() => {});
    }
    if (!resolution) lastResolution = null;
    if (resolution && resolution !== lastResolution) { lastResolution = resolution; play(resolution === 'released' ? 'release' : resolution === 'broken' ? 'broken' : 'victory'); }
  }
  function setVolume(value) { if (finite(value)) volume = clamp(value, 0, 1); updateMix(); }
  function setMuted(value) { muted = !!value; updateMix(); }
  async function dispose() {
    if (disposed) return; disposed = true; stats.disposed = true; stats.state = 'disposed';
    for (const voice of [...voices]) dropVoice(voice);
    for (const { source, gain } of stems.values()) { try { source.stop(); } catch {} source.disconnect(); gain.disconnect(); }
    stems.clear(); buffers.clear(); targets.clear(); lastPlay.clear(); variants.clear();
    for (const node of [master, music, sfx, duck, compressor]) try { node?.disconnect(); } catch {}
    if (context && context.state !== 'closed') try { await context.close(); } catch {}
  }
  return { unlock, setState, play, setVolume, setMuted, dispose, stats, get ready() { return stats.state.startsWith('ready'); }, get contextState() { return context?.state || 'locked'; } };
}
