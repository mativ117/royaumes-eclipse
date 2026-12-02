#!/usr/bin/env python3
"""CPU integration of actual spawn/dress/pose/damage/fall/cleanup functions.

Uses the real glTF rigs and the image-free Node parsing fixture from the family
runtime test. This covers native integration and resources, not GPU rendering.
"""
from pathlib import Path
import ast
import hashlib
import json
import subprocess

ROOT = Path(__file__).resolve().parents[1]
tree = ast.parse((ROOT / 'tests/enemy_families_runtime_v110.py').read_text())
fixture = next(ast.literal_eval(node.value) for node in tree.body
               if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == 'program' for t in node.targets))
prefix = fixture.split('(async()=>{', 1)[0]
program = prefix + r'''
function span(file,start,end){const source=fs.readFileSync('src/'+file,'utf8'),from=source.indexOf(start),to=source.indexOf(end,from);assert(from>=0&&to>from,file+' extraction');vm.runInThisContext(source.slice(from,to),{filename:file});}
global.scene=scene;global.enemies=[];global.kills=0;global.hero='rempart';global.HEROES={rempart:{}};
for(const name of ['joint','cyan','enemyArmor','runeGold','gold','cloth'])global[name]=new THREE.MeshStandardMaterial();
global.boxGeo=new THREE.BoxGeometry();global.sphereGeo=new THREE.SphereGeometry(1,8,6);global.cylGeo=new THREE.CylinderGeometry(1,1,1,8);global.coneGeo=new THREE.ConeGeometry(.72,1.8,8);global.enemyRobeGeo=new THREE.CylinderGeometry(.34,.75,1.8,8);
global.campaign={bossAwake:true,defeated:new Set()};global.trialActive=()=>true;global.perceiveEnemy=()=>true;global.t=0;
global.combatFeedbackBlockV17=()=>{};global.combatFeedbackContactV17=()=>{};global.playCombatContactSoundV18=()=>{};global.announce=()=>{};
global.p={x:0,z:-1,hp:150,max:150,incarnateT:0};
for(const file of ['staging.js','visual-world.js','presentation.js','creature-reference.js','enemy-direction-v16.js','boss-production-v19.js'])vm.runInThisContext(fs.readFileSync('src/'+file,'utf8'),{filename:file});
span('game.js','function mesh(','const world=');span('game.js','function spawn(','function enemyShot(');span('game.js','function cleanupObject(','function clearFX(');span('game.js','function damage(','function fire(');span('game.js','function updateEnemy(','// Pact effects');span('combat-motion.js','function poseEnemy(','const classProjectileMaterials=');
vm.runInThisContext('presentation={clock:0,fallen:[]};');
function isUnder(object,root){for(let node=object;node;node=node.parent)if(node===root)return true;return false;}
function assertNoLegacy(e){const c=e.authoredFamily;assert(c,'family built from real spawn');let count=0;e.root.traverse(o=>{if(o.isMesh&&!isUnder(o,c.root)&&o!==e.sight&&!o.userData.enemyTelegraph&&!o.userData.bossTelegraph){count++;assert.equal(o.visible,false,'legacy '+o.name+' anatomy reappeared');}});assert(count>=7,'actual dressed legacy was present and hidden');assert(!e.rig.mantle.visible&&!e.rig.eyes.visible,'old hood and eyes hidden');return count;}
(async()=>{
 await initEnemyFamiliesV110({data:Object.fromEntries(['oracle','sentinel','porter'].map(role=>[role,loadBytes(role)]))});
 const templateGeometries=new Set();for(const template of Object.values(enemyFamiliesV110.templates))template.root.traverse(o=>{if(o.isMesh)templateGeometries.add(o.geometry);});let templateDisposals=0;for(const geo of templateGeometries)geo.addEventListener('dispose',()=>templateDisposals++);
 const reports=[];
 for(let round=0;round<3;round++)for(const role of ['oracle','sentinel','porter']){
  const e=spawn(8+round,3,role),c=e.authoredFamily;const hidden=assertNoLegacy(e);assert.equal(c.root.parent,e.root);assert.equal(e.root.position.x,e.x);assert.equal(e.root.position.z,e.z);assert.equal(e.healthBar.visible,false);assert.equal(e.healthBar.position.y,c.metadata.health_height);
  assert(!e.authoredEnemy&&!e.authoredBoss&&!e.creatureReference,'mutually exclusive family controller');const original=c.materials.slice(),originalDisposals=new Map(original.map(m=>[m,0]));for(const material of original)material.addEventListener('dispose',()=>originalDisposals.set(material,originalDisposals.get(material)+1));
  for(const mode of ['idle','windup','recover']){e.mode=mode;e.timer=mode==='windup'?.5:1;e.flash=.1;e.rig.mantle.visible=e.rig.eyes.visible=true;const oldClock=c.clock;poseEnemy(e,.031);assert(Math.abs(c.clock-oldClock-.031)<1e-10,'actual pose hook forwards dt');assertNoLegacy(e);}
  // Nonzero spawn, proper native movement and external power push must keep the
  // collider coordinates and outer render transform together.
  e.mode='idle';e.timer=10;e.alert=10;e.x=20;e.z=0;e.root.position.set(e.x,0,e.z);const oldX=e.x;updateEnemy(e,1/60);poseEnemy(e,1/60);
  if(role==='oracle')assert.notEqual(e.x,oldX,'actual Oracle native steering executed');assert(Math.hypot(e.root.position.x-e.x,e.root.position.z-e.z)<1e-7,role+' native movement collider/render mismatch');
  e.x+=.7;e.z+=.4;updateEnemy(e,1/60);poseEnemy(e,1/60);assert(Math.hypot(e.root.position.x-e.x,e.root.position.z-e.z)<1e-7,role+' external push collider/render mismatch');assertNoLegacy(e);
  e.mode='recover';e.timer=2;const hp=e.hp;damage(e,10,null);assert.equal(e.hp,hp-10,'real damage unchanged');assert.equal(c.hitClock,0,'hit called after real HP decrease');assertNoLegacy(e);
  const duration=c.clips.death.duration;damage(e,e.max*20,null);assert(e.dead&&e.hp<=0);const falls=vm.runInThisContext('presentation.fallen');assert.equal(falls.length,1);assert.equal(falls[0].life,duration);assert.equal(falls[0].max,duration);assert(!e.healthBar.visible);assertNoLegacy(e);assert([...originalDisposals.values()].every(n=>n===1),'old owned family materials disposed once when cloned for fade');
  const fade=c.materials.slice(),fadeDisposals=new Map(fade.map(m=>[m,0]));assert(fade.every(m=>!original.includes(m)&&m.transparent),'fall remaps per-instance materials');for(const material of fade)material.addEventListener('dispose',()=>fadeDisposals.set(material,fadeDisposals.get(material)+1));
  let ticks=0;while(vm.runInThisContext('presentation.fallen.length')){updatePresentation(.05);ticks++;if(e.authoredFamily){assert.equal(c.state,'death');assertNoLegacy(e);assert.equal(e.root.rotation.x,0,'no generic fall tilt over authored death');}assert(ticks<40);}
  assert(!e.authoredFamily&&e.root.parent===null,'fall cleanup owns disposal');assert([...fadeDisposals.values()].every(n=>n===1),'fade family materials disposed exactly once');cleanupObject(e.root);assert([...fadeDisposals.values()].every(n=>n===1),'repeat cleanup is idempotent for family');assert.equal(enemyFamiliesV110.live.size,0);reports.push({role,round,hiddenLegacyMeshes:hidden,deathDuration:duration,ticks});
 }
 const wardenPoseDts=[],originalWardenPose=updateCreatureReference;try{global.updateCreatureReference=(e,dt)=>{assert.equal(e.type,'warden');wardenPoseDts.push(dt);return true;};for(const hz of [30,60,120])poseEnemy({type:'warden'},1/hz);assert.deepEqual(wardenPoseDts,[1/30,1/60,1/120],'native warden pose receives actual frame dt');}finally{global.updateCreatureReference=originalWardenPose;}
 assert.equal(templateDisposals,0,'shared source geometry survives repeated spawn/death');assert.equal(enemyFamiliesV110.built,9);assert.equal(enemyFamiliesV110.disposed,9);
 const game=fs.readFileSync('src/game.js','utf8');assert(game.includes('updateEnemy(e,dt);poseEnemy(e,dt);'),'native update passes its actual dt');assert(fs.readFileSync('src/authored-avatar.js','utf8').includes('initEnemyFamiliesV110()'),'startup waits for families');
 console.log(JSON.stringify({reports,wardenPoseDts,templateDisposals,built:enemyFamiliesV110.built,disposed:enemyFamiliesV110.disposed,scope:'actual native spawn/dress/refine/pose/update/damage/fall/cleanup; Node CPU, not rendering or art review'}));
})().catch(error=>{console.error(error.stack);process.exit(1);});
'''
result = subprocess.run(['node', '-e', program], cwd=ROOT, text=True, capture_output=True)
if result.returncode:
    raise SystemExit(result.stderr or result.stdout)
report = json.loads(result.stdout.strip().splitlines()[-1])
report['commit'] = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
report['sha256'] = {name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest() for name in ['src/game.js', 'src/campaign.js', 'src/expedition.js', 'src/combat-motion.js', 'src/presentation.js', 'src/enemy-families-v110.js', 'src/staging.js', 'src/visual-world.js'] + [f'assets/creatures/{role}-v110.glb' for role in ['oracle', 'sentinel', 'porter']]}
output = Path('/tmp/enemy-families-v110-hooks.json')
output.write_text(json.dumps(report, indent=2) + '\n')
print(f'PASS: 9 actual spawns, movement/pose/hit/fall hooks, hidden legacy anatomy and safe repeated cleanup. Report: {output}')
