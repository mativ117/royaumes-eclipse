import assert from 'node:assert/strict';
import {createPassageDefinition} from '../web/world.mjs';
import {createPhysics} from '../web/physics.mjs';
const spec=createPassageDefinition(),p=await createPhysics(spec);
p.addActor({id:'lise',position:spec.anchors.lise,height:2,radius:.37});
p.addActor({id:'guardian',position:spec.anchors.sentinel,height:2,radius:.44});
function follow(path,seconds=50){let index=0,minGround=Infinity;for(let i=0;i<seconds*60&&index<path.length;i++){
 const a=p.getActor('lise'),q=path[index],dx=q.x-a.position.x,dz=q.z-a.position.z,d=Math.hypot(dx,dz);if(d<.2){index++;continue;}
 const a2=p.moveActor('lise',{x:dx/d*1.9,z:dz/d*1.9,y:0},1/60);p.step(1/60);assert(a2.position.y>-.1,'NPC must not leave the real floor');minGround=Math.min(minGround,a2.position.y);
 }return{index,position:p.getActor('lise').position,minGround};}
let result=follow(spec.navPaths.liseReturn);assert.equal(result.index,spec.navPaths.liseReturn.length,'Freed person reaches the door around its solid jambs');
const closed=follow([spec.anchors.nameDoorInside],3);assert.equal(closed.index,0,'Closed stone leaf really blocks the person');assert(closed.position.z>3.2);
p.setColliderEnabled('name-door-body',false);const open=follow([spec.anchors.nameDoorInside],5);assert.equal(open.index,1,'Resolved doorway is physically traversable');assert(open.position.z<1.8);
p.dispose();console.log('PASS Lise: real upper court, ramp, jamb detour, closed door collision and released crossing',result);
