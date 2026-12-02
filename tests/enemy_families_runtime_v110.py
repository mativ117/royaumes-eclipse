#!/usr/bin/env python3
"""CPU checks for real 1.10 skins, native AI contact timing and ownership.

This does not certify the art, feel or physical-phone performance. Browser/GPU
review belongs to the sequential integration validation.
"""
from pathlib import Path
import hashlib
import json
import struct
import subprocess

ROOT = Path(__file__).resolve().parents[1]
assets = []
for role in ('oracle', 'sentinel', 'porter'):
    path = ROOT / 'assets' / 'creatures' / f'{role}-v110.glb'
    assert path.is_file(), f'Authored source export required: {path}'
    raw = path.read_bytes()
    assert raw[:4] == b'glTF' and struct.unpack_from('<I', raw, 4)[0] == 2
    length = struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:20 + length])
    assert {a['name'] for a in doc['animations']} == {'idle', 'move', 'windup', 'attack', 'recover', 'hit', 'death'}
    assert doc.get('skins') and any('JOINTS_0' in p['attributes'] for m in doc['meshes'] for p in m['primitives'])
    assets.append({'role': role, 'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest(),
                   'joints': max(len(s['joints']) for s in doc['skins'])})

program = r"""
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;global.self=global;global.THREE=require('./vendor/three.min.js');
vm.runInThisContext(fs.readFileSync('./vendor/three-addons.js','utf8'));
vm.runInThisContext(fs.readFileSync('./src/enemy-families-v110.js','utf8'));
for(const [file,start,end] of [['game.js','function updateSentinel(','function buildBell('],['campaign.js','function updateOracle(','function drawCampaignMap('],['expedition.js','function updatePorter(','function updateTrials(']]){
 const text=fs.readFileSync('./src/'+file,'utf8'),from=text.indexOf(start),to=text.indexOf(end,from);assert(from>=0&&to>from);vm.runInThisContext(text.slice(from,to));
}
const scene=new THREE.Scene();global.p={x:0,z:-1};
global.distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);global.enemyTarget=()=>p;
global.wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));global.clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
global.effect=()=>{};global.steerToward=(e,target,dt,speed)=>{const d=distance(e,target);if(d){e.x+=(target.x-e.x)/d*speed*dt;e.z+=(target.z-e.z)/d*speed*dt;}};
global.moveEntity=(e,x,z)=>{e.x+=x;e.z+=z;};
global.red=new THREE.MeshStandardMaterial({color:0xaa0000});global.bronze=new THREE.MeshStandardMaterial({color:0xbba080});global.dark=new THREE.MeshStandardMaterial({color:0x111111});
let clock=0,hazards=[],hits=[];
global.addHazard=(x,z,r,delay,damage)=>hazards.push({at:clock+delay,damage});global.hurt=()=>hits.push(clock);
// Node has no image decoder. Keep the actual source geometry, skin and clips,
// remove only the image references in this in-memory parser fixture.
function loadBytes(role){
 const raw=fs.readFileSync('./assets/creatures/'+role+'-v110.glb'),size=raw.readUInt32LE(12),doc=JSON.parse(raw.subarray(20,20+size).toString()),binary=raw.subarray(20+size);
 for(const m of doc.materials||[]){for(const key of ['normalTexture','occlusionTexture','emissiveTexture'])delete m[key];if(m.pbrMetallicRoughness){delete m.pbrMetallicRoughness.baseColorTexture;delete m.pbrMetallicRoughness.metallicRoughnessTexture;}}
 delete doc.images;delete doc.textures;
 const source=Buffer.from(JSON.stringify(doc)),json=Buffer.alloc(Math.ceil(source.length/4)*4,32);source.copy(json);const head=Buffer.from(raw.subarray(0,20));head.writeUInt32LE(20+json.length+binary.length,8);head.writeUInt32LE(json.length,12);const result=Buffer.concat([head,json,binary]);return result.buffer.slice(result.byteOffset,result.byteOffset+result.byteLength);
}
function make(role){
 const root=new THREE.Group(),robe=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial()),halo=new THREE.Mesh(new THREE.TorusGeometry(.5,.05,4,8),new THREE.MeshBasicMaterial()),bar=new THREE.Sprite(new THREE.SpriteMaterial()),plate=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());root.add(robe,halo,bar,plate);root.scale.setScalar(role==='porter'?1.6:1);scene.add(root);
 return{type:role,root,robe,plate,healthBar:bar,x:0,z:0,hp:200,max:200,mode:'idle',timer:0,facing:0,blockHint:0,alert:10,flash:0,dead:false};
}
function bounds(c){
 scene.updateMatrixWorld(true);const box=new THREE.Box3();c.root.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.update();for(let i=0;i<o.geometry.attributes.position.count;i++){const point=o.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(o.matrixWorld);assert([point.x,point.y,point.z].every(Number.isFinite),'finite skinned vertex');box.expandByPoint(point);}}});assert(!box.isEmpty());return box;
}
// Track actual bottom-cap skin vertices, not joint positions or actor bounds.
function soleReferences(c){
 scene.updateMatrixWorld(true);const refs=[];c.root.traverse(mesh=>{if(!mesh.isSkinnedMesh)return;mesh.skeleton.update();const joints=mesh.geometry.attributes.skinIndex,weights=mesh.geometry.attributes.skinWeight,footIndices=mesh.skeleton.bones.map((bone,index)=>({bone,index})).filter(({bone})=>/(?:^|_)foot_[LR]$/.test(bone.name));
  for(const {bone,index} of footIndices){const candidates=[];for(let i=0;i<joints.count;i++){let weight=0;for(let j=0;j<4;j++)if(joints.getComponent(i,j)===index)weight+=weights.getComponent(i,j);if(weight>.95){const point=mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);candidates.push({i,y:point.y});}}if(candidates.length){const y=Math.min(...candidates.map(p=>p.y));refs.push({name:bone.name,mesh,vertices:candidates.filter(p=>p.y<y+.001).map(p=>p.i),rest:y});}}
 });assert.equal(refs.length,c.role==='porter'?6:2,'all true foot soles identified');assert(refs.every(r=>r.vertices.length>=6));return refs;
}
function soleHeights(refs){
 scene.updateMatrixWorld(true);return refs.map(ref=>{ref.mesh.skeleton.update();const points=ref.vertices.map(i=>ref.mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(ref.mesh.matrixWorld)),heights=points.map(point=>point.y),center=points.reduce((sum,point)=>sum.add(point),new THREE.Vector3()).multiplyScalar(1/points.length);return{name:ref.name,low:Math.min(...heights),high:Math.max(...heights),rest:ref.rest,x:center.x,z:center.z};});
}
function footPhase(role,name,f){const side=name.endsWith('_R')?.5:0,family=role==='porter'?name.startsWith('mid_')?.33:name.startsWith('hind_')?.66:0:0;return(f+side+family)%1;}
function sampleSoleContacts(c){
 const refs=soleReferences(c),result={held:{},move:{maxStanceError:0,maxPenetration:0,maxSwingLift:0}};
 for(const name of ['idle','windup','attack','recover','move']){c.mixer.stopAllAction();const action=c.actions[name];action.reset().play();action.paused=true;const record=name==='move'?result.move:{maxGroundError:0,minHeight:Infinity,maxHeight:-Infinity};
  for(let k=0;k<=120;k++){const f=k/120;action.time=f*c.clips[name].duration;c.mixer.update(0);for(const foot of soleHeights(refs)){if(name==='move'){const phase=footPhase(c.role,foot.name,f),stance=c.role==='sentinel'?.5:.6;if(phase<stance-.025&&phase>.025)record.maxStanceError=Math.max(record.maxStanceError,Math.abs(foot.low-foot.rest),Math.abs(foot.high-foot.rest));record.maxPenetration=Math.max(record.maxPenetration,foot.rest-foot.low);record.maxSwingLift=Math.max(record.maxSwingLift,foot.low-foot.rest);}else{record.maxGroundError=Math.max(record.maxGroundError,Math.abs(foot.low-foot.rest),Math.abs(foot.high-foot.rest));record.minHeight=Math.min(record.minHeight,foot.low);record.maxHeight=Math.max(record.maxHeight,foot.high);}}}
  if(name!=='move'){assert(record.maxGroundError<.010,c.role+' '+name+' planted sole exceeds 10 mm ground tolerance');result.held[name]=record;}else{assert(record.maxStanceError<.008,c.role+' move stance sole exceeds 8 mm');assert(record.maxPenetration<.008,c.role+' move sole penetration exceeds 8 mm');assert(record.maxSwingLift>.05,c.role+' actual sole must lift during swing');}
 }
 // Restore the owned controller after direct source sampling.
 c.mixer.stopAllAction();c.action=null;c.lower=null;return{refs,result};
}
function snapshot(e){return JSON.stringify({hp:e.hp,max:e.max,mode:e.mode,timer:e.timer,x:e.x,z:e.z,facing:e.facing,q:e.root.quaternion.toArray(),p:e.root.position.toArray(),s:e.root.scale.toArray()});}
(async()=>{
 let repairs=0;global.restoreAuthoredAtlasEncoding=()=>{repairs++;throw Error('Old atlas repair is forbidden');};global.fetch=()=>{throw Error('Embedded parsing must not fetch');};
 await initEnemyFamiliesV110({data:Object.fromEntries(['oracle','sentinel','porter'].map(role=>[role,loadBytes(role)]))});assert.equal(enemyFamiliesV110.status,'ready');assert.equal(repairs,0);
 const models=[],timings=[];
 for(const role of ['oracle','sentinel','porter']){
  const e=make(role),oldY=e.healthBar.position.y;assert(buildEnemyFamilyV110(e));const c=e.authoredFamily;assert.equal(c.role,role);assert(c.legacy.length>=3&&c.legacy.every(o=>!o.object.visible));assert(e.healthBar.visible);assert.equal(c.root.rotation.y,Math.PI);assert(c.materials.length<=3);
  const other=make(role);buildEnemyFamilyV110(other);const firstBones=new Set(),secondBones=new Set();c.root.traverse(o=>{if(o.isBone)firstBones.add(o);});other.authoredFamily.root.traverse(o=>{if(o.isBone)secondBones.add(o);});assert(firstBones.size>5&&secondBones.size===firstBones.size);assert([...firstBones].every(o=>!secondBones.has(o)));assert(c.materials.every(m=>!other.authoredFamily.materials.includes(m)));
  const rest=bounds(c),restArray=[...rest.min.toArray(),...rest.max.toArray()];assert(rest.min.y>=-.06&&rest.min.y<.15,'standing ground');assert(rest.max.y>1.5&&rest.max.y<4.2,'native scale');assert(Math.max(Math.abs(rest.min.x),Math.abs(rest.max.x))<2.1,'native collider silhouette');
  const soleSample=sampleSoleContacts(c);const samples={};for(const name of ['idle','move','windup','attack','recover','hit','death']){c.mixer.stopAllAction();const action=c.actions[name];action.reset().play();action.paused=true;action.time=c.clips[name].duration*.7;c.mixer.update(0);const box=bounds(c);assert(box.min.y>-.95&&box.max.y<5,'bounded '+role+' '+name);samples[name]=[...box.min.toArray(),...box.max.toArray()];}
  const windupDelta=Math.max(...samples.windup.map((v,i)=>Math.abs(v-samples.idle[i])));assert(windupDelta>.035,'distinct windup geometry');c.mixer.stopAllAction();c.action=null;c.lower=null;poseEnemyFamilyV110(e,.02);const before=snapshot(e);poseEnemyFamilyV110(e,.02);assert.equal(snapshot(e),before,'visual-only native state');
  e.mode='windup';e.timer=role==='oracle'?1:role==='porter'?.8:.7;poseEnemyFamilyV110(e,.016);enemyFamilyV110Hit(e,10);poseEnemyFamilyV110(e,.016);assert.equal(c.state,'windup','tell survives hit flash');e.mode='recover';e.timer=2.8;poseEnemyFamilyV110(e,.016);assert.notEqual(c.state,'attack','interruption does not invent contact');assert.equal(c.contactSerial,0);
  for(let i=0;i<30;i++)poseEnemyFamilyV110(e,1/60);e.mode='idle';e.x+=.1;poseEnemyFamilyV110(e,.016);assert.equal(c.state,'move');assert(c.gait>0);const gait=c.gait;poseEnemyFamilyV110(e,.016);assert.equal(c.state,'idle');assert.equal(c.gait,gait,'no foot phase advance without displacement');
  if(role==='sentinel'){e.mode='charge';e.timer=.5;e.x+=.22;poseEnemyFamilyV110(e,.016);assert.equal(c.lower,c.actions.chargeLegs,'charge keeps grounded lower gait');assert.equal(c.action,c.actions.charge);assert(c.lower,'export contains lower-body tracks');}
  e.hp=0;enemyFamilyV110Hit(e,999);e.dead=true;const copies=new Map(c.materials.map(m=>[m,m.clone()]));for(const m of copies.values()){m.transparent=true;m.opacity=.31;m.depthWrite=false;}c.root.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(m=>copies.get(m)||m):copies.get(o.material)||o.material;});refreshEnemyFamilyV110FallMaterials(e,copies);const disposed=new Map();for(const m of c.materials){disposed.set(m,0);m.addEventListener('dispose',()=>disposed.set(m,disposed.get(m)+1));}assert(poseEnemyFamilyV110Fallen(e.root,.1));assert.equal(c.state,'death');assert(c.materials.every(m=>m.transparent&&m.opacity===.31&&!m.depthWrite));assert(disposeEnemyFamilyV110Root(e.root));assert(!disposeEnemyFamilyV110Root(e.root));assert([...disposed.values()].every(count=>count===1),'unique material disposal');assert(disposeEnemyFamilyV110Root(other.root,{restoreLegacy:true}));assert(other.robe.visible);assert.equal(other.healthBar.position.y,oldY);
  models.push({role,bones:firstBones.size,rest:restArray,windupDelta,materials:c.materials.length,samples,soles:soleSample.result});
 }
 const chargeSoles={maxStanceError:0,maxPenetration:0,maxSwingLift:0,maxStanceSlipStep:0};{
  const e=make('sentinel');buildEnemyFamilyV110(e);const c=e.authoredFamily,refs=soleReferences(c),previous=new Map();e.mode='charge';for(let i=0;i<=66;i++){const elapsed=i/120;e.timer=.55-elapsed;e.z=-13*elapsed;e.root.position.set(e.x,0,e.z);poseEnemyFamilyV110(e,1/120);for(const foot of soleHeights(refs)){const phase=footPhase('sentinel',foot.name,c.gait%1);if(phase>.025&&phase<.475)chargeSoles.maxStanceError=Math.max(chargeSoles.maxStanceError,Math.abs(foot.low-foot.rest),Math.abs(foot.high-foot.rest));chargeSoles.maxPenetration=Math.max(chargeSoles.maxPenetration,foot.rest-foot.low);chargeSoles.maxSwingLift=Math.max(chargeSoles.maxSwingLift,foot.low-foot.rest);const last=previous.get(foot.name);if(last&&phase>.06&&phase<.44&&last.phase>.06&&last.phase<phase)chargeSoles.maxStanceSlipStep=Math.max(chargeSoles.maxStanceSlipStep,Math.hypot(foot.x-last.x,foot.z-last.z));previous.set(foot.name,{phase,x:foot.x,z:foot.z});}}assert(chargeSoles.maxStanceError<.008,'layered charge stance stays within 8 mm');assert(chargeSoles.maxPenetration<.008,'layered charge penetration within 8 mm');assert(chargeSoles.maxStanceSlipStep<.003,'layered charge planted sole slip under 3 mm per 120Hz step');disposeEnemyFamilyV110Root(e.root);
 }
 for(const role of ['oracle','sentinel','porter'])for(const hz of [30,60,120]){
  const e=make(role);buildEnemyFamilyV110(e);clock=0;hazards=[];hits=[];let visual=null;const native=role==='oracle'?updateOracle:role==='sentinel'?updateSentinel:updatePorter;
  for(let i=0;i<hz*2.7;i++){const dt=1/hz;clock+=dt;native(e,dt);const before=snapshot(e);poseEnemyFamilyV110(e,dt);assert.equal(snapshot(e),before,'native AI must own rules');if(visual===null&&e.authoredFamily.contactSerial>0)visual=clock;}
  const contact=role==='sentinel'?Math.min(...hits):Math.min(...hazards.filter(h=>h.damage>0).map(h=>h.at));assert(Number.isFinite(contact)&&visual!==null,'native and visual contact');const error=Math.abs(visual-contact);assert(error<1/hz+.004,role+' contact '+hz+'Hz error '+error);timings.push({role,hz,visual,native:contact,error});disposeEnemyFamilyV110Root(e.root);
 }
 assert.equal(enemyFamiliesV110.live.size,0,'all instances disposed');console.log(JSON.stringify({models,soleSampling:{samplesPerClip:121,heldGroundToleranceMetres:.010,stanceGroundToleranceMetres:.008,chargeHz:120,chargeSlipTolerancePerStepMetres:.003},chargeSoles,timings,maxTimingError:Math.max(...timings.map(t=>t.error)),scope:'CPU geometry, actual skinned foot soles, native AI timing and resource ownership; no GPU or art certification'}));
})().catch(error=>{console.error(error.stack);process.exit(1);});
"""
result = subprocess.run(['node', '-e', program], cwd=ROOT, text=True, capture_output=True)
if result.returncode:
    raise SystemExit(result.stderr or result.stdout)
report = json.loads(result.stdout.strip().splitlines()[-1])
report['assets'] = assets
output = Path('/tmp/enemy-families-v110-runtime.json')
output.write_text(json.dumps(report, indent=2) + '\n')
print(f'PASS: 3 real skinned families, actual sole contacts and charge stance; native contacts at 30/60/120 Hz; max timing error {report["maxTimingError"]:.6f}s. Report: {output}')
