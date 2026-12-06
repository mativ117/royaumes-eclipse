import {createPhysics} from './physics.mjs?v=2.0-sequence-6';
import {buildPassageWorld} from './world.mjs?v=2.0-sequence-6';
import {loadActors} from './actors.mjs?v=2.0-sequence-6';
import {createCombat} from './combat.mjs?v=2.0-sequence-6';
import {createUI} from './ui.mjs?v=2.0-sequence-6';
import {createPassageAudio} from './audio.mjs?v=2.0-sequence-6';
import {createEffects} from './fx.mjs?v=2.0-sequence-6';
import {createCameraRig} from './camera.mjs?v=2.0-sequence-6';
import {createOpening} from './opening.mjs?v=2.0-sequence-6';
import {bakePassageEnvironment} from './lighting.mjs?v=2.0-sequence-6';
import {createTargeting,headingTo} from './targeting.mjs?v=2.0-sequence-6';
import {createLocomotion,createRenderBudget} from './presentation.mjs?v=2.0-sequence-6';
import {createSerment,applySerment,getSermentRoutes} from './core/serment.mjs?v=2.0-sequence-6';
const REVIEW=new URLSearchParams(location.search).get('review')==='1';
const T=window.THREE,VERSION='2.0-sequence-6',KEY='eclipse.passage.checkpoint.v2';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const canvas=document.querySelector('#world');
let renderer,scene,camera,world,physics,library,audio,combat,fx,state='loading',last=0,accumulator=0,settings,ready=false;
let encounterStarted=false,lastFeedback='',feedbackUntil=0,feedbackPriority=0;
const targeting=createTargeting({isClear:(a,b)=>!physics?.sweepSphere(a,b,.12,{excludeActors:true})});
let actors=new Map(),bodies=new Set(),poses=new Map(),serments=new Map(),clock=0,stage='arrival',metIria=false,spokeSorel=false,waveStarted=false,bossStarted=false,waveReady=false,bossReady=false,checkpoint=null,subtitle=null,subtitleUntil=0,primaryResolved=false,ending=false,primaryOutcome=null,stepDistance=0,npcPath=[],npcIndex=0,lisePath=[],liseIndex=0,activeInteraction=null,failures=[];
const cameraRig=createCameraRig({sweep:(...args)=>physics.sweepSphere(...args)});let cameraState=null;
const opening=createOpening({onCue:onOpeningCue});
const locomotion=createLocomotion(),renderBudget=createRenderBudget();let appliedQuality=null,shadowDirty=true,environmentTarget=null;
let yaw=0,pitch=.25,heading=0;const ray=new T.Raycaster(),pointer=new T.Vector2(),plane=new T.Plane(),aimPoint=new T.Vector3(),cameraTarget=new T.Vector3(),cameraDesired=new T.Vector3();
const ui=createUI({onBeginEncounter:beginEncounter,onStart:()=>startRun(false),onContinue:()=>startRun(true),onRestart:()=>startRun(!!readCheckpoint()),onMenu:()=>{combat?.command('clear-input');state='menu';ui.clearInput();audio?.setState({paused:true});accumulator=0;ui.setResumeAvailable(!!readCheckpoint());},onPause:()=>pause(),onResume:()=>resume(),onSettings:s=>applySettings(s),onAction:action});
settings=ui.getSettings();
function feedback(text,priority=1,seconds=1.5){if(clock<feedbackUntil&&priority<feedbackPriority)return;lastFeedback=text;feedbackPriority=priority;feedbackUntil=clock+seconds;}
function say(speaker,text,seconds=6){subtitle={speaker,text};subtitleUntil=clock+seconds;ui.say(subtitle);}
function onOpeningCue(e){
 const door=[-5.7,1.8,2.6];
 if(e.name==='approach')ui.chapter(true);
 if(e.name==='name'){world.callName();audio.play('name-call',{position:door,intensity:.7});}
 if(e.name==='refuse'){world.callName();audio.play('door-refuse',{position:door,intensity:.7});ui.chapter(false);}
 if(e.name==='iria'&&!metIria)say('IRIA','Lise. C’est son nom. Hier, elle ouvrait cette porte.',5);
 if(e.name==='inscription'&&!metIria)say('GRAVÉ DANS LA PIERRE','Un nom pour une porte. Une vie pour un passage.',4);
 if(e.name==='thread'&&!metIria)say('IRIA','Ce fil retient ma sœur là-haut. Aidez-moi à la ramener.',6);
 if(e.name==='released'||e.name==='broken'){ui.chapter(false);applyWorld(world.setNameDoorState(e.name));audio.play(e.name==='released'?'mechanism':'door-refuse',{position:door,intensity:.9});}
}
function readCheckpoint(){try{const raw=localStorage.getItem(KEY);if(!raw||raw.length>8000)return null;const p=JSON.parse(raw);if(p.version!==2||!['released','broken'].includes(p.resolution))return null;const r=applySerment(p.serment,{type:'advance',to:p.serment.time});if(!r.ok||r.state.resolution!==p.resolution)return null;return p;}catch{return null;}}
function saveCheckpoint(){const s=serments.get('guardian');if(!s?.resolution)return;try{localStorage.setItem(KEY,JSON.stringify({version:2,resolution:s.resolution,serment:s}));}catch{}ui.setResumeAvailable(true);}
function applySettings(s){settings=s;if(renderer&&appliedQuality!==s.quality){appliedQuality=s.quality;renderer.setPixelRatio(renderBudget.configure(s.quality==='light'?1:Math.min(devicePixelRatio||1,1.5),s.quality==='light'));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;shadowDirty=true;world?.setQuality(s.quality==='light'?'light':'standard');if(s.quality!=='light'&&!environmentTarget)environmentTarget=bakePassageEnvironment(T,renderer);scene.environment=s.quality==='light'?null:environmentTarget.texture;}fx?.setOptions({reducedMotion:s.reducedMotion});audio?.setVolume(s.volume);}
function applyWorld(changes){for(const c of changes)physics.setColliderEnabled(c.id,c.enabled);}
function addVisual(id,role,position,{npc=false,tint,hideWeapon=false}={}){const a=library.spawn(role,{id,tint,hideWeapon});scene.add(a.root);a.setPosition(position);actors.set(id,a);if(!npc){const dimensions=role==='porter'?{radius:.82,height:2.7}:role==='carillonneur'?{radius:.75,height:3}:role==='player'?{radius:.36,height:2.05}:{radius:.44,height:2};physics.addActor({id,position,...dimensions});bodies.add(id);}poses.set(id,{previous:{...position},current:{...position},velocity:{x:0,y:0,z:0}});return a;}
function initialSerment(id,enemy,personName){return createSerment({id,guardianId:enemy.id,personId:personName.toLowerCase(),personName,passageId:id==='guardian'?'passerelle-du-carillon':'dernier-seuil',guardianPosition:enemy.position,maxHealth:enemy.maxHp,maxPosture:enemy.maxPosture,releaseRange:2.6,exposedDuration:1.5});}
function clearRun(){if(combat)combat.dispose();for(const a of actors.values())a.dispose();actors.clear();poses.clear();if(physics){for(const id of bodies)physics.removeActor(id);}bodies.clear();fx?.clear();serments.clear();targeting.reset();}
async function startRun(resumeFromSave){if(!ready)return;void audio.unlock();audio.setVolume(settings.volume);state='preparing';ui.clearInput();clearRun();clock=0;accumulator=0;last=performance.now();heading=yaw=0;pitch=.25;locomotion.reset();subtitle=null;subtitleUntil=0;metIria=spokeSorel=waveStarted=bossStarted=primaryResolved=ending=false;primaryOutcome=null;npcPath=[];npcIndex=0;lisePath=[];liseIndex=0;stepDistance=0;
 encounterStarted=false;lastFeedback='';feedbackUntil=feedbackPriority=0;checkpoint=resumeFromSave?readCheckpoint():null;if(!resumeFromSave){try{localStorage.removeItem(KEY);}catch{}ui.setResumeAvailable(false);}
 opening.reset(checkpoint?.resolution);ui.chapter(false);applyWorld(world.setNameDoorState(checkpoint?.resolution||'closed'));applyWorld(world.setBridgeState('bound'));applyWorld(world.setExitOpen(false));
 const spawn=checkpoint?{x:6,y:3,z:-25}:world.anchors.spawn;
 addVisual('player','player',spawn);addVisual('iria','iria',checkpoint?{x:3,y:3,z:-25.4}:world.anchors.iria,{npc:false,hideWeapon:true});addVisual('lise','iria',world.anchors.lise,{npc:false,tint:'#ded0ae',hideWeapon:true});addVisual('sorel','sorel',world.anchors.sorel,{npc:true});
 const enemies=[];if(!checkpoint){addVisual('guardian','sentinel',world.anchors.sentinel);enemies.push({id:'guardian',type:'sentinel',position:world.anchors.sentinel,health:150,maxPosture:60,heading:Math.PI,active:false});}
 combat=createCombat({isClear:(a,b,r)=>!physics.sweepSphere(a,b,r,{excludeActors:true}),getWeaponPoints:id=>actors.get(id)?.getWeaponPoints(),onEvent:onCombatEvent});combat.reset({player:{id:'player',position:spawn,health:150},enemies});
 if(checkpoint){const s=Object.freeze({...checkpoint.serment,time:0});serments.set('guardian',s);primaryResolved=metIria=encounterStarted=true;primaryOutcome=s.resolution;stage='crossing';applyWorld(world.setBridgeState(primaryOutcome));setCompanionPath();setLisePath(primaryOutcome);say('IRIA',primaryOutcome==='released'?'Le pont tient. Lise peut encore nous rejoindre.':'Le fil est rompu. Le chemin de l’ouest reste sûr.');}
 else{serments.set('guardian',initialSerment('guardian',combat.getActor('guardian'),'Lise'));stage='arrival';ui.say('');}
 for(let i=0;i<3;i++){for(const id of bodies)physics.moveActor(id,{x:0,y:0,z:0},1/60);physics.step(1/60);}for(const id of bodies){const q=physics.getActor(id);poses.set(id,{previous:{...q.position},current:{...q.position},velocity:{...q.velocity}});if(combat.getActor(id))combat.setActorPose(id,q);}
 state='playing';ui.showPlaying();audio.setState({paused:false,combat:0,tension:0,resolution:null});updateViews(0);snapCamera();updateHUD();
 // The entrance only paid for its selected hero and first encounter. These are
 // fetched after the user starts; no distant boss delays the main menu.
 Promise.all([library.ensure('oracle'),library.ensure('porter')]).then(()=>waveReady=true).catch(e=>{failures.push(String(e));say('LE PASSAGE','Les gardiens du Carillon ne sont pas encore prêts. Vous pouvez revenir au refuge.');});
 library.ensure('carillonneur').then(()=>bossReady=true).catch(e=>{failures.push(String(e));});
}
function advanceSerments(time){for(const[id,s]of serments){if(time>=s.time){const r=applySerment(s,{type:'advance',to:time});if(r.ok)serments.set(id,r.state);}}}
function onCombatEvent(e){advanceSerments(e.time);
 const receiver=actors.get(e.target),sender=actors.get(e.source),from=combat?.getActor(e.source),to=combat?.getActor(e.target);
 const side=from&&to?Math.sign(Math.cos(to.heading)*(from.position.x-to.position.x)-Math.sin(to.heading)*(from.position.z-to.position.z))||1:1;
 if(e.type==='contact')receiver?.react(['heavy','power'].includes(e.kind)?'heavy':'impact',{direction:side,intensity:Math.min(1.3,(e.damage||20)/25)});
 if(e.type==='block'){receiver?.react('block');sender?.react('rebound',{direction:-side});}
 if(e.type==='parry'){sender?.react('parry');receiver?.react('parried',{direction:side});}
 if(e.type==='parry')feedback('Parade ! Attache affaiblie.',3);
 if(e.type==='block'&&e.target==='player')feedback('Garde : coup bloqué. Pressez à l’impact pour parer.',1);
 if(e.type==='posture-hit'&&e.source==='player')feedback(`Attache −${Math.ceil(e.amount)}`,2);
 if(e.type==='contact'&&e.target==='player')feedback(`Touché · −${Math.ceil(e.damage)} PV`,3);
 if(e.type==='contact'&&e.source==='player')feedback(`Contact · −${Math.ceil(e.damage)} PV`,2);
 if(e.type==='exposed')feedback(serments.has(e.target)?'Fil ouvert : approchez et choisissez Délier.':'Ennemi déséquilibré : une ouverture.',4,1.5);
 if(e.type==='miss'&&e.source==='player')feedback('Manqué · ajustez portée et angle.',1);
 if(e.type==='contact'&&['heavy','power'].includes(e.kind)&&e.target!=='player')fx.cancel(e.target);
if(e.type==='dodge')fx.burst({...e.position,y:e.position.y-1},'dodge');if(e.type==='windup'){const warningSource=combat?.getActor(e.source),origin=warningSource?.position||e.position;audio.play('warning',{position:origin&&[origin.x,origin.y,origin.z],sourceRole:warningSource?.type,intensity:.65});const point=warningSource?.type==='oracle'?(e.point||e.targetPoint):warningSource?.position;
 const seconds=e.phase===2&&e.pattern==='bell-wave'?e.duration+.72:e.hitAt??e.duration??1;
 if(point)fx.telegraph(e.source,point,e.radius||2,seconds,{kind:warningSource?.type,heading:warningSource?.heading||0});}
 if(['parry','exposed','death','pacified'].includes(e.type))fx.cancel(e.target);
 if(e.type==='recover')fx.cancel(e.source);
 if(e.type==='hazard-impact'){const q=e.point;fx.burst(q,'ground',.5);audio.play('stone-hit',{position:q&&[q.x,q.y,q.z],kind:'heavy',material:'stone',sourceRole:e.kind,actorId:e.source,intensity:.5});}

 const target=e.target&&combat?.getActor(e.target),source=e.source&&combat?.getActor(e.source);
 if(['contact','damage','hit'].includes(e.type)){fx.burst(e.position,e.target==='player'?'hurt':'hit');audio.play(e.target==='player'?'hurt':'hit',{position:e.position&&[e.position.x,e.position.y,e.position.z],damage:e.damage,intensity:.7,kind:e.kind||(source?.action?.heavy?'heavy':'melee'),material:target?.type==='oracle'?'stone':'metal',sourceRole:source?.type,actorId:e.source});}
 if(['parry','block'].includes(e.type)){fx.burst(e.position,e.type);audio.play(e.type,{position:e.position&&[e.position.x,e.position.y,e.position.z],kind:e.kind,sourceRole:source?.type,actorId:e.source});}
 if(['attack-start','attack','power','dodge'].includes(e.type))audio.play(e.type==='attack-start'?'attack':e.type,{position:e.position&&[e.position.x,e.position.y,e.position.z],kind:e.kind,sourceRole:source?.type,actorId:e.source});
 if(serments.has(e.target)){
  let s=serments.get(e.target);if(!s.resolution){let cmd=null;if(e.type==='posture-hit')cmd={type:'posture-hit',amount:e.amount,at:s.time};if(['damage','contact'].includes(e.type)&&e.damage>0)cmd={type:'damage',amount:e.damage,at:s.time};if(e.type==='death'&&s.phase!=='broken')cmd={type:'damage',amount:s.guardian.health,at:s.time};if(cmd){const r=applySerment(s,cmd);if(r.ok){serments.set(e.target,r.state);if(r.state.resolution)resolveSerment(e.target,r.state.resolution);}}}
 }
 if(e.type==='death'&&e.target==='player')finish(false);
 if(e.type==='boss-phase')say('LE CARILLONNEUR','Le dernier accord appelle une seconde onde. Restez mobile.',4);
}
function resolveSerment(id,resolution){if(id==='guardian'){primaryResolved=true;primaryOutcome=resolution;stage='crossing';applyWorld(world.setBridgeState(resolution));setCompanionPath();opening.resolve(resolution);setLisePath(resolution);audio.setState({resolution});say(resolution==='released'?'IRIA':'SOREL',resolution==='released'?'La porte reconnaît Lise. Le pont peut la laisser partir.':'Le contrepoids a cédé. En bas, vers la galerie de l’ouest !',8);saveCheckpoint();}
 else if(id==='carillonneur'){applyWorld(world.setExitOpen(true));stage='carillon';say('IRIA',resolution==='released'?'Il a posé son fardeau. Accordons enfin le Carillon.':'La dernière attache s’est tue. Ne laissons pas sa voix disparaître.',7);}
}
function setCompanionPath(){const approach=world.navPaths.approach.slice();npcPath=[...approach,...(primaryOutcome==='broken'?world.navPaths.detour:world.navPaths.bridge)];const p=poses.get('iria')?.current;if(p&&p.y>2)npcPath=npcPath.filter(q=>q.y>=2.9);npcIndex=0;if(p&&npcPath.length){let best=Infinity;for(let i=0;i<npcPath.length;i++){const d=dist(p,npcPath[i]);if(d<best){best=d;npcIndex=i;}}}}
function release(id){const a=combat.getActor('player');let s=serments.get(id);if(!a?.alive||!s)return false;const r=applySerment(s,{type:'release',actor:a.position});if(!r.ok)return false;serments.set(id,r.state);combat.pacify(id);resolveSerment(id,'released');fx.burst({...s.guardian.position,y:s.guardian.position.y+1},'parry');return true;}
function targetInteraction(){const p=poses.get('player')?.current;if(!p)return null;for(const[id,s]of serments)if(s.phase==='exposed'&&dist(p,s.guardian.position)<s.config.releaseRange+.05)return{kind:'release',id,label:id==='guardian'?'Délier le serment de Lise':'Délier le Carillonneur',run:()=>release(id)};
 if(dist(p,poses.get('iria')?.current||world.anchors.iria)<2.7&&!metIria)return{label:'Écouter Iria',run:()=>{metIria=true;stage='approach';say('IRIA','Le fil remonte vers la passerelle. Sorel connaît encore ce mécanisme.');}};
 if(!primaryResolved&&!encounterStarted&&(dist(p,world.anchors.sorel)<2.8||dist(p,world.anchors.sentinel)<3.8))return{kind:'lesson',label:'Comprendre le serment',run:()=>{spokeSorel=true;ui.openObjective();}};
 if(dist(p,world.anchors.sorel)<2.8)return{label:'Écouter Sorel',run:()=>ui.openObjective()};
 if(stage==='carillon'&&dist(p,world.anchors.carillon)<3.2)return{label:'Accorder le Carillon',run:()=>finish(true)};
 if(primaryResolved&&primaryOutcome==='broken'&&dist(p,poses.get('lise')?.current||world.anchors.lise)<2.7)return{label:'Rassurer Lise',run:()=>say('LISE','Je vous entends. Prenez le passage de l’ouest. Je suivrai sa voix.')};return null;}
