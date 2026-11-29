"""CPU regression for directional legs during attacks on eleven real GLBs.

Uses the production mixer/controller and sole support hull, without WebGL,
images, a browser, or network. Measures motion continuity, not artistic quality.
"""
from pathlib import Path
import argparse
import json
import subprocess

ROOT = Path(__file__).resolve().parents[1]
HEROES = ['rempart', 'voltigeur', 'lame', 'tisseuse', 'cendres', 'voleur',
          'bergere', 'colosse', 'accordeur', 'neant', 'eclipse']
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--hero', choices=HEROES, action='append')
parser.add_argument('--report', type=Path, default=Path('/tmp/motion-attack-direction.json'))
args = parser.parse_args()

NODE = r'''
const fs=require('fs'),vm=require('vm'),assert=require('assert');
global.window=global;global.self=global;global.THREE=require('./vendor/three.min.js');
vm.runInThisContext(fs.readFileSync('vendor/three-addons.js','utf8'));
global.hero=process.argv[2];global.player={root:new THREE.Group(),legacyParts:[]};
global.scene=new THREE.Scene();scene.add(player.root);global.aim=0;global.t=0;
global.campaign={trials:{forge:{carrying:false}}};global.enemies=[];
global.state='playing';global.refineHeroMaterials=()=>{};global.p={};
for(const file of ['roster.js','lame-motion.js','avatar-kinematics.js','authored-avatar.js'])
 vm.runInThisContext(fs.readFileSync('src/'+file,'utf8'),{filename:file});
vm.runInThisContext('updateBladeTrail=()=>{};');
const raw=fs.readFileSync('assets/characters/'+hero+'.glb'),length=raw.readUInt32LE(12);
const doc=JSON.parse(raw.subarray(20,20+length)),binary=raw.subarray(20+length);
for(const mesh of doc.meshes)for(const primitive of mesh.primitives)delete primitive.material;
delete doc.materials;delete doc.images;delete doc.textures;
let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const header=Buffer.from(raw.subarray(0,20));header.writeUInt32LE(20+json.length+binary.length,8);header.writeUInt32LE(json.length,12);
const packed=Buffer.concat([header,json,binary]);
new RoyaumesGLTFLoader().parse(packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.length),'',gltf=>{
 try{
  global.a=makeHeroAvatar(gltf.scene,gltf.animations,hero);
  vm.runInThisContext('avatarRuntime.current=a;avatarRuntime.heroes[hero]=a;avatarRuntime.status="ready";');
  assert(a.motionCalibration,'Production calibration required');
  function reset(){
   Object.assign(p,{x:0,z:0,vx:0,vz:0,motionSpeed:0,shield:0,stagger:0,leap:0,dashT:0,attack:null,powerVisualT:0});
   player.root.position.set(0,0,0);player.root.rotation.set(0,0,0);aim=0;t=0;resetAvatarPose();
  }
  function run(hz,dx,dz,attackEnabled){
   reset();const dt=1/hz,speed=Math.min(1.5,HERO_DEFS[hero].speed*motionSpeedScale(a,hero,{vx:dx,vz:dz},0));
   const melee=isMeleeHero(),definition=melee?a.motionCalibration.attacks.attack1:a.motionCalibration.shot;
   const start=hz,end=start+Math.ceil(definition.duration*hz),frames=end+Math.ceil(.35*hz);
   const expected=dz>0?'walk_back':dx>0?'strafe_right':'strafe_left',samples=[];
   let wrongDirectionalFrames=0,checkedFrames=0,modeChangesDuringShot=0,maxCorrection=0,soleMin=Infinity;
   let attack=null;
   for(let frame=0;frame<frames;frame++){
    if(frame===start&&attackEnabled)attack={melee,combo:1,elapsed:0,aim:0,...definition};
    p.attack=frame>=start&&frame<end?attack:null;if(p.attack)p.attack.elapsed=(frame-start)*dt;
    p.vx=dx*speed;p.vz=dz*speed;p.motionSpeed=speed;p.x+=p.vx*dt;p.z+=p.vz*dt;
    player.root.position.set(p.x,0,p.z);t+=dt;const oldMode=a.kinematicMode;updateRigAvatar(dt);
    const release=!melee||p.attack&&p.attack.elapsed>=definition.activeEnd+.10;
    if(p.attack&&release){checkedFrames++;if(a.lowerState!==expected)wrongDirectionalFrames++;
     assert.strictEqual(a.state,melee?'attack1':'shot','Locomotion replaced the upper attack');
    }
    if(p.attack&&!melee&&a.kinematicMode!==oldMode)modeChangesDuringShot++;
    if(p.attack&&melee&&!release)assert.strictEqual(a.lowerState,'attack1','Committed attack must retain authored legs');
    a.root.updateMatrixWorld(true);
    const feet=a.legs.map(leg=>{
     maxCorrection=Math.max(maxCorrection,leg.motionCorrection||0);
     for(const point of leg.soleSupports||[])soleMin=Math.min(soleMin,point.clone().applyMatrix4(leg.end.matrixWorld).y);
     const value=leg.end.getWorldPosition(new THREE.Vector3()).toArray();assert(value.every(Number.isFinite));return value;
    });
    samples.push({feet,lower:a.lowerState});
   }
   assert(maxCorrection<=.14001,'Existing source IK budget exceeded');
   return {samples,expected,checkedFrames,wrongDirectionalFrames,modeChangesDuringShot,maxCorrection,soleMin,start,end};
  }
  const results=[];
  for(const hz of [30,60,120])for(const [dx,dz]of [[-1,0],[1,0],[0,1]]){
   const control=run(hz,dx,dz,false),attacking=run(hz,dx,dz,true);let maxShotFootDifference=0;
   if(!isMeleeHero())for(let frame=attacking.start;frame<attacking.end;frame++)for(let side=0;side<2;side++){
    const first=control.samples[frame].feet[side],second=attacking.samples[frame].feet[side];
    maxShotFootDifference=Math.max(maxShotFootDifference,Math.hypot(...first.map((value,i)=>value-second[i])));
   }
   const {samples,...report}=attacking;
   results.push({hero,hz,dx,dz,...report,maxShotFootDifference:isMeleeHero()?null:maxShotFootDifference});
  }
  console.log('ATTACK_DIRECTION_REPORT '+JSON.stringify(results));
 }catch(error){console.error(error.stack);process.exitCode=1;}
},error=>{console.error(error);process.exitCode=1;});
'''

