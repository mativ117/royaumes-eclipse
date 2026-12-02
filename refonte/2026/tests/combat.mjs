import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat, COMBAT_SPECS } from '../web/combat.mjs';
import { createPhysics } from '../web/physics.mjs';

const player={id:'player',position:{x:0,y:0,z:0},heading:0,health:120};
function fixture(enemy={id:'oracle',type:'oracle',position:{x:0,y:0,z:-2}},options={}){
 const events=[];const combat=createCombat({...options,onEvent:e=>events.push(e)});combat.reset({player,enemies:enemy?[enemy]:[]});return{combat,events};
}
function advance(combat,seconds,hz=120,{move=true,playerBlocked=false,input={}}={}){
 for(let left=seconds;left>1e-8;){const dt=Math.min(left,1/hz);combat.step(dt,input);if(move)for(const a of combat.snapshot().actors){const m=combat.movement(a.id);if(!a.alive||a.pacified||playerBlocked&&a.team==='player')continue;combat.setActorPose(a.id,{position:{x:a.position.x+m.displacement.x,y:a.position.y+m.displacement.y,z:a.position.z+m.displacement.z},heading:a.heading,grounded:true});}left-=dt;}
}
function until(combat,predicate,limit=12,options={}){for(let i=0;i<limit*120;i++){if(predicate(combat.snapshot()))return;advance(combat,1/120,120,options);}assert.fail('Expected state not reached');}

test('Player contact uses clip timing, true damage once, and deterministic rates',()=>{
 const outcomes=[];
 for(const hz of[30,60,120]){
  const{combat,events}=fixture();assert.equal(combat.command('attack'),true);
  advance(combat,.225,hz,{move:false});assert.equal(combat.getActor('oracle').hp,100);
  advance(combat,.2,hz,{move:false});assert.equal(combat.getActor('oracle').hp,76);assert.equal(combat.getActor('oracle').posture,30);
  advance(combat,.4,hz,{move:false});assert.equal(events.filter(e=>e.type==='contact').length,1);
  const contact=events.find(e=>e.type==='contact');assert(contact.time>=COMBAT_SPECS.attacks[0].hitAt&&contact.time<COMBAT_SPECS.attacks[0].activeEnd);outcomes.push(contact.time);
 }
 assert(Math.max(...outcomes)-Math.min(...outcomes)<.009);
});

test('Cover and actual weapon sweep veto analytical proximity hits',()=>{
 const wall=fixture(undefined,{isClear:()=>false});wall.combat.command('attack');advance(wall.combat,.6,120,{move:false});assert.equal(wall.combat.getActor('oracle').hp,100);assert.equal(wall.events.filter(e=>e.type==='contact').length,0);
 const miss=fixture({id:'oracle',type:'oracle',position:{x:1.05,y:0,z:-1.7}},{getWeaponPoints:()=>({base:{x:0,y:1,z:-.4},tip:{x:0,y:1,z:-2.6}})});miss.combat.command('attack');advance(miss.combat,.6,120,{move:false});assert.equal(miss.combat.getActor('oracle').hp,100);
 const hit=fixture(undefined,{getWeaponPoints:()=>({base:{x:0,y:1,z:-.4},tip:{x:0,y:1,z:-2.6}})});hit.combat.command('attack');advance(hit.combat,.6,120,{move:false});assert.equal(hit.combat.getActor('oracle').hp,76);assert.equal(hit.events.find(e=>e.type==='contact').contactMode,'weapon-sweep');
});

test('Dodge travels exactly three units at every simulated cadence and locks direction',()=>{
 for(const hz of[30,60,120]){const{combat}=fixture(null);assert.equal(combat.command('dodge',{x:1,z:0}),true);assert.equal(combat.command('dodge',{x:0,z:-1}),false);advance(combat,.7,hz);assert(Math.abs(combat.getActor('player').position.x-3)<1e-7);assert(Math.abs(combat.getActor('player').position.z)<1e-7);assert.equal(combat.getActor('player').dodgeDirection,'right');assert(combat.getActor('player').dodgeCooldown>0);}
});

