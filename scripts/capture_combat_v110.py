"""Actual-engine controlled four-second action comparison; not device FPS.
The before side is read directly from the immutable 1.9.1 project archive.
"""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlsplit,unquote
import argparse,json,hashlib,subprocess,tempfile,time,zipfile,mimetypes
from playwright.sync_api import sync_playwright
from browser_checks import install_csp_wait
install_csp_wait();ROOT=Path(__file__).resolve().parents[1]
ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--label',choices=['before','after'],required=True);args=ap.parse_args()
reference=ROOT/'historique/livraisons-zip/royaumes-eclipse-1.9.1-rc1-projet.zip'
archive=zipfile.ZipFile(reference) if args.label=='before' else None
html=archive.read('docs/index.html') if archive else (ROOT/'docs/index.html').read_bytes()
manifest=json.loads(archive.read('docs/version.json') if archive else (ROOT/'docs/version.json').read_bytes())
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if archive is None:return super().do_GET()
  relative=unquote(urlsplit(self.path).path).lstrip('/') or 'index.html'
  if '..' in Path(relative).parts:return self.send_error(404)
  try:data=archive.read('docs/'+relative)
  except KeyError:return self.send_error(404)
  self.send_response(200);self.send_header('Content-type',mimetypes.guess_type(relative)[0] or 'application/octet-stream');self.send_header('Content-length',str(len(data)));self.end_headers();self.wfile.write(data)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'docs')));Thread(target=server.serve_forever,daemon=True).start();outputs=[];errors=[]
try:
 with sync_playwright() as pw,tempfile.TemporaryDirectory(prefix='r10-combat-') as tmp:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
  def start_page(mobile):
   page=browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':960,'height':540},device_scale_factor=1,is_mobile=mobile,has_touch=mobile);page.set_default_timeout(120000)
   page.add_init_script('requestAnimationFrame=()=>0;Math.random=(()=>{let s=1010;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296)})();');page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:{server.server_port}/index.html?hero=rempart');page.wait_for_function('avatarRuntime.status==="ready"',polling=50,timeout=60000);page.click('#start');page.evaluate('soundOn=false;');return page
  def shot(page,name):
   path=ROOT/f'docs/previews/r10-{name}-{args.label}.jpg';page.screenshot(path=str(path),type='jpeg',quality=87);outputs.append({'file':path.relative_to(ROOT).as_posix(),'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
  # Real touch context; the scene is drawn and camera settled before UI proof.
  phone=start_page(True);phone.evaluate('for(let i=0;i<90;i++)updateCameraDirectionV16(1/60);frame(last+17);frame(last+17)');shot(phone,'hud')
  phone.evaluate('noticeUntil=0;document.querySelector("#notice").hidden=true;resetOpeningExperienceV19("start");frame(last+17)');shot(phone,'story');phone.close()
  page=start_page(False);run=page.evaluate;run('skipOpeningNarrativeV19();')
  # Controlled HP lets this show tells and responses rather than ending early;
  # native enemy attack/damage/recovery and player action functions are used.
  run('''for(const e of enemies)cleanupObject(e.root);enemies=[];clearHazards();resetHeroAt(0,-55);p.hp=p.max=400;p.inv=0;aim=targetAim=0;
   window.fixtureEnemies=[spawn(0,-62,'oracle'),spawn(-5,-63.5,'sentinel'),spawn(5,-64,'porter')];for(const e of fixtureEnemies){e.hp=e.max=500;e.alert=10;e.timer=.6;}
   for(let i=0;i<90;i++)updateCameraDirectionV16(1/60);frame(last+17);
   if(typeof setRenderBudgetReviewV110==='function')setRenderBudgetReviewV110(true);
  ''')
  perf=run('''()=>{const old=renderer.info.autoReset;renderer.info.autoReset=false;renderer.info.reset();frame(last+17);const d={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,pixelRatio:renderer.getPixelRatio(),quality};renderer.info.autoReset=old;return d;}''')
  shot(page,'families');dashStart=None;dashEnd=None
  for f in range(96):
   if f==0:run('mouseDown=true')
   if f==15:run('mouseDown=false;power()')
   if f==30:
    dashStart=run('({x:p.x,z:p.z})');run('joy.x=1;joy.y=0;dash();joy.x=0;')
   if f==44:dashEnd=run('({x:p.x,z:p.z,duration:p.dashDuration})')
   if f==54:run('mouseDown=true')
   if f==80:run('mouseDown=false')
   run('frame(last+1000/24)')
   if f in[18,34,72]:shot(page,{18:'bastion',34:'dodge',72:'shot'}[f])
   page.screenshot(path=f'{tmp}/{f:04}.jpg',type='jpeg',quality=80)
  run('mouseDown=false;clearInputs();');video=ROOT/f'docs/previews/r10-combat-{args.label}.mp4';subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','24','-i',tmp+'/%04d.jpg','-c:v','libx264','-preset','fast','-crf','24','-pix_fmt','yuv420p','-movflags','+faststart',str(video)],check=True);outputs.append({'file':video.relative_to(ROOT).as_posix(),'sha256':hashlib.sha256(video.read_bytes()).hexdigest(),'seconds':4,'playback_fps':24,'fixed_game_frame_ms':1000/24,'audio':False})
  end=run('({state,t,hp:p.hp,enemies:fixtureEnemies.map(e=>({type:e.type,hp:e.hp})),contacts:combatFeedbackV17.stats.contacts,blocks:combatFeedbackV17.stats.blocks})');assert end['state']=='playing',end;assert not errors,errors;browser.close()
finally:
 server.shutdown();server.server_close()
 if archive:archive.close()
report={'version':manifest['version'],'captured_at_utc':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'html_sha256':hashlib.sha256(html).hexdigest(),'reference_archive':reference.relative_to(ROOT).as_posix() if args.label=='before' else None,'scope':'Actual engine; fixed24Hz game-frame timestamps, normal-speed4s playback. Controlled HP400/player and500/enemies, not human balance/device FPS/listening proof.','viewport_combat':[960,540],'viewport_UI':[390,844],'UI_touch_context':True,'UI_camera_settle_steps':90,'UI_warmup_frames':2,'full_frame_render_work':perf,'dodge_start':dashStart,'dodge_end':dashEnd,'outcome':end,'outputs':outputs}
(ROOT/f'design/CAPTURES-COMBAT-1.10-{args.label}.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print('Captured',args.label,perf,end,flush=True)
