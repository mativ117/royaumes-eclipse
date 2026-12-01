'use strict';
// Render scheduling only. Game roots, health, targeting, collision and clocks
// remain owned by the game. A skipped reflection keeps its last valid texture.
let renderBudgetV110=null;
const RENDER_BUDGET_LIMITS_V110=Object.freeze({keepActorDistance:18,frustumMargin:3,warmSeconds:2.5,minRatio:1,maxRatio:1.5,reflectionHealthyHz:30,reflectionPressureHz:12});
function renderBudgetBaseRatioV110(mode){
 const dpr=typeof devicePixelRatio==='number'&&Number.isFinite(devicePixelRatio)?devicePixelRatio:1;
 return mode==='light'?1:Math.max(1,Math.min(RENDER_BUDGET_LIMITS_V110.maxRatio,dpr));
}
function renderBudgetCoarseV110(){return typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;}
function renderBudgetResetSamplingV110(s){s.warm=0;s.samples.length=0;s.slow=0;s.fast=0;s.cooldown=0;s.cadenceMs=null;}
function renderBudgetSetRatioV110(s,next){
 next=Math.max(1,Math.min(s.baseRatio,Math.round(next*8)/8));
 if(Math.abs(next-s.ratio)<.01)return false;
 s.ratio=next;s.renderer.setPixelRatio(next);
 const width=typeof innerWidth==='number'?innerWidth:s.width,height=typeof innerHeight==='number'?innerHeight:s.height;
 if(width>0&&height>0)s.renderer.setSize(width,height);
 if(s.reflection)s.reflection.valid=false;
 s.stats.resolutionChanges++;return true;
}
function renderBudgetInstallReflectionV110(s){
 const object=typeof sanctuary==='undefined'?null:sanctuary?.reflection;
 if(s.reflection?.object===object)return;
 if(s.reflection&&s.reflection.object.onBeforeRender===s.reflection.wrapped)s.reflection.object.onBeforeRender=s.reflection.original;
 s.reflection=null;if(!object||typeof object.onBeforeRender!=='function')return;
 const gate={object,original:object.onBeforeRender,valid:false,last:-Infinity,lastSerial:-Infinity,position:new THREE.Vector3(),rotation:new THREE.Quaternion(),wrapped:null};
 gate.wrapped=function(...args){
  const active=renderBudgetV110;
  if(active!==s)return gate.original.apply(this,args);
  const renderingCamera=args[2],pressure=s.ratio<s.baseRatio-.01||s.cadenceMs>35;
  const hz=pressure?12:s.coarse?20:30,interval=1/hz;
  // Motion and rotation bounds avoid stale images after camera cuts/teleports.
  const moved=!renderingCamera||gate.position.distanceToSquared(renderingCamera.position)>.45*.45||Math.abs(gate.rotation.dot(renderingCamera.quaternion))<.9985;
  if(gate.valid&&!moved&&(s.clock-gate.last<interval||s.serial-gate.lastSerial<(s.coarse||pressure?2:1))){s.stats.reflectionSkipped++;return;}
  gate.original.apply(this,args);gate.valid=true;gate.last=s.clock;gate.lastSerial=s.serial;
  if(renderingCamera){gate.position.copy(renderingCamera.position);gate.rotation.copy(renderingCamera.quaternion);}
  s.stats.reflectionUpdates++;
 };
 object.onBeforeRender=gate.wrapped;s.reflection=gate;
}
function renderBudgetVisualRootV110(actor){return actor?.authoredFamily?.root||actor?.authoredBoss?.root||actor?.authoredEnemy?.root||actor?.creatureReference?.root||null;}
function renderBudgetRestoreActorV110(entry){
 if(entry.hidden){if(entry.visual.visible===false)entry.visual.visible=entry.visible;entry.hidden=false;}
}
function renderBudgetReleaseActorsV110(s){for(const entry of s.actors.values())renderBudgetRestoreActorV110(entry);s.actors.clear();}
function renderBudgetActorBoundsV110(actor,sphere){
 const scale=Math.max(1,Math.abs(actor.root?.scale?.x||1),Math.abs(actor.root?.scale?.y||1),Math.abs(actor.root?.scale?.z||1));
 const height=Math.max(3,scale*2.6),radius=Math.max(3.2,scale*2.4);
 sphere.center.set(actor.x,(actor.root?.position?.y||0)+height*.5,actor.z);sphere.radius=radius;return sphere;
}
function renderBudgetUpdateActorsV110(s,actorList,viewer,viewCamera){
 if(!Array.isArray(actorList)||!viewer||!viewCamera)return;
 viewCamera.updateMatrixWorld(true);s.matrix.multiplyMatrices(viewCamera.projectionMatrix,viewCamera.matrixWorldInverse);s.frustum.setFromProjectionMatrix(s.matrix);
 s.seen.clear();s.stats.actorCandidates=0;s.stats.actorCulled=0;
 for(const actor of actorList){
  if(!actor||!Number.isFinite(actor.x)||!Number.isFinite(actor.z))continue;
  s.seen.add(actor);let entry=s.actors.get(actor),visual=renderBudgetVisualRootV110(actor);
  if(entry&&entry.visual!==visual){renderBudgetRestoreActorV110(entry);s.actors.delete(actor);entry=null;}
  if(actor.dead||!visual||visual===actor.root){if(entry){renderBudgetRestoreActorV110(entry);s.actors.delete(actor);}continue;}
  if(!entry){entry={actor,visual,visible:visual.visible,hidden:false};s.actors.set(actor,entry);}
  s.stats.actorCandidates++;
  const near=Math.hypot(actor.x-viewer.x,actor.z-viewer.z)<=RENDER_BUDGET_LIMITS_V110.keepActorDistance;
  let outside=false;
  if(!near){
   renderBudgetActorBoundsV110(actor,s.sphere);outside=s.frustum.planes.some(plane=>plane.distanceToPoint(s.sphere.center)<-s.sphere.radius-RENDER_BUDGET_LIMITS_V110.frustumMargin);
  }
  if(outside){if(!entry.hidden){entry.visible=visual.visible;entry.hidden=true;}visual.visible=false;s.stats.actorCulled++;}
  else renderBudgetRestoreActorV110(entry);
 }
 for(const [actor,entry]of s.actors)if(!s.seen.has(actor)){renderBudgetRestoreActorV110(entry);s.actors.delete(actor);}
}
function initRenderBudgetV110(){
 if(typeof renderer==='undefined'||!renderer)return null;
 if(renderBudgetV110?.renderer===renderer){renderBudgetInstallReflectionV110(renderBudgetV110);return renderBudgetV110;}
 disposeRenderBudgetV110();
 const mode=typeof quality==='string'?quality:'standard',ratio=renderer.getPixelRatio(),s={renderer,mode,baseRatio:renderBudgetBaseRatioV110(mode),ratio,coarse:renderBudgetCoarseV110(),clock:0,serial:0,adaptive:true,reviewMode:false,width:typeof innerWidth==='number'?innerWidth:1,height:typeof innerHeight==='number'?innerHeight:1,warm:0,samples:[],slow:0,fast:0,cooldown:0,cadenceMs:null,lastActor:null,lastState:null,reflection:null,actors:new Map(),seen:new Set(),sphere:new THREE.Sphere(),frustum:new THREE.Frustum(),matrix:new THREE.Matrix4(),frameOpen:false,previousAutoReset:true,stats:{reflectionUpdates:0,reflectionSkipped:0,resolutionChanges:0,actorCandidates:0,actorCulled:0,lastFrame:null}};
 renderBudgetV110=s;renderBudgetInstallReflectionV110(s);return s;
}
function renderBudgetSampleV110(s,elapsed,eligible){
 if(!eligible||!Number.isFinite(elapsed)||elapsed<=0||elapsed>1){renderBudgetResetSamplingV110(s);return;}
 s.cooldown=Math.max(0,s.cooldown-elapsed);s.warm+=elapsed;
 if(s.warm<RENDER_BUDGET_LIMITS_V110.warmSeconds)return;
 s.samples.push(Math.min(.25,elapsed));if(s.samples.length>40)s.samples.shift();if(s.samples.length<12)return;
 const ordered=s.samples.slice().sort((a,b)=>a-b),cadence=ordered[Math.floor((ordered.length-1)*.8)];s.cadenceMs=cadence*1000;
 if(cadence>.035){s.slow+=elapsed;s.fast=0;}else if(cadence<.023){s.fast+=elapsed;s.slow=Math.max(0,s.slow-elapsed*2);}else{s.slow=Math.max(0,s.slow-elapsed);s.fast=0;}
 if(s.cooldown<=0&&s.slow>=1.5&&s.ratio>1.001){if(renderBudgetSetRatioV110(s,s.ratio-.125)){s.cooldown=3;s.samples.length=0;}s.slow=s.fast=0;}
 else if(s.cooldown<=0&&s.fast>=12&&s.ratio<s.baseRatio-.01){if(renderBudgetSetRatioV110(s,s.ratio+.125)){s.cooldown=5;s.samples.length=0;}s.slow=s.fast=0;}
}
function updateRenderBudgetV110(realElapsed=0){
 const s=initRenderBudgetV110();if(!s)return;
 const elapsed=Number.isFinite(realElapsed)?Math.max(0,realElapsed):0;s.clock+=Math.min(.5,elapsed);s.serial++;
 const mode=typeof quality==='string'?quality:'standard',actor=typeof p==='undefined'?null:p,currentState=typeof state==='string'?state:'menu';
 const externalRatio=s.renderer.getPixelRatio(),resized=(typeof innerWidth==='number'&&innerWidth!==s.width)||(typeof innerHeight==='number'&&innerHeight!==s.height);
 if(mode!==s.mode||Math.abs(externalRatio-s.ratio)>.01){s.mode=mode;s.baseRatio=renderBudgetBaseRatioV110(mode);s.ratio=externalRatio;renderBudgetResetSamplingV110(s);if(s.reflection)s.reflection.valid=false;}
 if(resized){s.width=innerWidth;s.height=innerHeight;renderBudgetResetSamplingV110(s);if(s.reflection)s.reflection.valid=false;}
 if(actor!==s.lastActor||currentState!==s.lastState){renderBudgetResetSamplingV110(s);s.lastActor=actor;s.lastState=currentState;if(s.reflection)s.reflection.valid=false;}
 const ready=(typeof avatarRuntime==='undefined'||avatarRuntime.status==='ready')&&(typeof partyLoading==='undefined'||!partyLoading),lost=!!s.renderer.getContext?.().isContextLost?.(),hidden=typeof document!=='undefined'&&document.hidden;
 const eligible=currentState==='playing'&&!!actor&&ready&&!lost&&!hidden&&mode!=='light';
 renderBudgetSampleV110(s,elapsed,eligible&&s.adaptive&&!s.reviewMode);
 if(currentState==='playing'&&actor&&typeof camera!=='undefined')renderBudgetUpdateActorsV110(s,typeof enemies==='undefined'?[]:enemies,actor,camera);else renderBudgetReleaseActorsV110(s);
}
function setRenderBudgetReviewV110(enabled){const s=initRenderBudgetV110();if(!s)return;s.reviewMode=!!enabled;renderBudgetResetSamplingV110(s);return s.ratio;}
function beginRenderBudgetFrameV110(){
 const s=initRenderBudgetV110();if(!s||s.frameOpen)return;
 const info=s.renderer.info;s.previousAutoReset=info.autoReset;info.autoReset=false;info.reset();s.frameOpen=true;
}
function endRenderBudgetFrameV110(){
 const s=renderBudgetV110;if(!s?.frameOpen)return;
 const info=s.renderer.info;s.stats.lastFrame={calls:info.render.calls,triangles:info.render.triangles,points:info.render.points,lines:info.render.lines,pixelRatio:s.ratio};
 info.autoReset=s.previousAutoReset;s.frameOpen=false;
}
function renderBudgetSummaryV110(){
 const s=renderBudgetV110;if(!s)return null;
 return{quality:s.mode,adaptive:s.adaptive&&!s.reviewMode,reviewMode:s.reviewMode,pixelRatio:s.ratio,basePixelRatio:s.baseRatio,cadenceSignalMs:s.cadenceMs,trackedVisualRoots:s.actors.size,...s.stats,lastFrame:s.stats.lastFrame?{...s.stats.lastFrame}:null,scope:'Rendered work and RAF scheduling signals; not certified device FPS or GPU time'};
}
function disposeRenderBudgetV110(){
 const s=renderBudgetV110;if(!s)return;
 if(s.frameOpen)s.renderer.info.autoReset=s.previousAutoReset;
 renderBudgetReleaseActorsV110(s);
 if(s.reflection&&s.reflection.object.onBeforeRender===s.reflection.wrapped)s.reflection.object.onBeforeRender=s.reflection.original;
 renderBudgetV110=null;
}
