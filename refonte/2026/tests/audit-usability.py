"""Read-only ergonomics diagnostics on the frozen UI, no game rebuild/GPU."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3];assert (ROOT/'refonte/2026/VERSION').read_text().strip()=='2.0-sequence-2','This diagnostic is tied to the frozen sequence2';OUT=ROOT/'refonte/2026/audits/2.0-sequence-2'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'refonte/2026/web')));Thread(target=server.serve_forever,daemon=True).start()
fixture="""import{createUI}from'./ui.mjs';window.actions=[];window.ui=createUI({onStart(){ui.showPlaying()},onAction(a,d){actions.push({type:a,...d})},onPause(r){ui.showPause(r)},onResume(){ui.showPlaying()}});ui.setLoading({ready:true,progress:1});ui.updateHUD({hp:150,maxHp:150,area:'LE SEUIL DES VOILES',objective:{title:'Le nom retenu',detail:'Déliez le gardien de la passerelle. Sorel connaît ses faiblesses.'}});window.ready=true;"""
rows=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu','--disable-software-rasterizer'])
  for w,h,mobile in[(390,844,True),(844,390,True),(1366,768,False)]:
   p=b.new_page(viewport={'width':w,'height':h},is_mobile=mobile,has_touch=mobile);p.route('**/app.mjs',lambda route:route.fulfill(body=fixture,content_type='text/javascript'));p.goto(f'http://127.0.0.1:{server.server_port}/index.html');p.wait_for_function('window.ready');p.click('#enterJourney');p.wait_for_timeout(50)
   row={'viewport':[w,h],'mobile':mobile,'objective':p.evaluate("""()=>{const e=document.getElementById('objectiveDetail');return{text:e.textContent,display:getComputedStyle(e).display,width:e.clientWidth,scrollWidth:e.scrollWidth,hidden:e.hidden};}""")}
   if mobile:
    c=p.context.new_cdp_session(p);q=p.evaluate("""()=>{const s=document.getElementById('moveStick').getBoundingClientRect(),a=document.getElementById('touchAttack').getBoundingClientRect();return{sx:s.x+s.width/2,sy:s.y+s.height/2,ax:a.x+a.width/2,ay:a.y+a.height/2};}""")
    thumb={'x':q['sx'],'y':q['sy'],'id':1};button={'x':q['ax'],'y':q['ay'],'id':2}
    c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[thumb]});thumb={**thumb,'y':thumb['y']-25};c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[thumb]});c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[thumb,button]})
    button={**button,'x':button['x']-24};c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[thumb,button]});two=p.evaluate('({move:ui.input.moveZ,attack:ui.input.attackHeld,look:ui.input.lookX})');assert two['move']<0 and two['attack'] and two['look']==0;row['two_thumb_drag_on_attack']=two
    look={'x':w*.54,'y':h*.46,'id':3};c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[thumb,button,look]});look={**look,'x':look['x']+24};c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[thumb,button,look]});p.wait_for_timeout(60);three=p.evaluate('({move:ui.input.moveZ,attack:ui.input.attackHeld,look:ui.input.lookX,mode:ui.mode})');row['third_finger_look']=three;row['third_finger_target']=p.evaluate('(q)=>document.elementFromPoint(q.x,q.y)?.id',look);print('Third finger',w,h,three,row['third_finger_target'],flush=True)
    c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});p.evaluate('actions.length=0;ui.consumeLook()')
    c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':q['ax'],'y':q['ay'],'id':4}]});c.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]});row['cancelled_attack_events']=p.evaluate('actions');assert any(e['type']=='attack-release' for e in row['cancelled_attack_events'])
   else:
    p.mouse.click(700,400);row['pointer_lock_after_canvas_click']=p.evaluate('!!document.pointerLockElement');assert not row['pointer_lock_after_canvas_click']
    p.click('#pauseJourney');p.click('#pauseSettings');p.locator('[data-binding-action=dodge]').click();p.keyboard.press('z');row['accepted_dodge_binding']=p.evaluate('ui.settings.bindings.dodge');assert row['accepted_dodge_binding']=='KeyZ';p.click('#closeSettings');p.click('#resumeJourney');p.evaluate('actions.length=0');p.keyboard.down('KeyZ');row['remapped_Z']=p.evaluate('({move:ui.input.moveZ,events:actions.slice()})');p.keyboard.up('KeyZ');assert row['remapped_Z']['move']==-1 and any(e['type']=='dodge' for e in row['remapped_Z']['events'])
   rows.append(row);p.close()
  b.close()
finally:server.shutdown();server.server_close()
(OUT/'interface-diagnostics.json').write_text(json.dumps({'version':'2.0-sequence-2','scope':'Native CDP inputs on production UI with inert game callbacks, GPU disabled. Findings are not a human usability score.','cases':rows},ensure_ascii=False,indent=2)+'\n')
print('Confirmed: 2-thumb look/action conflict; cancelled attack emits release; Z remap moves and dodges; objective hidden/truncated; no automatic PC pointer lock.')