reports = []
failures = []
for hero in args.hero or HEROES:
    result = subprocess.run(['node', '-', hero], cwd=ROOT, input=NODE, text=True, capture_output=True)
    lines = [line for line in result.stdout.splitlines() if line.startswith('ATTACK_DIRECTION_REPORT ')]
    if result.returncode or not lines:
        failures.append({'hero': hero, 'error': result.stderr[-2000:]})
        continue
    checks = json.loads(lines[-1].removeprefix('ATTACK_DIRECTION_REPORT '))
    reports.extend(checks)
    for check in checks:
        # Some melee kits deliberately commit until the end of attack1; the
        # Node checks their full-body legs on every committed frame instead.
        if (check['wrongDirectionalFrames'] or check['soleMin'] < -.004 or
                check['modeChangesDuringShot'] or
                check['maxShotFootDifference'] is not None and check['maxShotFootDifference'] > .005):
            failures.append(check)
    print(f'{hero}: {sum(c["wrongDirectionalFrames"] for c in checks)} wrong directional frames; '
          f'{sum(c["modeChangesDuringShot"] for c in checks)} shot support mode changes')
args.report.write_text(json.dumps({'reports': reports, 'failures': failures}, indent=2)+'\n')
print(f'CPU report: {args.report}')
if failures:
    print(f'FAIL: {len(failures)} directional attack checks; see report')
else:
    print(f'PASS: {len(args.hero or HEROES)} real hero rigs keep directional legs through shots/recovery at 30/60/120 Hz; '
          'shot foot paths match the same non-firing movement within 5 mm. No artistic or GPU claim.')
raise SystemExit(bool(failures))