function beginEncounter(){
 const player=combat?.getActor('player');if(!player||primaryResolved||dist(player.position,world.anchors.sentinel)>13){resume();return;}
 encounterStarted=true;stage='approach';combat.setActive('guardian',true);const target=targeting.acquire(player,combat.snapshot().actors);
 if(target){heading=headingTo(player.position,target.position);combat.setActorPose('player',{position:player.position,heading});}
 ui.closeObjective(false);resume();feedback('Garde : bloque · à l’impact : parade.',1,3);updateHUD();
}
function prepareTarget(){const player=combat.getActor('player'),target=targeting.acquire(player,combat.snapshot().actors);if(target){heading=headingTo(player.position,target.position);combat.setActorPose('player',{position:player.position,heading});}return target;}
function action(type){
 if(state!=='playing'||!combat)return;
 if(type==='pause'){pause();return;}
 if(type==='attack-cancel'){combat.command('cancel-charge');return;}
 if(type==='interact'){targetInteraction()?.run();audio.play('interact');return;}
 if(type==='target'){const player=combat.getActor('player');const t=targeting.toggle(player,combat.snapshot().actors);if(!t)yaw=player.heading;feedback(t?'Cible verrouillée. Glissez pour regarder.':'Cible libérée.',0);return;}
 if(!encounterStarted&&!primaryResolved&&['attack-start','guard-start','power'].includes(type)&&dist(combat.getActor('player').position,world.anchors.sentinel)<13){ui.openObjective();return;}
 if(['attack-start','attack-release','guard-start','power'].includes(type))prepareTarget();
 if(type==='guard-start'||type==='guard-end'){if(!combat.command('guard',{active:type==='guard-start'}))feedback('Terminez le geste pour reprendre la garde.',0);return;}
 if(type==='dodge'){const v=moveIntent();if(!combat.command('dodge',Math.hypot(v.x,v.z)>.1?v:{x:Math.sin(heading),z:Math.cos(heading)}))feedback('Esquive indisponible pendant ce geste.',0);return;}
 if(!combat.command(type,{heading})&&['attack-start','attack-release','power'].includes(type))feedback(type==='power'?'Traversée indisponible.':'Geste engagé · attendez la reprise.',0);
}

