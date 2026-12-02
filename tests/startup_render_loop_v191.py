"""Native RAF startup regression: scroll menu, start game, inspect real pixels.

No requestAnimationFrame replacement or manual game update/render call. Software
Chromium verifies this lifecycle, not physical Safari/device performance.
"""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import argparse,json,hashlib,subprocess,sys,datetime
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from browser_checks import install_csp_wait
install_csp_wait()
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--baseline',action='store_true');parser.add_argument('--public',action='store_true');parser.add_argument('--scenario',choices=['phone','desktop','phone-landscape']);args=parser.parse_args()
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'docs')));Thread(target=server.serve_forever,daemon=True).start()
version=(ROOT/'VERSION').read_text().strip();proof_version='1.9.1' if args.baseline else version.split('-')[0];proof_prefix='r'+proof_version.replace('.','');rows=[];complete=False
scenarios=[('phone',390,844,3,'standard')] if args.baseline else [('phone',390,844,3,'standard'),('desktop',1000,700,1,'standard'),('phone-landscape',844,390,3,'light')]
if args.scenario:scenarios=[s for s in scenarios if s[0]==args.scenario]
artifacts=ROOT/(f'design/preuves/{proof_version}/public' if args.public else 'docs/previews');artifacts.mkdir(parents=True,exist_ok=True)
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
  for name,width,height,dpr,quality in scenarios:
   ctx=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=dpr,is_mobile=name.startswith('phone'),has_touch=name.startswith('phone'));page=ctx.new_page();page.set_default_timeout(60000);errors=[];missing=[]
   page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:missing.append(r.url) if r.status>=400 else None)
   html=(ROOT/'docs/index.html').read_bytes()
   if args.baseline:
    html=subprocess.check_output(['git','show','bd1a478:docs/index.html'],cwd=ROOT)
    page.route('**/index.html?**',lambda route:route.fulfill(content_type='text/html',body=html))
   url=('https://mativ117.github.io/royaumes-eclipse/docs/index.html' if args.public else f'http://127.0.0.1:{server.server_port}/index.html')+'?v='+version
   page.goto(url);print(name,'loaded',flush=True);page.wait_for_function('typeof avatarRuntime!=="undefined"&&avatarRuntime.status==="ready"',polling=50,timeout=60000)
   print(name,'assets ready',flush=True)
   preview_pixels=None
   if not args.baseline:
    page.locator('#heroPreviewStage').scroll_into_view_if_needed();page.wait_for_function('heroPreviewRuntime.readyHero===hero&&heroPreviewActive()',polling=50,timeout=60000)
    preview=page.locator('.hero-preview-frame').element_handle().content_frame();preview.wait_for_function('window.reviewReady&&reviewActive&&last>0',polling=50,timeout=60000)
    preview_pixels=preview.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>{const gl=renderer.getContext(),samples=[];for(const [x,y]of[[.25,.25],[.5,.5],[.7,.65]]){const a=new Uint8Array(4);gl.readPixels(Math.floor(gl.drawingBufferWidth*x),Math.floor(gl.drawingBufferHeight*y),1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);samples.push([...a]);}resolve({pixels:samples,model:!!model,calls:renderer.info.render.calls,lost:gl.isContextLost()});}));")
    assert preview_pixels['model'] and preview_pixels['calls']>0 and not preview_pixels['lost'] and any(max(p[:3])>22 and p[3]>0 for p in preview_pixels['pixels']),preview_pixels
    if name=='phone':page.screenshot(path=str(artifacts/f'{proof_prefix}-phone-preview-after.png'))
   print(name,'preview checked',flush=True)
   # Scrolling away from the studio is a real menu action. It lets the world
   # loop run while campaign is still null, independent of IO loading order.
   page.evaluate('document.querySelector("#menu").scrollTop=document.querySelector("#menu").scrollHeight')
   page.wait_for_function('!heroPreviewActive()',polling=50)
   before=page.evaluate('({last,campaignNull:campaign===null,contextLost:renderer.getContext().isContextLost()})');page.wait_for_timeout(450)
   menu=page.evaluate('({last,campaignNull:campaign===null,contextLost:renderer.getContext().isContextLost()})')
   page.select_option('#quality',quality,force=True);page.click('#start');page.wait_for_function('state==="playing"',polling=50);started=page.evaluate('({t,last,accumulator})');
   if not args.baseline:page.wait_for_function('(q)=>t>q+.03',arg=started['t'],polling=100,timeout=60000)
   else:page.wait_for_timeout(1200)
   game=page.evaluate('({t,last,accumulator,hitPause,state,contextLost:renderer.getContext().isContextLost(),passes:presentation.stats.postPasses??null,sceneCalls:presentation.stats.sceneCalls??null})')
   pixels=page.evaluate('''()=>new Promise(resolve=>requestAnimationFrame(()=>{const gl=renderer.getContext(),samples=[];for(const [x,y]of[[.15,.25],[.5,.4],[.85,.65],[.5,.8]]){const a=new Uint8Array(4);gl.readPixels(Math.floor(gl.drawingBufferWidth*x),Math.floor(gl.drawingBufferHeight*y),1,1,gl.RGBA,gl.UNSIGNED_BYTE,a);samples.push([...a]);}resolve(samples);}));''')
   nonblank=any(max(pixel[:3])>22 and pixel[3]>0 for pixel in pixels)
   output=artifacts/f'{proof_prefix}-{name}-{"before" if args.baseline else "after"}.png'
   page.screenshot(path=str(output));healthy=menu['last']>before['last'] and game['t']>started['t']+.03 and (game['sceneCalls']or 0)>0 and nonblank and not game['contextLost'] and not errors
   row={'scenario':name,'viewport':[width,height],'device_scale_factor':dpr,'quality':quality,'html_sha256':hashlib.sha256(html).hexdigest(),'menu_before':before,'menu_after':menu,'game_start':started,'preview':preview_pixels,'game_after':game,'pixels':pixels,'healthy':healthy,'errors':errors,'missing':missing,'screenshot':output.relative_to(ROOT).as_posix(),'image_sha256':hashlib.sha256(output.read_bytes()).hexdigest()};rows.append(row);print(name,'healthy',healthy,'errors',errors,flush=True)
   if args.baseline:assert not healthy and any('trialModels' in e for e in errors),row
   else:assert healthy and not missing,row
   # Native movement must still advance after the first frame; menus/RAF only
   # tests previously missed this complete menu->playing path.
   if not args.baseline:
    pos=page.evaluate('({x:p.x,z:p.z})');page.keyboard.down('ArrowLeft');page.wait_for_timeout(350);page.keyboard.up('ArrowLeft');assert page.evaluate('(q)=>Math.hypot(p.x-q.x,p.z-q.z)>.03',pos)
    page.evaluate('pause()');assert page.evaluate('state==="paused"');page.click('#resume');page.wait_for_function('state==="playing"',polling=50)
   ctx.close()
  browser.close();complete=True
finally:
 server.shutdown();server.server_close()
 report={'version':'1.9-rc1' if args.baseline else version,'captured_at_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'source':'public' if args.public else 'local','status':('BASELINE_EXPECTED_FAILURE_CONFIRMED' if args.baseline else 'PASS') if complete else 'FAIL','scope':'Native game RAF, real menu/start/movement, software WebGL pixels; no physical Safari or device FPS claim','scenarios':rows}
 folder=ROOT/f'design/preuves/{proof_version}';folder.mkdir(parents=True,exist_ok=True);(folder/('startup-baseline.json' if args.baseline else 'startup-public.json' if args.public else 'startup-fixed.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print('CONFIRMED old startup failure' if args.baseline else 'PASS native RAF startup and real rendered world in all tested layouts')
