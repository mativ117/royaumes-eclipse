"""CPU invariants of render scheduling, not hardware FPS or visual acceptance."""
from pathlib import Path
import subprocess,json
ROOT=Path(__file__).resolve().parents[1]
JS=r'''
const fs=require('fs'),vm=require('vm'),assert=require('assert');global.THREE=require('./vendor/three.min.js');
let ratio=1.5,coarse=false,contextLost=false,sizeCalls=0,mirrorCalls=0;
global.devicePixelRatio=3;global.innerWidth=390;global.innerHeight=844;global.document={hidden:false};global.matchMedia=()=>({matches:coarse});
global.quality='standard';global.state='menu';global.p=null;global.enemies=[];global.avatarRuntime={status:'ready'};global.partyLoading=false;
global.renderer={getPixelRatio:()=>ratio,setPixelRatio:n=>{ratio=n;},setSize:()=>{sizeCalls++;},getContext:()=>({isContextLost:()=>contextLost}),info:{autoReset:true,render:{calls:0,triangles:0,points:0,lines:0},reset(){Object.assign(this.render,{calls:0,triangles:0,points:0,lines:0});}}};
global.scene=new THREE.Scene();global.camera=new THREE.PerspectiveCamera(49,390/844,.1,180);camera.position.set(0,8,15);camera.lookAt(0,1,-5);camera.updateMatrixWorld(true);
const reflection=new THREE.Mesh();const original=function(renderer){mirrorCalls++;renderer.info.render.calls+=20;renderer.info.render.triangles+=200;};reflection.onBeforeRender=original;global.sanctuary={reflection};
vm.runInThisContext(fs.readFileSync('src/render-budget-v110.js','utf8'));
const S=()=>vm.runInThisContext('renderBudgetV110');const tick=(dt=1/60)=>updateRenderBudgetV110(dt);
tick();assert.strictEqual(p,null);assert.strictEqual(S().warm,0,'Null-campaign menu/actor startup safe');
state='playing';p={x:0,z:0};setRenderBudgetReviewV110(true);
let work=0;
for(let f=0;f<120;f++){tick();beginRenderBudgetFrameV110();renderer.info.render.calls+=10;renderer.info.render.triangles+=100;reflection.onBeforeRender(renderer,scene,camera);renderer.info.render.calls+=3;endRenderBudgetFrameV110();const frame=renderBudgetSummaryV110().lastFrame;work+=frame.calls;assert([13,33].includes(frame.calls),'Full frame must include nested mirror and post');assert.strictEqual(renderer.info.autoReset,true);}
assert(mirrorCalls<=61&&mirrorCalls>=40,{mirrorCalls});assert(work<120*33*.75,'Reflection scheduling must remove substantial repeated work');
const scheduled={frames:120,mirrorUpdates:mirrorCalls,modeledCalls:work,unthrottledModeledCalls:120*33};
const previous=mirrorCalls;camera.position.x+=10;camera.updateMatrixWorld(true);reflection.onBeforeRender(renderer,scene,camera);assert.strictEqual(mirrorCalls,previous+1,'Camera cut repaints immediately');
const previousSize=mirrorCalls;innerWidth=844;innerHeight=390;tick();reflection.onBeforeRender(renderer,scene,camera);assert.strictEqual(mirrorCalls,previousSize+1,'Resize invalidates cached reflection');
function enemy(x,z,visible=true){const root=new THREE.Group(),visual=new THREE.Group(),health=new THREE.Sprite(),lane=new THREE.Mesh();root.position.set(x,0,z);root.add(visual,health,lane);scene.add(root);visual.visible=visible;return{x,z,root,hp:80,dead:false,mode:'idle',authoredEnemy:{root:visual},healthBar:health,lane};}
camera.position.set(0,8,15);camera.lookAt(0,1,-5);camera.updateMatrixWorld(true);
const far=enemy(80,0),near=enemy(15,0),ahead=enemy(0,-40),hidden=enemy(90,0,false);enemies=[far,near,ahead,hidden];
const gameplay=JSON.stringify(enemies.map(e=>({x:e.x,z:e.z,hp:e.hp,dead:e.dead,mode:e.mode,root:e.root.visible,health:e.healthBar.visible,lane:e.lane.visible})));
tick();assert(!far.authoredEnemy.root.visible&&near.authoredEnemy.root.visible&&ahead.authoredEnemy.root.visible,'Only clearly out-of-view distant body culls');assert(far.root.visible&&far.lane.visible&&far.healthBar.visible,'Logic/telegraphs/sprites cannot be hidden');
assert.strictEqual(JSON.stringify(enemies.map(e=>({x:e.x,z:e.z,hp:e.hp,dead:e.dead,mode:e.mode,root:e.root.visible,health:e.healthBar.visible,lane:e.lane.visible}))),gameplay,'Render budget cannot mutate gameplay');
far.x=5;tick();assert(far.authoredEnemy.root.visible,'Entering combat band restores same frame');hidden.x=5;tick();assert(!hidden.authoredEnemy.root.visible,'Respect original hidden visual');
far.x=80;tick();assert(!far.authoredEnemy.root.visible);far.dead=true;tick();assert(far.authoredEnemy.root.visible,'Death owner regains its body immediately');
far.dead=false;tick();assert(!far.authoredEnemy.root.visible);enemies=[];tick();assert(far.authoredEnemy.root.visible,'Removed actor restores for its own lifetime/disposal');
// Adaptive resolution only follows sustained steady native RAF samples; review
// fixed-step captures, hidden/menu/loading gaps never count as device data.
setRenderBudgetReviewV110(false);state='menu';for(let i=0;i<200;i++)tick(.05);assert.strictEqual(ratio,1.5);
state='playing';for(let i=0;i<140;i++)tick(.05);assert(ratio<1.5&&ratio>=1,{ratio});const lowered=ratio;assert(sizeCalls>0);
document.hidden=true;for(let i=0;i<400;i++)tick(.05);assert.strictEqual(ratio,lowered);document.hidden=false;
partyLoading=true;for(let i=0;i<400;i++)tick(.05);assert.strictEqual(ratio,lowered);partyLoading=false;
contextLost=true;for(let i=0;i<400;i++)tick(.05);assert.strictEqual(ratio,lowered);contextLost=false;
for(let i=0;i<180;i++)tick(.05);assert(ratio>=1&&ratio<1.5);const minimum=ratio;
for(let i=0;i<1200;i++)tick(1/60);assert(ratio>minimum&&ratio<=1.5,'Stable fast cadence restores detail slowly');
setRenderBudgetReviewV110(true);const reviewRatio=ratio;for(let i=0;i<400;i++)tick(.05);assert.strictEqual(ratio,reviewRatio,'Fixed-step proof cannot drive resolution');assert.strictEqual(quality,'standard');
// Coarse / pressured low-rate frames still skip alternate mirrors rather than
// redundantly rendering a full second world every already-slow frame.
disposeRenderBudgetV110();coarse=true;ratio=1.5;mirrorCalls=0;initRenderBudgetV110();setRenderBudgetReviewV110(true);for(let i=0;i<20;i++){tick(.1);reflection.onBeforeRender(renderer,scene,camera);}assert(mirrorCalls<=11&&mirrorCalls>=9,{mirrorCalls});
const coarseScheduled=mirrorCalls;
far.x=80;enemies=[far];tick();assert(!far.authoredEnemy.root.visible);beginRenderBudgetFrameV110();disposeRenderBudgetV110();assert.strictEqual(reflection.onBeforeRender,original);assert.strictEqual(renderer.info.autoReset,true);assert(far.authoredEnemy.root.visible);disposeRenderBudgetV110();
console.log(JSON.stringify({scheduled,coarseUpdatesIn20Frames:coarseScheduled,adaptation:{lowestRatio:minimum,restoredRatio:reviewRatio},scope:'Real Three frustum and ownership math + mocked render counts; no GPU/device FPS or artistic result'}));
'''
r=subprocess.run(['node','-'],cwd=ROOT,input=JS,text=True,capture_output=True)
assert r.returncode==0,r.stdout+r.stderr
report=json.loads(r.stdout.splitlines()[-1]);Path('/tmp/render-budget-v110-report.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS render budget CPU:',json.dumps(report))
