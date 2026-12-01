'use strict';
// Visual production only. Native boss AI owns facing, phases, hazards and damage.
const BOSS_PRODUCTION_FILES_V19=Object.freeze({bell:'boss-veilleur-v19.glb',root:'boss-souverain-v19.glb',abyss:'boss-mange-aube-v19.glb'});
const bossProductionV19={status:'idle',promise:null,templates:Object.create(null),live:new Set(),owners:new WeakMap(),built:0,disposed:0,error:null};
async function initBossProductionV19(options={}){
 if(bossProductionV19.status==='ready')return bossProductionV19.templates;
 if(bossProductionV19.promise)return bossProductionV19.promise;
 bossProductionV19.status='loading';
 bossProductionV19.promise=(async()=>{
  const data=options.data??(typeof ROYAUMES_BOSS_DATA!=='undefined'?ROYAUMES_BOSS_DATA:null);
  const assets=await Promise.all(Object.entries(BOSS_PRODUCTION_FILES_V19).map(async([role,file])=>{
   const embedded=data?.[role];let bytes;
   if(embedded instanceof ArrayBuffer)bytes=embedded;
   else if(ArrayBuffer.isView(embedded))bytes=embedded.buffer.slice(embedded.byteOffset,embedded.byteOffset+embedded.byteLength);
   else if(typeof embedded==='string'&&embedded)bytes=Uint8Array.from(atob(embedded),c=>c.charCodeAt(0)).buffer;
   else{const suffix=typeof ROYAUMES_VERSION==='undefined'?'':'?v='+encodeURIComponent(ROYAUMES_VERSION),response=await fetch((options.base||'./assets/creatures/')+file+suffix);if(!response.ok)throw Error('Boss indisponible : '+file);bytes=await response.arrayBuffer();}
   const gltf=await new Promise((resolve,reject)=>(options.loader||new RoyaumesGLTFLoader()).parse(bytes,'',resolve,reject));
   const clips=Object.fromEntries(gltf.animations.map(clip=>[clip.name,clip]));
   for(const name of['idle','windup','attack','recover','hit','death'])if(!clips[name])throw Error(role+' : mouvement de boss manquant '+name);
   let metadata;gltf.scene.traverse(o=>{if(!metadata&&o.userData.bossProductionV19)metadata=typeof o.userData.bossProductionV19==='string'?JSON.parse(o.userData.bossProductionV19):o.userData.bossProductionV19;});
   if(metadata?.role!==role||!(metadata.attack_contact_at>0)||metadata.attack_contact_at>=clips.attack.duration)throw Error('Contrat source boss invalide : '+role);
   // New conformant color bytes: GLTFLoader already sets map to SRGBColorSpace.
   // Never run the 1.8 repair helper on these atlases.
   return[role,{root:gltf.scene,clips,metadata}];
  }));
  for(const [role,template]of assets)bossProductionV19.templates[role]=template;
  bossProductionV19.status='ready';return bossProductionV19.templates;
 })();
 try{return await bossProductionV19.promise;}catch(error){bossProductionV19.status='error';bossProductionV19.error=String(error);bossProductionV19.promise=null;throw error;}
}
function bossProductionRoleV19(e){const chapter=e.bossChapter??(typeof journey==='undefined'?1:journey.level);return chapter===2?'root':chapter===3?'abyss':'bell';}
function cloneBossProductionSkeletonV19(source){
 const root=source.clone(true),pairs=new Map(),skeletons=new Map();
 const pair=(a,b)=>{pairs.set(a,b);for(let i=0;i<a.children.length;i++)pair(a.children[i],b.children[i]);};pair(source,root);
 source.traverse(o=>{if(o.isSkinnedMesh){if(!skeletons.has(o.skeleton))skeletons.set(o.skeleton,new THREE.Skeleton(o.skeleton.bones.map(b=>pairs.get(b)),o.skeleton.boneInverses.map(m=>m.clone())));pairs.get(o).bind(skeletons.get(o.skeleton),o.bindMatrix.clone());}});
 return root;
}
function buildBossProductionV19(e){
 if(e.type!=='boss'||bossProductionV19.status!=='ready')return false;
 const role=bossProductionRoleV19(e);if(e.authoredBoss){if(e.authoredBoss.role===role)return true;disposeBossProductionV19Root(e.root,{restoreLegacy:true});}
 const template=bossProductionV19.templates[role];if(!template)return false;
 const root=cloneBossProductionSkeletonV19(template.root),legacy=[],copies=new Map();
 // Preserve all native warning meshes/sprites. Only the inherited anatomy hides.
 e.root.traverse(o=>{if(o.isMesh&&!o.userData.bossTelegraph&&o!==e.sight){legacy.push({object:o,visible:o.visible});o.visible=false;}});
 root.name='AuthoredBossV19_'+role;root.rotation.y=Math.PI;e.root.add(root);
 root.traverse(o=>{if(o.isMesh){const clone=m=>{if(!copies.has(m)){const copy=m.clone();copy.envMapIntensity=.7;copies.set(m,copy);}return copies.get(m);};o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;o.userData.ownedMaterial=true;}});
 const mixer=new THREE.AnimationMixer(root),actions=Object.create(null);
 for(const [name,clip]of Object.entries(template.clips)){const action=mixer.clipAction(clip);action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.paused=true;actions[name]=action;}
 const c={role,root,mixer,actions,clips:template.clips,metadata:template.metadata,materials:[...copies.values()],legacy,clock:0,lastMode:null,modeStarted:0,windDuration:1.4,recoverDuration:3.2,attackCarry:0,sourceContact:template.metadata.attack_contact_at,state:'',action:null,sourceTime:0,hitClock:Infinity,hitLock:0,deathClock:0,disposed:false,attackSerial:0,contactSerial:0};
 e.authoredBoss=c;bossProductionV19.owners.set(e.root,e);bossProductionV19.owners.set(root,e);bossProductionV19.live.add(c);bossProductionV19.built++;poseBossProductionV19(e,0);return true;
}
function bossNativeContactV19(e,c){
 const wind=Math.max(.05,e.windupTotal||c.windDuration),kind=e.attackKind||0;
 return Math.min(wind,c.role==='bell'?wind-.04+(kind===1?.035:0):[1.25,1.24,1.2][kind%3]);
}
function bossProductionSampleV19(e,c){
 if(e.dead||c.deathClock>0)return{name:'death',time:Math.min(c.clips.death.duration,c.deathClock)};
 const mode=e.mode,clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 if(mode!==c.lastMode){
  if(mode==='windup'){c.windDuration=Math.max(.05,e.windupTotal||e.timer||1.4);c.attackSerial++;}
  if(mode==='recover'){
   c.recoverDuration=Math.max(.05,e.timer||3.2);
   // A power interruption has not made contact: go directly to recovery.
   c.attackCarry=c.lastMode==='windup'&&Number.isFinite(c.sourceTime)&&c.state==='attack'&&(c.sourceTime>=c.sourceContact||(c.lastTimer??1)<=.10)?Math.min(c.clips.attack.duration,c.sourceTime+(c.poseDt||0)):-1;
  }
  c.lastMode=mode;c.modeStarted=c.clock;
 }
 if(mode==='windup'){
  const duration=Math.max(.05,e.windupTotal||c.windDuration),elapsed=clamp(duration-Math.max(0,e.timer),0,duration),nativeContact=bossNativeContactV19(e,c),start=Math.max(0,nativeContact-c.sourceContact);
  if(elapsed<start)return{name:'windup',time:clamp(elapsed/Math.max(.001,start)*c.clips.windup.duration,0,c.clips.windup.duration)};
  return{name:'attack',time:clamp(elapsed-start,0,c.clips.attack.duration)};
 }
 if(mode==='recover'){
  const elapsed=Math.max(0,c.recoverDuration-e.timer),carry=c.attackCarry>=0?Math.max(0,c.clips.attack.duration-c.attackCarry):0;
  if(elapsed<carry)return{name:'attack',time:Math.min(c.clips.attack.duration,c.attackCarry+elapsed)};
  if(c.hitClock<c.clips.hit.duration)return{name:'hit',time:c.hitClock};
  return{name:'recover',time:clamp((elapsed-carry)/Math.max(.001,c.recoverDuration-carry)*c.clips.recover.duration,0,c.clips.recover.duration)};
 }
 if(c.hitClock<c.clips.hit.duration)return{name:'hit',time:c.hitClock};
 return{name:'idle',time:c.clock%c.clips.idle.duration};
}
function poseBossProductionV19(e,dt=1/60){
 const c=e.authoredBoss;if(!c||c.disposed)return false;dt=Math.max(0,Math.min(.1,dt));c.poseDt=dt;c.clock+=dt;c.hitClock+=dt;c.hitLock=Math.max(0,c.hitLock-dt);
 for(const item of c.legacy)item.object.visible=false;
 // New journey decorations may have been attached after spawn().
 e.root.traverse(o=>{if(o.isMesh&&!o.userData.bossTelegraph&&o!==e.sight&&!isBossProductionChildV19(o,c.root))o.visible=false;});
 const sample=bossProductionSampleV19(e,c),action=c.actions[sample.name];
 if(c.action!==action){if(c.action)c.action.stop();action.reset().play();action.paused=true;c.action=action;}
 c.state=sample.name;c.sourceTime=sample.time;c.lastTimer=e.timer;action.time=sample.time;c.mixer.update(0);
 // Preserve the chapter-two invitation used by the existing secret interaction.
 if(c.role==='root'&&e.mode==='recover'&&!e.dead&&typeof localProfile!=='undefined'&&localProfile.secret?.[0]&&!localProfile.secret?.[1]){
  const upper=c.root.getObjectByName('upper_L'),lower=c.root.getObjectByName('lower_L'),axis=new THREE.Vector3(1,0,0);
  if(upper)upper.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis,-.65));
  if(lower)lower.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis,-.32));
 }
 if(c.state==='attack'&&sample.time>=c.sourceContact)c.contactSerial=c.attackSerial;
 // Fade is owned by presentation.js: never reset transparent/opacity here.
 if(c.state!=='death')for(const material of c.materials){
  if(material.name.includes('Amber contact'))material.emissiveIntensity=e.mode==='windup'?.45+1.3*Math.min(1,1-e.timer/c.windDuration):e.mode==='recover'?.22:.35;
  else{material.emissive.setRGB(e.flash>0?.10:0,e.flash>0?.022:0,0);material.emissiveIntensity=e.flash>0?.5:0;}
 }
 // No root displacement/facing edits: the AI and world keep their authority.
 c.root.updateMatrixWorld(true);return true;
}
function isBossProductionChildV19(object,root){for(let node=object;node;node=node.parent)if(node===root)return true;return false;}
function bossProductionV19Hit(e,amount){
 const c=e.authoredBoss;if(!c||c.disposed||!(amount>0))return false;
 if(e.hp<=0){c.deathClock=0;c.hitClock=Infinity;return true;}
 if(c.hitLock<=0){c.hitClock=0;c.hitLock=.45;}return true;
}
function poseBossProductionV19Fallen(root,dt){
 const e=bossProductionV19.owners.get(root),c=e?.authoredBoss;if(!c||c.disposed)return false;
 c.deathClock+=Math.max(0,Math.min(.1,dt));poseBossProductionV19(e,dt);return true;
}
function refreshBossProductionV19FallMaterials(e,copies){const c=e.authoredBoss;if(!c||c.disposed)return false;c.materials=c.materials.map(m=>copies.get(m)||m);return true;}
function disposeBossProductionV19Root(root,options={}){
 const e=bossProductionV19.owners.get(root),c=e?.authoredBoss;if(!c||c.disposed)return false;
 c.disposed=true;c.mixer.stopAllAction();c.mixer.uncacheRoot(c.root);
 const skeletons=new Set(),materials=new Set(c.materials);c.root.traverse(o=>{if(o.isSkinnedMesh)skeletons.add(o.skeleton);if(o.isMesh)for(const m of(Array.isArray(o.material)?o.material:[o.material]))materials.add(m);});
 for(const skeleton of skeletons)skeleton.dispose();for(const material of materials)material.dispose();c.root.removeFromParent();
 if(options.restoreLegacy)for(const item of c.legacy)item.object.visible=item.visible;
 bossProductionV19.live.delete(c);bossProductionV19.owners.delete(e.root);bossProductionV19.owners.delete(c.root);bossProductionV19.disposed++;delete e.authoredBoss;return true;
}
