/** CPU resource/lifecycle test; no renderer or claim about the heard mix. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createPassageAudio } from '../web/audio.mjs';
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../assets/audio');
const manifest=JSON.parse(await fs.readFile(path.join(base,'manifest.json'),'utf8'));
let requests=[], contexts=[], live=new Set(), starts=[];const decodedFiles=new WeakMap();
class Param {constructor(value=0){this._value=value;this.events=[];this.writes=0;}get value(){return this._value;}set value(v){this._value=v;this.writes++;}cancelScheduledValues(t){this.events.push(['cancel',t]);}setTargetAtTime(v,t,r){this.value=v;this.events.push(['target',v,t,r]);}}
class Node {constructor(){this.links=[];this.disconnected=0;}connect(n){this.links.push(n);return n;}disconnect(){this.disconnected++;this.links=[];}}
class Gain extends Node {constructor(){super();this.gain=new Param();}}
class Biquad extends Node {constructor(){super();this.type='lowpass';this.frequency=new Param();this.Q=new Param();}}
class Source extends Node {constructor(){super();this.playbackRate=new Param(1);this.stopped=false;this.loop=false;}start(at,offset=0){this.started=[at,offset];starts.push(this);live.add(this);}stop(){if(this.stopped)return;this.stopped=true;live.delete(this);this.onended?.();}}
class Context {constructor(){this.currentTime=0;this.state='suspended';this.destination=new Node();this.decoded=0;this.gains=[];this.filters=[];this.listener=Object.fromEntries(['positionX','positionY','positionZ','forwardX','forwardY','forwardZ','upX','upY','upZ'].map(k=>[k,new Param()]));contexts.push(this);}createGain(){const g=new Gain();this.gains.push(g);return g;}createBufferSource(){return new Source();}createBiquadFilter(){const f=new Biquad();this.filters.push(f);return f;}createPanner(){const n=new Node();for(const k of ['positionX','positionY','positionZ'])n[k]=new Param();return n;}createDynamicsCompressor(){const n=new Node();for(const k of ['threshold','knee','ratio','attack','release'])n[k]=new Param();return n;}async resume(){this.state='running';}async suspend(){this.state='suspended';}async close(){this.state='closed';}async decodeAudioData(bytes){assert(bytes.byteLength>100);this.decoded++;return{duration:48,testFile:decodedFiles.get(bytes)};}}
const nativeFetch=globalThis.fetch;
globalThis.fetch=async input=>{const url=new URL(input);requests.push(url);assert.equal(url.origin,'http://localhost');const name=path.basename(url.pathname),bytes=await fs.readFile(path.join(base,name));return{ok:true,json:async()=>JSON.parse(bytes.toString()),arrayBuffer:async()=>{const result=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);decodedFiles.set(result,name);return result;}};};
try {
 const audio=await createPassageAudio({baseURL:'http://localhost/assets/audio/',contextFactory:()=>new Context()});
 assert.equal(contexts.length,0,'Autoplay: context must be created by unlock only');assert.equal(requests.length,1);
 audio.setState({paused:false,listenerPosition:[1,2,3],listenerForward:[-1,0,0]});
 assert.equal(await audio.unlock(),true);assert(audio.ready);const context=contexts[0];
 assert.equal(audio.stats.loaded,Object.keys(manifest.stems).length+Object.keys(manifest.effects).length);assert.equal(audio.stats.failed.length,0);
 const music=starts.filter(s=>s.loop);assert.equal(music.length,3);assert(music.every(s=>s.started[0]===music[0].started[0]&&s.loopEnd===48));
 assert.equal(audio.play('unrecognized'),false);assert.equal(audio.play('constructor'),false);assert.equal(audio.play('hit',{damage:0}),false);assert.equal(audio.play('contact',{damage:-1}),false);assert.equal(audio.play('attack',{intensity:0}),false);
 for(let i=0;i<20;i++){context.currentTime+=.1;assert.equal(audio.play('step',{position:[i,0,0],actorId:'player'}),true);}
 assert.equal(audio.stats.peakVoices,16);assert.equal(audio.stats.activeVoices,16);assert(audio.stats.dropped>=4);
 context.currentTime+=.1;assert(audio.play('warning'));assert.equal(audio.stats.activeVoices,16);assert(context.gains.some(g=>g.gain.events.some(e=>e[0]==='target'&&e[1]===.46)),'A warning ducks music without lowering the warning bus');
 audio.setState({combat:true,tension:.8,listenerPosition:{x:4,y:3,z:-2},listenerForward:[0,0,-1]});assert.equal(context.listener.positionX.value,4);assert.equal(context.listener.forwardZ.value,-1);
 const before=audio.stats.played;context.currentTime+=.3;audio.setState({resolution:'released'});assert.equal(audio.stats.played,before+1);audio.setState({resolution:'released'});assert.equal(audio.stats.played,before+1);
 const tensionGain=music.find(s=>s.buffer.testFile.startsWith('tension.')).links[0].gain,percussionGain=music.find(s=>s.buffer.testFile.startsWith('percussion.')).links[0].gain;
 audio.setState({combat:false});assert.equal(tensionGain.value,0);assert.equal(percussionGain.value,0);
 audio.setState({combat:true});assert(tensionGain.value>0&&percussionGain.value>0,'A new encounter restores the score after the first release');
 audio.setState({paused:true});assert.equal(context.state,'suspended');assert.equal(audio.stats.activeVoices,0);assert.equal(live.size,3,'Only loops are retained while paused');assert.equal(audio.play('hit'),false);
 audio.setState({paused:false});assert.equal(context.state,'running');audio.setMuted(true);assert.equal(audio.play('block'),false);audio.setMuted(false);
 context.currentTime+=1;assert(audio.play('guard'));context.currentTime+=1;assert(audio.play('power'));assert(audio.stats.peakVoices<=16);

 // Compare emitted audio nodes rather than duplicating the profile constants.
 // Each action still creates exactly one sampled voice; a miss never becomes a contact.
 function audition(event,options={}){
  context.currentTime+=.5;const previous=starts.length;assert.equal(audio.play(event,options),true,event);assert.equal(starts.length,previous+1,'One event must not invent a layered second impact');
  const source=starts.at(-1),filter=source.links[0] instanceof Biquad?source.links[0]:null,gain=filter?filter.links[0]:source.links[0];
  return{file:source.buffer.testFile,rate:source.playbackRate.value,gain:gain.gain.value,filter:filter&&{type:filter.type,frequency:filter.frequency.value}};
 }
 const light=audition('attack',{kind:'melee'}),heavy=audition('attack',{kind:'heavy'}),miss=audition('miss',{kind:'heavy'});
 assert(light.file.startsWith('miss-')&&heavy.file.startsWith('miss-')&&miss.file.startsWith('miss-'),'Air/cloth action does not fake a metal impact');
 assert(heavy.rate<light.rate&&heavy.gain>light.gain&&heavy.filter.frequency<light.filter.frequency,'A heavy gesture has a lower, broader and longer signature');
 assert(miss.gain<heavy.gain&&miss.filter.type!==heavy.filter.type,'An empty swing has its own restrained air signature');
 const block=audition('block'),parry=audition('parry');
 assert.equal(block.filter.type,'lowpass');assert.equal(parry.filter.type,'highpass');assert(parry.rate>block.rate&&parry.gain>block.gain,'A deflection rings clearly rather than repeating the muffled guard');
 const metal=audition('hit',{material:'metal',kind:'melee'}),stone=audition('contact',{material:'stone',kind:'heavy'});
 assert(metal.file.startsWith('metal-hit-')&&stone.file.startsWith('stone-hit-'));assert(stone.rate<metal.rate&&stone.filter.frequency<metal.filter.frequency);
 const modest=audition('hit',{damage:20}),strong=audition('hit',{damage:80}),legacyDamage=audition('hit',{intensity:20});
 assert(strong.gain>modest.gain&&strong.gain<=1.45,'Actual damage gives bounded weight rather than universal full volume');assert(Math.abs(legacyDamage.gain-modest.gain)<1e-8,'First adapter intensity=HP remains compatible');
 const sentinel=audition('warning',{sourceRole:'sentinel'}),oracle=audition('warning',{sourceRole:'oracle'}),porter=audition('warning',{sourceRole:'porter'});
 assert(oracle.rate>sentinel.rate&&sentinel.rate>porter.rate,'Offscreen role cues have recognizable registers');assert.equal(new Set([sentinel.file,oracle.file,porter.file]).size,1,'Role shaping reuses the actual warning sample');
 assert(audio.stats.peakFilters<=16&&audio.stats.peakVoices<=16);
 // Stationary presentation frames must not spam AudioParam writes or mix automation.
 audio.setState({combat:true,tension:.8,listenerPosition:[4,3,-2],listenerForward:[0,0,-1]});
 const writes=Object.values(context.listener).reduce((n,p)=>n+p.writes,0),mixes=audio.stats.mixUpdates,listenerUpdates=audio.stats.listenerUpdates;
 const gainEvents=()=>context.gains.reduce((n,g)=>n+g.gain.events.length,0);const automations=gainEvents();
 for(let i=0;i<600;i++)audio.setState({combat:true,tension:.8,listenerPosition:[4,3,-2],listenerForward:[0,0,-2]});
 assert.equal(Object.values(context.listener).reduce((n,p)=>n+p.writes,0),writes);assert.equal(audio.stats.mixUpdates,mixes);assert.equal(gainEvents(),automations);assert.equal(audio.stats.listenerUpdates,listenerUpdates);
 const mutable={x:4,y:3,z:-2};audio.setState({listenerPosition:mutable});mutable.x=4.2;audio.setState({listenerPosition:mutable});assert.equal(context.listener.positionX.value,4.2,'A mutable camera vector still updates when its actual components move');
 // A parry cannot undo the stronger duck already protecting a threat cue.
 audio.setState({paused:true});assert.equal(audio.stats.activeFilters,0);audio.setState({paused:false});context.currentTime+=1;
 assert(audio.play('warning'));const duckNode=context.gains.find(g=>g.gain.events.some(e=>e[0]==='target'&&e[1]===.46));context.currentTime+=.05;assert(audio.play('parry'));
 assert.equal(duckNode.gain.events.filter(e=>e[0]==='target'&&e[1]<1).at(-1)[1],.46);
 audio.setState({paused:true});audio.setState({paused:false});
 for(let i=0;i<16;i++){context.currentTime+=.3;assert(audio.play('warning',{actorId:'threat-'+i}));}
 assert.equal(audio.play('step',{actorId:'player'}),false,'A footstep does not evict an active threat cue');assert.equal(audio.stats.activeVoices,16);assert.equal(audio.stats.activeFilters,16);
 assert.equal(audio.play('warning',{actorId:'new-threat'}),true);assert.equal(audio.stats.activeVoices,16);
 await audio.dispose();await audio.dispose();assert.equal(live.size,0);assert.equal(context.state,'closed');assert.equal(audio.stats.activeFilters,0);assert(context.filters.every(f=>f.disconnected===1),'All per-voice filters are released once');assert.equal(audio.play('hit'),false);assert.equal(await audio.unlock(),false);
 assert(requests.every(u=>u.pathname.startsWith('/assets/audio/')));
 class Mp3OnlyContext extends Context {async decodeAudioData(bytes){const data=new Uint8Array(bytes);if(String.fromCharCode(...data.slice(0,4))==='OggS')throw Error('Codec not available');return super.decodeAudioData(bytes);}}
 const fallback=await createPassageAudio({baseURL:'http://localhost/assets/audio/',contextFactory:()=>new Mp3OnlyContext()});fallback.setState({paused:false});assert(await fallback.unlock());assert.equal(fallback.stats.failed.length,0);assert(Object.keys(manifest.stems).every(id=>fallback.stats.formats[id]==='audio/mpeg'),'Each music stem must decode through its local MP3 fallback');await fallback.dispose();assert.equal(live.size,0);
 // One held effect must not hold back the synchronized score or other cues.
 const fixtureFetch=globalThis.fetch;let releaseEffect;
 const heldEffect=new Promise(resolve=>releaseEffect=resolve);
 globalThis.fetch=async input=>{if(new URL(input).pathname.endsWith('/mechanism-1.mp3'))await heldEffect;return fixtureFetch(input);};
 const streamed=await createPassageAudio({baseURL:'http://localhost/assets/audio/',contextFactory:()=>new Context()});
 const beforeStream=starts.length,finishedLoading=streamed.unlock();streamed.setState({paused:false});
 for(let i=0;i<200&&!Object.keys(manifest.stems).every(id=>streamed.stats.formats[id]);i++)await new Promise(resolve=>setTimeout(resolve,5));
 assert.equal(starts.slice(beforeStream).filter(s=>s.loop).length,3,'Score starts before an unrelated effect finishes loading');
 assert.equal(streamed.ready,false);assert.equal(streamed.play('warning'),true,'Threat cues already loaded remain usable');
 releaseEffect();assert(await finishedLoading);assert(streamed.ready);await streamed.dispose();assert.equal(live.size,0);globalThis.fetch=fixtureFetch;
 const unavailable=await createPassageAudio({baseURL:'http://localhost/assets/audio/'});assert.equal(await unavailable.unlock(),false);assert.equal(unavailable.stats.state,'unsupported');await unavailable.dispose();
 console.log('PASS audio CPU: actual one-voice heavy/light/miss/contact/material/guard/parry/role profiles, bounded damage gain, synchronized loops, blocked-effect streaming and codec fallback, 16-voice/filter cap with priorities, no repeated listener/mix writes across600 static frames, warning duck retained under parry, pause/mute/resume and complete idempotent disposal. No audio-device/listening/GPU claim.');
} finally {globalThis.fetch=nativeFetch;}
