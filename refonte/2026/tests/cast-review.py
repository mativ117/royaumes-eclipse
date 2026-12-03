"""Staged actual-level cast/contact review. Fixed steps, placed positions; not balance."""
from pathlib import Path
import sys,json,subprocess,tempfile,argparse
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3];sys.path.insert(0,str(ROOT/'scripts'))
from browser_checks import install_csp_wait
install_csp_wait()
ap=argparse.ArgumentParser();ap.add_argument('--stills-only',action='store_true');args=ap.parse_args()
OUT=ROOT/'refonte/2026/preuves';errors=[];rows=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1100,'height':750},device_scale_factor=1);p.set_default_timeout(120000)
 p.add_init_script('window.requestAnimationFrame=()=>0');p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://127.0.0.1:8765/passage-des-noms/?review=1&v=2.0-sequence-4')
 p.wait_for_function('window.passage?.status.ready');p.click('#enterJourney');p.wait_for_function('passage.state==="playing"')
 def r(code,arg=None):return p.evaluate(code,arg)
 def draw():r('()=>{for(let i=0;i<45;i++)passage.review.draw();document.documentElement.style.setProperty("--hud-bottom",`${Math.round(document.querySelector(".status-block").getBoundingClientRect().bottom)}px`);} ')
 def prepare(actor_id):
  r('''id=>{for(const a of passage.combat.snapshot().actors)if(a.team==='enemy'&&a.alive)passage.combat.setActive(a.id,a.id===id);
   passage.review.place(id,{x:0,y:3,z:-29},Math.PI);
   passage.review.place('player',{x:1.2,y:3,z:-26.7},0);
   if(passage.status.target)passage.review.action('target');
   passage.combat.command('clear-input');passage.ui.input.guardHeld=false;}''',actor_id)
 def capture(actor_id,label):
  origin=r('id=>passage.combat.getActor(id)',actor_id)
  prepare(actor_id)
  found=r('''id=>{for(let i=0;i<250;i++){passage.review.step();const a=passage.combat.getActor(id);if(a.state==='windup'&&a.actionTime>.4)return true;}return false;}''',actor_id)
  assert found,(actor_id,r('passage.status'))
  assert r('passage.physics.getActor("player").grounded'),'Review pose must have real floor support'
  assert r('id=>passage.physics.getActor(id).grounded',actor_id),'Creature must have real floor support'
  draw();p.screenshot(path=str(OUT/'media'/f'cast-{label}.jpg'),type='jpeg',quality=90)
  a=r('id=>passage.combat.snapshot().actors.find(a=>a.id===id)',actor_id)
  rows.append({'actor':actor_id,'file':f'media/cast-{label}.jpg','snapshot':a,'animation':r('id=>passage.actors.get(id).animation',actor_id)})
  r('id=>passage.combat.setActive(id,false)',actor_id)
  r('v=>passage.review.place(v.id,v.position,v.heading)',origin)
 def defeat(actor_id):
  for _ in range(24):
   if not r('id=>passage.combat.getActor(id)?.alive',actor_id):return
   r('''id=>{for(const a of passage.combat.snapshot().actors)if(a.team==='enemy'&&a.alive)passage.combat.setActive(a.id,a.id===id);
    const e=passage.combat.getActor(id);passage.combat.command('clear-input');passage.ui.input.guardHeld=false;
    passage.review.place('player',{x:e.position.x,y:e.position.y,z:e.position.z-1.6},Math.PI);
    passage.combat.command('heavy');for(let i=0;i<88;i++)passage.review.step();}''',actor_id)
   assert r('passage.state==="playing"'),r('passage.status')
  raise AssertionError('Cannot defeat '+actor_id)
 r('passage.review.place("player",{x:0,y:3,z:-26.7},0);passage.review.step();passage.interact()');p.click('#beginEncounter')
 capture('guardian','gardien')
 # An export at 1x simulation speed. This is a staged 30fps capture, not a
 # measurement of native RAF or a claim about a physical display's frame rate.
 if not args.stills_only:
  prepare('guardian');draw()
  with tempfile.TemporaryDirectory(prefix='eclipse-motion-') as frames:
   schedule={0:('down','k'),28:('up','k'),29:('press','j'),34:('down','d'),47:('press','j'),59:('up','d'),61:('press','Space'),88:('press','e')}
   for i in range(120):
    if i in schedule:
     method,key=schedule[i];getattr(p.keyboard,method)(key)
    r('()=>{for(let i=0;i<2;i++){passage.review.step();passage.review.draw();}}')
    assert r('passage.state==="playing"')
    p.screenshot(path=str(Path(frames)/f'{i:04d}.jpg'),type='jpeg',quality=84)
   p.keyboard.up('k');p.keyboard.up('d')
   subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','30','-i',str(Path(frames)/'%04d.jpg'),'-c:v','libx264','-preset','fast','-crf','22','-vf','crop=1100:500:0:180','-pix_fmt','yuv420p','-movflags','+faststart',str(OUT/'media/gestes-sequence-4.mp4')],check=True)
   rows.append({'video':'media/gestes-sequence-4.mp4','frames':120,'fps':30,'simulation_seconds':4,'audio':False,'method':'Placed first encounter; ordinary mapped keyboard actions; two 1/60 fixed steps and camera renders per exported frame. No assigned health. Playback 1x simulation, not hardware cadence.'})
 if args.stills_only and (OUT/'media/gestes-sequence-4.mp4').exists():rows.append({'video':'media/gestes-sequence-4.mp4','frames':120,'fps':30,'simulation_seconds':4,'audio':False,'method':'Previously exported real-engine fixed-step sequence, central world crop excluding UI; playback 1x simulation, not hardware cadence.'})
 defeat('guardian')
 r('passage.review.place("player",{x:0,y:3,z:-50.5},0);passage.review.step()')
 p.wait_for_function('passage.status.models.loadedSources.includes("oracle")&&passage.status.models.loadedSources.includes("porter")&&passage.status.models.loadedSources.includes("carillonneur")');r('passage.review.step()')
 for actor_id,label in [('oracle','oracle'),('porter','porte-ancre')]:capture(actor_id,label)
 for actor_id in ['oracle','porter','final-guard']:defeat(actor_id)
 r('passage.review.step()');assert r('passage.status.bossStarted')
 capture('carillonneur','carillonneur')
 assert not errors and not r('passage.failures'),errors
 (OUT/'cast-review.json').write_text(json.dumps({'version':'2.0-sequence-4','status':'PASS','scope':'Actual cast in actual level/camera. Review fixed steps, placed poses, isolated adversaries and real heavy contacts; no assigned health. Staged screenshots are not native cadence, human balance or AAA proof.','captures':rows,'errors':errors},ensure_ascii=False,indent=2)+'\n')
 b.close();print('PASS staged cast review and real contacts across all families.')
