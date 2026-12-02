/** CPU/WASM integration, no mocked collisions or renderer; no device FPS claim. */
import assert from 'node:assert/strict';
import { createPhysics } from '../web/physics.mjs';
import { writeFile } from 'node:fs/promises';
const report = { engine: 'Rapier 0.21.0 compat, real embedded WASM', scope: 'Kinematic capsule correctness; no GPU, browser cadence, artistic quality or physical-device performance', cases: [] };
const floor = { id: 'floor', type: 'box', position: [0,-.5,0], halfExtents: [25,.5,25] };
const at = (p,id='hero') => p.getActor(id).position;
function run(p, seconds, hz, velocity) { let a; for (let i=0;i<Math.round(seconds*hz);i++) { a=p.moveActor('hero',velocity,1/hz);p.step(1/hz); } return a; }
async function scenario(name,colliders,fn,options) { const p=await createPhysics({colliders},options); try { await fn(p); console.log('PASS',name); } finally { p.dispose();p.dispose();assert.equal(p.stats().disposed,true);assert.equal(p.stats().colliders,0);assert.throws(()=>p.addActor({id:'invalid'}),/disposed/); } }
async function main(){
 for (const hz of [30,60,120]) {
  await scenario(`grounded displacement and rest @${hz}Hz`,[floor],p=>{
   p.addActor({id:'hero',position:[-6,.015,0]});const end=run(p,2,hz,{x:2,y:0,z:0});
   assert(Math.abs(end.position.x+2)<.01,JSON.stringify(end));assert(end.grounded);assert(end.position.y>=-.005&&end.position.y<.03);
   const before=at(p);run(p,1,hz,{x:0,y:0,z:0});assert(Math.hypot(at(p).x-before.x,at(p).z-before.z)<.01);assert(at(p).y>-.01);
   report.cases.push({name:'flat',hz,distance:end.position.x+6,feetY:end.position.y,grounded:end.grounded});
  });
  const door={id:'door',position:[0,1.3,0],halfExtents:[.12,1.3,2],role:'door'};
  await scenario(`thin closed/open door, queries and explicit state @${hz}Hz`,[floor,door],p=>{
   p.addActor({id:'hero',position:[-3,.015,0]});run(p,2,hz,{x:4,y:0,z:0});const blocked=at(p).x;assert(blocked<-.45&&blocked>-.6,blocked);
   const ray=p.raycast([-2,1,0],[2,1,0],{excludeActors:true});assert.equal(ray.colliderId,'door');
   const sweep=p.sweepSphere([-2,1,0],[2,1,0],.25,{excludeActors:true});assert.equal(sweep.colliderId,'door');assert(sweep.distance<ray.distance);
   p.setColliderEnabled('door',false);assert.equal(p.raycast([-2,1,0],[2,1,0],{excludeActors:true}),null,'Disabled collider query must update without visible flags or a future game tick');
   p.resetActor('hero',[-3,.015,0]);run(p,1.5,hz,{x:4,y:0,z:0});assert(at(p).x>2.9,JSON.stringify(at(p)));
   p.setColliderEnabled('door',true);assert.equal(p.raycast([-2,1,0],[2,1,0],{obstaclesOnly:true}).colliderId,'door');
   report.cases.push({name:'door',hz,blockedX:blocked,openX:at(p).x});
  });
  const stairs=[1,2,3,4].map(i=>({id:'step'+i,position:[i,(i*.24)/2,0],halfExtents:[.5,(i*.24)/2,1.8]}));
  await scenario(`actual 24cm steps @${hz}Hz`,[floor,...stairs],p=>{
   p.addActor({id:'hero',position:[-1,.015,0]});const end=run(p,2.5,hz,{x:2,y:0,z:0});
   assert(end.position.x>3.1,JSON.stringify(end));assert(end.position.y>.7&&end.position.y<1.05,JSON.stringify(end));assert(end.grounded);
   report.cases.push({name:'stairs',hz,...end.position});
  });
  const angle=Math.atan(3/12),ramp={id:'ramp',position:[0,1.25,-6],halfExtents:[2,.25,Math.hypot(12,3)/2],rotation:[Math.sin(angle/2),0,0,Math.cos(angle/2)]};
  // Around X: negative Z rises, so top surface runs y0 at z0 to y3 at z-12.
  const upper={id:'upper',position:[0,2.75,-17],halfExtents:[2,.25,5.1]};
  await scenario(`true 3m ramp with elevated landing @${hz}Hz`,[floor,ramp,upper],p=>{
   p.addActor({id:'hero',position:[0,.015,2]});const end=run(p,5,hz,{x:0,y:0,z:-3});
   assert(end.position.z< -11.9,JSON.stringify(end));assert(end.position.y>2.95&&end.position.y<3.08,JSON.stringify(end));assert(end.grounded);
   const support=p.raycast([0,5,-15],[0,-1,-15],{obstaclesOnly:true});assert.equal(support.colliderId,'upper');assert(Math.abs(support.point.y-3)<.001);
   report.cases.push({name:'ramp',hz,...end.position});
  });
  await scenario(`ledge fall, no flat-plane clamp @${hz}Hz`,[{id:'ledge',position:[0,-.5,0],halfExtents:[1,.5,1]}],p=>{
   p.addActor({id:'hero',position:[0,.015,0]});const end=run(p,1.7,hz,{x:3,y:0,z:0});
   assert(end.position.x>4.9);assert(end.position.y < -2,JSON.stringify(end));assert(!end.grounded);report.cases.push({name:'fall',hz,...end.position});
  });
 }
 await scenario('steep wall/rotated collider/actor query exclusion/reset/removal',[floor,{id:'wall',position:[2,2,0],halfExtents:[.5,2,2],rotation:[0,Math.sin(.3),0,Math.cos(.3)]}],p=>{
  p.addActor({id:'hero',position:[-3,.015,0]});p.addActor({id:'other',position:[0,.015,0]});
  assert.equal(p.raycast([-2,1,0],[1,1,0]).actorId,'other');assert.equal(p.raycast([-2,1,0],[1,1,0],{excludeActors:['other']}),null);
  assert.equal(p.raycast([-2,1,0],[1,1,0],{excludeActor:'other'}),null);
  assert.equal(p.raycast([-2,1,0],[5,1,0],{excludeActors:true}).colliderId,'wall');
  p.removeActor('other');run(p,2,60,{x:5,y:0,z:0});assert(at(p).x<3.8);p.resetActor('hero',[-2,4,0]);assert(Math.abs(at(p).y-4)<1e-5);assert(!p.getActor('hero').grounded);
  run(p,1,60,{x:0,y:0,z:0});assert(p.getActor('hero').grounded);assert(at(p).y<.04);
  assert.throws(()=>p.addActor({id:'hero'}),/Duplicate/);assert.throws(()=>p.moveActor('hero',{x:NaN,y:0,z:0},1/60),/Invalid/);assert.throws(()=>p.moveActor('hero',{x:0,y:0,z:0},1),/dt/);assert.throws(()=>p.setColliderEnabled('wall','no'),/boolean/);
  report.cases.push({name:'ownership-query-reset',stats:p.stats()});
 });
 await writeFile(new URL('../preuves/physics-cpu.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
 console.log('PASS physics: real Rapier WASM, 30/60/120Hz floor/door/steps/ramp/fall and resource cleanup. No FPS/AAA claim.');
}
main().catch(e=>{console.error(e.name+': '+e.message);console.error(e.stack?.split('\n').filter(line=>!line.includes('/vendor/')).slice(1,5).join('\n'));process.exitCode=1;});
