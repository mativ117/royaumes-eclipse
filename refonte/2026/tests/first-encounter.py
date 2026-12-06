"""A short scripted player-input journey, native RAF, no review hooks/teleports."""
from pathlib import Path
import sys,json,time,math,hashlib
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3];sys.path.insert(0,str(ROOT/'scripts'))
from browser_checks import install_csp_wait
install_csp_wait()
OUT=ROOT/'refonte/2026/preuves/prise-en-main';OUT.mkdir(exist_ok=True);rows=[];errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True);p.set_default_timeout(120000);p.on('pageerror',lambda e:errors.append(str(e)))
 import argparse
 ap=argparse.ArgumentParser();ap.add_argument('--public',action='store_true');args=ap.parse_args()
 if args.public:OUT=ROOT/'refonte/2026/preuves/public/prise-en-main';OUT.mkdir(parents=True,exist_ok=True)
 base='https://mativ117.github.io/royaumes-eclipse/docs/passage-des-noms/' if args.public else 'http://127.0.0.1:8765/passage-des-noms/'
 pending_audio=[];p.route('**/assets/audio/name-call-1.mp3',lambda route:pending_audio.append(route))
 p.goto(base+'?v=2.0-sequence-6');p.wait_for_function('window.passage?.status.ready',polling=100)
 p.click('#frontSettings');p.select_option('#qualitySetting','light');p.click('#closeSettings');p.click('#enterJourney');p.wait_for_function('passage.state==="playing"&&passage.clock>.03',polling=100)
 assert p.evaluate('passage.review===null&&passage.version==="2.0-sequence-6"')
 c=p.context.new_cdp_session(p)
 def send(kind,points):c.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
 def clock():return p.evaluate('passage.clock')
 def wait_game(seconds):
  t=clock();p.wait_for_function('(q)=>passage.clock>=q.t+q.d||passage.state!=="playing"',arg={'t':t,'d':seconds},polling=100)
 def observe():return p.evaluate('({clock:passage.clock,state:passage.state,player:passage.combat.getActor("player"),guardian:passage.combat.getActor("guardian"),stats:passage.combat.snapshot().stats,camera:passage.renderInfo.camera,objective:document.getElementById("objectiveText").textContent,detail:document.getElementById("objectiveDetail").textContent,interaction:document.getElementById("interaction").hidden?null:document.getElementById("interactionLabel").textContent})')
 q=p.evaluate('''()=>{const r=document.getElementById('moveStick').getBoundingClientRect(),a=document.getElementById('touchAttack').getBoundingClientRect();return{sx:r.x+r.width/2,sy:r.y+r.height/2,radius:r.width*.31,ax:a.x+a.width/2,ay:a.y+a.height/2};}''')
 thumb={'x':q['sx'],'y':q['sy'],'id':1};button={'x':q['ax'],'y':q['ay'],'id':2};yaw=p.evaluate('passage.renderInfo.camera.yaw')
 send('touchStart',[thumb]);thumb={**thumb,'y':thumb['y']-25};send('touchMove',[thumb]);send('touchStart',[thumb,button]);button={**button,'x':button['x']-24};send('touchMove',[thumb,button]);p.wait_for_function('(q)=>Math.abs(passage.renderInfo.camera.yaw-q)>.04',arg=yaw,polling=100);same=p.evaluate('({yaw:passage.renderInfo.camera.yaw,moving:passage.ui.input.moveZ,attack:passage.ui.input.attackHeld})');assert same['attack'] and same['moving']<0 and abs(same['yaw']-yaw)>.04
 before_cancel=observe();send('touchCancel',[]);after_cancel=observe();assert after_cancel['player']['state']=='idle';assert not p.evaluate('passage.combat.snapshot().events.some(e=>e.type==="attack-start")')
 assert pending_audio and p.evaluate('passage.clock>0&&passage.status.audio.context==="running"'), 'Unfinished audio must not block playing'
 for route in pending_audio:route.continue_()
 rows.append({'test':'slow-audio-does-not-block-start','held_asset':'name-call-1.mp3','clock':clock(),'scope':'One audio request intentionally held until after native movement/action/camera; then continued.'})
 rows.append({'test':'two-thumb-action-camera-and-cancel','input':same,'before_cancel':before_cancel,'after_cancel':after_cancel});print('PASS native: two thumbs move/charge/look; cancellation leaves idle without attack',flush=True)
 p.wait_for_function('passage.combat.getActor("player").state==="idle"',polling=100)
 initial=observe();p.tap('#touchDodge');wait_game(.6);dodged=observe();assert dodged['player']['position']['z']-initial['player']['position']['z']>2.7
 p.tap('#touchPower');wait_game(.8);powered=observe();assert powered['player']['position']['z']-dodged['player']['position']['z']< -3.1;rows.append({'test':'distinct-default-dodge-and-power','before':initial,'dodge':dodged,'power':powered});print('PASS native: still dodge retreats, power advances',flush=True)
 def walk(x,z,label,limit=14,arrival=1.6):
  began=clock();initial=observe();last=initial['player']['position'];stalled=0;send('touchStart',[{'x':q['sx'],'y':q['sy'],'id':10}]);reason='time-limit'
  while clock()-began<limit and p.evaluate('passage.state==="playing"'):
   data=observe();pos=data['player']['position'];dx=x-pos['x'];dz=z-pos['z'];distance=math.hypot(dx,dz)
   if distance<arrival:reason='arrived';break
   yaw=data['camera']['yaw'];lx=(dx*math.cos(yaw)-dz*math.sin(yaw))/distance;lz=(dx*math.sin(yaw)+dz*math.cos(yaw))/distance
   send('touchMove',[{'x':q['sx']+lx*q['radius']*1.1,'y':q['sy']+lz*q['radius']*1.1,'id':10}]);wait_game(.25);now=observe()['player']['position'];progress=math.hypot(now['x']-last['x'],now['z']-last['z']);stalled=stalled+.25 if progress<.05 else 0;last=now
   if stalled>=1.5:reason='blocked';break
  send('touchEnd',[]);wait_game(.2);end=observe();rows.append({'test':label,'prescribed_target':[x,z],'reason':reason,'start':initial,'end':end});print(label,reason,'at game second',round(end['clock'],2),flush=True);return end
 walk(-5.7,4.7,'walk-to-Iria',8,1.0);assert p.locator('#interaction').is_visible();p.tap('#interaction');rows.append({'test':'talk-to-Iria','observed':observe()});p.screenshot(path=str(OUT/'native-Iria.jpg'),type='jpeg',quality=84)
 walk(-2,5.3,'leave-door-clear-of-jambs',4,1.0);walk(0,-27,'walk-up-the-ramp',15);assert p.evaluate('!passage.combat.getActor("guardian").active&&passage.combat.getActor("player").hp===150');p.tap('#interaction');assert p.locator('#objectiveDialog').evaluate('(e)=>e.open');paused=clock();p.wait_for_timeout(250);assert clock()==paused;p.screenshot(path=str(OUT/'native-consignes.jpg'),type='jpeg',quality=84);p.tap('#beginEncounter');assert p.evaluate('passage.status.encounterStarted&&passage.status.target==="guardian"');assert p.locator('#targetLock').is_visible();p.screenshot(path=str(OUT/'native-first-encounter.jpg'),type='jpeg',quality=84)
 if p.evaluate('passage.state==="playing"'):
  before=observe()
  for i in range(8):
   if not p.evaluate('passage.state==="playing"'):break
   p.tap('#touchAttack');wait_game(.22)
  after=observe();events=p.evaluate('passage.combat.snapshot().events');assert any(e['source']=='player' and e['type'] in ['contact','posture-hit'] for e in events),'Normal aimed attacks must produce a true contact or shield pressure';rows.append({'test':'touch-attacks-after-guided-approach','before':before,'after':after,'events':events})
  p.screenshot(path=str(OUT/'native-resultat.jpg'),type='jpeg',quality=84)
  if p.evaluate('passage.state==="playing"'):p.click('#pauseJourney')
 assert not errors,errors
 (OUT/'first-encounter.json').write_text(json.dumps({'version':'2.0-sequence-6','tested_runtime':{name:hashlib.sha256((ROOT/'docs/passage-des-noms'/name).read_bytes()).hexdigest() for name in ['index.html','app.mjs','ui.mjs','style.css','world.mjs','opening.mjs','portal.mjs','lighting.mjs','audio.mjs','combat.mjs','targeting.mjs','actors.mjs','performance.mjs','assets/cast/sentinel.glb','assets/cast/oracle.glb','assets/cast/porter.glb','assets/cast/bell.glb']},'url':p.url,'scope':'Native RAF, Light, 390x844/DPR2, software WebGL. Prescribed waypoints and normal native touchscreen controls only; no review hook, teleport, assigned HP, isolated enemies, human fun/duration or physical Safari claim.','observations':rows,'errors':errors},ensure_ascii=False,indent=2)+'\n');b.close()
