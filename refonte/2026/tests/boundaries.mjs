import assert from 'node:assert/strict';
import {createPassageDefinition} from '../web/world.mjs';
import {createPhysics} from '../web/physics.mjs';
const physics=await createPhysics(createPassageDefinition());
physics.addActor({id:'hero',position:{x:0,y:0,z:16.5},height:2.05,radius:.36});
function walk(from,velocity,seconds=1.5){physics.resetActor('hero',from);for(let i=0;i<seconds*60;i++){physics.moveActor('hero',velocity,1/60);physics.step(1/60);}return physics.getActor('hero');}
let a=walk({x:0,y:0,z:16.5},{x:0,y:0,z:4});assert(a.position.z<17.6&&a.position.y>-.1,'Rear terrace has a real, visible edge barrier');
a=walk({x:8.5,y:0,z:4},{x:4,y:0,z:0});assert(a.position.x<9.6&&a.position.y>-.1,'Arrival flank stops the capsule before the drop');
a=walk({x:-8,y:0,z:5},{x:-3,y:0,z:0});assert(a.position.x<-11.5&&a.position.y>-.1,'Connected refuge stays open rather than receiving a false boundary');
a=walk({x:8,y:3,z:-35},{x:0,y:0,z:-4});assert(a.position.z>-37.2&&a.position.y>2.9,'Upper terrace chasm edge stays protected outside the bridge opening');
for(const id of ['bridge-deck','bridge-rail-west','bridge-rail-east'])physics.setColliderEnabled(id,false);
physics.setColliderEnabled('bridge-broken-stop',true);
a=walk({x:0,y:3,z:-52},{x:0,y:0,z:4});assert(a.position.z<-49.9&&a.position.y>2.9,'Broken bridge has a matching far-side barrier');
assert.equal(physics.raycast({x:0,y:5,z:-43},{x:0,y:0,z:-43},{excludeActors:true}),null,'Foundations do not silently restore a broken bridge');
physics.dispose();console.log('PASS real terrace edges, open refuge connection, upper chasm boundary, broken far-side cap and absent bridge support.');
