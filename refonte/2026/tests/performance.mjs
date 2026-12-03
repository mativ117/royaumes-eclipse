import assert from 'node:assert/strict';
import {createPerformance} from '../web/performance.mjs';
const sample=(kind)=>{const a=createPerformance();assert.equal(a.sample(0).kind,null);a.react(kind);return a.sample(.04);};
const impact=sample('impact'),heavy=sample('heavy'),block=sample('block'),parry=sample('parry'),rebound=sample('rebound');
assert(impact.hit<0&&heavy.hit<impact.hit,'Heavy impact has more torso displacement than a light hit');
assert(block.brace>0&&parry.brace<0,'Block absorbs; deliberate parry pushes the guarding arm out');
assert(rebound.twist<0,'Blocked attacker recoils away from contact');
const a=createPerformance();a.react('impact');const p=a.sample(.04);assert.equal(a.sample(0).hit,p.hit,'Paused presentation freezes its reaction');
for(let i=0;i<60;i++)a.sample(1/60);assert.equal(a.sample(0).kind,null);assert.equal(a.sample(0).hit,0,'Reaction expires without residual bone offsets');
assert.equal(a.react('unknown'),false,'Unowned or unknown event never creates a reaction');
for(const hz of [30,60,120]){const rig=createPerformance();let max=0;for(let i=0;i<hz*2;i++){const p=rig.sample(1/hz,{heading:i/hz,velocity:{x:i<hz?3:0,z:-2}});for(const n of [p.leanX,p.leanZ,p.turn]){assert(Number.isFinite(n));max=Math.max(max,Math.abs(n));}}assert(max<.2,'Weight/turn additive remains bounded at actual rates');}
console.log('PASS acted reactions: event ownership, distinct impact/block/parry/rebound, pause, expiry and bounded weight transfer at 30/60/120Hz. No visual or hardware certification.');
