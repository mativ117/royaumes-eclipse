import assert from 'node:assert/strict';
import {createLocomotion,createRenderBudget,shadowAnchor} from '../web/presentation.mjs';
for(const hz of[30,60,120]){
 const motor=createLocomotion();for(let i=0;i<hz;i++)motor.next(1/hz,{x:4.4,z:0});
 assert(Math.abs(motor.velocity.x-4.4)<.001);
 motor.next(1/hz,{x:4.4,z:0},true);assert.equal(motor.velocity.x,0);
 assert.deepEqual(motor.next(1/hz,{x:0,z:0}),{x:0,y:0,z:0},'No walking momentum after a released dodge');
 motor.next(1/hz,{x:4.4,z:0});motor.resolved({x:0,z:0});assert.equal(motor.velocity.x,0,'A blocked body cannot store hidden walking momentum');
 for(let i=0;i<hz;i++)motor.next(1/hz,{x:4.4,z:0});for(let i=0;i<hz/5;i++)motor.next(1/hz,{x:-4.4,z:0});assert(motor.velocity.x<-3.9,'Reversal reaches at least 88% of the opposite speed within 200ms');
 for(let i=0;i<hz/3;i++)motor.next(1/hz,{x:0,z:0});assert.equal(motor.velocity.x,0);
}
const budget=createRenderBudget();assert.equal(budget.configure(1.5),1.5);
for(let i=0;i<70;i++)budget.observe(1/30);assert(budget.stats.dpr<1.5);
for(let i=0;i<500;i++)budget.observe(1/30);assert.equal(budget.stats.dpr,1);
const reduced=budget.stats.adjustments;for(let i=0;i<300;i++)budget.observe(1/45);assert.equal(budget.stats.adjustments,reduced,'No oscillation in the neutral band');
for(let i=0;i<60*50;i++)budget.observe(1/60);assert.equal(budget.stats.dpr,1.5);
assert.equal(budget.observe(5),null);assert.equal(budget.observe(.1,false),null);
budget.configure(1,true);for(let i=0;i<800;i++)budget.observe(1/30);assert.equal(budget.stats.dpr,.8);
for(const size of[1024,2048]){
 const step=48/size,rx=12/Math.hypot(12,18),rz=-18/Math.hypot(12,18);
 let previous=null;for(let i=0;i<100;i++){const p={x:i*.003,y:0,z:14},q=shadowAnchor(p,size);assert(Math.hypot(q.x-p.x,q.y-p.y-1,q.z-p.z)<step);
  const projection=q.x*rx+q.z*rz;if(previous!==null){const jump=(projection-previous)/step;assert(Math.abs(jump-Math.round(jump))<1e-8);}previous=projection;
 }
}
console.log('PASS actual control helpers: 30/60/120 Hz starts/stops/reversals, no retained dodge/wall momentum, bounded resolution hysteresis and shadow-plane texel snapping. No hardware FPS or artistic claim.');