function moveIntent(){const x=ui.input.moveX||0,z=ui.input.moveZ||0;return{x:x*Math.cos(yaw)+z*Math.sin(yaw),z:z*Math.cos(yaw)-x*Math.sin(yaw)};}
function pause(){if(state!=='playing')return;combat?.command('clear-input');state='paused';ui.showPause();audio?.setState({paused:true});ui.clearInput();accumulator=0;}
function resume(){if(state!=='paused')return;state='playing';ui.showPlaying();audio?.setState({paused:false});last=performance.now();accumulator=0;}
function finish(won){if(ending)return;combat?.command('clear-input');ending=true;state=won?'complete':'dead';ui.clearInput();audio.setState({paused:!won,combat:0,resolution:won?'victory':null});ui.showEnd({title:won?'Un nom peut encore passer.':'Le fil n’est pas encore rompu.',text:won?(primaryOutcome==='released'?'Lise est reconnue et la passerelle tient. Iria emporte la voix du Carillon vers les jardins.':'Le pont est perdu, mais le détour a tenu. Iria connaît désormais le prix d’une attache brisée.'):'Reprenez depuis le refuge, ou recommencez pour tenter une autre résolution.'});}
function activateWave(){if(waveStarted||!waveReady)return;waveStarted=true;stage='encounter';for(const[id,role,anchor]of[['oracle','oracle','oracle'],['porter','porter','porter'],['final-guard','sentinel','finalSentinel']]){addVisual(id,role,world.anchors[anchor]);combat.addEnemy({id,type:role,position:world.anchors[anchor],heading:Math.PI});}say('IRIA','L’Oracle tient l’accord, le Porte-Ancre ferme l’espace. Ne les laissez pas choisir votre place.',7);}
function activateBoss(){if(bossStarted||!bossReady)return;audio.play('carillon-call',{position:[0,8,-70.8],intensity:1});bossStarted=true;stage='boss';addVisual('carillonneur','carillonneur',world.anchors.carillonneur);const boss=combat.addEnemy({id:'carillonneur',type:'boss',position:world.anchors.carillonneur,heading:Math.PI,health:340,maxPosture:100});serments.set('carillonneur',initialSerment('carillonneur',boss,'Iria'));say('LE CARILLONNEUR','Si je lâche l’accord, qui se souviendra de vous ?',7);}
function fixedStep(dt){const p=combat.getActor('player');if(!p?.alive)return;const intent=moveIntent(),n=Math.hypot(intent.x,intent.z),wantedSpeed=ui.input.guardHeld?2.1:4.4;const desired={x:intent.x*wantedSpeed,z:intent.z*wantedSpeed};
 let wantedHeading=n>.12?Math.atan2(-intent.x,-intent.z):heading;const locked=targeting.update(dt,p,combat.snapshot().actors);if(locked)wantedHeading=headingTo(p.position,locked.position);heading+=wrap(wantedHeading-heading)*(1-Math.exp(-dt*15));combat.setActorPose('player',{position:p.position,heading});
 updateViews(dt);combat.step(dt,{guardHeld:ui.input.guardHeld});advanceSerments(combat.time);clock=combat.time;
 const snaps=combat.snapshot().actors;for(const a of snaps){if(!bodies.has(a.id))continue;const pose=poses.get(a.id);pose.previous={...pose.current};if(!a.alive&&a.actionTime>1.45){physics.removeActor(a.id);bodies.delete(a.id);pose.velocity={x:0,y:0,z:0};continue;}const m=combat.movement(a.id);let v=m.override?m.velocity:{x:desired.x*m.speedScale,z:desired.z*m.speedScale,y:0};if(a.id==='player'){const controlled=locomotion.next(dt,v,m.override);if(!m.override)v={x:controlled.x+m.velocity.x,y:0,z:controlled.z+m.velocity.z};}if(!a.alive||a.pacified)v={x:0,y:0,z:0};const q=physics.moveActor(a.id,v,dt);if(a.id==='player'&&!m.override)locomotion.resolved({x:q.velocity.x-m.velocity.x,z:q.velocity.z-m.velocity.z});pose.previousHeading=pose.heading??a.heading;pose.heading=a.heading;pose.current={...q.position};pose.velocity={...q.velocity};combat.setActorPose(a.id,q);if(a.alive&&q.position.y<world.fallY&&a.id==='player')finish(false);if(serments.has(a.id)&&!serments.get(a.id).resolution){const s=serments.get(a.id),r=applySerment(s,{type:'guardian-pose',position:q.position,at:s.time});if(r.ok)serments.set(a.id,r.state);}}
 opening.step(dt,{near:dist(p.position,world.anchors.iria)<8});moveCompanion(dt);physics.step(dt);const now=combat.getActor('player');if(!now)return;if(!metIria&&now.position.z<-5){metIria=true;stage='approach';say('IRIA','Suivez le fil jusqu’au gardien. Le nom de Lise est retenu là-haut.');npcPath=world.navPaths.approach.slice();npcIndex=0;}if(metIria&&npcPath.length===0&&!primaryResolved){npcPath=world.navPaths.approach.slice();npcIndex=0;}
 if(primaryResolved&&now.position.z<-49)activateWave();if(waveStarted&&!bossStarted&&['oracle','porter','final-guard'].every(id=>!combat.getActor(id)?.alive||combat.getActor(id)?.pacified))activateBoss();
 const moved=Math.hypot(poses.get('player').velocity.x,poses.get('player').velocity.z)*dt;stepDistance+=moved;if(stepDistance>.9&&physics.getActor('player').grounded){stepDistance=0;audio.play('step',{position:[now.position.x,now.position.y,now.position.z],intensity:.4,material:physics.raycast({x:now.position.x,y:now.position.y+.2,z:now.position.z},{x:now.position.x,y:now.position.y-.2,z:now.position.z},{excludeActors:true})?.colliderId==='bridge-deck'?'wood':'stone'});}if(subtitle&&clock>subtitleUntil){subtitle=null;ui.say('');}updateHUD();}
