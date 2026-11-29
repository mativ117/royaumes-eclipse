"""Actual authored atlases, native tone mapping and compact tools in the game."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import json,sys
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from browser_checks import install_csp_wait
install_csp_wait()
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'docs')));Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
  page=browser.new_page(viewport={'width':1000,'height':700});page.add_init_script('requestAnimationFrame=()=>0');errors=[];console=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:console.append(e.text) if e.type=='error' else None)
  page.goto(f'http://127.0.0.1:{server.server_port}/index.html?hero=lame');page.wait_for_function('avatarRuntime.status==="ready"&&enemyDirectionV16.status==="ready"',polling=50)
  page.evaluate("async()=>{for(const id of Object.keys(HERO_DEFS))if(id!=='eclipse'||Object.hasOwn(HERO_DEFS,id))await ensureHeroModel(id);return true;}")
  atlases=page.evaluate('''()=>{
   const rows=[],check=(root,id)=>{const maps=new Set();root.traverse(o=>{if(o.isMesh)for(const m of(Array.isArray(o.material)?o.material:[o.material]))if(m.map){if(m.map.colorSpace!==THREE.LinearSRGBColorSpace)throw Error(id+' base colour decoded twice');maps.add(m.map.name);if(m.normalMap?.colorSpace!==THREE.NoColorSpace||m.roughnessMap?.colorSpace!==THREE.NoColorSpace)throw Error(id+' data maps were retagged');}});if(!maps.size)throw Error('Missing real atlas '+id);rows.push({id,maps:[...maps]});};
   for(const [id,a]of Object.entries(avatarRuntime.heroes))check(a.root,id);check(creatureReference.template,'warden');for(const [id,a]of Object.entries(enemyDirectionV16.templates))check(a.root,id);return rows;
  }''')
  assert len(atlases)==14,atlases
  page.click('#start');page.wait_for_function('state==="playing"',polling=50)
  page.click('#interfaceToolsButtonV18');assert page.locator('#inputSettingsButton').is_visible()
  page.click('#inputSettingsButton');assert page.evaluate('state==="input-settings"');page.keyboard.press('Escape');page.wait_for_function('state==="playing"',polling=50)
  assert page.locator('#interfaceToolsButtonV18').evaluate('(e)=>document.activeElement===e')
  page.select_option('#quality','light',force=True)
  page.evaluate('soundOn=false;p.inv=999;for(let i=0;i<10;i++)update(1/60);frame(last+1)')
  # A real neutral reference isolates transfer functions from lights/artistry.
  page.evaluate('''()=>{
   for(const child of [...scene.children])scene.remove(child);scene.background=new THREE.Color(0);scene.fog=null;
   camera.position.set(0,0,3);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
   const material=new THREE.MeshBasicMaterial({color:new THREE.Color().setRGB(.18,.18,.18),toneMapped:true});
   scene.add(new THREE.Mesh(new THREE.PlaneGeometry(20,20),material));localProfile.settings.reduced=true;
  }''')
  samples={}
  for preset in ['light','standard']:
   page.select_option('#quality',preset,force=True)
   samples[preset]=page.evaluate('''()=>{renderPresentation();const gl=renderer.getContext(),pixel=new Uint8Array(4);gl.readPixels(Math.floor(gl.drawingBufferWidth/2),Math.floor(gl.drawingBufferHeight/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);return{pixel:[...pixel],passes:presentation.stats.postPasses,hdr:presentation.pipeline.hdr,output:renderer.outputColorSpace,tone:renderer.toneMapping,exposure:renderer.toneMappingExposure};}''')
  assert all(abs(a-b)<=3 for a,b in zip(samples['light']['pixel'][:3],samples['standard']['pixel'][:3])),samples
  assert samples['light']['passes']==0 and samples['standard']['passes']==3 and samples['standard']['hdr'],samples
  assert samples['light']['output']==samples['standard']['output']=='srgb'
  assert not errors,errors;assert not console,console;browser.close()
finally:server.shutdown();server.server_close()
Path('/tmp/quality-integration-v18-report.json').write_text(json.dumps({'atlases':atlases,'reference_render':samples},indent=2)+'\n')
print('PASS quality GPU: all14 actual atlases linear, data maps intact, tool focus, native output parity on rendered neutral target and HDR/light compilation.')
