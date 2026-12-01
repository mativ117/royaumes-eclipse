"""Three real skinned boss assets and visual/native timing contract, CPU only.

Actual GLB PNG bytes, independent bones, skinned bounds, actual native boss AI
and material fade ownership. No WebGL, device-performance or art certification.
"""
from pathlib import Path
from io import BytesIO
import hashlib,json,struct,subprocess
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
FILES={'bell':'boss-veilleur-v19','root':'boss-souverain-v19','abyss':'boss-mange-aube-v19'}
assets=[]
for role,name in FILES.items():
 raw=(ROOT/'assets/creatures'/f'{name}.glb').read_bytes();n=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+n]);binary=raw[28+n:];proof=json.loads((ROOT/'assets/creatures'/f'{name}-PROVENANCE.json').read_text())
 assert hashlib.sha256(raw).hexdigest()==proof['sha256']
 assert proof['original_art'] and proof['license']=='CC0-1.0' and proof['external_assets']==[]
 assert 0<len(raw)<1_100_000 and (ROOT/proof['source']).is_file()
 assert {a['name'] for a in doc['animations']}=={'idle','windup','attack','recover','hit','death'}
 assert len(doc['skins'])==1 and len(doc['skins'][0]['joints'])>=22
 assert any('JOINTS_0' in p['attributes'] and 'WEIGHTS_0' in p['attributes'] for m in doc['meshes'] for p in m['primitives'])
 texture_proof={}
 for kind in ['color','normal','orm']:
  im=next(i for i in doc['images'] if i['name'].endswith('-'+kind));v=doc['bufferViews'][im['bufferView']];png=binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];image=Image.open(BytesIO(png))
  assert image.size==(512,512) and hashlib.sha256(png).hexdigest()==proof['atlas'][kind]['sha256'],f'Exporter must preserve authored {kind} byte encoding'
  assert list(image.getpixel((0,0)))==proof['atlas'][kind]['sample_0_0']
  assert list(image.getpixel((0,511)))==proof['atlas'][kind]['sample_uv_origin'], 'UV bottom swatch is verified in actual embedded PNG bytes'
  texture_proof[kind]={'sample':list(image.getpixel((0,0))),'sha256':hashlib.sha256(png).hexdigest()}
 assert proof['atlas']['color']['sample_uv_origin']==[63,62,60], 'These are sRGB bytes; linearized bytes would be about12,12,11'
 assert proof['atlas']['normal']['sample_uv_origin']==[128,128,255] and proof['atlas']['orm']['sample_uv_origin']==[255,153,210]
 assets.append({'role':role,'bytes':len(raw),'joints':len(doc['skins'][0]['joints']),'textures':texture_proof})
