#!/usr/bin/env node
'use strict';
// Append original sampled motion to the existing production GLBs. No Blender
// import/export: every original binary byte, node, skin, material and old clip
// remains intact. Re-running replaces only this script's appended animation set.
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const ROOT=path.resolve(__dirname,'..');process.chdir(ROOT);
global.window=global;global.self=global;global.THREE=require('../vendor/three.min.js');
vm.runInThisContext(fs.readFileSync('vendor/three-addons.js','utf8'));
// Use the very same two-bone solve as the game, offline, to bake real tracks.
vm.runInThisContext(fs.readFileSync('src/avatar-kinematics.js','utf8'));
const sourcePath='assets/source/motion/MOTION-1.10.json',source=JSON.parse(fs.readFileSync(sourcePath,'utf8'));
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const clone=value=>JSON.parse(JSON.stringify(value));
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
const smooth=u=>{u=THREE.MathUtils.clamp(u,0,1);return u*u*(3-2*u);};
function curve(values,u){for(let i=1;i<source.phases.length;i++)if(u<=source.phases[i]){const t=smooth((u-source.phases[i-1])/(source.phases[i]-source.phases[i-1]));return THREE.MathUtils.lerp(values[i-1],values[i],t);}return values.at(-1);}
function unpack(raw){const count=raw.readUInt32LE(12);assert.strictEqual(raw.toString('ascii',16,20),'JSON');const offset=20+count;assert.strictEqual(raw.toString('ascii',offset+4,offset+8),'BIN\0');return{doc:JSON.parse(raw.subarray(20,offset)),bin:Buffer.from(raw.subarray(offset+8,offset+8+raw.readUInt32LE(offset)))};}
function pack(doc,bin){let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const data=Buffer.concat([bin,Buffer.alloc((4-bin.length%4)%4)]),header=Buffer.alloc(20),bh=Buffer.alloc(8);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+data.length,8);header.writeUInt32LE(json.length,12);header.write('JSON',16);bh.writeUInt32LE(data.length,0);bh.write('BIN\0',4);return Buffer.concat([header,json,bh,data]);}
async function load(doc,bin){const cpu=clone(doc);for(const mesh of cpu.meshes)for(const p of mesh.primitives)delete p.material;delete cpu.materials;delete cpu.textures;delete cpu.images;const bytes=pack(cpu,bin);return new Promise((resolve,reject)=>new RoyaumesGLTFLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'',resolve,reject));}
function canonicalArt(doc){const nodes=clone(doc.nodes);for(const n of nodes)if(n.extras){delete n.extras.combatMotionV110;if(!Object.keys(n.extras).length)delete n.extras;}return JSON.stringify({nodes,meshes:doc.meshes,skins:doc.skins,materials:doc.materials,textures:doc.textures,images:doc.images,samplers:doc.samplers,scenes:doc.scenes,scene:doc.scene});}
function restoreBase(doc,bin){const prior=doc.asset.extras?.combatMotionV110;if(!prior)return bin;doc.accessors.length=prior.baseAccessorCount;doc.bufferViews.length=prior.baseBufferViewCount;doc.animations.length=prior.baseAnimationCount;doc.buffers[0].byteLength=prior.baseBufferLength;delete doc.asset.extras.combatMotionV110;for(const n of doc.nodes)if(n.extras)delete n.extras.combatMotionV110;return bin.subarray(0,prior.baseBinLength);}
function modelScale(id){return id==='neant'?.86:id==='colosse'?1.16:1.07;}
function powerCurve(values,u){for(let i=1;i<source.powerPhases.length;i++)if(u<=source.powerPhases[i]){const f=smooth((u-source.powerPhases[i-1])/(source.powerPhases[i]-source.powerPhases[i-1]));return THREE.MathUtils.lerp(values[i-1],values[i],f);}return values.at(-1);}
function worldRotate(bone,axis,angle){if(Math.abs(angle)<1e-10)return;const parent=bone.parent.getWorldQuaternion(Q()).invert(),world=bone.getWorldQuaternion(Q());bone.quaternion.copy(parent.multiply(new THREE.Quaternion().setFromAxisAngle(axis,angle)).multiply(world));bone.updateWorldMatrix(false,true);}
function limb(root,a,b,c){const upper=root.getObjectByName(a),middle=root.getObjectByName(b),end=root.getObjectByName(c);return{upper,middle,end,length1:upper.getWorldPosition(V()).distanceTo(middle.getWorldPosition(V())),length2:middle.getWorldPosition(V()).distanceTo(end.getWorldPosition(V()))};}
function soles(root){const bySide={L:[],R:[]};root.updateMatrixWorld(true);root.traverse(mesh=>{if(!mesh.isSkinnedMesh)return;mesh.skeleton.update();const index=mesh.geometry.attributes.skinIndex,weight=mesh.geometry.attributes.skinWeight;for(let i=0;i<index.count;i++)for(const side of ['L','R']){let w=0;for(let k=0;k<4;k++)if(mesh.skeleton.bones[index.getComponent(i,k)]?.name==='foot'+side)w+=weight.getComponent(i,k);if(w>.4)bySide[side].push({mesh,index:i});}});for(const side of ['L','R'])assert(bySide[side].length,'Missing skinned boot '+side);return bySide;}
function minSole(points){let min=Infinity;const touched=new Set();for(const {mesh,index}of points){if(!touched.has(mesh)){mesh.skeleton.update();touched.add(mesh);}min=Math.min(min,mesh.getVertexPosition(index,V()).applyMatrix4(mesh.matrixWorld).y);}return min;}
async function author(id){
 const file='assets/characters/'+id+'.glb',raw=fs.readFileSync(file),unpacked=unpack(raw),doc=unpacked.doc,bin=restoreBase(doc,unpacked.bin),art=canonicalArt(doc),baseBufferLength=doc.buffers[0].byteLength;
 const base={baseBinLength:bin.length,baseBufferLength,baseAccessorCount:doc.accessors.length,baseBufferViewCount:doc.bufferViews.length,baseAnimationCount:doc.animations.length,baseBinarySha256:sha(bin),artRigMaterialSha256:sha(art),oldAnimationJsonSha256:sha(JSON.stringify(doc.animations))};
 const rigNode=doc.nodes.find(n=>n.extras?.motionCalibration),calibration=JSON.parse(rigNode.extras.motionCalibration),hero=source.heroes[id],family=source.families[hero.family],duration=hero.duration,distance=hero.worldDistance/modelScale(id),floor=calibration.soleClearance??(id==='lame'?.025:0);
 const gltf=await load(doc,bin),root=gltf.scene,bones=[];root.traverse(b=>{if(b.isBone)bones.push(b);});
 const mixer=new THREE.AnimationMixer(root),guard=mixer.clipAction(gltf.animations.find(c=>c.name==='guard'));guard.play();mixer.update(0);root.updateMatrixWorld(true);
 const baseline=bones.map(b=>({b,p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()})),feet={},boot=soles(root),pelvis=root.getObjectByName('pelvis'),spine=root.getObjectByName('spine'),chest=root.getObjectByName('chest');
 for(const side of ['L','R']){const leg=limb(root,'thigh'+side,'shin'+side,'foot'+side),target=leg.end.getWorldPosition(V()),orientation=leg.end.getWorldQuaternion(Q());target.y+=floor-minSole(boot[side]);feet[side]={leg,target,orientation};}
 const rifle=calibration.profile==='rifle',leftArm=limb(root,'upper_armL','forearmL','handL'),leftPalm=root.getObjectByName('handL').getWorldQuaternion(Q()),foregrip=root.getObjectByName('foregrip'),gripToPalm=foregrip?foregrip.getWorldQuaternion(Q()).invert().multiply(leftPalm):Q();
 const supportPalm=()=>foregrip.getWorldQuaternion(Q()).multiply(gripToPalm);
 const chunks=[bin];let byteLength=bin.length;const append=(values,size,type)=>{const flat=values.flat(),bytes=Buffer.alloc(flat.length*4);flat.forEach((v,i)=>bytes.writeFloatLE(v,i*4));const offset=byteLength;chunks.push(bytes);byteLength+=bytes.length;const view=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length})-1,item={bufferView:view,componentType:5126,count:values.length,type};if(size===1){item.min=[Math.min(...flat)];item.max=[Math.max(...flat)];}return doc.accessors.push(item)-1;};
 const samples=Math.ceil(duration*source.sampleRate),times=Array.from({length:samples+1},(_,i)=>[duration*i/samples]),input=append(times,1,'SCALAR'),reports={};
 for(const [direction,name]of Object.entries(source.clips)){
  const d=direction==='forward'?V(0,0,1):direction==='back'?V(0,0,-1):direction==='left'?V(1,0,0):V(-1,0,0),leanAxis=V(d.z,0,-d.x),lateral=direction==='left'||direction==='right',lead=lateral?(direction==='left'?'L':'R'):(direction==='back'?(hero.lead==='L'?'R':'L'):hero.lead),tracks=new Map(bones.map(b=>[b.name,{p:[],q:[],s:[]}])) ;
  let min=Infinity,maxGap=0,maxGrip=0,maxDrop=0,reachClamps=0;
  for(let i=0;i<=samples;i++){
   const u=i/samples,envelope=Math.sin(Math.PI*u),drop=curve(family.drop,u)*hero.dropScale,lean=curve(family.lean,u)*hero.leanScale,twist=curve(family.twist,u)*hero.twistScale*(lateral?(direction==='left'?1:-1):direction==='back'?-0.65:1);
   for(const pose of baseline){pose.b.position.copy(pose.p);pose.b.quaternion.copy(pose.q);pose.b.scale.copy(pose.s);}root.updateMatrixWorld(true);
   pelvis.position.y-=drop;pelvis.position.addScaledVector(d,lean*.13);root.updateMatrixWorld(true);
   worldRotate(pelvis,leanAxis,lean*.25);worldRotate(spine,leanAxis,lean*.35);worldRotate(chest,leanAxis,lean*.4);worldRotate(chest,V(0,1,0),twist);
   // A directional counterbalance gives left/right different shoulder and
   // weapon paths; the original guard keeps each hero's weapon personality.
   if(!rifle){worldRotate(root.getObjectByName('upper_armL'),V(0,0,1),family.armTuck*envelope);worldRotate(root.getObjectByName('upper_armR'),V(0,0,1),-family.armTuck*envelope*.65);}
   for(const side of ['L','R']){
    const {leg,target:rest,orientation}=feet[side],swing=side===lead?family.leadSwing:family.trailSwing,progress=THREE.MathUtils.clamp((u-swing[0])/(swing[1]-swing[0]),0,1),transfer=smooth(progress),travel=distance*(transfer-smooth(u)),lift=Math.sin(progress*Math.PI)*family.footLift*hero.liftScale;
    // Widen/narrow only the airborne foot. Moving a planted support sideways
    // to fake weight would produce a visible slide during the catch.
    const target=rest.clone().addScaledVector(d,travel);target.x+=(side==='L'?1:-1)*family.stance*Math.sin(progress*Math.PI);target.y+=lift+family.float*Math.sin(Math.PI*transfer);
    const pole=V(0,0,1).addScaledVector(d,.22),toe=orientation.clone();
    if(progress>0&&progress<1)toe.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),-.13*Math.sin(progress*Math.PI)));
    const hip=leg.upper.getWorldPosition(V());if(hip.distanceTo(target)>leg.length1+leg.length2-.002)reachClamps++;
    solveAvatarLimb(leg,target,pole,1,toe);root.updateMatrixWorld(true);
    // Bake sole clearance as a foot target, never as an accumulated wrapper
    // correction. Contact is measured on actual rigid boot vertices.
    for(let pass=0;pass<2;pass++){const height=minSole(boot[side]),needed=floor+lift*.15-height;if(needed<=.00005)break;target.y+=needed;solveAvatarLimb(leg,target,pole,1,toe);root.updateMatrixWorld(true);}
    const height=minSole(boot[side])-floor;min=Math.min(min,height);if(u===0||u===1)maxGap=Math.max(maxGap,Math.abs(height));
   }
   if(rifle&&foregrip){const target=foregrip.getWorldPosition(V());solveAvatarLimb(leftArm,target,V(1,0,0),1,supportPalm());root.updateMatrixWorld(true);maxGrip=Math.max(maxGrip,leftArm.end.getWorldPosition(V()).distanceTo(foregrip.getWorldPosition(V())));}
   maxDrop=Math.max(maxDrop,drop);
   for(const b of bones){const track=tracks.get(b.name),q=b.quaternion.toArray(),previous=track.q.at(-1);if(previous&&q.reduce((sum,v,k)=>sum+v*previous[k],0)<0)for(let k=0;k<4;k++)q[k]*=-1;assert([...b.position.toArray(),...q,...b.scale.toArray()].every(Number.isFinite),'Nonfinite authored pose '+id+' '+name+' '+b.name);track.p.push(b.position.toArray());track.q.push(q);track.s.push(b.scale.toArray());}
  }
  const animation={name,samplers:[],channels:[],extras:{authoringSource:sourcePath,family:hero.family,direction,rootMotion:'in-place; support follows calibrated gameplay travel',worldDistance:hero.worldDistance,phases:{load:.14,push:.36,catch:.78,recover:1}}};
  for(const b of bones){const track=tracks.get(b.name),node=doc.nodes.findIndex(n=>n.name.replaceAll('.','')===b.name);assert(node>=0,'Missing target bone '+b.name);for(const [key,property,size,type]of [['p','translation',3,'VEC3'],['q','rotation',4,'VEC4'],['s','scale',3,'VEC3']]){const output=append(track[key],size,type),sampler=animation.samplers.push({input,output,interpolation:'LINEAR'})-1;animation.channels.push({sampler,target:{node,path:property}});}}
  doc.animations.push(animation);reports[direction]={clip:name,samples:samples+1,duration,worldDistance:hero.worldDistance,modelDistance:distance,family:hero.family,lead,minSole:Math.round(min*1e6)/1e6,endpointSoleGap:Math.round(maxGap*1e6)/1e6,maxForegripError:Math.round(maxGrip*1e6)/1e6,maxPelvisDrop:maxDrop,reachClamps};
 }
 // Distinct powers start from equipment guard, with no dodge foot cycle.
 // Native ability contacts are instantaneous; these keys show commitment,
 // sustain and recovery and never delay, repeat or invent damage.
 const power=hero.power,powerSamples=Math.ceil(power.duration*source.sampleRate),powerInput=append(Array.from({length:powerSamples+1},(_,i)=>[power.duration*i/powerSamples]),1,'SCALAR'),powerTracks=new Map(bones.map(b=>[b.name,{p:[],q:[],s:[]}])) ;let powerMin=Infinity,powerGap=0,powerGrip=0,powerReach=0;
 for(let i=0;i<=powerSamples;i++){
  const u=i/powerSamples,F=key=>powerCurve(power[key],u);
  for(const pose of baseline){pose.b.position.copy(pose.p);pose.b.quaternion.copy(pose.q);pose.b.scale.copy(pose.s);}root.updateMatrixWorld(true);
  pelvis.position.y-=F('drop');root.updateMatrixWorld(true);worldRotate(pelvis,V(0,1,0),F('chestYaw')*.18);worldRotate(spine,V(1,0,0),F('chestPitch')*.45);worldRotate(chest,V(1,0,0),F('chestPitch')*.55);worldRotate(spine,V(0,1,0),F('chestYaw')*.4);worldRotate(chest,V(0,1,0),F('chestYaw')*.42);
  for(const [side,x,z]of[['R','armRX','armRZ'],['L','armLX','armLZ']]){worldRotate(root.getObjectByName('upper_arm'+side),V(1,0,0),F(x));worldRotate(root.getObjectByName('upper_arm'+side),V(0,0,1),F(z));}
  for(const side of['L','R']){
   const {leg,target:rest,orientation}=feet[side],target=rest.clone();solveAvatarLimb(leg,target,V(0,0,1),1,orientation);root.updateMatrixWorld(true);
   for(let pass=0;pass<2;pass++){const needed=floor-minSole(boot[side]);if(needed<=.00005)break;target.y+=needed;solveAvatarLimb(leg,target,V(0,0,1),1,orientation);root.updateMatrixWorld(true);}
   const h=minSole(boot[side])-floor;powerMin=Math.min(powerMin,h);if(u===0||u===1)powerGap=Math.max(powerGap,Math.abs(h));
  }
  if(power.handSupport&&foregrip){const support=power.supportEnvelope?Math.sin(Math.PI*u):1,target=foregrip.getWorldPosition(V());if(leftArm.upper.getWorldPosition(V()).distanceTo(target)>leftArm.length1+leftArm.length2-.002)powerReach++;solveAvatarLimb(leftArm,target,V(1,0,0),support,supportPalm());root.updateMatrixWorld(true);if(!power.supportEnvelope)powerGrip=Math.max(powerGrip,leftArm.end.getWorldPosition(V()).distanceTo(foregrip.getWorldPosition(V())));}
  for(const b of bones){const track=powerTracks.get(b.name),q=b.quaternion.toArray(),previous=track.q.at(-1);if(previous&&q.reduce((sum,v,k)=>sum+v*previous[k],0)<0)for(let k=0;k<4;k++)q[k]*=-1;assert([...b.position.toArray(),...q,...b.scale.toArray()].every(Number.isFinite),'Nonfinite power '+id);track.p.push(b.position.toArray());track.q.push(q);track.s.push(b.scale.toArray());}
 }
 const animation={name:source.powerClip,samplers:[],channels:[],extras:{authoringSource:sourcePath,version:110,intent:power.intent,rootMotion:'stationary; native ability owns displacement and contacts',nativeContact:'instant trigger, followed by sustain and recovery',notDerivedFromDodge:true}};
 for(const b of bones){const track=powerTracks.get(b.name),node=doc.nodes.findIndex(n=>n.name.replaceAll('.','')===b.name);for(const [key,property,size,type]of[['p','translation',3,'VEC3'],['q','rotation',4,'VEC4'],['s','scale',3,'VEC3']]){const output=append(track[key],size,type),sampler=animation.samplers.push({input:powerInput,output,interpolation:'LINEAR'})-1;animation.channels.push({sampler,target:{node,path:property}});}}doc.animations.push(animation);
 const powerReport={clip:source.powerClip,duration:power.duration,samples:powerSamples+1,minSole:powerMin,endpointSoleGap:powerGap,maxForegripError:powerGrip,reachClamps:powerReach,intent:power.intent};
 const runtime={version:110,heroId:id,source:sourcePath,dodge:{distance,duration,worldDistance:hero.worldDistance,profile:'step',clips:source.clips},power:{clip:source.powerClip,duration:power.duration,fullBody:true,intent:power.intent,nativeContact:'instant'}};
 const production={version:110,source:sourcePath,sourceSha256:sha(fs.readFileSync(sourcePath)),generator:'scripts/author_motion_v110.js',generatorSha256:sha(fs.readFileSync(__filename)),family:hero.family,clips:{...source.clips,power:source.powerClip},sampleRate:source.sampleRate,...base};
 doc.asset.extras={...doc.asset.extras,combatMotionV110:production};rigNode.extras.combatMotionV110=JSON.stringify(runtime);doc.buffers[0].byteLength=byteLength;
 assert.strictEqual(sha(canonicalArt(doc)),base.artRigMaterialSha256,'Art or rig changed');assert.strictEqual(sha(JSON.stringify(doc.animations.slice(0,base.baseAnimationCount))),base.oldAnimationJsonSha256,'Old clips changed');
 const output=pack(doc,Buffer.concat(chunks));fs.writeFileSync(file,output);const report={hero:id,...production,sha256:sha(output),bytes:output.length,runtime,dodges:reports,power:powerReport};console.log(id,hero.family,output.length,JSON.stringify(reports));return report;
}
function updateMetadata(reports){
 const reference={source:sourcePath,production:'assets/source/motion/PRODUCTION-1.10.json',generator:'scripts/author_motion_v110.js',license:source.license,clips:{...source.clips,power:source.powerClip},artisticReview:'Real-game review required; CPU checks do not certify art quality'};
 for(const file of['assets/characters/PROVENANCE.json','assets/characters/ROSTER-PRODUCTION.json']){
  const data=JSON.parse(fs.readFileSync(file,'utf8')),entries=data.per_character||data.characters;data.motion_v110_production=reference;
  for(const [id,r]of Object.entries(reports)){const e=entries[id];if(!e)continue;e.previous_motion_export_sha256??=e.sha256;e.sha256=r.sha256;e.bytes=r.bytes;if(data.sha256)data.sha256[id+'.glb']=r.sha256;e.motion_v110_production={...reference,family:r.family,baseBinarySha256:r.baseBinarySha256,artRigMaterialSha256:r.artRigMaterialSha256,oldAnimationJsonSha256:r.oldAnimationJsonSha256};e.effective_motion_v110=r.runtime;for(const key of['clips','sampled_clips']){e[key]??=[];for(const name of Object.values(reference.clips))if(!e[key].includes(name))e[key].push(name);}}
  if(data.clips)for(const name of Object.values(reference.clips))if(!data.clips.includes(name))data.clips.push(name);fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
 }
}
(async()=>{const ids=process.argv.slice(2).filter(id=>source.heroes[id]),reports={};for(const id of ids.length?ids:Object.keys(source.heroes))reports[id]=await author(id);const file='assets/source/motion/PRODUCTION-1.10.json',prior=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{version:'1.10-rc1',source:sourcePath,characters:{}};Object.assign(prior.characters,reports);fs.writeFileSync(file,JSON.stringify(prior,null,2)+'\n');updateMetadata(reports);})().catch(error=>{console.error(error.stack);process.exitCode=1;});
