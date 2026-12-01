'use strict';
// Skin presentation only: the native AI retains all movement, hazards and damage.
const ENEMY_FAMILY_FILES_V110=Object.freeze({oracle:'oracle-v110.glb',sentinel:'sentinel-v110.glb',porter:'porter-v110.glb'});
const ENEMY_FAMILY_NATIVE_V110=Object.freeze({oracle:{windup:1.3,contact:1.25,recover:2.2},sentinel:{windup:1,contact:1,recover:2.6},porter:{windup:1.1,contact:1.05,recover:2.2}});
const enemyFamiliesV110={status:'idle',promise:null,templates:Object.create(null),owners:new WeakMap(),live:new Set(),built:0,disposed:0,error:null};
async function initEnemyFamiliesV110(options={}){
 const s=enemyFamiliesV110;if(s.status==='ready')return s.templates;if(s.promise)return s.promise;s.status='loading';
 s.promise=(async()=>{
  const data=options.data??(typeof ROYAUMES_FAMILY_DATA==='undefined'?null:ROYAUMES_FAMILY_DATA);
  const entries=await Promise.all(Object.entries(ENEMY_FAMILY_FILES_V110).map(async([role,file])=>{
   const encoded=data&&Object.hasOwn(data,role)?data[role]:null;let bytes;
   if(encoded instanceof ArrayBuffer)bytes=encoded;
   else if(ArrayBuffer.isView(encoded))bytes=encoded.buffer.slice(encoded.byteOffset,encoded.byteOffset+encoded.byteLength);
   else if(typeof encoded==='string'&&encoded)bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer;
   else{const version=typeof ROYAUMES_VERSION==='undefined'?'':'?v='+encodeURIComponent(ROYAUMES_VERSION),response=await fetch((options.base||'./assets/creatures/')+file+version);if(!response.ok)throw Error('Créature indisponible : '+file);bytes=await response.arrayBuffer();}
   const gltf=await new Promise((resolve,reject)=>(options.loader||new RoyaumesGLTFLoader()).parse(bytes,'',resolve,reject)),clips=Object.fromEntries(gltf.animations.map(clip=>[clip.name,clip]));
   for(const name of['idle','move','windup','attack','recover','hit','death'])if(!clips[name])throw Error(role+' : mouvement manquant '+name);
   let metadata=null;gltf.scene.traverse(o=>{if(!metadata&&o.userData.enemyFamilyV110)metadata=typeof o.userData.enemyFamilyV110==='string'?JSON.parse(o.userData.enemyFamilyV110):o.userData.enemyFamilyV110;});
   if(metadata?.role!==role||!(metadata.attack_contact_at>0)||metadata.attack_contact_at>=clips.attack.duration)throw Error('Contrat anatomique invalide : '+role);
   // Actual sRGB bytes; do not invoke the compatibility repair for older atlases.
   return[role,{root:gltf.scene,clips,metadata}];
  }));
  for(const [role,template]of entries)s.templates[role]=template;s.status='ready';return s.templates;
 })();
 try{return await s.promise;}catch(error){s.status='error';s.error=String(error);s.promise=null;throw error;}
}
function cloneEnemyFamilySkeletonV110(source){
 const root=source.clone(true),pairs=new Map(),skeletons=new Map();
 const pair=(a,b)=>{pairs.set(a,b);for(let i=0;i<a.children.length;i++)pair(a.children[i],b.children[i]);};pair(source,root);
 source.traverse(o=>{if(o.isSkinnedMesh){if(!skeletons.has(o.skeleton))skeletons.set(o.skeleton,new THREE.Skeleton(o.skeleton.bones.map(b=>pairs.get(b)),o.skeleton.boneInverses.map(m=>m.clone())));pairs.get(o).bind(skeletons.get(o.skeleton),o.bindMatrix.clone());}});return root;
}
function buildEnemyFamilyV110(e){
 if(!Object.hasOwn(ENEMY_FAMILY_FILES_V110,e.type)||enemyFamiliesV110.status!=='ready')return false;if(e.authoredFamily)return true;
 const template=enemyFamiliesV110.templates[e.type],root=cloneEnemyFamilySkeletonV110(template.root),legacy=[],copies=new Map();
 e.root.traverse(o=>{if((o.isMesh||o.isSprite)&&o!==e.healthBar&&o!==e.sight&&!o.userData.enemyTelegraph&&!o.userData.bossTelegraph){legacy.push({object:o,visible:o.visible});o.visible=false;}});
 root.name='AuthoredFamilyV110_'+e.type;root.rotation.set(0,Math.PI,0);e.root.add(root);
 root.traverse(o=>{if(o.isMesh){const copy=m=>{if(!copies.has(m)){const clone=m.clone();clone.envMapIntensity=.6;copies.set(m,clone);}return copies.get(m);};o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);o.userData.ownedMaterial=true;o.castShadow=o.receiveShadow=true;o.frustumCulled=false;}});
 const mixer=new THREE.AnimationMixer(root),actions=Object.create(null);
 for(const [name,clip]of Object.entries(template.clips)){const action=mixer.clipAction(clip);action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.paused=true;actions[name]=action;}
 // The charge's upper gesture must not freeze the moving sentinel's legs.
 const lowerTrack=track=>/^(?:thigh|shin|foot)_[LR]\./.test(track.name),lowerTracks=template.clips.move.tracks.filter(lowerTrack);
 if(e.type==='sentinel'&&lowerTracks.length){
  actions.charge=mixer.clipAction(new THREE.AnimationClip('family_charge_upper',template.clips.attack.duration,template.clips.attack.tracks.filter(track=>!lowerTrack(track))));actions.charge.setLoop(THREE.LoopOnce,1);actions.charge.clampWhenFinished=true;actions.charge.paused=true;
  actions.chargeLegs=mixer.clipAction(new THREE.AnimationClip('family_charge_lower',template.clips.move.duration,lowerTracks));actions.chargeLegs.setLoop(THREE.LoopRepeat,Infinity);actions.chargeLegs.paused=true;
 }
 const materials=[...copies.values()],baseline=new Map(materials.map(m=>[m,{emissive:m.emissive.clone(),intensity:m.emissiveIntensity}]));
 const c={role:e.type,root,mixer,actions,clips:template.clips,metadata:template.metadata,legacy,materials,baseline,clock:0,gait:0,lastX:e.x,lastZ:e.z,speed:0,lastMode:null,lastTimer:null,windDuration:ENEMY_FAMILY_NATIVE_V110[e.type].windup,recoverDuration:ENEMY_FAMILY_NATIVE_V110[e.type].recover,modeStarted:0,attackCarry:-1,sourceContact:template.metadata.attack_contact_at,state:'',sourceTime:0,action:null,lower:null,hitClock:Infinity,hitLock:0,deathClock:0,attackSerial:0,contactSerial:0,poseDt:0,healthY:e.healthBar?.position.y,disposed:false};
 if(e.healthBar)e.healthBar.position.y=template.metadata.health_height||({oracle:2.9,sentinel:2.45,porter:2.1}[e.type]);
 e.authoredFamily=c;enemyFamiliesV110.owners.set(e.root,e);enemyFamiliesV110.owners.set(root,e);enemyFamiliesV110.live.add(c);enemyFamiliesV110.built++;poseEnemyFamilyV110(e,0);return true;
}
function sampleEnemyFamilyV110(e,c){
 const native=ENEMY_FAMILY_NATIVE_V110[c.role],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mode=e.mode;
 if(e.dead||c.deathClock>0)return{name:'death',time:Math.min(c.clips.death.duration,c.deathClock)};
 if(mode!==c.lastMode){
  if(mode==='windup'){c.windDuration=native.windup;c.attackSerial++;}
  if(mode==='recover'){
   c.recoverDuration=Math.max(.05,e.timer||native.recover);
   const completed=c.lastMode==='windup'&&(c.lastTimer??Infinity)<=c.poseDt+.0001&&Math.abs(c.recoverDuration-native.recover)<.11;
   c.attackCarry=c.lastMode==='charge'?c.clips.attack.duration:c.lastMode==='windup'&&c.state==='attack'&&(c.contactSerial===c.attackSerial||completed)?Math.min(c.clips.attack.duration,c.sourceTime+c.poseDt):-1;
   if(completed&&c.attackCarry>=c.sourceContact)c.contactSerial=c.attackSerial;
  }
  c.lastMode=mode;c.modeStarted=c.clock;
 }
 if(mode==='windup'){
  const elapsed=clamp(c.windDuration-Math.max(0,e.timer),0,c.windDuration),start=Math.max(0,native.contact-c.sourceContact);
  return elapsed<start?{name:'windup',time:elapsed/Math.max(.001,start)*c.clips.windup.duration}:{name:'attack',time:clamp(elapsed-start,0,c.clips.attack.duration)};
 }
 if(mode==='charge')return{name:'attack',time:Math.min(c.clips.attack.duration,c.sourceContact+Math.max(0,.55-e.timer)),charge:true};
 if(mode==='recover'){
  const elapsed=Math.max(0,c.recoverDuration-e.timer),carry=c.attackCarry<0?0:Math.max(0,c.clips.attack.duration-c.attackCarry);
  if(elapsed<carry)return{name:'attack',time:Math.min(c.clips.attack.duration,c.attackCarry+elapsed)};
  if(c.hitClock<c.clips.hit.duration)return{name:'hit',time:c.hitClock};
  return{name:'recover',time:clamp((elapsed-carry)/Math.max(.001,c.recoverDuration-carry)*c.clips.recover.duration,0,c.clips.recover.duration)};
 }
 if(c.hitClock<c.clips.hit.duration)return{name:'hit',time:c.hitClock};
 if(c.speed>.10)return{name:'move',time:(c.gait%1)*c.clips.move.duration};
 return{name:'idle',time:c.clock%c.clips.idle.duration};
}
function poseEnemyFamilyV110(e,dt=1/60){
 const c=e.authoredFamily;if(!c||c.disposed)return false;dt=Math.max(0,Math.min(.1,dt));c.poseDt=dt;c.clock+=dt;c.hitClock+=dt;c.hitLock=Math.max(0,c.hitLock-dt);
 const travel=Math.hypot(e.x-c.lastX,e.z-c.lastZ),scale=Math.abs(e.root.scale.x)||1,stride=Math.max(.2,(c.metadata.move_cycle_distance||1.5)*scale);c.speed=dt>0?travel/dt:0;c.gait+=travel/stride;c.lastX=e.x;c.lastZ=e.z;
 for(const item of c.legacy)item.object.visible=false;
 const sample=sampleEnemyFamilyV110(e,c),action=sample.charge&&c.actions.charge?c.actions.charge:c.actions[sample.name],lower=sample.charge?c.actions.chargeLegs:null;
 if(c.action!==action){if(c.action)c.action.stop();action.reset().play();action.paused=true;c.action=action;}
 if(c.lower!==lower){if(c.lower)c.lower.stop();if(lower){lower.reset().play();lower.paused=true;}c.lower=lower;}
 action.time=sample.time;if(lower)lower.time=(c.gait%1)*c.clips.move.duration;c.state=sample.name;c.sourceTime=sample.time;c.lastTimer=e.timer;c.mixer.update(0);
 if(c.state==='attack'&&sample.time>=c.sourceContact&&(!sample.charge||.55-e.timer>1e-8))c.contactSerial=c.attackSerial;
 // Owning presentation keeps its fade; retain original material emission.
 if(c.state!=='death')for(const material of c.materials){const base=c.baseline.get(material);if(!base)continue;material.emissive.copy(base.emissive);material.emissiveIntensity=base.intensity;if(e.flash>0){material.emissive.r+=.10;material.emissive.g+=.022;material.emissiveIntensity=Math.max(.5,base.intensity);}}
 c.root.updateMatrixWorld(true);return true;
}
function enemyFamilyV110Hit(e,amount){const c=e.authoredFamily;if(!c||c.disposed||!(amount>0))return false;if(e.hp<=0){c.deathClock=0;c.hitClock=Infinity;return true;}if(c.hitLock<=0){c.hitClock=0;c.hitLock=.45;}return true;}
function poseEnemyFamilyV110Fallen(root,dt){const e=enemyFamiliesV110.owners.get(root),c=e?.authoredFamily;if(!c||c.disposed)return false;c.deathClock+=Math.max(0,Math.min(.1,dt));return poseEnemyFamilyV110(e,dt);}
function refreshEnemyFamilyV110FallMaterials(e,copies){const c=e.authoredFamily;if(!c||c.disposed)return false;const baseline=new Map();for(const m of c.materials){const next=copies.get(m)||m;baseline.set(next,c.baseline.get(m));}c.baseline=baseline;c.materials=c.materials.map(m=>copies.get(m)||m);return true;}
function disposeEnemyFamilyV110Root(root,options={}){
 const e=enemyFamiliesV110.owners.get(root),c=e?.authoredFamily;if(!c||c.disposed)return false;c.disposed=true;c.mixer.stopAllAction();c.mixer.uncacheRoot(c.root);
 const skeletons=new Set(),materials=new Set(c.materials);c.root.traverse(o=>{if(o.isSkinnedMesh)skeletons.add(o.skeleton);if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});for(const skeleton of skeletons)skeleton.dispose();for(const material of materials)material.dispose();c.root.removeFromParent();
 if(options.restoreLegacy){for(const item of c.legacy)item.object.visible=item.visible;if(e.healthBar)e.healthBar.position.y=c.healthY;}
 enemyFamiliesV110.owners.delete(e.root);enemyFamiliesV110.owners.delete(c.root);enemyFamiliesV110.live.delete(c);enemyFamiliesV110.disposed++;delete e.authoredFamily;return true;
}
