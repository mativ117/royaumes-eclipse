from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]/'web'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
fixture="""import{createUI}from'./ui.mjs';window.actions=[];window.pauses=[];window.changes=[];window.ui=createUI({onStart(){ui.showPlaying()},onContinue(){actions.push(['continue']);ui.showPlaying()},onBeginEncounter(){actions.push(['lesson-start']);ui.showPlaying()},onAction(a,d){actions.push([a,d])},onPause(r){pauses.push(r);ui.showPause(r)},onResume(){ui.showPlaying()},onRestart(){ui.showPlaying()},onSettings(s){changes.push(s)}});ui.setLoading({ready:true,progress:1});ui.updateHUD({hp:125,maxHp:125,area:'Le Passage des noms',objective:{title:'Retrouvez ce qui retient Lise.',detail:'Approcher Iria.'},interaction:{id:'fil',label:'Examiner l’attache'},subtitle:{speaker:'Iria',text:'Lise. C’est son nom. Hier, elle l’ouvrait.'}});window.ready=true;"""
rows=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu','--disable-software-rasterizer'])
  for w,h,mobile in[(320,568,True),(390,844,True),(844,390,True),(1366,768,False),(1920,1080,False),(1024,768,False)]:
   page=b.new_page(viewport={'width':w,'height':h},is_mobile=mobile,has_touch=mobile);page.set_default_timeout(10000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.route('**/app.mjs',lambda route:route.fulfill(body=fixture,content_type='text/javascript'));page.goto(f'http://127.0.0.1:{server.server_port}/index.html');page.wait_for_function('window.ready');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert page.locator('#enterJourney').is_enabled();page.click('#enterJourney');page.wait_for_function('ui.mode==="playing"');page.wait_for_timeout(50)
   boxes=page.evaluate("""()=>{const rect=id=>{const r=document.getElementById(id).getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};return{hud:document.querySelector('.status-block').getBoundingClientRect().toJSON(),subtitle:rect('subtitle'),interaction:rect('interaction'),pause:rect('pauseJourney'),stick:rect('moveStick'),buttons:['touchAttack','touchGuard','touchDodge','touchPower'].map(rect)}}""")
   assert boxes['hud']['height']<=110,(w,h,boxes)
   assert boxes['subtitle']['y']>=boxes['hud']['bottom']+5,(w,h,boxes)
   assert boxes['pause']['w']>=44 and boxes['pause']['h']>=44
   if mobile:
    def overlap(a,c):return a['x']<c['right'] and a['right']>c['x'] and a['y']<c['bottom'] and a['bottom']>c['y']
    controls=boxes['buttons']+[boxes['stick']]
    for i,r in enumerate(controls):
     assert r['w']>=44 and r['h']>=44,(w,h,r)
     for other in controls[i+1:]:assert not overlap(r,other),(w,h,r,other)
     assert not overlap(r,boxes['interaction']),(w,h,r,boxes['interaction'])
   page.keyboard.down('ArrowUp');assert page.evaluate('ui.input.moveZ<-.9');page.keyboard.up('ArrowUp');assert page.evaluate('ui.input.moveZ===0')
   page.keyboard.press('Space');assert page.evaluate('actions.some(([a])=>a==="dodge")')
   if mobile and w==390:
    cdp=page.context.new_cdp_session(page);r=boxes['stick'];ax=boxes['buttons'][0]['x']+boxes['buttons'][0]['w']/2;ay=boxes['buttons'][0]['y']+boxes['buttons'][0]['h']/2;sx=r['x']+r['w']/2;sy=r['y']+r['h']/2
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':sx,'y':sy,'id':1}]})
    cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':sx+28,'y':sy,'id':1}]})
    assert page.evaluate('ui.input.moveX>.5')
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':sx+28,'y':sy,'id':1},{'x':ax,'y':ay,'id':2}]})
    assert page.evaluate('ui.input.attackHeld&&ui.input.moveX>.5&&ui.mode==="playing"&&pauses.length===0')
    page.evaluate("window.dispatchEvent(new FocusEvent('blur'))")
    page.wait_for_timeout(160)
    assert page.evaluate('ui.input.attackHeld&&ui.input.moveX>.5&&ui.mode==="playing"&&pauses.length===0'),'Visible mobile blur interrupts a held joystick'
    page.evaluate("document.querySelector('#world').dispatchEvent(new FocusEvent('blur',{bubbles:true}))")
    assert page.evaluate('ui.mode==="playing"&&ui.input.moveX>.5'),'Element focus must not pause the game'
    page.evaluate('ui.consumeLook()');drag_attack={'x':ax-24,'y':ay,'id':2};cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':sx+28,'y':sy,'id':1},drag_attack]});page.wait_for_timeout(40);assert page.evaluate('ui.input.lookX< -20&&ui.input.attackHeld&&ui.input.moveX>.5'),'Two thumbs must move, charge and look simultaneously'
    page.evaluate('actions.length=0');cdp.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]});assert page.evaluate('!ui.input.attackHeld&&ui.input.moveX===0&&actions.some(([a])=>a==="attack-cancel")&&!actions.some(([a])=>a==="attack-release")'),'Cancelled gesture cannot release an attack'
    page.evaluate('ui.consumeLook()')
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':300,'y':340,'id':3}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':328,'y':350,'id':3}]});assert page.evaluate('ui.input.lookX>=27&&ui.input.lookY>=9&&pauses.length===0');cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':sx,'y':sy,'id':4}]});cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':sx+2,'y':sy,'id':4}]});assert page.evaluate('ui.input.moveX===0'),'Thumb jitter must stay in the dead zone'
    cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':sx+28,'y':sy,'id':4}]});assert page.evaluate('ui.input.moveX>.5');cdp.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]});assert page.evaluate('ui.input.moveX===0&&!ui.input.attackHeld&&ui.mode==="playing"'),'Cancelled touch must release without a pause'
    page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))");assert page.evaluate('ui.mode==="paused"&&pauses.at(-1)==="hidden"');page.evaluate("delete document.hidden");page.click('#resumeJourney')
   if not mobile:
    page.evaluate("document.querySelector('#world').dispatchEvent(new FocusEvent('blur',{bubbles:true}))");page.wait_for_timeout(160);assert page.evaluate('ui.mode==="playing"'),'An element blur is not a window focus loss'
    page.evaluate("Object.defineProperty(document,'hasFocus',{configurable:true,value:()=>false});window.dispatchEvent(new FocusEvent('blur'))");page.wait_for_timeout(180);assert page.evaluate('ui.mode==="paused"&&pauses.at(-1)==="blur"');page.evaluate("delete document.hasFocus");page.click('#resumeJourney')
   page.click('#pauseJourney');page.click('#pauseSettings');assert page.locator('#settingsDialog').evaluate('(e)=>e.open')
   page.locator('[data-binding-action=dodge]').click();page.keyboard.press('l');assert page.evaluate('ui.settings.bindings.dodge==="KeyL"')
   page.locator('#volumeSetting').fill('0');page.locator('#volumeSetting').dispatch_event('input');assert page.evaluate('ui.settings.volume===0')
   page.keyboard.press('Escape');assert not page.locator('#settingsDialog').evaluate('(e)=>e.open');page.click('#resumeJourney');count=page.evaluate('actions.filter(([a])=>a==="dodge").length');page.keyboard.press('l');assert page.evaluate('actions.filter(([a])=>a==="dodge").length')==count+1
   page.click('#pauseJourney');page.click('#pauseSettings');page.locator('[data-binding-action=dodge]').click();page.keyboard.press('z');page.click('#closeSettings');page.click('#resumeJourney');page.keyboard.down('KeyZ');assert page.evaluate('ui.input.moveZ===0&&actions.at(-1)[0]==="dodge"'),'A remapped Z cannot also be its old movement alias';page.keyboard.up('KeyZ')
   page.click('#objectiveHelp');assert page.locator('#objectiveDialog').evaluate('(e)=>e.open');assert page.locator('#objectiveComplete').text_content()=='Approcher Iria.';page.keyboard.press('Escape');assert page.evaluate('ui.mode==="playing"')
   assert page.locator('#objectiveDetail').evaluate('(e)=>getComputedStyle(e).display!=="none"'),'Landscape must keep the actionable objective'
   page.evaluate("ui.updateHUD({target:{name:'Gardien du nom',hp:150,maxHp:150,posture:40,maxPosture:60,locked:true},lessonAvailable:true})");assert page.locator('#targetLock').is_visible();assert page.locator('.status-block').bounding_box()['height']<=160,'Combat HUD must remain compact';assert '40/60' in page.locator('#targetValues').text_content();page.click('#objectiveHelp');assert page.locator('#beginEncounter').is_visible();page.click('#beginEncounter');assert page.evaluate('ui.mode==="playing"&&actions.some(([a])=>a==="lesson-start")');page.evaluate('ui.updateHUD({target:null,lessonAvailable:false})')
   page.click('#readSubtitle');assert page.locator('#readingDialog').evaluate('(e)=>e.open');assert page.locator('#readingText').text_content()=='Lise. C’est son nom. Hier, elle l’ouvrait.';page.keyboard.press('Escape');assert page.evaluate('ui.mode==="playing"')
   page.evaluate("ui.showMenu();ui.setResumeAvailable(true,'Reprendre après le serment →')");assert page.locator('#continueJourney').is_visible();page.click('#continueJourney');assert page.evaluate('actions.some(([a])=>a==="continue")&&ui.mode==="playing"')
   page.evaluate("ui.setError({message:'Échec de test',retry:()=>actions.push(['retry'])});ui.showMenu()");assert page.locator('#enterJourney').is_enabled();page.click('#enterJourney');assert page.evaluate('actions.some(([a])=>a==="retry")')
   assert not errors,errors;rows.append({'size':[w,h],'touch':mobile,'rectangles':boxes,'native_inputs':'PASS','focus_regression':'visible touch blur keeps movement; element blur ignored; real visibility and desktop focus loss pause' });page.close()
  legacy=b.new_page();legacy.route('**/app.mjs',lambda route:route.fulfill(body=fixture,content_type='text/javascript'));legacy.add_init_script("try{localStorage.setItem('royaumes-eclipse-refonte-ui-v1',JSON.stringify({version:1,quality:'light',volume:.2,bindings:{up:'KeyI',down:'KeyS',left:'KeyA',right:'KeyD',attack:'KeyJ',guard:'KeyK',dodge:'KeyR',power:'KeyE',interact:'KeyF'}}))}catch{}");legacy.goto(f'http://127.0.0.1:{server.server_port}/index.html');legacy.wait_for_function('window.ready');assert legacy.evaluate('ui.settings.bindings.up==="KeyI"&&ui.settings.bindings.dodge==="KeyR"&&ui.settings.bindings.target==="KeyT"&&ui.settings.quality==="light"&&ui.settings.volume===.2');legacy.close()
  mouse=b.new_page(viewport={'width':1100,'height':750});mouse.route('**/app.mjs',lambda route:route.fulfill(body=fixture,content_type='text/javascript'));mouse.goto(f'http://127.0.0.1:{server.server_port}/index.html');mouse.wait_for_function('window.ready');mouse.click('#frontSettings');mouse.select_option('#cameraSetting','captured');mouse.click('#closeSettings');mouse.click('#enterJourney');mouse.mouse.click(700,400);mouse.wait_for_function('document.pointerLockElement||ui.settings.camera==="drag"');captured=mouse.evaluate('!!document.pointerLockElement')
  if captured:
   mouse.keyboard.press('Escape');mouse.wait_for_function('ui.mode==="paused"');assert not mouse.evaluate('document.pointerLockElement');mouse.click('#resumeJourney')
  else:assert mouse.evaluate('ui.settings.camera==="drag"')
  mouse.close();print('PC mouse capture:', 'native lock / escape / resume passed' if captured else 'explicit drag fallback passed',flush=True)
  b.close()
finally:server.shutdown();server.server_close()
Path('/tmp/passage-ui-dom.json').write_text(json.dumps({'status':'PASS','scope':'GPU disabled DOM/native input, not engine screenshot','cases':rows,'additional':{'mouse_capture':'native' if captured else 'fallback','legacy_settings_preserved':True,'two_thumb_look':True,'cancel_without_release':True,'remap_alias_priority':True,'complete_objectives':True}},ensure_ascii=False,indent=2)+'\n')
print('PASS: six layouts, 44px controls, non-overlap, two-thumb joystick+attack+look, cancel without release, remap aliases, complete objectives, target state, safe lesson and legacy settings, dead zone, cancellation and confirmed background pause, native keys/remap/focus, subtitles, settings, resume and retry; GPU disabled.')