function setLisePath(outcome){
 liseIndex=0;lisePath=world.navPaths.liseReturn.slice();if(outcome==='released')lisePath.push(world.anchors.nameDoorInside);
}
function moveNPC(id,path,index,dt,speed=2.2,arrival=.2){
 const pose=poses.get(id);if(!pose||!bodies.has(id))return index;pose.previous={...pose.current};let v={x:0,y:0,z:0};
 if(index<path.length){const q=path[index],dx=q.x-pose.current.x,dz=q.z-pose.current.z,d=Math.hypot(dx,dz);if(d<arrival)index++;else{v.x=dx/d*Math.min(speed,d/dt);v.z=dz/d*Math.min(speed,d/dt);}}
 const q=physics.moveActor(id,v,dt);pose.current={...q.position};pose.velocity={...q.velocity};return index;
}
function moveCompanion(dt){
 if(!metIria&&opening.performance.approaching)moveNPC('iria',[world.anchors.doorTouch],0,dt,1.7,.06);
 else{const p=poses.get('player')?.current,q=poses.get('iria')?.current,allowed=p&&q&&(dist(p,q)<13||p.z<q.z);npcIndex=moveNPC('iria',allowed?npcPath:[],npcIndex,dt,2.7);}
 if(primaryResolved)liseIndex=moveNPC('lise',lisePath,liseIndex,dt,1.9);
}
function updateViews(dt){const snaps=combat?.snapshot().actors||[];for(const a of snaps){const pose=poses.get(a.id),view=actors.get(a.id);if(!view||!pose)continue;view.update(dt,{...a,position:pose.current,actualVelocity:pose.velocity,state:!a.alive?'death':a.state==='idle'&&Math.hypot(pose.velocity.x,pose.velocity.z)>.15?'move':a.state});}for(const id of['iria','sorel','lise']){const view=actors.get(id),pose=poses.get(id);if(!view||!pose)continue;const v=pose.velocity,performance=opening.performance,reach=id==='iria'&&!metIria?performance.reaching:0;view.update(dt,{position:pose.current,actualVelocity:v,heading:Math.hypot(v.x,v.z)>.1?Math.atan2(-v.x,-v.z):id==='iria'&&!metIria?0:Math.PI,state:id==='lise'&&!primaryResolved?'guard':'idle',grounded:true,reachTarget:reach?{x:-5.65,y:1.55,z:3.02}:null,reachWeight:reach});}}
function objective(){if(!primaryResolved&&!encounterStarted&&metIria)return{title:'Préparer le premier combat',detail:'Approchez le gardien ou Sorel. Ouvrez Objectif et aide pour commencer en sécurité.'};if(!primaryResolved)return metIria?{title:'Affaiblir, puis délier',detail:'Parez ou frappez le bouclier.'}:{title:'La porte a oublié Lise',detail:'Approchez Iria sous les voiles.'};if(!waveStarted)return{title:primaryOutcome==='broken'?'Le passage de l’ouest':'Porter la voix',detail:primaryOutcome==='broken'?'Le pont a cédé. Suivez la galerie à gauche.':'Traversez la passerelle vers le Carillon.'};if(!bossStarted)return{title:'Les trois gardiens',detail:'Lisez leurs rôles et ouvrez leur formation.'};if(stage==='carillon')return{title:'Accorder le Carillon',detail:'Rejoignez Iria au dernier seuil.'};return{title:'Le dernier serment',detail:'Le Carillonneur peut être vaincu ou délié.'};}
function updateHUD(){
 const p=combat?.getActor('player');if(!p)return;activeInteraction=targetInteraction();
 const selected=targeting.id&&combat.getActor(targeting.id),candidate=selected||targeting.preview(p,combat.snapshot().actors);
 const names={guardian:'Gardien du nom',oracle:'Oracle',porter:'Porte-Ancre','final-guard':'Sentinelle',carillonneur:'Carillonneur'};
 const target=candidate?{...candidate,name:names[candidate.id]||candidate.type,poiseLabel:serments.has(candidate.id)?'Attache':'Équilibre',locked:candidate.id===targeting.id,exposed:serments.get(candidate.id)?.phase==='exposed',remaining:candidate.exposedUntil-clock,canRelease:activeInteraction?.kind==='release'&&activeInteraction.id===candidate.id}:null;
 ui.updateHUD({hp:p.hp,maxHp:p.maxHp,area:p.position.z<-49?'LE CARILLON':p.position.y>2?'LA PASSERELLE DES NOMS':'LE SEUIL DES VOILES',objective:objective(),lessonAvailable:!primaryResolved&&!encounterStarted&&dist(p.position,world.anchors.sentinel)<13,interaction:activeInteraction?{label:activeInteraction.label,id:activeInteraction.id,kind:activeInteraction.kind}:null,target,feedback:clock<feedbackUntil?lastFeedback:'',cooldowns:{dodge:p.dodgeCooldown,power:p.powerCooldown}});
}

