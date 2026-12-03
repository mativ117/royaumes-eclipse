/** Combat rules for Passage des noms. No renderer, DOM, clock, networking or physics step.
 * Position is feet XYZ, heading 0 faces -Z. Host resolves movement once and supplies poses.
 * World collision queries are injected; visual visibility never decides a hit.
 */
const TAU=Math.PI*2;
const V=(x=0,y=0,z=0)=>({x,y,z});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const finite=(x,fallback=0)=>Number.isFinite(x)?x:fallback;
const wrap=x=>((x+Math.PI)%TAU+TAU)%TAU-Math.PI;
const smooth=u=>{u=clamp(u,0,1);return u*u*u*(10+u*(-15+6*u));};
const clonePoint=p=>V(finite(p?.x),finite(p?.y),finite(p?.z));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const flatDistance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const facing=(a,b)=>Math.atan2(a.position.x-b.position.x,a.position.z-b.position.z);
const forward=h=>V(-Math.sin(h),0,-Math.cos(h));
const chest=a=>V(a.position.x,a.position.y+a.height*.57,a.position.z);
const dotFront=(a,b)=>{const f=forward(a.heading),d=Math.hypot(b.position.x-a.position.x,b.position.z-a.position.z)||1;return(f.x*(b.position.x-a.position.x)+f.z*(b.position.z-a.position.z))/d;};
const segmentDistance=(p,a,b)=>{const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,n=x*x+y*y+z*z,t=n?clamp(((p.x-a.x)*x+(p.y-a.y)*y+(p.z-a.z)*z)/n,0,1):0;return Math.hypot(p.x-a.x-x*t,p.y-a.y-y*t,p.z-a.z-z*t);};
export const COMBAT_SPECS=Object.freeze({
 player:Object.freeze({health:150,posture:70,radius:.34,height:1.9,dodgeDuration:.43,dodgeDistance:3,dodgeCooldown:1.35,dodgeInvStart:.045,dodgeInvEnd:.285,powerDuration:.62,powerDistance:3.4,powerCooldown:7}),
 attacks:Object.freeze([
  Object.freeze({clip:'attack1',duration:.933333,hitAt:.233333,activeEnd:.333333,damage:24,posture:25,reach:2.55,arc:1.95,travel:.68,cancelAt:.55}),
  Object.freeze({clip:'attack2',duration:1.033333,hitAt:.2,activeEnd:.333333,damage:26,posture:27,reach:2.55,arc:2.1,travel:.16,cancelAt:.60}),
  Object.freeze({clip:'attack3',duration:1.4,hitAt:.6,activeEnd:.733333,damage:45,posture:46,reach:2.9,arc:1.75,travel:.84,cancelAt:1.02}),
 ]),
 sentinel:Object.freeze({health:150,posture:60,height:2,radius:.46,speed:2.35,notice:18,reach:2.0,windup:1.05,attack:.55,hitAt:.2,activeEnd:.39,recover:1.65,damage:25,postureDamage:28,chargeSpeed:9.2,initialCooldown:.8}),
 oracle:Object.freeze({health:100,posture:55,height:2.2,radius:.4,speed:1.75,notice:19,reach:12,windup:1.25,attack:.42,hitAt:.2,activeEnd:.2,recover:2.1,damage:22,postureDamage:18,hazardRadius:2.2,initialCooldown:1.25}),
 boss:Object.freeze({health:340,posture:100,height:3.6,radius:.9,speed:0,notice:22,reach:6,windup:1.4,attack:.9,hitAt:.4,activeEnd:.43,recover:2.1,damage:34,postureDamage:38,hazardRadius:4.5,initialCooldown:1}),
 porter:Object.freeze({health:260,posture:95,height:2.7,radius:.8,speed:1.25,notice:18,reach:4.1,windup:1.4,attack:.62,hitAt:.24,activeEnd:.28,recover:2.15,damage:37,postureDamage:44,hazardRadius:3.15,initialCooldown:1.6}),
});
function validateDefinition(value){
 if(!value||typeof value!=='object'||typeof value.id!=='string'||!value.id.length||value.id.length>80)throw Error('Combat actor needs a bounded id');
 const p=value.position||value;for(const axis of['x','y','z'])if(!Number.isFinite(p[axis]??0))throw Error('Invalid actor position');
}
function makeActor(value,player=false){
 validateDefinition(value);const type=player?'lame':['sentinel','oracle','porter','boss'].includes(value.type)?value.type:'sentinel',spec=player?COMBAT_SPECS.player:COMBAT_SPECS[type];
 const maximum=clamp(finite(value.maxHp??value.health??value.hp,spec.health),1,10000),posture=clamp(finite(value.maxPosture??value.posture,spec.posture),1,10000);
 return{id:value.id,type,team:player?'player':'enemy',position:clonePoint(value.position||value),heading:finite(value.heading),radius:spec.radius,height:spec.height,grounded:true,hp:maximum,maxHp:maximum,posture,maxPosture:posture,alive:true,pacified:false,active:value.active!==false,enabled:value.active!==false,state:'idle',stateTime:0,stateDuration:0,actionSerial:0,action:null,lastHitAt:-Infinity,lastDamageAt:-Infinity,lastParryAttempt:-Infinity,guardStarted:-Infinity,guardHeld:false,guardStrain:0,dodgeReady:0,powerReady:0,dodgeDirection:'forward',combo:0,comboUntil:0,queuedAttack:false,queuedDodge:null,chargeStarted:null,spec,aiCooldown:spec.initialCooldown||0,awareUntil:-Infinity,seenAt:-Infinity,blockedMoveTime:0,lastPosition:clonePoint(value.position||value),desiredDelta:V(),stepDuration:0,moveScale:1,exposedUntil:0,lastWeapon:null,contactMode:'analytic'};
}
function snapshotActor(a,time){return{id:a.id,type:a.type,team:a.team,position:{...a.position},heading:a.heading,grounded:a.grounded,hp:a.hp,maxHp:a.maxHp,posture:a.posture,maxPosture:a.maxPosture,alive:a.alive,pacified:a.pacified,active:a.active,state:a.state,actionTime:a.state==='charge'&&a.chargeStarted!==null?time-a.chargeStarted:a.stateTime,actionDuration:a.stateDuration,actionSerial:a.actionSerial,attackHitAt:a.state==='attack'?(a.action?.spec||a.spec).hitAt:undefined,dodgeDirection:a.dodgeDirection,guardHeld:a.guardHeld,exposedUntil:a.exposedUntil,dodgeCooldown:Math.max(0,a.dodgeReady-time),powerCooldown:Math.max(0,a.powerReady-time),contactMode:a.contactMode,telegraph:a.action?.targetPoint?{point:{...a.action.targetPoint},radius:(a.action?.spec||a.spec).hazardRadius||.7,pattern:a.action?.spec?.pattern||a.type,remaining:Math.max(0,a.state==='windup'?a.stateDuration-a.stateTime+(a.action?.spec||a.spec).hitAt:(a.action?.spec||a.spec).hitAt-a.stateTime)}:null};}

