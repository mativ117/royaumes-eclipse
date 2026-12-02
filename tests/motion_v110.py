"""Real Three.js CPU checks for 44 longer dodges and 11 distinct power gestures.

No renderer/browser/GPU. The frozen 1.9.1 archive independently verifies
unchanged art, rigs, original payload and old animations; these checks do not judge art.
"""
from pathlib import Path
import argparse
import hashlib
import json
import struct
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--report', type=Path, default=Path('/tmp/motion-v110-report.json'))
args = parser.parse_args()
source = json.loads((ROOT / 'assets/source/motion/MOTION-1.10.json').read_text())


def unpack(raw):
    count = struct.unpack_from('<I', raw, 12)[0]
    offset = 20 + count
    return json.loads(raw[20:offset]), raw[offset + 8:]


art = {}
with zipfile.ZipFile(ROOT / 'historique/livraisons-zip/royaumes-eclipse-1.9.1-rc1-projet.zip') as archive:
    for hero in source['heroes']:
        before, binary_before = unpack(archive.read(f'docs/assets/characters/{hero}.glb'))
        raw = (ROOT / f'assets/characters/{hero}.glb').read_bytes()
        after, binary_after = unpack(raw)
        production = after['asset']['extras']['combatMotionV110']
        assert binary_after[:len(binary_before)] == binary_before, f'{hero}: original binary bytes changed'
        assert after['animations'][:len(before['animations'])] == before['animations'], f'{hero}: old animation changed'
        for key in ['meshes', 'skins', 'materials', 'textures', 'images', 'samplers', 'scenes', 'scene']:
            assert before.get(key) == after.get(key), f'{hero}: {key} changed'
        nodes = json.loads(json.dumps(after['nodes']))
        for node in nodes:
            node.get('extras', {}).pop('combatMotionV110', None)
        assert nodes == before['nodes'], f'{hero}: skeleton/bind geometry changed'
        assert after['accessors'][:len(before['accessors'])] == before['accessors']
        assert after['bufferViews'][:len(before['bufferViews'])] == before['bufferViews']
        assert len(after['animations']) == len(before['animations']) + 5
        assert hashlib.sha256(binary_before).hexdigest() == production['baseBinarySha256']
        assert production['sourceSha256'] == hashlib.sha256((ROOT / production['source']).read_bytes()).hexdigest()
        assert production['generatorSha256'] == hashlib.sha256((ROOT / production['generator']).read_bytes()).hexdigest()
        assert [clip['name'] for clip in after['animations'][-5:]] == [*source['clips'].values(), source['powerClip']]
        assert after['animations'][-1]['extras']['notDerivedFromDodge'] is True
        art[hero] = {'originalBinaryBytesPreserved': len(binary_before), 'oldClipsPreserved': len(before['animations']),
                     'sha256': hashlib.sha256(raw).hexdigest()}

