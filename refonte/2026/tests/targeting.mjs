import assert from 'node:assert/strict';
import {createTargeting,headingTo} from '../web/targeting.mjs';
const player={position:{x:0,y:0,z:0}},enemy=(id,x,z)=>({id,team:'enemy',alive:true,active:true,pacified:false,position:{x,y:0,z}});
const a=enemy('one',0,-3),b=enemy('two',1,-2);let clear=true;
const target=createTargeting({isClear:()=>clear});assert.equal(target.acquire(player,[a,b]).id,'two');
a.position.z=-1;assert.equal(target.acquire(player,[a,b]).id,'two','A closer newcomer must not steal an established target');
b.alive=false;assert.equal(target.update(.016,player,[a,b]),null);assert.equal(target.acquire(player,[a,b]).id,'one');
clear=false;assert(target.update(.3,player,[a,b]));assert.equal(target.update(.5,player,[a,b]),null);assert.equal(target.acquire(player,[a,b]),null,'No acquisition through cover');
clear=true;a.active=false;assert.equal(target.acquire(player,[a]),null);a.active=true;a.pacified=true;assert.equal(target.acquire(player,[a]),null);a.pacified=false;
target.acquire(player,[a]);target.manualLook(2);assert.equal(target.cameraYaw(2.2,player,a,1,.1),1);assert(target.cameraYaw(4,player,a,1,.1)<1);
for(const hz of[30,60,120]){const rig=createTargeting();let yaw=Math.PI/2;for(let i=0;i<hz;i++)yaw=rig.cameraYaw(i/hz,player,a,yaw,1/hz);assert(Math.abs(yaw-headingTo(player.position,a.position))<.011);}
assert.equal(target.toggle(player,[a]),null);assert.equal(target.id,null);target.reset();
console.log('PASS target selection: stable ownership, no occluded/inactive/pacified acquisition, expiry, manual look grace and frame-rate independent follow.');