export function createCombat({isClear=()=>true,onEvent=()=>{},getWeaponPoints=null,random=()=>.5}={}){
 let time=0,player=null,actors=new Map(),eventSerial=0,attackSerial=0,disposed=false,lastInputGuard=false,lastEnemyCommit=-Infinity;
 const history=[],stats={contacts:0,blocks:0,parries:0,misses:0,deaths:0};
 function emit(type,source,target,extra={}){const e={id:++eventSerial,type,time,source:typeof source==='string'?source:source?.id??null,target:typeof target==='string'?target:target?.id??null,position:target?.position?chest(target):source?.position?chest(source):null,...extra};history.push(e);if(history.length>80)history.shift();onEvent(e);return e;}
 function resolve(id){return typeof id==='string'?actors.get(id):id;}
 function clearLine(a,b,r=.07){try{return isClear(a,b,r,[...actors.keys()])!==false;}catch{return false;}}
 function setState(a,state,duration=0,action=null){a.state=state;a.stateTime=0;a.stateDuration=duration;a.action=action;a.actionSerial++;a.lastWeapon=null;}
 function idle(a){setState(a,'idle');a.moveScale=1;}
 function canAct(a){return a&&a.alive&&!a.pacified&&a.active;}
 function canCancel(a){return a.state==='idle'||a.state==='guard'||a.state==='charge'||a.state==='recover'||a.state.startsWith('attack')&&a.action?.spec&&a.stateTime>=a.action.spec.cancelAt;}
 function expose(a,source){a.posture=0;a.exposedUntil=time+1.5;setState(a,'exposed',1.5);emit('exposed',source,a,{until:a.exposedUntil});}
 function postureHit(target,amount,source,kind){if(!canAct(target)||target===player||target.state==='exposed')return 0;const actual=Math.min(target.posture,amount);target.posture-=actual;if(actual>0)emit('posture-hit',source,target,{amount:actual,posture:actual,kind});if(target.posture===0)expose(target,source);return actual;}
 function isInvulnerable(a){return a.state==='dodge'&&a.stateTime>=COMBAT_SPECS.player.dodgeInvStart&&a.stateTime<COMBAT_SPECS.player.dodgeInvEnd;}
 function hurt(target,damage,posture,source,kind='melee',contactMode='analytic'){
  if(!canAct(target))return{hit:false,reason:'inactive'};
  if(isInvulnerable(target)){emit('evade',source,target,{kind});return{hit:false,reason:'invulnerable'};}
  const front=dotFront(target,source)>.3,playerGuard=target===player&&target.guardHeld&&['idle','guard','charge'].includes(target.state),enemyGuard=target.type==='sentinel'&&['idle','move'].includes(target.state);
  if(front&&(playerGuard||enemyGuard)){
   if(playerGuard&&time-target.guardStarted<=.16+1e-8){stats.parries++;emit('parry',target,source,{damage:0,blocked:true});postureHit(source,46,target,'parry');if(source.state!=='exposed'){setState(source,'recover',.8);source.aiCooldown=.3;}return{hit:false,reason:'parried'};}
   stats.blocks++;emit('block',source,target,{damage:0,blocked:true,kind});
   if(enemyGuard){postureHit(target,Math.max(5,posture*.28),source,'guard-pressure');return{hit:false,reason:'blocked'};}
   target.guardStrain+=posture;if(target.guardStrain<70)return{hit:false,reason:'blocked'};
   target.guardStrain=0;target.guardHeld=false;setState(target,'hit',.65);damage*=.55;emit('guard-break',source,target,{kind});
  }
  const before=target.hp;target.hp=Math.max(0,target.hp-damage);const actual=before-target.hp;target.lastDamageAt=target.lastHitAt=time;stats.contacts++;
  emit('contact',source,target,{damage:actual,posture,blocked:false,kind,contactMode});
  if(target.hp===0){target.alive=false;target.guardHeld=false;setState(target,'death',1.4);stats.deaths++;emit('death',source,target,{kind});return{hit:true,damage:actual,dead:true};}
  postureHit(target,posture,source,kind);
  if(target===player){if(!isInvulnerable(target))setState(target,'hit',.23);target.chargeStarted=null;target.queuedAttack=false;target.queuedDodge=null;}
  else if(target.state!=='exposed'&&(kind==='power'||kind==='heavy')){setState(target,'recover',Math.max(.5,target.spec.recover*.5));}
  return{hit:true,damage:actual};
 }
 function points(a){
  const supplied=a.weaponSamples||getWeaponPoints?.(a.id);if(!supplied?.base||!supplied?.tip)return null;
  if(![supplied.base,supplied.tip].every(p=>['x','y','z'].every(k=>Number.isFinite(p[k]))))return null;
  return{base:clonePoint(supplied.base),tip:clonePoint(supplied.tip)};
 }
 function bladeTouches(source,target,current,previous,spec){
  if(Math.abs(source.position.y-target.position.y)>1.65)return false;
  const d=flatDistance(source.position,target.position);if(d>spec.reach+target.radius+.8)return false;
  const angle=Math.abs(wrap(facing(source,target)-source.action.heading));if(angle>spec.arc*.5+.2)return false;
  if(current){
   // Sampling the target capsule along its support line avoids a spherical foot hit.
   const samples=[.3,.7,1.1,1.5].filter(y=>y<target.height).map(y=>V(target.position.x,target.position.y+y,target.position.z));
   const segments=[[current.base,current.tip]];
   if(previous)segments.push([previous.base,current.base],[previous.tip,current.tip],[previous.base,previous.tip]);
   return samples.some(p=>segments.some(([a,b])=>segmentDistance(p,a,b)<target.radius+.15));
  }
  return d<=spec.reach+target.radius&&angle<=spec.arc*.5;
 }
 function strikePlayer(a,oldTime,newTime){
  const action=a.action,spec=action.spec,current=points(a),previous=a.lastWeapon;
  a.lastWeapon=current;
  if(newTime+1e-9<spec.hitAt||oldTime>=spec.activeEnd)return;
  a.contactMode=current?'weapon-sweep':'analytic';
  for(const target of actors.values()){
   if(target.team===a.team||!canAct(target)||action.hits.has(target.id))continue;
   if(!bladeTouches(a,target,current,previous,spec)||!clearLine(chest(a),chest(target),.09))continue;
   action.hits.add(target.id);const kind=action.heavy?'heavy':'melee';hurt(target,spec.damage,spec.posture,a,kind,a.contactMode);
  }
  if(newTime>=spec.activeEnd&&!action.hits.size&&!action.missSent){action.missSent=true;stats.misses++;emit('miss',a,null,{kind:action.heavy?'heavy':'melee'});}
 }
 function beginAttack(heavy=false,preparedTime=0,aimHeading=null){
  const a=player;if(!canAct(a))return false;
  if(!canCancel(a)){if(a.state.startsWith('attack')&&a.action.spec.cancelAt-a.stateTime<=.25){a.queuedAttack={heavy,preparedTime,heading:aimHeading,until:time+.26};return true;}return false;}
  if(Number.isFinite(aimHeading))a.heading=aimHeading;
  a.chargeStarted=null;a.guardHeld=false;a.queuedAttack=false;a.queuedDodge=null;
  const combo=heavy?2:time<a.comboUntil?(a.combo+1)%3:0;a.combo=combo;a.comboUntil=time+2.2;
  const spec={...COMBAT_SPECS.attacks[combo]};if(heavy){spec.damage*=1.22;spec.posture*=1.18;}
  const action={id:++attackSerial,spec,heavy,hits:new Set(),heading:a.heading,missSent:false};setState(a,spec.clip,spec.duration,action);a.stateTime=clamp(preparedTime,0,spec.hitAt-.08);emit('attack-start',a,null,{kind:heavy?'heavy':'melee',clip:spec.clip,duration:spec.duration,hitAt:spec.hitAt,activeEnd:spec.activeEnd});return true;
 }
 function setGuard(active,deliberate=true){
  if(!player)return false;const a=player;if(!active){a.guardHeld=false;if(a.state==='guard')idle(a);return true;}
  if(!canAct(a)||!canCancel(a))return false;
  if(!a.guardHeld){a.guardStarted=deliberate&&time-a.lastParryAttempt>=.28?time:-Infinity;if(deliberate)a.lastParryAttempt=time;}
  a.guardHeld=true;a.chargeStarted=null;if(a.state!=='guard')setState(a,'guard');return true;
 }
 function dodge(data={}){
  const a=player;if(!canAct(a)||time<a.dodgeReady||a.state==='dodge'||a.state==='power'||a.state==='hit'&&a.stateTime<.1)return false;
  if(a.state.startsWith('attack')&&a.stateTime>=a.action.spec.hitAt-.025&&a.stateTime<a.action.spec.activeEnd){if(a.action.spec.activeEnd-a.stateTime<=.16){a.queuedDodge={x:finite(data.x??data.direction?.x),z:finite(data.z??data.direction?.z),until:time+.18};return true;}return false;}
  let x=finite(data.x??data.direction?.x),z=finite(data.z??data.direction?.z),n=Math.hypot(x,z);if(n<.01){const f=forward(a.heading);x=f.x;z=f.z;n=1;}
  const dir=V(x/n,0,z/n),f=forward(a.heading),right=V(Math.cos(a.heading),0,-Math.sin(a.heading));
  const along=dir.x*f.x+dir.z*f.z,lateral=dir.x*right.x+dir.z*right.z;a.dodgeDirection=Math.abs(along)>=Math.abs(lateral)?along>=0?'forward':'back':lateral>0?'right':'left';
  a.dodgeReady=time+COMBAT_SPECS.player.dodgeCooldown;a.guardHeld=false;a.chargeStarted=null;a.queuedAttack=false;a.queuedDodge=null;setState(a,'dodge',COMBAT_SPECS.player.dodgeDuration,{direction:dir,id:++attackSerial});emit('dodge',a,null,{direction:{...dir},duration:a.stateDuration,invulnerableFrom:time+.045,invulnerableUntil:time+.285});return true;
 }
 function power(){const a=player;if(!canAct(a)||time<a.powerReady||!canCancel(a))return false;a.powerReady=time+COMBAT_SPECS.player.powerCooldown;a.guardHeld=false;a.chargeStarted=null;setState(a,'power',COMBAT_SPECS.player.powerDuration,{id:++attackSerial,direction:forward(a.heading),hits:new Set(),origin:{...a.position}});emit('power',a,null,{duration:a.stateDuration});return true;}
 function beginEnemyAttack(a){
  lastEnemyCommit=time;let spec=a.spec;const heading=facing(a,player),targetPoint={...player.position};a.heading=heading;
  if(a.type==='boss'){const phase=a.hp<=a.maxHp*.5?2:1;if(phase!==a.bossPhase){a.bossPhase=phase;emit('boss-phase',a,null,{phase});}a.attackCount=(a.attackCount||0)+1;const pattern=flatDistance(a.position,player.position)<3.15&&a.attackCount%2?'swing':'bell-wave';spec={...spec,windup:spec.windup*(phase===2?.84:1),hazardRadius:pattern==='swing'?2.9:4.5,pattern,phase};}
  const action={id:++attackSerial,heading,targetPoint,hits:new Set(),spec,echoDone:false};setState(a,'windup',spec.windup,action);
  emit('windup',a,player,{duration:spec.windup,hitAt:spec.windup+spec.hitAt,point:targetPoint,radius:spec.hazardRadius||.7,kind:a.type,pattern:spec.pattern||a.type,phase:spec.phase||1});
 }
 function enemyCanCommit(a){
  if(time-lastEnemyCommit<.28)return false;
  let count=0;for(const other of actors.values())if(other!==a&&other!==player&&canAct(other)&&['windup','attack'].includes(other.state)){
   count++;if((a.type==='oracle')===(other.type==='oracle'))return false;
  }
  return count<2;
 }
 function moveIntent(a,velocity,dt){a.desiredDelta.x+=velocity.x*dt;a.desiredDelta.y+=finite(velocity.y)*dt;a.desiredDelta.z+=velocity.z*dt;}
 function enemyStep(a,dt){
  if(!canAct(a)||!canAct(player))return;
  if(a.state==='exposed'){if(time+1e-8>=a.exposedUntil){a.posture=a.maxPosture;idle(a);a.aiCooldown=.55;emit('posture-restored',a,a,{amount:a.maxPosture});}return;}
  const spec=a.action?.spec||a.spec,old=a.stateTime;a.stateTime+=dt;a.aiCooldown=Math.max(0,a.aiCooldown-dt);
  if(a.state==='windup'){
   if(a.stateTime+1e-8>=spec.windup){const action=a.action;setState(a,'attack',spec.attack,action);emit('enemy-attack',a,player,{kind:a.type,duration:spec.attack});}return;
  }
  if(a.state==='attack'){
   if(a.type==='sentinel'){const f=forward(a.action.heading),u=clamp(a.stateTime/spec.attack,0,1);moveIntent(a,V(f.x*spec.chargeSpeed*(1-u*.4),0,f.z*spec.chargeSpeed*(1-u*.4)),dt);}
   const active=a.type==='sentinel'?a.stateTime>=spec.hitAt&&old<=spec.activeEnd:old<spec.hitAt&&a.stateTime+1e-9>=spec.hitAt;
   if(active&&!a.action.hits.has(player.id)){
    const center=a.type==='oracle'?a.action.targetPoint:a.position,radius=spec.hazardRadius||spec.reach;
    if(Math.abs(player.position.y-center.y)<1.5&&flatDistance(player.position,center)<=radius+player.radius&&(spec.pattern!=='swing'||dotFront(a,player)>.3)&&clearLine(V(center.x,center.y+1,center.z),chest(player),.1)){
     a.action.hits.add(player.id);hurt(player,spec.damage,spec.postureDamage,a,a.type==='oracle'?'spell':a.type==='porter'?'heavy':'melee');
    }
    if(a.type!=='sentinel')emit('hazard-impact',a,null,{point:{...center},radius,kind:a.type});
   }
   if(a.type==='boss'&&a.state==='attack'&&spec.phase===2&&spec.pattern==='bell-wave'&&!a.action.echoDone&&old<.72&&a.stateTime>=.72){a.action.echoDone=true;emit('hazard-impact',a,null,{point:{...a.position},radius:spec.hazardRadius,kind:'boss-echo'});if(Math.abs(player.position.y-a.position.y)<1.5&&flatDistance(player.position,a.position)<spec.hazardRadius+player.radius&&clearLine(chest(a),chest(player),.1))hurt(player,spec.damage*.55,spec.postureDamage*.5,a,'heavy');}
   if(a.state==='attack'&&a.stateTime+1e-8>=spec.attack){setState(a,'recover',spec.recover);emit('recover',a,null,{duration:spec.recover});}return;
  }
  if(a.state==='recover'||a.state==='hit'){if(a.stateTime+1e-8>=a.stateDuration){idle(a);a.aiCooldown=.3;}return;}
  const liveDistance=flatDistance(a.position,player.position),height=Math.abs(a.position.y-player.position.y),sees=liveDistance<spec.notice&&height<3.6&&clearLine(chest(a),chest(player),.18);
  if(sees){a.seenAt=time;a.awareUntil=time+2.4;a.lastSeenPosition={...player.position};}if(time>a.awareUntil||!a.lastSeenPosition){if(a.state!=='idle')idle(a);return;}
  // Search toward the last observable location. Cover never reveals live motion.
  const knownPosition=sees?player.position:a.lastSeenPosition,d=flatDistance(a.position,knownPosition);
  const desired=Math.atan2(a.position.x-knownPosition.x,a.position.z-knownPosition.z),turn=wrap(desired-a.heading);a.heading+=clamp(turn,-dt*(a.type==='porter'?1.5:2.8),dt*(a.type==='porter'?1.5:2.8));
  if(sees&&d<spec.reach&&height<1.6&&a.aiCooldown<=0&&enemyCanCommit(a)){beginEnemyAttack(a);return;}
  // The Carillonneur is bound to the bell. Its source has no gait clip.
  if(spec.speed===0){if(a.state!=='idle')idle(a);return;}
  const stop=a.type==='oracle'?spec.reach*.68:spec.reach*.75;
  if(d>stop){const f=forward(desired),side=a.type==='sentinel'&&d<4?Math.sin(time*.6+a.id.length)*.18:0;moveIntent(a,V((f.x+Math.cos(desired)*side)*spec.speed,0,(f.z-Math.sin(desired)*side)*spec.speed),dt);if(a.state!=='move')setState(a,'move');}
  else if(a.type==='oracle'&&d<4.2){const f=forward(desired);moveIntent(a,V(-f.x*spec.speed*.5,0,-f.z*spec.speed*.5),dt);if(a.state!=='move')setState(a,'move');}
  else if(a.state!=='idle')idle(a);
 }
 function playerStep(dt,input){
  const a=player;if(!a)return;if(!a.alive){a.stateTime+=dt;return;}const old=a.stateTime;a.stateTime+=dt;a.guardStrain=Math.max(0,a.guardStrain-dt*(time-a.lastDamageAt>1?12:3));
  if(a.state==='hit'){a.moveScale=.2;if(a.stateTime>=a.stateDuration)idle(a);return;}
  if(a.state==='dodge'){
   a.overrideMovement=true;const d=COMBAT_SPECS.player.dodgeDistance*(smooth(a.stateTime/a.stateDuration)-smooth(old/a.stateDuration));a.desiredDelta.x+=a.action.direction.x*d;a.desiredDelta.z+=a.action.direction.z*d;a.moveScale=0;
   if(a.stateTime+1e-8>=a.stateDuration)idle(a);return;
  }
  if(a.state==='power'){
   a.overrideMovement=true;const moveDuration=.27,d=COMBAT_SPECS.player.powerDistance*(smooth(a.stateTime/moveDuration)-smooth(old/moveDuration));a.desiredDelta.x+=a.action.direction.x*d;a.desiredDelta.z+=a.action.direction.z*d;a.moveScale=0;
   if(a.stateTime>=.12&&old<=.32){for(const target of actors.values()){if(target.team===a.team||!canAct(target)||a.action.hits.has(target.id))continue;const lineStart=V(a.action.origin.x,a.action.origin.y+1,a.action.origin.z),lineEnd=chest(a),p=chest(target);if(Math.abs(target.position.y-a.position.y)<1.6&&segmentDistance(p,lineStart,lineEnd)<target.radius+.8&&clearLine(chest(a),chest(target),.1)){a.action.hits.add(target.id);hurt(target,46,48,a,'power','resolved-travel');}}}
   if(a.state==='power'&&a.stateTime>=a.stateDuration)idle(a);return;
  }
  if(a.state.startsWith('attack')){
   const spec=a.action.spec;a.moveScale=a.stateTime<spec.hitAt?.55:a.stateTime<spec.activeEnd+.12?.25:.8;
   const end=spec.activeEnd+.12,delta=spec.travel*(smooth(a.stateTime/end)-smooth(old/end)),f=forward(a.action.heading);a.desiredDelta.x+=f.x*delta;a.desiredDelta.z+=f.z*delta;
   strikePlayer(a,old,a.stateTime);
   if(a.queuedDodge){const queued=a.queuedDodge;if(time>queued.until)a.queuedDodge=null;else if(a.stateTime>=spec.activeEnd){a.queuedDodge=null;dodge(queued);return;}}
   if(a.queuedAttack){const queued=a.queuedAttack;if(time>queued.until)a.queuedAttack=false;else if(a.stateTime>=spec.cancelAt){a.queuedAttack=false;beginAttack(queued.heavy,queued.preparedTime,queued.heading);return;}}
   if(a.stateTime+1e-8>=a.stateDuration){const queue=a.queuedAttack;a.queuedAttack=false;idle(a);if(queue)beginAttack(queue.heavy);}return;
  }
  a.moveScale=a.guardHeld?.48:a.state==='charge'?.4:1;
  if(a.chargeStarted!==null&&a.state!=='charge')setState(a,'charge',.6);
 }
 function step(dt,input={}){
  if(disposed||!Number.isFinite(dt)||dt<=0||dt>.25)return false;
  for(const a of actors.values()){a.desiredDelta=V();a.stepDuration=dt;a.overrideMovement=false;}
  if(typeof input.guardHeld==='boolean'){if(input.guardHeld!==lastInputGuard||player?.guardHeld!==input.guardHeld)setGuard(input.guardHeld,input.guardHeld&&!lastInputGuard);lastInputGuard=input.guardHeld;}
  let left=dt;while(left>1e-10){const slice=Math.min(left,1/120);time+=slice;playerStep(slice,input);for(const a of actors.values())if(a!==player){if(!a.alive||a.pacified)a.stateTime+=slice;else enemyStep(a,slice);}left-=slice;}
  return true;
 }
 function command(type,data={}){
  if(disposed||typeof type!=='string')return false;
  if(type==='attack')return beginAttack(!!data.heavy,0,data.heading);
  if(type==='heavy')return beginAttack(true,0,data.heading);
  if(type==='dodge')return dodge(data);
  if(type==='power')return power();
  if(type==='guard')return setGuard(data.active!==false);
  if(type==='attack-start'){if(!canAct(player))return false;if(!canCancel(player)){if(!player.state.startsWith('attack')||player.action.spec.cancelAt-player.stateTime>.25)return false;player.chargeStarted=time;return true;}player.chargeStarted=time;setState(player,'charge',.6);return true;}
  if(type==='attack-release'){if(!player||player.chargeStarted===null)return false;const held=time-player.chargeStarted,heavy=held>=.40;player.chargeStarted=null;return beginAttack(heavy,heavy?.36:0,data.heading);}
  if(type==='clear-input'){if(!player)return false;player.chargeStarted=null;player.queuedAttack=false;player.queuedDodge=null;player.guardHeld=false;if(['charge','guard'].includes(player.state))idle(player);return true;}
  if(type==='cancel-charge'){if(player)player.chargeStarted=null;if(player?.state==='charge')idle(player);return true;}
  return false;
 }
 function reset({player:definition,enemies=[]}={}){actors.clear();history.length=0;time=0;eventSerial=attackSerial=0;lastInputGuard=false;lastEnemyCommit=-Infinity;disposed=false;for(const k of Object.keys(stats))stats[k]=0;player=definition?makeActor({...definition,id:definition.id||'player'},true):null;if(player)actors.set(player.id,player);for(const def of enemies)addEnemy(def);return snapshot();}
 function addEnemy(def){const actor=makeActor(def);if(actors.has(actor.id))throw Error('Duplicate combat id');actors.set(actor.id,actor);return snapshotActor(actor,time);}
 function setActorPose(id,pose){const a=actors.get(id);if(!a||!pose)return false;const p=pose.position||pose;if(['x','y','z'].every(k=>Number.isFinite(p[k]))){a.lastPosition={...a.position};a.position=clonePoint(p);}if(Number.isFinite(pose.heading)&&(!a.action||a===player&&['idle','guard','charge'].includes(a.state)))a.heading=pose.heading;if(typeof pose.grounded==='boolean')a.grounded=pose.grounded;return true;}
 function setWeaponSamples(id,value){const a=actors.get(id);if(!a)return false;a.weaponSamples=value;return true;}
 function movement(id){const a=actors.get(id);if(!a)return null;const dt=a.stepDuration||1/60;return{override:a!==player||a.overrideMovement||['dodge','power'].includes(a.state),velocity:V(a.desiredDelta.x/dt,a.desiredDelta.y/dt,a.desiredDelta.z/dt),displacement:{...a.desiredDelta},speedScale:a.moveScale};}
 function pacify(id){const a=actors.get(id);if(!canAct(a))return false;a.pacified=true;a.guardHeld=false;a.action=null;setState(a,'released');emit('pacified',player,a);return true;}
 function setActive(id,active){const a=actors.get(id);if(!a)return false;a.active=!!active;a.enabled=a.active;if(!a.active){idle(a);a.desiredDelta=V();}return true;}
 function snapshot(){return{time,player:player?snapshotActor(player,time):null,actors:[...actors.values()].map(a=>snapshotActor(a,time)),stats:{...stats},events:history.slice()};}
 return{reset,addEnemy,step,command,setActorPose,setWeaponSamples,movement,pacify,setActive,getActor:id=>{const a=actors.get(id);return a?snapshotActor(a,time):null;},snapshot,removeActor:id=>id!==player?.id&&actors.delete(id),dispose(){actors.clear();history.length=0;player=null;disposed=true;},get time(){return time;}};
}
