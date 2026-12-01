"""Real Three.js CPU invariants for the composed scenery; no GPU or fake FPS."""
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PROGRAM = r'''
const fs=require('fs'),vm=require('vm'),assert=require('assert');
global.THREE=require('./vendor/three.min.js');
global.boxGeo=new THREE.BoxGeometry(1,1,1);
global.scene=new THREE.Scene();global.presentation={};global.baseWorld=null;global.battle=null;
global.journey={level:1,root:null};global.campaign={trialModels:[]};
// Real textures and dependents, without a canvas or renderer. The production
// helper assigns photographic maps; this test only needs ownership semantics.
const dependents=new Set();global.applyPbrSurface=(m,k,x,y,owned)=>{
 for(const field of['map','normalMap','roughnessMap']){const t=new THREE.Texture();m[field]=t;owned.push(t);dependents.add(t);t.addEventListener('dispose',()=>dependents.delete(t));}
};
for(const name of['src/environment-finish.js','src/staging.js','src/environment-direction-v16.js','src/chapter-composition-v19.js'])vm.runInThisContext(fs.readFileSync(name,'utf8'));
const baseRegions=[[-17,17,0,29],[-27,-8,-10,0],[-24,-16,-26,-10],[-27,-8,-35,-26],[8,27,-35,0],[-27,27,-42,-35],[-14,14,-74,-42],[-62,-14,-74,-42],[14,62,-74,-42],[-23,23,-111,-74]].map(([x0,x1,z0,z1])=>({x0,x1,z0,z1}));
const regions2=[[-16,16,4,29],[-29,-10,-35,4],[10,29,-35,4],[-29,29,-43,-32],[-18,18,-80,-43],[-24,24,-112,-80]].map(([x0,x1,z0,z1])=>({x0,x1,z0,z1}));
const regions3=[[-12,12,8,29],[-5,5,-18,8],[-18,18,-55,-18],[-32,-18,-70,-42],[18,32,-70,-42],[-10,10,-84,-55],[-23,23,-112,-84],[30,45,-63,-57],[35,47,-68,-51]].map(([x0,x1,z0,z1])=>({x0,x1,z0,z1}));
global.world={root:new THREE.Group(),regions:baseRegions,obstacles:[],floors:[]};scene.add(world.root);
for(const x of[12,23])for(const z of[-9,-21,-31]){const mesh=new THREE.Mesh(boxGeo,new THREE.MeshStandardMaterial());mesh.position.set(x,2,z);mesh.scale.set(2.5,4,3.5);world.root.add(mesh);world.obstacles.push({x,z,w:2.5,d:3.5,radius:1.25,mesh});}
const originalGeometries=world.obstacles.map(o=>o.mesh.geometry),originalMaterials=world.obstacles.map(o=>o.mesh.material);
const obstacleSnapshot=()=>world.obstacles.map(o=>({x:o.x,z:o.z,w:o.w,d:o.d,radius:o.radius,scale:o.mesh.scale.toArray(),position:o.mesh.position.toArray()}));
const before=JSON.stringify({regions:world.regions,obstacles:obstacleSnapshot()});
initChapterCompositionV19();const state=()=>vm.runInThisContext('chapterCompositionV19');
assert(state().base.stats.piers===6);
for(const obstacle of world.obstacles){const g=obstacle.mesh.geometry;g.computeBoundingBox();const b=g.boundingBox;assert(b.min.x>=-.5&&b.max.x<=.5&&b.min.z>=-.5&&b.max.z<=.5);assert(g.attributes.uv&&obstacle.mesh.material.map&&obstacle.mesh.material.normalMap&&obstacle.mesh.material.roughnessMap);}
assert(JSON.stringify({regions:world.regions,obstacles:obstacleSnapshot()})===before,'Composition cannot mutate physics, ground or obstacle transforms');

// Every authored scenery vertex stays outside every walkable footprint. This
// includes the future secret island, not merely today's visible rectangles.
function checkScenery(owner,regions){
 owner.root.updateMatrixWorld(true);let checked=0,draws=0;const p=new THREE.Vector3(),m=new THREE.Matrix4();
 owner.root.traverse(o=>{if(!o.isMesh||!o.userData.chapterSceneryV19)return;draws++;assert(!o.castShadow,'No raised scenery may cast ceiling shadows across gameplay');assert(o.geometry.attributes.uv,'New surfaces must carry UVs');
  for(let instance=0;instance<(o.isInstancedMesh?o.count:1);instance++){
   if(o.isInstancedMesh){o.getMatrixAt(instance,m);m.premultiply(o.matrixWorld);}else m.copy(o.matrixWorld);
   const positions=o.geometry.attributes.position;
   for(let i=0;i<positions.count;i++){p.fromBufferAttribute(positions,i).applyMatrix4(m);assert([p.x,p.y,p.z].every(Number.isFinite));
    const onGround=regions.some(r=>p.x>r.x0+.001&&p.x<r.x1-.001&&p.z>r.z0+.001&&p.z<r.z1-.001);
    assert(!onGround,owner.level+' scenic vertex overlaps native ground: '+p.toArray());checked++;
   }
  }
 });assert(draws<=6,'Bounded composed scenery batches');assert(checked>1000);return{draws,checked};
}
const bootCampaign=campaign;campaign=null;updateChapterCompositionV19();assert(state().lamps===null,'Menu must update before a campaign exists');campaign=bootCampaign;
const coverage=[checkScenery(state().base,baseRegions)];
for(const level of[2,3]){
 world.regions=level===2?regions2:regions3;journey={level,root:new THREE.Group()};scene.add(journey.root);updateChapterCompositionV19();
 coverage.push(checkScenery(state().journey,world.regions));
}

const oldLampGeometries=[];
for(let i=0;i<3;i++){
 const root=new THREE.Group(),pedestal=new THREE.Mesh(new THREE.CylinderGeometry(.85,.85,1),new THREE.MeshStandardMaterial()),crystal=new THREE.Mesh(new THREE.SphereGeometry(.4),new THREE.MeshStandardMaterial({color:['#ffc783','#91dce5','#c5a6ff'][i]}));root.add(pedestal,crystal);scene.add(root);crystal.position.y=1.8;
 oldLampGeometries.push([pedestal.geometry,crystal.geometry]);campaign.trialModels.push({root,crystal,kind:'lamp',x:19,z:-9-i*10});
}
journey={level:1,root:null};updateChapterCompositionV19();assert(state().lamps.stats.lamps===3);
for(const model of campaign.trialModels){assert(model.root.children.length===5,'Two bands and one cage added, no HUD or interaction clones');assert(model.crystal.geometry.type==='LatheGeometry'&&model.crystal.position.y===1.8&&model.crystal.scale.x===1);}
const owner=state().lamps,disposed=new Set();for(const resource of[...owner.materials,...owner.geometries,...owner.textures])resource.addEventListener('dispose',()=>disposed.add(resource));
campaign.trialModels=[];updateChapterCompositionV19();assert(disposed.size===owner.materials.size+owner.geometries.size+owner.textures.length);
assert(owner.attachments.every(o=>!o.parent),'Room props detach before their resource cleanup');
assert(dependents.size>0);
disposeChapterCompositionV19();disposeChapterCompositionV19();assert(dependents.size===0,'No dangling texture dependents after chapter/room exits');
for(let i=0;i<world.obstacles.length;i++){assert(world.obstacles[i].mesh.geometry===originalGeometries[i]);assert(world.obstacles[i].mesh.material===originalMaterials[i]);}
console.log('PASS chapter composition1.9: '+JSON.stringify(coverage)+'; six collision footprints unchanged, all new scenery vertices outside walkable ground, future secret island reserved, textured UVs, no overhead shadows, room/chapter disposal and restoration. CPU only.');
'''

result = subprocess.run(['node', '-'], cwd=ROOT, input=PROGRAM, text=True, capture_output=True)
assert result.returncode == 0, result.stdout + result.stderr
print(result.stdout.strip())