NODE=r'''
const fs=require('fs'),vm=require('vm'),assert=require('assert');
global.THREE=require('./vendor/three.min.js');global.window=global;global.self=global;
vm.runInThisContext(fs.readFileSync('vendor/three-addons.js','utf8'));
vm.runInThisContext(fs.readFileSync('src/boss-production-v19.js','utf8'));
const game=fs.readFileSync('src/game.js','utf8'),journeySource=fs.readFileSync('src/journey.js','utf8');
vm.runInThisContext(game.slice(game.indexOf('function updateBoss('),game.indexOf('// The sentinel locks')));
vm.runInThisContext(journeySource.slice(journeySource.indexOf('function updateJourneyBoss('),journeySource.indexOf('function updateJourney(dt)')));
global.scene=new THREE.Scene();global.journey={level:1};global.p={x:0,z:-8};global.secretFound=false;global.localProfile={secret:[false,false]};
global.announce=()=>{};global.effect=()=>{};global.tone=()=>{};global.enemyShot=()=>{};global.enemyTarget=()=>p;global.clamp=(v,a,b)=>Math.max(a,Math.min(b,v));global.red=new THREE.MeshStandardMaterial();global.bronze=new THREE.MeshStandardMaterial();global.enemyArmor=new THREE.MeshStandardMaterial();
let nativeClock=0,hazards=[];global.addHazard=(x,z,r,delay,n)=>hazards.push({x,z,r,damage:n,at:nativeClock+delay});
function bufferForNode(role){
 const file={bell:'boss-veilleur-v19',root:'boss-souverain-v19',abyss:'boss-mange-aube-v19'}[role],raw=fs.readFileSync('assets/creatures/'+file+'.glb'),size=raw.readUInt32LE(12),doc=JSON.parse(raw.subarray(20,20+size)),binary=raw.subarray(20+size);
 // CPU GLTFLoader has no HTML image decoder. Keep real material names/factors;
 // exact embedded color/data bytes are separately decoded above with Pillow.
 for(const m of doc.materials){for(const k of['normalTexture','occlusionTexture','emissiveTexture'])delete m[k];for(const k of['baseColorTexture','metallicRoughnessTexture'])delete m.pbrMetallicRoughness[k];}
 delete doc.images;delete doc.textures;let data=Buffer.from(JSON.stringify(doc));data=Buffer.concat([data,Buffer.alloc((4-data.length%4)%4,32)]);const h=Buffer.from(raw.subarray(0,20));h.writeUInt32LE(20+data.length+binary.length,8);h.writeUInt32LE(data.length,12);const packed=Buffer.concat([h,data,binary]);return packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.length);
}
function make(chapter=1){
 journey.level=chapter;const root=new THREE.Group(),robe=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial()),telegraph=new THREE.Mesh(new THREE.RingGeometry(),new THREE.MeshBasicMaterial()),bar=new THREE.Sprite(new THREE.SpriteMaterial());telegraph.userData.bossTelegraph=true;root.add(robe,bar,telegraph);root.scale.setScalar([0,2.2,2.4,2.8][chapter]);scene.add(root);
 return{type:'boss',bossChapter:chapter,root,robe,healthBar:bar,sight:telegraph,x:0,z:0,hp:700,max:700,mode:'idle',timer:0,pattern:0,phase:1,flash:0,rig:{arms:[new THREE.Group(),new THREE.Group()]}};
}
function skinBox(c){scene.updateMatrixWorld(true);const box=new THREE.Box3();c.root.traverse(o=>{if(o.isSkinnedMesh){o.skeleton.update();for(let i=0;i<o.geometry.attributes.position.count;i++){const v=o.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(o.matrixWorld);assert(v.toArray().every(Number.isFinite),'Finite real skinned vertices');box.expandByPoint(v);}}});return box;}
(async()=>{
 const bytes=Object.fromEntries(['bell','root','abyss'].map(role=>[role,bufferForNode(role)]));
 let forbidden=0;global.restoreAuthoredAtlasEncoding=()=>{forbidden++;throw Error('Old color repair must never touch new sRGB boss atlases');};
 await initBossProductionV19({data:bytes});assert(forbidden===0);
 const models=[],timing=[];
 for(const [chapter,role]of[[1,'bell'],[2,'root'],[3,'abyss']]){
  const e=make(chapter);assert(buildBossProductionV19(e));const c=e.authoredBoss;assert(c.role===role&&!e.robe.visible&&e.sight.visible&&e.healthBar.visible,'Replace anatomy while preserving native indicators');
  const other=make(chapter);assert(buildBossProductionV19(other));const bones=[];c.root.traverse(o=>{if(o.isBone)bones.push(o);});other.authoredBoss.root.traverse(o=>{if(o.isBone)assert(!bones.includes(o),'Independent cloned skeletons');});assert(!c.materials.some(m=>other.authoredBoss.materials.includes(m)),'Per-instance material ownership');
  const rest=skinBox(c),height=rest.max.y-rest.min.y;assert(rest.min.y>=-.001&&rest.min.y<.12,'Actual rest skin meets the floor');assert(height>3.5&&height<6.3,'Bounded encounter height');assert(Math.max(Math.abs(rest.min.x),Math.abs(rest.max.x))<2.1,'Rest silhouette remains near existing attack core');
  const boxes={};for(const name of['idle','windup','attack','recover','hit','death']){
   const action=c.actions[name];if(c.action)c.action.stop();c.action=action;action.reset().play();action.paused=true;action.time=c.clips[name].duration*.75;c.mixer.update(0);const box=skinBox(c);boxes[name]=[box.min.toArray(),box.max.toArray()];assert(box.max.y<8&&box.min.y>-.9,'No runaway authored pose');
  }
  // Each source includes a perceptible authored silhouette change, not empty clips.
  const delta=Math.max(...boxes.windup.flat().map((v,i)=>Math.abs(v-boxes.idle.flat()[i])));assert(delta>.08,'Materially changing windup silhouette');
  const health=e.hp,position=e.root.position.clone(),scale=e.root.scale.clone();e.root.rotation.set(.01,.6,.03);const rotation=e.root.quaternion.clone();e.mode='windup';e.timer=1.35;e.windupTotal=1.35;poseBossProductionV19(e,.02);assert(e.hp===health&&e.root.position.equals(position)&&e.root.scale.equals(scale)&&e.root.quaternion.equals(rotation),'Visual sampling changes no gameplay/root state');
  // Owning presentation fade replaces materials before death. Preserve references,
  // transparent, depthWrite and opacity through the entire real source death clip.
  e.hp=0;bossProductionV19Hit(e,999);e.dead=true;const copies=new Map(c.materials.map(m=>{const a=m.clone();a.transparent=true;a.opacity=.37;a.depthWrite=false;return[m,a];}));c.root.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(m=>copies.get(m)||m):copies.get(o.material)||o.material;});assert(refreshBossProductionV19FallMaterials(e,copies));const dispose=new Map(c.materials.map(m=>[m,0]));for(const m of c.materials)m.addEventListener('dispose',()=>dispose.set(m,dispose.get(m)+1));
  assert(poseBossProductionV19Fallen(e.root,.1)&&c.state==='death'&&c.deathClock===.1);assert(c.materials.every(m=>m.transparent&&m.opacity===.37&&!m.depthWrite),'Death must preserve owning fade');
  assert(disposeBossProductionV19Root(e.root)&&!disposeBossProductionV19Root(e.root),'One cleanup only');assert([...dispose.values()].every(n=>n===1),'Every cloned material released exactly once');assert(!c.root.parent);disposeBossProductionV19Root(other.root);models.push({role,bones:bones.length,rest:[rest.min.toArray(),rest.max.toArray()],windupSilhouetteDelta:delta});
  for(const hz of[30,60,120])for(const kind of[0,1,2]){
   const a=make(chapter);a.pattern=kind;assert(buildBossProductionV19(a));journey.level=chapter;nativeClock=0;hazards=[];let contact=null,lastSerial=0;
   for(let i=0;i<hz*2.4;i++){
    const dt=1/hz;nativeClock+=dt;updateBoss(a,dt);const hp=a.hp,mode=a.mode,timer=a.timer,x=a.x,z=a.z;poseBossProductionV19(a,dt);assert(a.hp===hp&&a.mode===mode&&a.timer===timer&&a.x===x&&a.z===z,'Native rules unchanged by visual runtime');
    if(a.authoredBoss.contactSerial!==lastSerial){lastSerial=a.authoredBoss.contactSerial;if(contact===null)contact=nativeClock;}
   }
   assert(hazards.length&&contact!==null,'Actual native AI creates tells and visual contact');const native=Math.min(...hazards.map(h=>h.at));assert(Math.abs(contact-native)<1/hz+.002,'Source contact matches earliest real hazard '+JSON.stringify({chapter,hz,kind,contact,native}));assert(a.authoredBoss.attackSerial===1&&a.authoredBoss.contactSerial===1);timing.push({chapter,hz,kind,visual:contact,native,error:contact-native});disposeBossProductionV19Root(a.root);
  }
 }
 // A real external power interruption during load cannot resurrect a strike.
 const interrupted=make(1);buildBossProductionV19(interrupted);interrupted.mode='windup';interrupted.windupTotal=1.4;interrupted.timer=.3;poseBossProductionV19(interrupted,0);interrupted.mode='recover';interrupted.timer=2.8;poseBossProductionV19(interrupted,1/60);assert(interrupted.authoredBoss.state==='recover'&&interrupted.authoredBoss.contactSerial===0);disposeBossProductionV19Root(interrupted.root);
 assert(vm.runInThisContext('bossProductionV19.live.size')===0);console.log('BOSS_V19_REPORT '+JSON.stringify({models,timing,maxTimingError:Math.max(...timing.map(t=>Math.abs(t.error)))}));
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
'''
r=subprocess.run(['node','-'],cwd=ROOT,input=NODE,text=True,capture_output=True)
assert r.returncode==0,r.stdout+r.stderr
report=json.loads(next(s.removeprefix('BOSS_V19_REPORT ') for s in r.stdout.splitlines() if s.startswith('BOSS_V19_REPORT ')))
report['assets']=assets
Path('/tmp/royaumes-boss-v19/cpu-report.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS CPU: three original GLBs; exact conformant sRGB/Non-Color atlas bytes; six real clips each; independent rigs/materials; real skinned bounds; 27 actual native-AI/contact cases at30/60/120Hz; no gameplay mutations; owning death fade and single cleanup. No GPU, human art or phone-performance validation.')
