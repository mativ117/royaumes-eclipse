"""Actual-engine staged opening review; native interaction coverage is separate."""
from pathlib import Path
import argparse,json,sys
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3];sys.path.insert(0,str(ROOT/'scripts'))
from browser_checks import install_csp_wait
install_csp_wait();ap=argparse.ArgumentParser();ap.add_argument('--before',action='store_true');args=ap.parse_args()
label='avant' if args.before else 'apres';proof=ROOT/'refonte/2026/preuves';errors=[];missing=[];rows=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1100,'height':750},device_scale_factor=1);p.set_default_timeout(120000)
 p.add_init_script('window.requestAnimationFrame=()=>0');p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None);p.on('response',lambda r:missing.append(r.url) if r.status>=400 else None)
 p.goto('http://127.0.0.1:8765/passage-des-noms/?review=1');p.wait_for_function('window.passage?.status.ready')
 p.click('#frontSettings');p.select_option('#qualitySetting','high');p.click('#closeSettings');p.click('#enterJourney');p.wait_for_function('passage.state==="playing"')
 for name,pos,yaw in [('porte',[-2,0,8],.5),('horizon',[2,3,-29],0)]:
  p.evaluate('v=>{passage.review.place("player",{x:v.pos[0],y:v.pos[1],z:v.pos[2]},0);const old=passage.renderInfo.camera.yaw;passage.ui.input.lookX=-(v.yaw-old)/.004;for(let i=0;i<2;i++)passage.review.draw();}',{'pos':pos,'yaw':yaw})
  p.screenshot(path=str(proof/'media'/f'ouverture-{name}-{label}.jpg'),type='jpeg',quality=90)
  rows.append(p.evaluate('({version:passage.version,clock:passage.clock,render:passage.renderInfo})'))
 if not args.before:
  p.evaluate('passage.review.place("player",{x:-2,y:0,z:8},0)')
  for i in range(780):p.evaluate('passage.review.step(1/60)')
  p.evaluate('passage.review.draw()');p.screenshot(path=str(proof/'media'/'ouverture-refus.jpg'),type='jpeg',quality=90)
  result=p.evaluate('passage.status.opening');assert result['phase']=='refused',result;rows.append(result)
  assert p.evaluate('passage.world.nameDoorState')=='closed'
  p.evaluate('passage.review.place("player",{x:0,y:3,z:-26.7},0);passage.review.step();passage.interact()');p.click('#beginEncounter')
  for n in range(2):
   assert p.evaluate("()=>{passage.ui.input.guardHeld=false;passage.review.action('guard-end');for(let i=0;i<2000;i++){const a=passage.combat.getActor('guardian');if(a.state==='attack'&&a.actionTime>=.11)return true;passage.review.step();}return false;}")
   p.evaluate("passage.ui.input.guardHeld=true;passage.review.action('guard-start')")
   assert p.evaluate("n=>{for(let i=0;i<150;i++){passage.review.step();if(passage.combat.snapshot().stats.parries>n)return true;}return false;}",n)
  p.evaluate('passage.interact()');assert p.evaluate('passage.status.primaryOutcome==="released"&&passage.world.nameDoorState==="released"')
  assert not p.evaluate('passage.physics.raycast({x:-5.7,y:1.5,z:4.2},{x:-5.7,y:1.5,z:1.4},{excludeActors:true})')
  p.evaluate('for(let i=0;i<2400;i++){passage.review.step();passage.world.update(1/60)}')
  lise=p.evaluate('passage.physics.getActor("lise").position');assert lise['z']<1.9 and abs(lise['x']+5.7)<.3 and lise['y']>-.1,lise
  rows.append({'test':'two real parries, release, actual Lise route and crossing','position':lise})
  p.evaluate('passage.review.place("player",{x:-2,y:0,z:8},0);passage.ui.input.lookX=-(.5-passage.renderInfo.camera.yaw)/.004;for(let i=0;i<2;i++)passage.review.draw()')
  p.screenshot(path=str(proof/'media'/'ouverture-liberation.jpg'),type='jpeg',quality=90)
 assert not errors and not missing and not p.evaluate('passage.failures'),(errors,missing)
 (proof/f'ouverture-{label}.json').write_text(json.dumps({'status':'PASS','cases':rows,'errors':errors,'missing':missing,'tested_runtime':{name:__import__('hashlib').sha256((ROOT/'docs/passage-des-noms'/name).read_bytes()).hexdigest() for name in ['index.html','app.mjs','world.mjs','opening.mjs','portal.mjs','lighting.mjs','audio.mjs','actors.mjs']},'scope':'Same actual level, placed camera, Detailed 1100x750 DPR1; before comparison used Light without reflections, same pose and size. Fixed review poses and simulation; native controls tested separately. No device performance or AAA claim.'},ensure_ascii=False,indent=2)+'\n')
 b.close();print('PASS staged opening',label)