test('Dodge invulnerability is an explicit sub-window, not the entire animation',()=>{
 function oracleDodge(remaining){const{combat,events}=fixture({id:'oracle',type:'oracle',position:{x:0,y:0,z:-4}});until(combat,s=>s.actors.find(a=>a.id==='oracle').state==='windup'&&s.actors.find(a=>a.id==='oracle').actionTime>=COMBAT_SPECS.oracle.windup-remaining,12,{move:false});combat.command('dodge',{x:1,z:0});advance(combat,.55,120,{move:false});return{combat,events};}
 const protectedCase=oracleDodge(.02);assert.equal(protectedCase.combat.getActor('player').hp,120);assert(protectedCase.events.some(e=>e.type==='evade'));
 const late=oracleDodge(.12);assert(late.combat.getActor('player').hp<120);const contact=late.events.find(e=>e.type==='contact'&&e.target==='player');const dodge=late.events.find(e=>e.type==='dodge');assert(contact.time>dodge.invulnerableUntil);assert(contact.time<dodge.time+dodge.duration);
});

test('Real Rapier actor contact stops a charge: held guard blocks, timed guard parries',async()=>{
 async function scenario(timed){
  const physics=await createPhysics({colliders:[{id:'floor',position:[0,-.25,0],halfExtents:[15,.25,15]}]});
  const sentinel={id:'guardian',type:'sentinel',position:{x:0,y:0,z:-2.6},heading:Math.PI};
  const f=fixture(sentinel);for(const a of f.combat.snapshot().actors)physics.addActor({id:a.id,position:a.position,radius:a.id==='player'?.34:.46,height:1.9});
  const tick=()=>{const dt=1/120;f.combat.step(dt);for(const a of f.combat.snapshot().actors){const m=f.combat.movement(a.id);physics.moveActor(a.id,m.velocity,dt);}physics.step(dt);for(const a of f.combat.snapshot().actors)f.combat.setActorPose(a.id,physics.getActor(a.id));};
  const wait=predicate=>{for(let i=0;i<2400;i++){if(predicate(f.combat.snapshot()))return;tick();}assert.fail('Expected real-physics combat state not reached');};
  try{
   if(!timed){f.combat.command('guard',{active:true});wait(s=>s.stats.blocks>0);assert.equal(f.combat.getActor('player').hp,120);assert.equal(f.combat.snapshot().stats.parries,0);}
   else{for(let n=0;n<2;n++){f.combat.command('guard',{active:false});wait(s=>{const a=s.actors.find(a=>a.id==='guardian');return a.state==='attack'&&a.actionTime>=.12;});f.combat.command('guard',{active:true});wait(s=>s.stats.parries>n);}assert.equal(f.combat.snapshot().stats.parries,2);assert.equal(f.combat.getActor('guardian').state,'exposed');assert.equal(f.combat.getActor('guardian').posture,0);assert.equal(f.combat.getActor('player').hp,120);assert.equal(f.events.filter(e=>e.type==='exposed').length,1);f.combat.pacify('guardian');for(let i=0;i<120;i++)tick();assert.equal(f.combat.getActor('guardian').state,'released');}
   const a=f.combat.getActor('guardian'),b=f.combat.getActor('player');assert(Math.hypot(a.position.x-b.position.x,a.position.z-b.position.z)>=.79,'Capsules remain outside one another after impact');
  }finally{physics.dispose();f.combat.dispose();}
 }
 await scenario(false);await scenario(true);
});

test('Sentinel frontal shield protects health and flanking rewards real placement',()=>{
 const front=fixture({id:'guardian',type:'sentinel',position:{x:0,y:0,z:-2},heading:Math.PI});front.combat.command('attack');advance(front.combat,.5,120,{move:false});assert.equal(front.combat.getActor('guardian').hp,150);assert(front.events.some(e=>e.type==='block'));assert(front.combat.getActor('guardian').posture<60);
 const flank=fixture({id:'guardian',type:'sentinel',position:{x:0,y:0,z:-2},heading:0});flank.combat.command('attack');advance(flank.combat,.35,120,{move:false});assert.equal(flank.combat.getActor('guardian').hp,126);
});

test('Dead and pacified actors never attack; death time still advances for presentation',()=>{
 const{combat,events}=fixture({id:'oracle',type:'oracle',position:{x:0,y:0,z:-2},health:1});combat.command('attack');advance(combat,4);assert.equal(combat.getActor('oracle').alive,false);assert(combat.getActor('oracle').actionTime>1);assert.equal(events.filter(e=>e.type==='death'&&e.target==='oracle').length,1);assert.equal(events.filter(e=>e.type==='enemy-attack').length,0);assert.equal(combat.getActor('player').hp,120);
});

