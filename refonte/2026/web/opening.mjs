/** Played narrative, driven by simulation time. Never owns damage or collisions.
 * No camera takeover, timer, network or modal; pause freezes this performance.
 */
const CUES=Object.freeze([
  [0,'approach'],[2.2,'name'],[3.8,'refuse'],[4.2,'iria'],[8.3,'inscription'],[11.8,'thread'],
]);
const finite=n=>Number.isFinite(n);
export function createOpening({onCue=()=>{}}={}){
 let elapsed=0,index=0,phase='waiting',resolution=null;
 function cue(name){onCue(Object.freeze({name,time:elapsed}));}
 return Object.freeze({
  reset(outcome=null){elapsed=0;index=0;resolution=['released','broken'].includes(outcome)?outcome:null;phase=resolution?'resolved':'waiting';},
  step(dt,{near=false}={}){
   if(!finite(dt)||dt<0||dt>.1)throw new RangeError('Opening requires a bounded simulation step');
   if(phase==='resolved'||phase==='refused')return;
   if(phase==='waiting'){if(!near)return;phase='approach';}
   elapsed+=dt;
   while(index<CUES.length&&elapsed>=CUES[index][0]){const name=CUES[index++][1];if(name==='name')phase='calling';if(name==='refuse')phase='rejected';cue(name);}
   if(index===CUES.length)phase='refused';
  },
  resolve(outcome){if(!['released','broken'].includes(outcome))throw new TypeError('Unknown door outcome');if(resolution===outcome)return;resolution=outcome;phase='resolved';cue(outcome);},
  get snapshot(){return Object.freeze({phase,elapsed,resolution,cues:index});},
  get performance(){
   const touching=elapsed>1.8&&elapsed<4.2&&phase!=='resolved';
   return {touching,approaching:elapsed<2.1&&phase!=='waiting'&&phase!=='resolved',reaching:Math.max(0,Math.min(1,(elapsed-1.6)/.55,(4.5-elapsed)/.6)),time:elapsed};
  },
 });
}
