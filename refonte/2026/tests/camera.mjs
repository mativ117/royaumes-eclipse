import assert from 'node:assert/strict';
import {createCameraRig,cameraProbeRadius,CAMERA_SOFT_ROLES} from '../web/camera.mjs';
import {createPhysics} from '../web/physics.mjs';
import {createPassageDefinition} from '../web/world.mjs';
const level=createPassageDefinition(),p=await createPhysics(level),player={x:7.05,y:0,z:13.4};
const rig=createCameraRig({sweep:(...v)=>p.sweepSphere(...v)});
let state;
for(let i=0;i<60;i++)state=rig.update(1/60,{player,yaw:Math.PI/2,pitch:.25,aspect:1100/750});
assert(state.boom>7.5,'The actual arrival column no longer collapses camera distance');
const old=p.sweepSphere({x:player.x,y:1.45,z:player.z},{x:player.x+7.7,y:2.3+Math.sin(.25)*7.7,z:player.z},.22,{excludeActors:true});
assert(old&&old.distance<2,'Fixture reproduces the former pole collapse');
p.addActor({id:'hero',position:player,height:2.05,radius:.36});
for(let i=0;i<90;i++){p.moveActor('hero',{x:4,y:0,z:0},1/60);p.step(1/60);}
assert(p.getActor('hero').position.x<8,'Fading a column does not remove its physical collision');
p.dispose();
const world=await createPhysics({colliders:[{id:'floor',role:'floor',position:[0,-.3,0],halfExtents:[20,.3,20]},{id:'thin',role:'column',position:[0,1.5,2],halfExtents:[.2,1.5,.2]},{id:'wall',role:'wall',position:[0,2.5,5.4],halfExtents:[5,2.5,.25]}]});
const cam=createCameraRig({sweep:(...v)=>world.sweepSphere(...v)}),input={player:{x:0,y:0,z:0},yaw:0,pitch:.25,aspect:1.5};
for(let i=0;i<50;i++)state=cam.update(1/60,input);
assert.equal(state.blockedBy,'wall');assert(state.boom<5.4&&state.boom>3);
world.setColliderEnabled('wall',false);const initial=state.boom;
for(let i=0;i<10;i++)state=cam.update(1/60,input);
assert(state.boom<initial+.03,'Full distance does not snap back as soon as the wall clears');
let previous=state.boom;
for(let i=0;i<180;i++){state=cam.update(1/60,input);assert(state.boom-previous<.06,'Extension has a bounded rate');previous=state.boom;}
assert(state.boom>7.5);
world.setColliderEnabled('wall',true);
for(let i=0;i<180;i++){
 state=cam.update(1/60,{...input,yaw:i*Math.PI/90});
 assert(Object.values(state.position).every(Number.isFinite));
 const hit=world.sweepSphere({x:0,y:1.45,z:0},state.position,state.radius,{excludeActors:true,excludeRoles:CAMERA_SOFT_ROLES});
 assert(!hit||hit.fraction>.998,'Final interpolated near plane remains outside the real wall');
}
assert(cameraProbeRadius(3)>cameraProbeRadius(.5),'Wide view protects the near-plane corners');
world.dispose();console.log('PASS actual pole reproduction, retained actor collision, real-wall clearance, delayed bounded extension, orbit safety and projection-sized probe. No hardware FPS claim.');