test('Oracle and Porter have distinct tells, hazards and spatial reach; walls stop their damage',()=>{
 for(const type of['oracle','porter']){const{combat,events}=fixture({id:type,type,position:{x:0,y:0,z:type==='oracle'?-4:-3.2}});advance(combat,7,120,{move:false});const tell=events.find(e=>e.type==='windup');assert(tell);assert.equal(tell.kind,type);assert.equal(tell.radius,COMBAT_SPECS[type].hazardRadius);assert(events.some(e=>e.type==='hazard-impact'));assert(events.some(e=>e.type==='contact'&&e.target==='player'));}
 const beyond=fixture({id:'porter',type:'porter',position:{x:0,y:0,z:-3.5}});advance(beyond.combat,7,120,{move:false});assert.equal(beyond.combat.getActor('player').hp,120,'A visible preparation is not damage outside the actual radius');
 const{combat,events}=fixture({id:'oracle',type:'oracle',position:{x:0,y:0,z:-4}},{isClear:()=>false});advance(combat,8,120,{move:false});assert.equal(combat.getActor('player').hp,120);assert(!events.some(e=>e.type==='windup'));
});

test('Boss enters a genuine second phase with two attack intents and delayed echo',()=>{
 const{combat,events}=fixture({id:'carillonneur',type:'boss',position:{x:0,y:0,z:-2.5},health:100});combat.reset({player:{...player,health:1000},enemies:[{id:'carillonneur',type:'boss',position:{x:0,y:0,z:-2.5},health:100}]});combat.command('heavy');advance(combat,12,120,{move:false});assert(combat.getActor('carillonneur').hp<50);assert(events.some(e=>e.type==='boss-phase'&&e.phase===2));const patterns=new Set(events.filter(e=>e.type==='windup').map(e=>e.pattern));assert(patterns.has('swing')&&patterns.has('bell-wave'));assert(events.some(e=>e.type==='hazard-impact'&&e.kind==='boss-echo'));
});

test('A power has a separate travel/impact path; public snapshots do not mutate rules',()=>{
 const{combat}=fixture(null);combat.command('power');advance(combat,.8);assert(Math.abs(combat.getActor('player').position.z+3.4)<1e-7);const copy=combat.snapshot();copy.player.hp=0;copy.actors[0].position.x=999;assert.equal(combat.getActor('player').hp,120);assert.equal(combat.getActor('player').position.x,0);assert.equal(combat.command('power'),false);assert.equal(combat.step(NaN),false);assert.equal(combat.step(1),false);combat.dispose();assert.equal(combat.command('attack'),false);
});


test('Occlusion freezes the remembered target position instead of tracking hidden movement',()=>{
 function rememberedVelocity(hiddenX){let visible=true;const f=fixture({id:'guard',type:'sentinel',position:{x:0,y:0,z:-6}},{isClear:()=>visible});advance(f.combat,1/60,120,{move:false});visible=false;f.combat.setActorPose('player',{position:{x:hiddenX,y:0,z:0},heading:0});advance(f.combat,.3,120,{move:false});const velocity=f.combat.movement('guard').velocity;assert(!f.events.some(e=>e.type==='windup'));advance(f.combat,2.5,120,{move:false});assert.equal(f.combat.getActor('guard').state,'idle');return velocity;}
 const left=rememberedVelocity(-10),right=rememberedVelocity(10);assert(Math.abs(left.x-right.x)<1e-8);assert(Math.abs(left.z-right.z)<1e-8);assert(Math.abs(left.x)<1e-8);assert(left.z>0);
});

test('Recovering a continuously held guard after dodge does not manufacture a parry press',()=>{
 const{combat}=fixture({id:'oracle',type:'oracle',position:{x:0,y:0,z:-4}});combat.command('guard',{active:true});
 for(let i=0;i<1200;i++){const a=combat.getActor('oracle');if(a.state==='windup'&&a.actionTime>=.95)break;advance(combat,1/120,120,{move:false,input:{guardHeld:true}});}
 assert.equal(combat.getActor('oracle').state,'windup');assert.equal(combat.command('dodge',{x:1,z:0}),true);
 advance(combat,.65,120,{move:false,input:{guardHeld:true}});assert.equal(combat.snapshot().stats.parries,0);assert(combat.snapshot().stats.blocks>=1);assert.equal(combat.getActor('player').hp,120);
});

test('The bell keeper stays physically anchored rather than sliding without a gait',()=>{const{combat}=fixture({id:'carillonneur',type:'boss',position:{x:0,y:0,z:-12}});advance(combat,4);assert.deepEqual(combat.getActor('carillonneur').position,{x:0,y:0,z:-12});assert.equal(combat.getActor('carillonneur').state,'idle');});
