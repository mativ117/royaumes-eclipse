"""Placed camera reproduction in the true level. Native starts are separate."""
from pathlib import Path
import json,sys,argparse,math
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3];sys.path.insert(0,str(ROOT/'scripts'))
from browser_checks import install_csp_wait
install_csp_wait();ap=argparse.ArgumentParser();ap.add_argument('--before',action='store_true');args=ap.parse_args()
label='avant' if args.before else 'apres';version='2.0-sequence-4' if args.before else (ROOT/'refonte/2026/VERSION').read_text().strip()
proof=ROOT/'refonte/2026/preuves';errors=[];rows=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1100,'height':750},device_scale_factor=1);p.set_default_timeout(120000);p.add_init_script('window.requestAnimationFrame=()=>0');p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 p.goto('http://127.0.0.1:8765/passage-des-noms/?review=1&v='+version);p.wait_for_function('window.passage?.status.ready')
 p.click('#frontSettings');p.select_option('#qualitySetting','light');p.click('#closeSettings');p.click('#enterJourney');p.wait_for_function('passage.state==="playing"')
 for name,pos,yaw in [('poteau',[7.05,0,13.4],math.pi/2),('refuge',[-8.5,0,6.5],-math.pi/2),('monde',[8,3,-30],-1.2),('carillon',[4.9,3,-64],math.pi)]:
  p.evaluate('v=>{passage.review.place("player",{x:v.pos[0],y:v.pos[1],z:v.pos[2]},0);const old=passage.renderInfo.camera.yaw;passage.ui.input.lookX=-(v.yaw-old)/.004;passage.review.draw();for(let i=0;i<45;i++)passage.review.draw();document.documentElement.style.setProperty("--hud-bottom",`${Math.round(document.querySelector(".status-block").getBoundingClientRect().bottom)}px`);}',{'pos':pos,'yaw':yaw})
  data=p.evaluate('({camera:passage.renderInfo.camera,player:passage.combat.getActor("player").position,render:passage.renderInfo})')
  data['case']=name;data['distance']=math.dist(data['camera']['position'],[data['player']['x'],data['player']['y']+1.45,data['player']['z']]);rows.append(data)
  p.screenshot(path=str(proof/'media'/f'{name}-{label}.jpg'),type='jpeg',quality=88)
  if not args.before and name=='poteau':assert data['distance']>6,'A narrow pole must not collapse the camera boom'
 assert not errors and not p.evaluate('passage.failures'),errors
 (proof/'camera-world'/f'{label}.json').write_text(json.dumps({'version':version,'status':'PASS','cases':rows,'errors':errors,'scope':'Same actual level and camera, prescribed placements/yaw, fixed-step review rendering, Light 1100x750/DPR1. Staged views, not native cadence or physical-device performance.'},ensure_ascii=False,indent=2)+'\n')
 b.close();print('PASS camera/world review',label,[(x['case'],round(x['distance'],2)) for x in rows])
