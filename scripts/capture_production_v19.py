"""Actual launch/chapters/bosses and a controlled two-second encounter."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import argparse,json,hashlib,time,subprocess,tempfile
from playwright.sync_api import sync_playwright
from browser_checks import install_csp_wait
install_csp_wait();ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--label',choices=['before','after'],required=True);args=parser.parse_args()
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'docs')));Thread(target=server.serve_forever,daemon=True).start();records=[];errors=[]
try:
 with sync_playwright() as pw,tempfile.TemporaryDirectory(prefix='production-v19-') as tmp:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader']);page=browser.new_page(viewport={'width':1000,'height':700});page.add_init_script('requestAnimationFrame=()=>0;Math.random=(()=>{let s=1919;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296)})();');page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{server.server_port}/index.html?hero=lame');page.wait_for_function('avatarRuntime.status==="ready"',polling=50)
  # The preview is a real independently rendered hero, not a concept image.
  page.wait_for_timeout(400);page.screenshot(path=str(ROOT/f'docs/previews/r9-menu-{args.label}.jpg'),type='jpeg',quality=88)
  def record(name):
   p=ROOT/f'docs/previews/r9-{name}-{args.label}.jpg';page.screenshot(path=str(p),type='jpeg',quality=88);records.append({'file':p.relative_to(ROOT).as_posix(),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
  p=ROOT/f'docs/previews/r9-menu-{args.label}.jpg';records.append({'file':p.relative_to(ROOT).as_posix(),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
  page.select_option('#quality','light',force=True);page.click('#start');run=page.evaluate;run('soundOn=false;p.inv=999;frame(last+1)');record('arrival')
  run("chooseBoon('vigor');for(let i=0;i<120;i++)updateCraftedGates(1/60);for(const e of enemies)cleanupObject(e.root);enemies=[];resetHeroAt(0,-82);p.inv=999;boss=spawn(0,-92,'boss');campaign.bossAwake=true;boss.mode='windup';boss.timer=boss.windupTotal=1.7;boss.root.rotation.y=Math.PI;poseEnemy(boss,0);for(let i=0;i<90;i++)updateCameraDirectionV16(1/60);frame(last);");record('boss-cathedral')
  for level,name in [(2,'garden'),(3,'convoy')]:
   run(f"enterChapter({level});resetHeroAt(0,19);p.inv=999;for(let i=0;i<90;i++)updateCameraDirectionV16(1/60);frame(last);");record(name)
   run(f"enterChapter({level},{4 if level==2 else 5});resetHeroAt(0,-88);p.inv=999;campaign.bossAwake=true;boss.mode='windup';boss.timer=boss.windupTotal=1.35;boss.root.rotation.y=Math.PI;poseEnemy(boss,0);for(let i=0;i<90;i++)updateCameraDirectionV16(1/60);frame(last);");record('boss-'+name)
  # Real existing boss AI, authored poses and inputs. Immunity keeps the
  # controlled reference alive; this is not human difficulty/playtime evidence.
  run("enterChapter(2,4);resetHeroAt(0,-88);p.inv=999;campaign.bossAwake=true;boss.mode='idle';boss.timer=.15;soundOn=false;for(let i=0;i<90;i++)updateCameraDirectionV16(1/60);")
  for f in range(48):
   if f==24:page.keyboard.down('d');page.keyboard.press('Space')
   run('for(let j=0;j<5;j++)update(1/120);frame(last);');page.screenshot(path=f'{tmp}/{f:04}.jpg',type='jpeg',quality=82)
  page.keyboard.up('d');video=ROOT/f'docs/previews/r9-encounter-{args.label}.mp4';subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','24','-i',tmp+'/%04d.jpg','-c:v','libx264','-preset','fast','-crf','24','-pix_fmt','yuv420p','-movflags','+faststart',str(video)],check=True);records.append({'file':video.relative_to(ROOT).as_posix(),'sha256':hashlib.sha256(video.read_bytes()).hexdigest(),'seconds':2,'simulation_hz':120,'playback_fps':24,'audio':False,'controlled_immunity':True})
  assert not errors,errors;browser.close()
finally:server.shutdown();server.server_close()
report={'version':json.loads((ROOT/'docs/version.json').read_text())['version'],'captured_at_utc':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'html_sha256':hashlib.sha256((ROOT/'docs/index.html').read_bytes()).hexdigest(),'scope':'Real engine/DOM, normal-speed fixed-step encounter; not hardware FPS, listening, human difficulty or duration evidence','outputs':records}
(ROOT/f'design/CAPTURES-PRODUCTION-1.9-{args.label}.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print('Captured',args.label,len(records),'actual production views')
