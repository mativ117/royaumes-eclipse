/** Diagnostic scenarios on frozen production modules. No production mutation. */
import {writeFile,readFile} from 'node:fs/promises';
if((await readFile(new URL('../VERSION',import.meta.url),'utf8')).trim()!=='2.0-sequence-2')throw Error('This diagnostic is tied to frozen sequence2');
import {createPassageDefinition} from '../web/world.mjs';
import {createPhysics} from '../web/physics.mjs';
import {createCombat,COMBAT_SPECS} from '../web/combat.mjs';
import {createLocomotion} from '../web/presentation.mjs';
const out=new URL('../audits/2.0-sequence-2/rules-and-paths.json',import.meta.url),results=[];
for(const route of ['stairs','ramp']){
 const world=createPassageDefinition(),physics=await createPhysics(world),motor=createLocomotion(),events=[];
 physics.addActor({id:'player',position:world.anchors.spawn,radius:.36,height:2.05});physics.addActor({id:'guardian',position:world.anchors.sentinel,radius:.44,height:2});
 const combat=createCombat({isClear:(a,b,r)=>!physics.sweepSphere(a,b,r,{excludeActors:true}),onEvent:e=>events.push(e)});
 combat.reset({player:{id:'player',position:world.anchors.spawn,health:150},enemies:[{id:'guardian',type:'sentinel',position:world.anchors.sentinel,heading:Math.PI,health:150,maxPosture:60}]});
 const points=route==='stairs'?[{x:11.5,y:0,z:-9},world.anchors.stairsEnd,world.anchors.sorel]:[...world.navPaths.approach,world.anchors.sorel];
 let index=0,firstFall=null,arrival=null,minY=3,heading=0;const samples=[];
 for(let tick=0;tick<60*50;tick++){
  const dt=1/60,p=combat.getActor('player');if(!p.alive)break;
  const target=points[index];let vx=0,vz=0;
  if(target){const dx=target.x-p.position.x,dz=target.z-p.position.z,n=Math.hypot(dx,dz);if(n<.4)index++;else{vx=dx/n*4.4;vz=dz/n*4.4;const wanted=Math.atan2(-vx,-vz),delta=Math.atan2(Math.sin(wanted-heading),Math.cos(wanted-heading));heading+=delta*(1-Math.exp(-dt*15));}}
  combat.setActorPose('player',{position:p.position,heading});combat.step(dt);
  for(const a of combat.snapshot().actors){const m=combat.movement(a.id);let v=m.velocity;
   if(a.id==='player'){const controlled=motor.next(dt,{x:vx*m.speedScale,z:vz*m.speedScale},m.override);if(!m.override)v={x:controlled.x+m.velocity.x,y:0,z:controlled.z+m.velocity.z};}
   if(!a.alive)v={x:0,y:0,z:0};const pose=physics.moveActor(a.id,v,dt);if(a.id==='player'&&!m.override)motor.resolved({x:pose.velocity.x-m.velocity.x,z:pose.velocity.z-m.velocity.z});combat.setActorPose(a.id,pose);
  }
  physics.step(dt);if(index===points.length&&!arrival)arrival={at:combat.time,player:combat.getActor('player'),guardian:combat.getActor('guardian')};const g=combat.getActor('guardian');minY=Math.min(minY,g.position.y);
  if(!firstFall&&g.position.y<world.fallY)firstFall={at:combat.time,player:combat.getActor('player'),guardian:g};
  if(tick%60===0)samples.push({at:combat.time,player:combat.getActor('player').position,guardian:g.position,guardianState:g.state});
  if(firstFall&&combat.time>firstFall.at+3)break;
 }
 results.push({route,scope:'Prescribed walking intents from actual spawn; real production Rapier and enemy AI. No renderer, teleport, modified damage or human navigation claim.',reachedWaypoints:index,totalWaypoints:points.length,arrival,firstTell:events.find(e=>e.type==='windup'),firstDamage:events.find(e=>e.type==='contact'&&e.target==='player'),firstFall,minGuardianY:minY,player:combat.getActor('player'),guardian:combat.getActor('guardian'),samples});
 physics.dispose();combat.dispose();console.log('Route',route,'guardian minimum Y',minY.toFixed(2),'fallen',!!firstFall);
}
{
 const physics=await createPhysics({colliders:[{id:'floor',position:[0,-.5,0],halfExtents:[20,.5,20]}]}),events=[];
 physics.addActor({id:'player',position:{x:0,y:0,z:0},radius:.36,height:2.05});physics.addActor({id:'guardian',position:{x:0,y:0,z:-2.3},radius:.44,height:2});
 const combat=createCombat({isClear:(a,b,r)=>!physics.sweepSphere(a,b,r,{excludeActors:true}),onEvent:e=>events.push(e)});combat.reset({player:{id:'player',position:{x:0,y:0,z:0},health:150},enemies:[{id:'guardian',type:'sentinel',position:{x:0,y:0,z:-2.3},heading:Math.PI}]});combat.command('guard',{active:true});
 for(let i=0;i<60*30;i++){combat.step(1/60,{guardHeld:true});for(const a of combat.snapshot().actors){const q=physics.moveActor(a.id,combat.movement(a.id).velocity,1/60);combat.setActorPose(a.id,q);}physics.step(1/60);}
 results.push({scenario:'novice-continuous-guard',scope:'Isolated real capsule contact, not a full level playtest',time:combat.time,stats:combat.snapshot().stats,player:combat.getActor('player'),guardian:combat.getActor('guardian')});console.log('Held guard',combat.snapshot().stats,'guardian posture',combat.getActor('guardian').posture);physics.dispose();combat.dispose();
}
for(const interval of [.12,.2,.3,.45]){
 const events=[],combat=createCombat({onEvent:e=>events.push(e)});combat.reset({player:{id:'player',position:{x:0,y:0,z:0}},enemies:[]});let requests=0,startAccepted=0;
 const dt=1/120;let next=0,release=null;
 for(let i=0;i<120*8;i++){
  if(i*dt+1e-8>=next){requests++;if(combat.command('attack-start'))startAccepted++;release=i*dt+.045;next+=interval;}
  if(release!==null&&i*dt+1e-8>=release){combat.command('attack-release');release=null;}
  combat.step(dt);
 }
 results.push({scenario:'repeated-light-taps',scope:'Input-to-action timing only, no enemy or animation assessment',interval,requests,startAccepted,attacks:events.filter(e=>e.type==='attack-start').map(e=>({at:e.time,clip:e.clip})),cancelWindows:COMBAT_SPECS.attacks.map(s=>({clip:s.clip,cancelAt:s.cancelAt,duration:s.duration}))});combat.dispose();
}
await writeFile(out,JSON.stringify({version:'2.0-sequence-2',scope:'Diagnostic findings, not an aesthetic, balance, human or hardware certification',results},null,2)+'\n');
