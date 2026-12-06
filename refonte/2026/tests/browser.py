"""Native startup plus controlled real-contact/route integration. No device FPS claim."""
from pathlib import Path
import sys,json,time,argparse,hashlib
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3];sys.path.insert(0,str(ROOT/'scripts'))
from browser_checks import install_csp_wait
install_csp_wait()
ap=argparse.ArgumentParser();ap.add_argument('--public',action='store_true');ap.add_argument('--scenario',choices=['desktop','phone','landscape','contact']);args=ap.parse_args()
base='https://mativ117.github.io/royaumes-eclipse/docs/passage-des-noms/' if args.public else 'http://127.0.0.1:8765/passage-des-noms/'
proof=ROOT/'refonte/2026/preuves';proof=proof/'public' if args.public else proof;proof.mkdir(exist_ok=True);media=proof/'media';media.mkdir(exist_ok=True);rows=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 for name,w,h,dpr,quality in [('desktop',1100,750,1,'high'),('phone',390,844,3,'high'),('landscape',844,390,3,'light')]:
  if args.scenario and args.scenario!=name:continue
  p=b.new_page(viewport={'width':w,'height':h},device_scale_factor=dpr,is_mobile=name!='desktop',has_touch=name!='desktop');p.set_default_timeout(120000);errors=[];missing=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None);p.on('response',lambda r:missing.append(r.url) if r.status>=400 else None)
  p.goto(base+'?v=2.0-sequence-6');p.wait_for_function('window.passage?.status.ready',polling=100);p.locator('#frontSettings').click();p.select_option('#qualitySetting',quality);p.click('#closeSettings');p.screenshot(path=str(media/f'{name}-menu.jpg'),type='jpeg',quality=86);p.click('#enterJourney');p.wait_for_function('passage.state==="playing"&&passage.clock>.03',polling=100)
  pixels=p.evaluate('''()=>new Promise(resolve=>requestAnimationFrame(()=>{const gl=document.querySelector('#world').getContext('webgl2'),out=[];for(const[x,y]of[[.15,.25],[.5,.4],[.85,.65],[.5,.8]]){const a=new Uint8Array(4);gl.readPixels(Math.floor(gl.drawingBufferWidth*x),Math.floor(gl.drawingBufferHeight*y),1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);out.push([...a]);}resolve(out);}));''')
  assert any(max(pix[:3])>50 for pix in pixels) and len({tuple(v[:3]) for v in pixels})>1,pixels
  start=p.evaluate('({clock:passage.clock,position:passage.physics.getActor("player").position})');touch_check=None
  if name=='phone':
   cdp=p.context.new_cdp_session(p)
   boxes=p.evaluate("""()=>{const r=document.getElementById('moveStick').getBoundingClientRect(),a=document.getElementById('touchAttack').getBoundingClientRect();return{sx:r.x+r.width/2,sy:r.y+r.height/2,ax:a.x+a.width/2,ay:a.y+a.height/2};}""")
   thumb={'x':boxes['sx'],'y':boxes['sy'],'id':1};attack={'x':boxes['ax'],'y':boxes['ay'],'id':2};look={'x':300,'y':350,'id':3}
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[thumb]});thumb={**thumb,'y':thumb['y']-30};cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[thumb]})
   p.evaluate("window.dispatchEvent(new FocusEvent('blur'))");assert p.evaluate('passage.state==="playing"&&passage.ui.input.moveZ<-.25'),'Visible touch focus change interrupted movement'
   p.wait_for_function('(q)=>passage.clock>q+.4',arg=start['clock'],polling=100)
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[thumb,attack]});assert p.evaluate('passage.ui.input.attackHeld&&passage.ui.input.moveZ<-.25')
   camera_before=p.evaluate('passage.renderInfo.camera.yaw');attack={**attack,'x':attack['x']-28,'y':attack['y']+10};cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[thumb,attack]})
   p.wait_for_function('(q)=>Math.abs(passage.renderInfo.camera.yaw-q)>.04',arg=camera_before,polling=100);p.evaluate("window.dispatchEvent(new FocusEvent('blur'))");assert p.evaluate('passage.state==="playing"&&passage.ui.input.attackHeld&&passage.ui.input.moveZ<-.25')
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});assert p.evaluate('!passage.ui.input.attackHeld&&passage.ui.input.moveZ===0');after=p.evaluate('passage.physics.getActor("player").position')
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':boxes['sx'],'y':boxes['sy'],'id':4}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]});assert p.evaluate('passage.state==="playing"&&passage.ui.input.moveZ===0&&!passage.ui.input.attackHeld')
   touch_check={'joystick':'native CDP touch','two_thumbs':'move + attack + camera with two contacts only','visible_blur':'still playing, movement held','touch_cancel':'released, no pause','scope':'Window blur injected during native touches; no physical Safari claim'}
  else:
   p.keyboard.down('ArrowUp');p.wait_for_function('(q)=>passage.clock>q+.4',arg=start['clock'],polling=100);p.keyboard.up('ArrowUp');after=p.evaluate('passage.physics.getActor("player").position')
  assert start['position']['z']-after['z']>.5,(start,after)

  p.click('#pauseJourney');assert p.evaluate('passage.state==="paused"');before=p.evaluate('passage.clock');p.wait_for_timeout(150);assert p.evaluate('passage.clock')==before;p.click('#resumeJourney');p.wait_for_function('(t)=>passage.clock>t',arg=before,polling=100)
  p.screenshot(path=str(media/f'{name}-playing.jpg'),type='jpeg',quality=86);row={'scenario':name,'viewport':[w,h],'dpr':dpr,'quality':quality,'touch_regression':touch_check,'pixels':pixels,'start':start,'position_after':after,'status':p.evaluate('passage.status'),'render':p.evaluate('passage.renderInfo'),'errors':errors,'missing':missing};assert not errors and not missing and not row['status']['failures'],row;assert row['status']['audio']['context']=='running',row['status']['audio'];rows.append(row);print('PASS native',name,flush=True);p.close()
 if not args.public and (not args.scenario or args.scenario=='contact'):
  p=b.new_page(viewport={'width':1000,'height':700});p.set_default_timeout(120000);p.add_init_script("requestAnimationFrame=()=>0;localStorage.setItem('royaumes-profile-v1','legacy-profile-canary');localStorage.setItem('royaumes-input-v1','legacy-bindings-canary');");errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None);p.goto(base+'?review=1');p.wait_for_function('window.passage?.status.ready',polling=50);p.click('#enterJourney');p.wait_for_function('passage.state==="playing"');r=p.evaluate
  r('passage.review.place("player",{x:0,y:3,z:-26.7},0);passage.review.step();passage.interact()');p.click('#beginEncounter');assert r('passage.status.encounterStarted')
  for n in range(2):
   assert r('''()=>{passage.ui.input.guardHeld=false;passage.review.action('guard-end');for(let i=0;i<2000;i++){const a=passage.combat.getActor('guardian');if(a.state==='attack'&&a.actionTime>=.11)return true;passage.review.step();}return false;}''')
   r("passage.ui.input.guardHeld=true;passage.review.action('guard-start')")
   assert r(f'''()=>{{for(let i=0;i<150;i++){{passage.review.step();if(passage.combat.snapshot().stats.parries>{n})return true;}}return false;}}''')
  assert r('passage.serments.get("guardian").phase==="exposed"');r('passage.interact();passage.review.draw()');assert r('passage.status.primaryOutcome==="released"&&passage.combat.getActor("guardian").pacified');assert not r('!!passage.physics.raycast({x:0,y:4,z:-35},{x:0,y:4,z:-38},{excludeActors:true})');assert r('!!passage.physics.raycast({x:0,y:5,z:-43},{x:0,y:0,z:-43},{excludeActors:true})');p.screenshot(path=str(media/'serment-released.jpg'),type='jpeg',quality=88)
  released=r('passage.status');p.click('#pauseJourney');p.click('#returnFront');assert r('passage.state==="menu"');p.click('#continueJourney');p.wait_for_function('passage.state==="playing"');assert r('passage.status.primaryOutcome==="released"&&passage.physics.getActor("player").position.y>2.9');p.click('#pauseJourney');p.click('#returnFront');p.click('#enterJourney');p.wait_for_function('passage.state==="playing"');assert not r('passage.status.primaryResolved')
  r('passage.review.place("player",{x:0,y:3,z:-26.7},0);passage.review.step();passage.interact()');p.click('#beginEncounter')
  for n in range(6):
   r('''()=>{const g=passage.combat.getActor('guardian');if(!g.alive)return;passage.ui.input.guardHeld=false;passage.review.action('guard-end');passage.review.place('player',{x:g.position.x,y:g.position.y,z:g.position.z-1.6},Math.PI);passage.combat.command('heavy');for(let i=0;i<82;i++)passage.review.step();}''')
   if r('passage.status.primaryResolved'):break
  assert r('passage.status.primaryOutcome==="broken"&&!passage.combat.getActor("guardian").alive');assert not r('!!passage.physics.raycast({x:0,y:5,z:-43},{x:0,y:0,z:-43},{excludeActors:true})');r('passage.review.draw()');p.screenshot(path=str(media/'serment-broken.jpg'),type='jpeg',quality=88);broken=r('passage.status');assert r('passage.combat.getActor("player").contactMode==="weapon-sweep"');assert not errors and not r('passage.failures'),errors
  # Continue through finite encounters with true weapon contacts. Other foes
  # are isolated for this integration check; this is not a balance playtest.
  r('passage.review.place("player",{x:0,y:3,z:-50.5},0);passage.review.step()')
  p.wait_for_function('passage.status.models.loadedSources.includes("carillonneur")&&passage.status.models.loadedSources.includes("oracle")&&passage.status.models.loadedSources.includes("porter")',polling=50)
  r('passage.review.step()');assert r('passage.status.waveStarted')
  def defeat(actor_id):
   for attempt in range(18):
    if not r('(id)=>passage.combat.getActor(id)?.alive',actor_id):return
    r('''id=>{for(const a of passage.combat.snapshot().actors)if(a.team==='enemy'&&a.alive)passage.combat.setActive(a.id,a.id===id);const e=passage.combat.getActor(id);passage.review.place('player',{x:e.position.x,y:e.position.y,z:e.position.z-1.65},Math.PI);passage.combat.command('heavy');for(let i=0;i<88;i++)passage.review.step();}''',actor_id)
    assert r('passage.state==="playing"'),r('passage.status')
   raise AssertionError('Cannot reach a real weapon death: '+actor_id)
  for actor_id in ['oracle','porter','final-guard']:defeat(actor_id)
  r('passage.review.step()');assert r('passage.status.bossStarted')
  defeat('carillonneur');assert r('passage.status.stage==="carillon"')
  r('passage.review.place("player",{x:0,y:3,z:-62},0);passage.interact();passage.review.draw()');assert r('passage.state==="complete"');assert not r('passage.failures');assert r("localStorage.getItem('royaumes-profile-v1')==='legacy-profile-canary'&&localStorage.getItem('royaumes-input-v1')==='legacy-bindings-canary'");p.screenshot(path=str(media/'resolution.jpg'),type='jpeg',quality=88)
  rows.append({'scenario':'controlled-contacts','released':released,'broken':broken,'full_flow':{'state':r('passage.state'),'stage':r('passage.status.stage'),'bossStarted':r('passage.status.bossStarted'),'contactMode':r('passage.combat.getActor("player").contactMode'),'method':'Placed positions, isolated enemies, real weapon contacts and fixed steps; no assigned HP'},'errors':errors,'scope':'Same native actor/physics/combat/contact/rules code, fixed-step review driver and placed starting poses. No HP assigned; not a human balance or duration proof.'});print('PASS contacts, both outcomes, physical bridge and checkpoint',flush=True);p.close()
 b.close()
report={'tested_runtime':{name:hashlib.sha256((ROOT/'docs/passage-des-noms'/name).read_bytes()).hexdigest() for name in ['index.html','app.mjs','ui.mjs','style.css','actors.mjs','combat.mjs','camera.mjs','occlusion.mjs','world.mjs','opening.mjs','portal.mjs','lighting.mjs','audio.mjs','physics.mjs','performance.mjs','targeting.mjs','fx.mjs']},'version':'2.0-sequence-6','scope':'Native RAF in tested layouts; software WebGL. Controlled contacts separate. No hardware FPS, physical Safari, human playtime or AAA claim.','public':args.public,'scenarios':rows,'status':'PASS'}
name='browser-public.json' if args.public else f'browser-{args.scenario or "all"}.json';(proof/name).write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