NODE = r'''
const fs=require('fs'),vm=require('vm'),assert=require('assert');
global.window=global;global.self=global;global.THREE=require('./vendor/three.min.js');
vm.runInThisContext(fs.readFileSync('vendor/three-addons.js','utf8'));
global.player={root:new THREE.Group(),legacyParts:[]};global.scene=new THREE.Scene();scene.add(player.root);
global.aim=0;global.t=0;global.hero='lame';global.p={};global.campaign={trials:{forge:{carrying:false}}};
global.enemies=[];global.state='playing';global.refineHeroMaterials=()=>{};
global.moveEntity=(actor,dx,dz)=>{actor.x+=dx;actor.z+=dz;};
for(const f of ['roster.js','lame-motion.js','avatar-kinematics.js','authored-avatar.js','dynamics.js'])vm.runInThisContext(fs.readFileSync('src/'+f,'utf8'),{filename:f});
vm.runInThisContext('updateBladeTrail=()=>{};');
const authored=JSON.parse(fs.readFileSync('assets/source/motion/MOTION-1.10.json','utf8'));
const freeMove=global.moveEntity,controller=fs.readFileSync('src/game.js','utf8');
const controllerSource=controller.slice(controller.indexOf('function collisionContact('),controller.indexOf('function makeShrine('));
global.obstacles=[];global.world={onGround:()=>true};global.campaignGateClosed=()=>true;
assert(controllerSource.includes('Math.ceil(Math.hypot(dx,dz)/.12)'),'Missing swept collision controller');
const V=()=>new THREE.Vector3();
function load(id){const raw=fs.readFileSync('assets/characters/'+id+'.glb'),L=raw.readUInt32LE(12),doc=JSON.parse(raw.subarray(20,20+L)),bin=raw.subarray(20+L);for(const m of doc.meshes)for(const primitive of m.primitives)delete primitive.material;delete doc.materials;delete doc.images;delete doc.textures;let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const h=Buffer.from(raw.subarray(0,20));h.writeUInt32LE(20+json.length+bin.length,8);h.writeUInt32LE(json.length,12);const packed=Buffer.concat([h,json,bin]);return new Promise((resolve,reject)=>new RoyaumesGLTFLoader().parse(packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.length),'',resolve,reject));}
function bootPoints(a){const result={L:[],R:[]};a.root.traverse(mesh=>{if(!mesh.isSkinnedMesh)return;const indices=mesh.geometry.attributes.skinIndex,weights=mesh.geometry.attributes.skinWeight;for(let i=0;i<indices.count;i++)for(const side of ['L','R']){let w=0;for(let k=0;k<4;k++)if(mesh.skeleton.bones[indices.getComponent(i,k)]?.name==='foot'+side)w+=weights.getComponent(i,k);if(w>.4)result[side].push({mesh,i});}});return result;}
function sole(points){let min=Infinity;scene.updateMatrixWorld(true);const refreshed=new Set();for(const {mesh,i}of points){if(!refreshed.has(mesh)){mesh.skeleton.update();refreshed.add(mesh);}min=Math.min(min,mesh.getVertexPosition(i,V()).applyMatrix4(mesh.matrixWorld).y);}return min;}
function poseVector(a){const result=[];for(const name of ['pelvis','chest','head','footL','footR','handL','handR'])result.push(...a.root.getObjectByName(name).getWorldPosition(V()).toArray());return result;}
function difference(a,b){return Math.sqrt(a.reduce((sum,v,i)=>sum+(v-b[i])**2,0));}
function supportingPalm(a){return a.foregrip.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(a.root.getObjectByName('handL').getWorldQuaternion(new THREE.Quaternion())).normalize();}
(async()=>{const report=[];
for(const id of Object.keys(authored.heroes)){
 hero=id;const gltf=await load(id),a=makeHeroAvatar(gltf.scene,gltf.animations,id);global.a=a;
 vm.runInThisContext('avatarRuntime.heroes=Object.create(null);avatarRuntime.current=a;avatarRuntime.heroes[hero]=a;avatarRuntime.status="ready";');
 const boots=bootPoints(a),duration=a.motionCalibration.dodge.duration,distance=a.motionCalibration.dodge.distance*motionModelScale(a),clips={},signatures={};
 assert.strictEqual(a.motionCalibration.productionV110,true,'Runtime failed to read appended motion metadata');
 assert(Math.abs(distance-authored.heroes[id].worldDistance)<1e-12,'Physical distance must be in world units after model scale');
 assert(duration>=.42&&duration<=.5,'Dodge duration outside authored control range');
 function reset(){Object.assign(p,{x:0,z:0,vx:0,vz:0,motionSpeed:0,shield:0,stagger:0,leap:0,dashT:0,dash:0,attack:null,powerVisualT:0});delete p.dashElapsed;player.root.position.set(0,0,0);player.root.rotation.set(0,0,0);aim=0;t=0;resetAvatarPose();}
 for(const [direction,name]of Object.entries(authored.clips)){
  reset();const clip=gltf.animations.find(c=>c.name===name);assert(clip&&clip.tracks.length>=78,name+' missing actual channels');
  assert(Math.abs(clip.duration-duration)<1e-6,'Clip duration disagrees with physical dodge duration');
  for(const track of clip.tracks){assert(track.times.length>=49,'Dodge must be sampled');assert([...track.values,...track.times].every(Number.isFinite),'Nonfinite pose');}
  a.mixer.stopAllAction();a.action=a.lowerAction=null;
  playAvatarAction(a,name,0,true,duration);playLowerAction(a,name,0,true,duration);a.mixer.update(0);
  assert.strictEqual(a.action.loop,THREE.LoopOnce);assert.strictEqual(a.lowerAction.loop,THREE.LoopOnce);
  let min=Infinity,endpointGap=0,grip=0,gripAngle=0,maxHeadTravel=0,maxFootTravel=0,previous=poseVector(a),start=previous,finish;signatures[direction]=[];
  const gripReference=isRifleHero(id)?supportingPalm(a):null;
  const recipe=authored.heroes[id],family=authored.families[recipe.family],lead=['left','right'].includes(direction)?(direction==='left'?'L':'R'):(direction==='back'?(recipe.lead==='L'?'R':'L'):recipe.lead),supports={L:[[],[]],R:[[],[]]};
  for(let frame=0;frame<=240;frame++){
   if(frame)a.mixer.update(duration/240);
   const u=frame/240,s=[sole(boots.L),sole(boots.R)],pose=poseVector(a);min=Math.min(min,...s);
   if(frame===0||frame===240)endpointGap=Math.max(endpointGap,...s.map(Math.abs));
   if([34,86,144,187].includes(frame))signatures[direction].push(...pose);
   maxHeadTravel=Math.max(maxHeadTravel,difference(start.slice(6,9),pose.slice(6,9)));maxFootTravel=Math.max(maxFootTravel,difference(start.slice(9,15),pose.slice(9,15)));
   const travel=distance*u*u*(3-2*u),worldOffset=direction==='forward'?new THREE.Vector3(0,0,-travel):direction==='back'?new THREE.Vector3(0,0,travel):direction==='left'?new THREE.Vector3(-travel,0,0):new THREE.Vector3(travel,0,0);
   for(const side of ['L','R']){const interval=side===lead?family.leadSwing:family.trailSwing,point=a.root.getObjectByName('foot'+side).getWorldPosition(V()).add(worldOffset);if(u<=interval[0])supports[side][0].push(point);if(u>=interval[1])supports[side][1].push(point);}
   assert(difference(previous,pose)<.12,'Discontinuous sampled joint path');previous=pose;
   if(frame===240)finish=pose;
   assert(a.root.getObjectByName('root').position.length()<1e-7,'Dodge adds model root displacement');
   if(isRifleHero(id)){grip=Math.max(grip,a.root.getObjectByName('handL').getWorldPosition(V()).distanceTo(a.foregrip.getWorldPosition(V())));gripAngle=Math.max(gripAngle,gripReference.angleTo(supportingPalm(a)));}
  }
  assert(min>-.003,id+' '+name+' boot penetration '+min);assert(endpointGap<.003,id+' '+name+' ungrounded endpoint '+endpointGap);
  assert(difference(start,finish)<1e-4,'Dodge does not recover the starting pose');assert(maxHeadTravel>.025&&maxFootTravel>.20,'Dodge has no body/foot choreography');
  if(isRifleHero(id)){assert(grip<.004,'Rifle loses its supporting hand '+grip);assert(gripAngle<.015,'Rifle palm twists away from foregrip '+gripAngle);}
  let supportDrift=0;for(const groups of Object.values(supports))for(const group of groups)for(const point of group)supportDrift=Math.max(supportDrift,Math.hypot(point.x-group[0].x,point.z-group[0].z));
  assert(supportDrift<.003,'Baked planted support slides during unchanged physical travel '+supportDrift);
  clips[direction]={minimumSole:min,endpointGap,maxForegripError:grip,maxForegripAngleError:gripAngle,headExcursion:maxHeadTravel,footExcursion:maxFootTravel,maxPlantedSupportDrift:supportDrift};
 }
 for(const [x,y]of [['forward','back'],['left','right'],['forward','left'],['back','right']])assert(difference(signatures[x],signatures[y])>.25,'Directional clips are aliases');
 reset();
 const powerName=motionPowerClip(a),powerClip=gltf.animations.find(c=>c.name===powerName),powerDuration=a.motionCalibration.power.duration;
 assert.strictEqual(powerName,'power_v110');assert(powerClip&&powerClip.tracks.length>=78,'Power must contain authored bone channels');
 assert.strictEqual(a.motionCalibration.power.fullBody,true);assert(Math.abs(powerClip.duration-powerDuration)<1e-6);
 for(const track of powerClip.tracks){assert(track.times.length>=90,'Power must be sampled');assert([...track.values,...track.times].every(Number.isFinite));}
 a.mixer.stopAllAction();a.action=a.lowerAction=null;playAvatarAction(a,powerName,0,true,powerDuration);playLowerAction(a,powerName,0,true,powerDuration);a.mixer.update(0);
 assert.strictEqual(a.action.loop,THREE.LoopOnce);assert.strictEqual(a.lowerAction.loop,THREE.LoopOnce);
 let powerMin=Infinity,powerGap=0,powerGrip=0,powerGripAngle=0,powerSupportDrift=0,powerExcursion=0,powerPrevious=poseVector(a),powerStart=powerPrevious,powerSignature=[];
 const powerGripReference=isRifleHero(id)?supportingPalm(a):null;
 const powerFeet={L:a.root.getObjectByName('footL').getWorldPosition(V()),R:a.root.getObjectByName('footR').getWorldPosition(V())};
 for(let frame=0;frame<=240;frame++){
  if(frame)a.mixer.update(powerDuration/240);
  const u=frame/240,s=[sole(boots.L),sole(boots.R)],pose=poseVector(a);powerMin=Math.min(powerMin,...s);
  if(frame===0||frame===240)powerGap=Math.max(powerGap,...s.map(Math.abs));
  if([34,86,144,187].includes(frame))powerSignature.push(...pose);
  powerExcursion=Math.max(powerExcursion,difference(powerStart,pose));
  assert(difference(powerPrevious,pose)<.15,'Discontinuous power gesture '+id);powerPrevious=pose;
  assert(a.root.getObjectByName('root').position.length()<1e-7,'Power invents model root displacement');
  for(const side of ['L','R'])powerSupportDrift=Math.max(powerSupportDrift,a.root.getObjectByName('foot'+side).getWorldPosition(V()).distanceTo(powerFeet[side]));
  if(isRifleHero(id)){powerGrip=Math.max(powerGrip,a.root.getObjectByName('handL').getWorldPosition(V()).distanceTo(a.foregrip.getWorldPosition(V())));powerGripAngle=Math.max(powerGripAngle,powerGripReference.angleTo(supportingPalm(a)));}
 }
 assert(powerMin>-.003&&powerGap<.003,'Power feet penetrate or fail recovery '+id);
 assert(powerSupportDrift<.003,'Stationary power slides its supports '+id+' '+powerSupportDrift);
 assert(powerExcursion>.25,'Power lacks a distinct upper-body gesture '+id);
 assert(difference(powerStart,powerPrevious)<1e-4,'Power does not recover its guard '+id);
 if(isRifleHero(id)){assert(powerGrip<.004,'Power loses rifle foregrip '+id+' '+powerGrip);assert(powerGripAngle<.015,'Power twists palm away from rifle foregrip '+id+' '+powerGripAngle);}
 const nearestDodge=Math.min(...Object.values(signatures).map(s=>difference(s,powerSignature)));
 assert(nearestDodge>.5,'Power reuses an evasive pose '+id);
 const powerResult={clip:powerName,duration:powerDuration,minimumSole:powerMin,endpointGap:powerGap,maxForegripError:powerGrip,maxForegripAngleError:powerGripAngle,maxPlantedSupportDrift:powerSupportDrift,bodyExcursion:powerExcursion,nearestDodgePoseDistance:nearestDodge};
 reset();p.powerVisualT=powerDuration;p.powerVisualSerial=1;updateRigAvatar(1/120);
 assert.strictEqual(a.state,powerName,'Adventure ignores the new power gesture '+id);
 assert.strictEqual(a.lowerState,powerName,'Stationary power must use authored feet '+id);
 assert(a.legs.every(leg=>!leg.motionWeight&&!leg.motionContact),'Power retains old planted contact anchors');
 p.x+=.025;p.vx=3;p.motionSpeed=3;t+=1/120;player.root.position.x=p.x;updateRigAvatar(1/120);
 assert.strictEqual(a.state,powerName,'Moving power must retain its authored arms');
 assert(LOCOMOTION_CLIPS.includes(a.lowerState),'Moving power overrides the actual leg gait '+id);
 const scenarios=[];
 for(const hz of [30,60,120])for(const [direction,name]of Object.entries(authored.clips)){
  reset();const [dx,dz]=direction==='forward'?[0,-1]:direction==='back'?[0,1]:direction==='left'?[-1,0]:[1,0];p.dx=dx;p.dz=dz;
  const cfg=beginDodgeMotion(p,id,a);assert.strictEqual(cfg.duration,duration);assert.strictEqual(cfg.distance,distance);
  assert.strictEqual(lameDodgeClip(a,p,0),name);p.dashElapsed=.01;assert.strictEqual(lameDodgeClip(a,p,Math.PI),name,'Aim switches clip mid dodge');p.dashElapsed=0;
  // Simulate a running support that the dodge interrupts. Those old anchors
  // must be released before they can deform the sampled dodge legs.
  for(const leg of a.legs){leg.motionWeight=1;leg.motionContact=true;leg.anchor.set(9,0,9);}a.weaponWeight=1;
  let correction=0;
  for(let frame=0;frame<Math.ceil(duration*hz)+2;frame++){
   advanceHeroMotion(1/hz);player.root.position.set(p.x,0,p.z);t+=1/hz;
   if(p.dashT>1e-7){updateRigAvatar(1/hz);assert.strictEqual(a.state,name);assert.strictEqual(a.lowerState,name);correction=Math.max(correction,...a.legs.map(l=>l.motionCorrection||0));}
   p.dashT=Math.max(0,p.dashT-1/hz);
  }
  assert(Math.abs(Math.hypot(p.x,p.z)-distance)<1e-9,'Frame rate changed displacement');assert.strictEqual(correction,0,'Previous planted anchor overrides dodge');
  p.dashT=0;p.motionSpeed=0;for(let i=0;i<120;i++)updateRigAvatar(1/120);assert(!a.lameDodge,'Dodge selection survives exit');
  for(let repeat=0;repeat<3;repeat++){p.dx=dx;p.dz=dz;beginDodgeMotion(p,id,a);assert.strictEqual(lameDodgeClip(a,p,0),name);p.dashT=0;for(let i=0;i<80;i++)updateRigAvatar(1/120);}
  assert(Math.abs(a.root.position.y-a.motionCalibration.rootOffset*motionModelScale(a))<1e-7,'Visual root drift after cancellation');
  scenarios.push({hz,direction,distance:Math.hypot(p.x,p.z),previousSupportCorrection:correction});
 }
 // The longer escape still passes through the production sweep and ground
 // controller: it must stop at a closed gate/ledge and cross an open gate.
 vm.runInThisContext(controllerSource,{filename:'game.js:collision-controller'});
 const collisionScenarios=[];
 for(const hz of [30,60,120])for(const kind of ['closed-gate','open-gate','ledge']){
  reset();p.dx=0;p.dz=-1;obstacles=kind==='ledge'?[]:[{x:0,z:-1.7,w:8,d:.25,gate:'fixture',craftedGate:{passable:kind==='open-gate'}}];
  world.onGround=kind==='ledge'?(x,z,r)=>z>=-1.8+r:()=>true;beginDodgeMotion(p,id,a);
  for(let frame=0;frame<Math.ceil(duration*hz)+2;frame++){advanceHeroMotion(1/hz);p.dashT=Math.max(0,p.dashT-1/hz);}
  const actual=Math.hypot(p.x,p.z);
  assert(!blocked(p.x,p.z,.48),'Dodge ends outside walkable collision domain');
  if(kind==='open-gate')assert(Math.abs(actual-distance)<1e-9,'Open gate blocks dodge');
  else assert(actual>0&&actual<1.33,'Dodge breaches sealed gate or void '+id+' '+kind+' '+actual);
  collisionScenarios.push({hz,kind,actual});
 }
 global.moveEntity=freeMove;obstacles=[];world.onGround=()=>true;
 report.push({hero:id,family:authored.heroes[id].family,duration,distance,clips,power:powerResult,scenarios,collisionScenarios});
 player.root.remove(a.visualRoot);a.mixer.stopAllAction();
}
console.log('MOTION_V110 '+JSON.stringify(report));
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
'''
result = subprocess.run(['node', '-'], input=NODE, text=True, capture_output=True, cwd=ROOT)
if result.returncode:
    print(result.stdout)
    print(result.stderr)
    raise SystemExit(result.returncode)
runtime = json.loads(next(line.removeprefix('MOTION_V110 ') for line in result.stdout.splitlines() if line.startswith('MOTION_V110 ')))
report = {'reference': 'historique/livraisons-zip/royaumes-eclipse-1.9.1-rc1-projet.zip',
          'artPreservation': art, 'runtime': runtime, 'gpuReview': 'Not run by this CPU test'}
args.report.write_text(json.dumps(report, indent=2) + '\n')
print(f'PASS: 44 longer dodges + 11 distinct powers, preserved 1.9.1 art/binary/old tracks, 132 physical-rate scenarios, grounded supports, rifle grip; {args.report}')
