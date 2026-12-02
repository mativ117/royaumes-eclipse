/** Passage des noms — original sampled offline score, local files only.
 * Runtime owns audio resources only; combat/quests remain the simulation's job.
 */
const MAX_VOICES = 16;
const STEM_LEVEL = Object.freeze({ exploration: .32, tension: .19, percussion: .25 });
const EVENTS = Object.freeze({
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
  let lastResolution = null, sequence = 0;
  const buffers = new Map(), stems = new Map(), voices = new Set(), targets = new Map(), lastPlay = new Map(), variants = new Map();
  const stats = { loaded: 0, failed: [], played: 0, dropped: 0, peakVoices: 0, activeVoices: 0, disposed: false, state: 'locked', formats: {} };

  function updateMix() {
    if (!context || disposed) return;
    const now = context.currentTime;
    const gains = {
      exploration: STEM_LEVEL.exploration * (state.combat ? .72 : 1),
      tension: STEM_LEVEL.tension * clamp(Math.max(state.combat ? .65 : 0, Number(state.tension) || 0), 0, 1),
      percussion: STEM_LEVEL.percussion * (state.combat ? .9 : .08),
    };
    if (state.resolution === 'released' || state.resolution === 'victory') { gains.tension = 0; gains.percussion = 0; gains.exploration *= .75; }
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
    try { voice.source.stop(); } catch { /* A natural ending may have won the race. */ }
    for (const node of voice.nodes) try { node.disconnect(); } catch { /* Own nodes only. */ }
    stats.activeVoices = voices.size;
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
      const resumed = context.resume();
      unlocking = (async () => {
        await resumed;
        const jobs = Object.entries(entries); let next = 0;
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
    let key = ({ footstep: 'step', impact: 'hit', guard: 'block', evade: 'dodge', 'serment-released': 'release', 'serment-broken': 'broken' })[event] || event;
    if (key === 'step' && options.material === 'wood') key = 'step-wood';
    if ((key === 'hit' || key === 'contact') && options.material === 'stone') key = 'stone-hit';
    const choices = EVENTS[key]; if (!choices) return false;
    const now = context.currentTime, interval = key.startsWith('step') ? .075 : key === 'warning' ? .22 : .018;
    const actorKey = typeof options.actorId === 'string' ? options.actorId : '';
    const stamp = key + ':' + actorKey;
    if (now - (lastPlay.get(stamp) ?? -Infinity) < interval) return false;
    const index = variants.get(key) || 0, id = choices[index % choices.length], buffer = buffers.get(id);
    if (!buffer) return false;
    const priority = ['warning', 'hurt', 'release', 'broken', 'victory'].includes(key) ? 3 : key.startsWith('step') ? 0 : key === 'interact' ? 2 : 1;
    if (voices.size >= MAX_VOICES) {
      const replace = [...voices].sort((a, b) => a.priority - b.priority || a.serial - b.serial)[0];
      if (replace.priority > priority) { stats.dropped++; return false; }
      dropVoice(replace); stats.dropped++;
    }
    lastPlay.set(stamp, now); variants.set(key, index + 1);
    const source = context.createBufferSource(), gain = context.createGain(), nodes = [source, gain];
    source.buffer = buffer; source.playbackRate.value = key.startsWith('step') || key === 'miss' ? .98 + (index % 3) * .02 : 1;
    gain.gain.value = clamp(finite(options.intensity) ? options.intensity : 1, .05, 1.5) * (key.startsWith('step') ? .6 : key === 'warning' ? .8 : .9);
    source.connect(gain);
    const position = vector(options.position);
    if (position) {
      const panner = context.createPanner(); panner.panningModel = 'equalpower'; panner.distanceModel = 'inverse'; panner.refDistance = 2.6; panner.maxDistance = 45; panner.rolloffFactor = 1.25;
      if (panner.positionX) { panner.positionX.value = position[0]; panner.positionY.value = position[1]; panner.positionZ.value = position[2]; } else panner.setPosition(...position);
      gain.connect(panner); panner.connect(sfx); nodes.push(panner);
    } else gain.connect(sfx);
    const voice = { source, nodes, priority, serial: sequence++ }; voices.add(voice);
    source.onended = () => dropVoice(voice); source.start(now);
    stats.played++; stats.activeVoices = voices.size; stats.peakVoices = Math.max(stats.peakVoices, voices.size);
    if (priority >= 3) { duck.gain.cancelScheduledValues(now); duck.gain.setTargetAtTime(.46, now, .018); duck.gain.setTargetAtTime(1, now + .38, .22); }
    return true;
  }
  function setState(next = {}) {
    if (disposed) return;
    const previousPaused = state.paused;
    state = { ...state, ...next, combat: next.combat === undefined ? state.combat : !!next.combat, paused: next.paused === undefined ? state.paused : !!next.paused };
    if (context) {
      const position = vector(next.listenerPosition), forward = vector(next.listenerForward), listener = context.listener;
      if (position) {
        if (listener.positionX) { listener.positionX.value = position[0]; listener.positionY.value = position[1]; listener.positionZ.value = position[2]; } else listener.setPosition(...position);
      }
      if (forward) {
        const length = Math.hypot(...forward) || 1, f = forward.map(v => v / length);
        if (listener.forwardX) { listener.forwardX.value = f[0]; listener.forwardY.value = f[1]; listener.forwardZ.value = f[2]; listener.upX.value = 0; listener.upY.value = 1; listener.upZ.value = 0; } else listener.setOrientation(...f, 0, 1, 0);
      }
      updateMix();
      if (state.paused && !previousPaused) { for (const voice of [...voices]) dropVoice(voice); context.suspend().catch(() => {}); }
      else if (!state.paused && previousPaused && unlocking) context.resume().catch(() => {});
    }
    const resolution = state.resolution;
    if (!resolution) lastResolution = null;
    if (resolution && resolution !== lastResolution) { lastResolution = resolution; play(resolution === 'released' ? 'release' : resolution === 'broken' ? 'broken' : resolution === 'victory' ? 'victory' : 'interact'); }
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
