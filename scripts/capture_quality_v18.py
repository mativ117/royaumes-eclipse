"""Reproducible real game/studio captures; fixed-step video, not hardware FPS."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import argparse,hashlib,json,subprocess,tempfile,time
from playwright.sync_api import sync_playwright
from browser_checks import install_csp_wait
install_csp_wait()
ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--label',choices=['before','after'],required=True)
args=parser.parse_args()
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'docs')))
Thread(target=server.serve_forever,daemon=True).start()
records=[];errors=[]
try:
 with sync_playwright() as pw,tempfile.TemporaryDirectory(prefix='quality-v18-') as tmp:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
  def open_page(phone=False):
   context=browser.new_context(viewport={'width':390,'height':844} if phone else {'width':1000,'height':700},has_touch=phone,is_mobile=phone)
   context.add_init_script('requestAnimationFrame=()=>0;Math.random=(()=>{let s=1818;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296)})();')
   p=context.new_page();p.on('pageerror',lambda e:errors.append(str(e)));return context,p
  def save(p,name,extra=None):
   path=ROOT/f'docs/previews/r8-{name}-{args.label}.jpg';p.screenshot(path=str(path),type='jpeg',quality=91)
   records.append({'file':path.relative_to(ROOT).as_posix(),'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),**(extra or {})})
  def setup(p):
   p.goto(f'http://127.0.0.1:{server.server_port}/index.html?hero=lame');p.wait_for_function('avatarRuntime.status==="ready"&&enemyDirectionV16.status==="ready"',polling=50);p.select_option('#quality','light');p.click('#start')
   p.evaluate("soundOn=false;chooseBoon('vigor');for(let i=0;i<120;i++)updateCraftedGates(1/60);for(const e of enemies)cleanupObject(e.root);enemies=[];clearFallenActors();resetHeroAt(17.5,-11);p.inv=999;const actors=[spawn(14.5,-16,'warden'),spawn(17.5,-17,'archer'),spawn(21,-17,'shade')];for(const e of actors){e.reveal=999;e.timer=99;e.root.rotation.y=Math.PI;if(e.authoredEnemy){e.authoredEnemy.ai.cooldown=999;e.authoredEnemy.ai.heading=Math.PI;}e.root.position.set(e.x,0,e.z);poseEnemy(e,0);}for(let i=0;i<90;i++)updateCameraDirectionV16(1/60);frame(last+1);")
  context,page=open_page();setup(page)
  # Normal game framing initialises its real fill, surface and visibility paths.
  camera=page.evaluate('({position:camera.position.toArray(),rotation:camera.quaternion.toArray()})')
  save(page,'desktop-light',{'quality':'light','camera':camera})
  page.select_option('#quality','standard',force=True);page.evaluate('frame(last+1)');save(page,'desktop-high',{'quality':'standard','camera':camera})
  page.goto(f'http://127.0.0.1:{server.server_port}/atelier-lame.html?hero=lame');page.wait_for_function('window.reviewReady===true',polling=50);page.evaluate('frame(performance.now())');save(page,'studio',{'hero':'lame'})
  context.close()
  context,page=open_page(True);setup(page);save(page,'portrait',{'quality':'light','input':'touch'})
  page.set_viewport_size({'width':844,'height':390});page.evaluate('for(let i=0;i<90;i++)updateCameraDirectionV16(1/60);frame(last+1)');save(page,'landscape',{'quality':'light','input':'touch'});context.close()
  context,page=open_page();page.goto(f'http://127.0.0.1:{server.server_port}/index.html?hero=rempart');page.wait_for_function('avatarRuntime.status==="ready"',polling=50);page.select_option('#quality','light');page.click('#start')
  page.evaluate("soundOn=false;chooseBoon('vigor');for(let i=0;i<120;i++)updateCraftedGates(1/60);for(const e of enemies)cleanupObject(e.root);enemies=[];resetHeroAt(14,-12);p.inv=999;mouseAim=true;mouseDown=true;aim=targetAim=0;for(let i=0;i<90;i++)updateCameraDirectionV16(1/60);frame(last+1);")
  page.keyboard.down('d');start=page.evaluate('({x:p.x,z:p.z})')
  for f in range(48):
   page.evaluate('for(let j=0;j<5;j++)update(1/120);frame(last+1);')
   page.screenshot(path=f'{tmp}/{f:04}.jpg',type='jpeg',quality=84)
  page.keyboard.up('d');end=page.evaluate('({x:p.x,z:p.z})')
  video=ROOT/f'docs/previews/r8-strafe-{args.label}.mp4'
  subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','24','-i',tmp+'/%04d.jpg','-c:v','libx264','-preset','fast','-crf','24','-pix_fmt','yuv420p','-movflags','+faststart',str(video)],check=True)
  records.append({'file':video.relative_to(ROOT).as_posix(),'sha256':hashlib.sha256(video.read_bytes()).hexdigest(),'seconds':2,'simulation_hz':120,'playback_fps':24,'audio':False,'input':'actual D keyboard held, shooting, mouse ray at screen centre','start':start,'end':end});context.close()
  assert not errors,errors;browser.close()
finally:server.shutdown();server.server_close()
report={'version':json.loads((ROOT/'docs/version.json').read_text())['version'],'captured_at_utc':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'html_sha256':hashlib.sha256((ROOT/'docs/index.html').read_bytes()).hexdigest(),'scope':'Actual game frame path and studio, camera fill initialised; fixed-step normal-playback video, no hardware FPS or listening claim','outputs':records}
(ROOT/f'design/CAPTURES-QUALITE-1.8-{args.label}.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print('Captured',args.label,len(records),'real game/studio views and strafe')
