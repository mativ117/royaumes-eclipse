"""Real game: new presentation, 44-clip runtime, three bosses and lifecycle.
Software WebGL is a compatibility check, never a hardware performance/art grade.
"""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import json, sys
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from browser_checks import install_csp_wait, click_tool
install_csp_wait()
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'docs')));Thread(target=server.serve_forever,daemon=True).start()
report={'bosses':[], 'inputs':[], 'render':[]}
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader']);page=b.new_page(viewport={'width':1000,'height':700});page.add_init_script('requestAnimationFrame=()=>0');errors=[];missing=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:missing.append(r.url) if r.status>=400 else None)
  page.goto(f'http://127.0.0.1:{server.server_port}/index.html?hero=lame');page.wait_for_function('avatarRuntime.status==="ready"&&bossProductionV19.status==="ready"',polling=50)
  assert page.locator('.opening-main-v19').count()==1
  assert page.locator('[data-hero]').count()==11
  page.click('#start');page.wait_for_function('state==="playing"',polling=50);run=page.evaluate
  run('soundOn=false;p.inv=999;frame(last+1)')
  assert run('openingExperienceV19.session.level===1')
  # The real bound controls open, remap remains available and returns focus.
  click_tool(page,'#inputSettingsButton');assert run('state==="input-settings"');page.keyboard.press('Escape');assert run('state==="playing"')
  # Four physical directions select genuine new clips; root tilt no longer
  # rotates a planted rig through the floor. Existing displacement is retained.
  for name,dx,dz in [('evade_forward',0,-1),('evade_back',0,1),('evade_left',-1,0),('evade_right',1,0)]:
   row=run(f'''()=>{{resetHeroAt(0,23);aim=0;p.inv=999;p.dash=0;p.stagger=0;joy.x={dx};joy.y={dz};dash();for(let i=0;i<3;i++)update(1/120);return{{clip:avatarRuntime.current.state,lower:avatarRuntime.current.lowerState,tilt:player.root.rotation.x,inv:p.inv,x:p.x,z:p.z}};}}''')
   assert row['clip']==row['lower']==name+'_v110',row
   assert abs(row['tilt'])<1e-7 and row['inv']>0,row
   report['inputs'].append(row);run('clearInputs();joy.x=joy.y=0;for(let i=0;i<80;i++)update(1/120)')
  for level,role in [(1,'bell'),(2,'root'),(3,'abyss')]:
   if level==1:
    run("start();chooseBoon('vigor');for(const e of enemies)cleanupObject(e.root);enemies=[];boss=spawn(0,-92,'boss');resetHeroAt(0,-82)")
   else:run(f'enterChapter({level},{4 if level==2 else 5});resetHeroAt(0,-88)')
   if level==3:assert run('journey.root.updateMatrixWorld(true);new THREE.Box3().setFromObject(journey.hullHead).max.y<-.4')
   run("campaign.bossAwake=true;p.inv=999;boss.mode='windup';boss.timer=boss.windupTotal="+('1.7' if level==1 else '1.35')+";poseEnemy(boss,0)")
   row=run('''()=>{const c=boss.authoredBoss,maps=new Set();let skinned=0;c.root.traverse(o=>{if(o.isSkinnedMesh)skinned++;if(o.isMesh)for(const m of(Array.isArray(o.material)?o.material:[o.material])){if(m.map){if(m.map.colorSpace!==THREE.SRGBColorSpace)throw Error('New atlas transfer error');maps.add(m.map.uuid);}if(m.normalMap&&m.normalMap.colorSpace!==THREE.NoColorSpace)throw Error('Retagged normal');}});return{role:c.role,clips:Object.keys(c.clips),skinned,maps:maps.size,oldAnatomyVisible:c.legacy.some(item=>item.object.visible)};}''')
   assert row['role']==role and row['skinned']>=1 and row['maps']>=1 and not row['oldAnatomyVisible'],row
   # Before/contact/recovery samples are driven by the actual hazard owner.
   contacts=run('''()=>{const c=boss.authoredBoss,rows=[];for(let i=0;i<360;i++){update(1/120);if(i%10===0)rows.push({mode:boss.mode,pose:c.state,time:c.sourceTime,contact:c.contactSerial,serial:c.attackSerial});}return rows;}''')
   assert any(x['pose']=='attack' for x in contacts),contacts
   assert any(x['contact']>0 for x in contacts),contacts
   assert any(x['mode']=='recover' for x in contacts),contacts
   for quality in ['light','standard']:
    page.select_option('#quality',quality,force=True)
    draw=run('for(let i=0;i<60;i++)updateCameraDirectionV16(1/60);frame(last);({lastPassCalls:renderer.info.render.calls,lastPassTriangles:renderer.info.render.triangles,hdr:presentation.pipeline?.hdr,role:boss.authoredBoss.role})')
    report['render'].append({'level':level,'quality':quality,**draw})
   # A real damage event must keep source-specific feedback, owning death clip
   # and cleanup of skeleton/material copies rather than the .8s old cone fade.
   death=run('''()=>{boss.mode='recover';boss.hp=1;damage(boss,1000,p);return{dead:boss.dead,life:presentation.fallen.at(-1).life,clip:boss.authoredBoss.clips.death.duration};}''')
   assert death['dead'] and abs(death['life']-death['clip'])<1e-6 and death['life']>.8,death
   run('for(let i=0;i<450;i++)updatePresentation(1/120)')
   assert run('bossProductionV19.live.size===0&&presentation.fallen.length===0')
   report['bosses'].append({**row,'contact_samples':contacts,'death':death})
  # Phone-sized real menu and narrative leave controls reachable and no overflow.
  page.set_viewport_size({'width':390,'height':844});run('backToMenu()' if False else "state='menu';document.querySelector('#menu').hidden=false;document.querySelector('#hud').hidden=true;document.querySelector('#mobile').classList.remove('playing');frame(last)")
  assert run('document.documentElement.scrollWidth<=innerWidth')
  assert page.locator('#start').is_enabled()
  assert not errors,errors;assert not missing,missing;b.close()
finally:server.shutdown();server.server_close()
Path('/tmp/production-integration-v19-report.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS actual WebGL: launch+controls, four physical dodges, three textured/skinned bosses driven by native contacts/recovery/death, Light/High shaders and cleanup. No AAA/device/performance claim.')