function snapCamera(){cameraRig.reset();const p=poses.get('player')?.current||world.anchors.spawn;cameraTarget.set(p.x,p.y+1.25,p.z-1);camera.position.set(p.x+2.2,p.y+4.4,p.z+7.5);camera.lookAt(cameraTarget);}
function renderFrame(dt,alpha){const p=poses.get('player');if(p){for(const[id,pose]of poses){const view=actors.get(id);if(view){view.root.position.set(T.MathUtils.lerp(pose.previous.x,pose.current.x,alpha),T.MathUtils.lerp(pose.previous.y,pose.current.y,alpha),T.MathUtils.lerp(pose.previous.z,pose.current.z,alpha));if(Number.isFinite(pose.heading))view.root.rotation.y=(pose.previousHeading??pose.heading)+wrap(pose.heading-(pose.previousHeading??pose.heading))*alpha;}}const look=ui.consumeLook();if(state==='playing'){const dx=look.x??look.lookX??0,dy=look.y??look.lookY??0;if(Math.abs(dx)+Math.abs(dy)>.01){targeting.manualLook(clock);yaw-=clamp(dx,-1600,1600)*.004;pitch=clamp(pitch+dy*.003,-.05,.8);}else{const current=combat.getActor('player'),t=targeting.id&&combat.getActor(targeting.id);yaw=targeting.cameraYaw(clock,current,t,yaw,dt);}}const pos=actors.get('player').root.position;cameraState=cameraRig.update(dt,{player:pos,yaw,pitch,aspect:camera.aspect,fov:camera.fov,near:camera.near});cameraTarget.set(cameraState.target.x,cameraState.target.y,cameraState.target.z);camera.position.set(cameraState.position.x,cameraState.position.y,cameraState.position.z);camera.lookAt(cameraTarget);world.update(state==='playing'?dt:0,{player:pos,camera:camera.position,focus:cameraTarget,reducedMotion:settings.reducedMotion});const s=serments.get('guardian'),g=actors.get('guardian');fx.update(state==='playing'?dt:0,{bondFrom:g&&{x:g.root.position.x,y:g.root.position.y+1.6,z:g.root.position.z},bondTo:actors.get('lise')?.getHeadPosition(),bondPhase:s?.phase,weapon:actors.get('player')?.getWeaponPoints(),attacking:combat?.getActor('player')?.state.startsWith('attack')||combat?.getActor('player')?.state==='power'});const near=combat.snapshot().actors.filter(a=>a.team==='enemy'&&a.alive&&!a.pacified&&dist(a.position,p.current)<14);audio.setState({paused:state!=='playing'&&state!=='complete',combat:near.length?1:0,tension:stage==='boss'?1:.2,listenerPosition:[pos.x,pos.y+1.5,pos.z],listenerForward:[-Math.sin(yaw),0,-Math.cos(yaw)]});}else world.update(dt,{reducedMotion:settings.reducedMotion});renderer.shadowMap.needsUpdate=state==='playing'||shadowDirty;renderer.render(scene,camera);shadowDirty=false;}
function frame(now){const elapsed=Math.max(0,(now-(last||now))/1000),dt=Math.min(.1,elapsed);last=now;const dpr=renderBudget.observe(elapsed,state==='playing'&&clock>2);if(dpr!==null){renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight);}try{if(state==='playing'){accumulator+=dt;let steps=0;while(accumulator>=1/60&&steps++<6){fixedStep(1/60);accumulator-=1/60;if(state!=='playing')break;}}else accumulator=0;renderFrame(dt,state==='playing'?accumulator/(1/60):1);}catch(e){if(!failures.includes(String(e))){failures.push(String(e));console.error(e);ui.setError({message:'Le passage a rencontré un problème. Votre aventure 1.10 reste conservée.',retry:()=>location.reload()});state='error';}}requestAnimationFrame(frame);}
async function boot(){try{scene=new T.Scene();scene.background=new T.Color('#17151a');scene.fog=new T.FogExp2('#655545',.0085);camera=new T.PerspectiveCamera(51,innerWidth/innerHeight,.1,180);renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;applySettings(settings);world=buildPassageWorld(T,scene,{quality:settings.quality==='light'?'light':'standard',assetBase:'./assets/environment/',gltfLoader:new window.RoyaumesGLTFLoader()});fx=createEffects(T,scene);fx.setOptions({reducedMotion:settings.reducedMotion});
 camera.position.set(-8.8,3.8,14);camera.lookAt(-8.5,2.9,2.6);requestAnimationFrame(frame);ui.setLoading({progress:.15,label:'Les voiles et la pierre retrouvent leur place.'});
 [physics,library,audio]=await Promise.all([createPhysics({colliders:world.colliders}),loadActors(T,new window.RoyaumesGLTFLoader(),'../assets/',{version:'1.10-rc1',onProgress:()=>{}}),createPassageAudio({baseURL:'./assets/audio/'})]);await world.ready;audio.setVolume(settings.volume);ready=true;state='menu';ui.setLoading({progress:1,ready:true,label:'Le passage est prêt.'});ui.setResumeAvailable(!!readCheckpoint());
 const review=REVIEW?Object.freeze({step(dt=1/60){if(state==='playing')fixedStep(clamp(dt,.001,.1));},draw(){updateViews(0);renderFrame(1/60,1);},place(id,position,face=0){physics.resetActor(id,position);const q=physics.getActor(id);poses.set(id,{previous:{...q.position},current:{...q.position},velocity:{x:0,y:0,z:0}});combat.setActorPose(id,{...q,heading:face});if(id==='player'){heading=face;locomotion.reset();}updateViews(0);},action,finish}):null;
 window.passage=Object.freeze({review,version:VERSION,get state(){return state;},get clock(){return clock;},get failures(){return failures.slice();},get combat(){return combat;},get physics(){return physics;},get world(){return world;},get actors(){return actors;},get serments(){return serments;},get ui(){return ui;},start:()=>startRun(false),pause,resume,interact:()=>action('interact'),get renderInfo(){return{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,dpr:renderer.getPixelRatio(),resolution:renderBudget.stats,camera:{yaw,pitch,position:camera.position.toArray(),boom:cameraState?.boom,blockedBy:cameraState?.blockedBy,radius:cameraState?.radius}};},get status(){return{audio:{...audio.stats,context:audio.contextState},opening:opening.snapshot,state,stage,clock,primaryOutcome,primaryResolved,waveStarted,bossStarted,encounterStarted,target:targeting.id,ready,failures:failures.slice(),physics:physics.stats(),models:library.stats};}});
 }catch(e){failures.push(String(e));console.error(e);ui.setError({message:'Le passage n’a pas pu se préparer : '+e.message,retry:()=>location.reload()});}}
addEventListener('resize',()=>{if(!renderer)return;renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();shadowDirty=true;});
addEventListener('pagehide',()=>{audio?.dispose();});boot();
