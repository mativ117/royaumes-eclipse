/** CPU resource/lifecycle test; no renderer or claim about the heard mix. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createPassageAudio } from '../web/audio.mjs';
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../assets/audio');
const manifest=JSON.parse(await fs.readFile(path.join(base,'manifest.json'),'utf8'));
let requests=[], contexts=[], live=new Set(), starts=[];
class Param {constructor(value=0){this.value=value;this.events=[];}cancelScheduledValues(t){this.events.push(['cancel',t]);}setTargetAtTime(v,t,r){this.value=v;this.events.push(['target',v,t,r]);}}
class Node {constructor(){this.links=[];this.disconnected=0;}connect(n){this.links.push(n);return n;}disconnect(){this.disconnected++;this.links=[];}}
class Gain extends Node {constructor(){super();this.gain=new Param();}}
class Source extends Node {constructor(){super();this.playbackRate=new Param(1);this.stopped=false;this.loop=false;}start(at,offset=0){this.started=[at,offset];starts.push(this);live.add(this);}stop(){if(this.stopped)return;this.stopped=true;live.delete(this);this.onended?.();}}
class Context {constructor(){this.currentTime=0;this.state='suspended';this.destination=new Node();this.decoded=0;this.gains=[];this.listener=Object.fromEntries(['positionX','positionY','positionZ','forwardX','forwardY','forwardZ','upX','upY','upZ'].map(k=>[k,new Param()]));contexts.push(this);}createGain(){const g=new Gain();this.gains.push(g);return g;}createBufferSource(){return new Source();}createPanner(){const n=new Node();for(const k of ['positionX','positionY','positionZ'])n[k]=new Param();return n;}createDynamicsCompressor(){const n=new Node();for(const k of ['threshold','knee','ratio','attack','release'])n[k]=new Param();return n;}async resume(){this.state='running';}async suspend(){this.state='suspended';}async close(){this.state='closed';}async decodeAudioData(bytes){assert(bytes.byteLength>100);this.decoded++;return{duration:48};}}
const nativeFetch=globalThis.fetch;
globalThis.fetch=async input=>{const url=new URL(input);requests.push(url);assert.equal(url.origin,'http://localhost');const name=path.basename(url.pathname),bytes=await fs.readFile(path.join(base,name));return{ok:true,json:async()=>JSON.parse(bytes.toString()),arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};};
try {
 const audio=await createPassageAudio({baseURL:'http://localhost/assets/audio/',contextFactory:()=>new Context()});
 assert.equal(contexts.length,0,'Autoplay: context must be created by unlock only');assert.equal(requests.length,1);
 audio.setState({paused:false,listenerPosition:[1,2,3],listenerForward:[-1,0,0]});
 assert.equal(await audio.unlock(),true);assert(audio.ready);const context=contexts[0];
 assert.equal(audio.stats.loaded,Object.keys(manifest.stems).length+Object.keys(manifest.effects).length);assert.equal(audio.stats.failed.length,0);
 const music=starts.filter(s=>s.loop);assert.equal(music.length,3);assert(music.every(s=>s.started[0]===music[0].started[0]&&s.loopEnd===48));
 assert.equal(audio.play('unrecognized'),false);
 for(let i=0;i<20;i++){context.currentTime+=.1;assert.equal(audio.play('step',{position:[i,0,0],actorId:'player'}),true);}
 assert.equal(audio.stats.peakVoices,16);assert.equal(audio.stats.activeVoices,16);assert(audio.stats.dropped>=4);
 context.currentTime+=.1;assert(audio.play('warning'));assert.equal(audio.stats.activeVoices,16);assert(context.gains.some(g=>g.gain.events.some(e=>e[0]==='target'&&e[1]===.46)),'A warning ducks music without lowering the warning bus');
 audio.setState({combat:true,tension:.8,listenerPosition:{x:4,y:3,z:-2},listenerForward:[0,0,-1]});assert.equal(context.listener.positionX.value,4);assert.equal(context.listener.forwardZ.value,-1);
 const before=audio.stats.played;context.currentTime+=.3;audio.setState({resolution:'released'});assert.equal(audio.stats.played,before+1);audio.setState({resolution:'released'});assert.equal(audio.stats.played,before+1);
 audio.setState({paused:true});assert.equal(context.state,'suspended');assert.equal(audio.stats.activeVoices,0);assert.equal(live.size,3,'Only loops are retained while paused');assert.equal(audio.play('hit'),false);
 audio.setState({paused:false});assert.equal(context.state,'running');audio.setMuted(true);assert.equal(audio.play('block'),false);audio.setMuted(false);
 context.currentTime+=1;assert(audio.play('guard'));context.currentTime+=1;assert(audio.play('power'));assert(audio.stats.peakVoices<=16);
 await audio.dispose();await audio.dispose();assert.equal(live.size,0);assert.equal(context.state,'closed');assert.equal(audio.play('hit'),false);assert.equal(await audio.unlock(),false);
 assert(requests.every(u=>u.pathname.startsWith('/assets/audio/')));
 class Mp3OnlyContext extends Context {async decodeAudioData(bytes){const data=new Uint8Array(bytes);if(String.fromCharCode(...data.slice(0,4))==='OggS')throw Error('Codec not available');return super.decodeAudioData(bytes);}}
 const fallback=await createPassageAudio({baseURL:'http://localhost/assets/audio/',contextFactory:()=>new Mp3OnlyContext()});fallback.setState({paused:false});assert(await fallback.unlock());assert.equal(fallback.stats.failed.length,0);assert(Object.keys(manifest.stems).every(id=>fallback.stats.formats[id]==='audio/mpeg'),'Each music stem must decode through its local MP3 fallback');await fallback.dispose();assert.equal(live.size,0);
 const unavailable=await createPassageAudio({baseURL:'http://localhost/assets/audio/'});assert.equal(await unavailable.unlock(),false);assert.equal(unavailable.stats.state,'unsupported');await unavailable.dispose();
 console.log('PASS audio CPU: gesture-gated context, local manifest/buffers, three synchronized loops, sixteen-voice cap, priority/ducking, resolution once, 3D listener, pause/mute/resume and complete idempotent disposal. No audio-device/listening/GPU claim.');
} finally {globalThis.fetch=nativeFetch;}
