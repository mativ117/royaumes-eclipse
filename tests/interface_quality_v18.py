"""DOM/input/focus checks with actual UI modules; GPU disabled."""
from pathlib import Path
import json, re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
template=(ROOT/'src/template.html').read_text().split('<!-- Three.js')[0]
bootstrap=r'''
let state='playing',mapPreviousState='playing',pauseReason='',last=0,accumulator=0;
let p={hp:150,max:150},hero='rempart',boon='',campaign={trials:{}},journey={level:1,step:0};
let audio=null,soundOn=false;let localProfile={completed:[],settings:{volume:.5,music:.25,reduced:false}},dodgeCalls=0,powerCalls=0,attackCalls=0,pauseCalls=0,clearCalls=0,observing=false;
const keys=new Set(),$=s=>document.querySelector(s),selectedMode=()=>$('#playMode').value;
function clearInputs(){clearCalls++;keys.clear();if(typeof clearRemappedInput==='function')clearRemappedInput();}
function updateSoundscape(){}
function requestDodge(){dodgeCalls++;} function power(){powerCalls++;}function requestAttack(){attackCalls++;}function interact(){}function revealGuide(){}function activateIncarnation(){}
function pause(reason='manual'){pauseCalls++;state='paused';pauseReason=reason;$('#pausePanel').hidden=false;clearInputs();}
function resume(){state='playing';$('#pausePanel').hidden=true;pauseReason='';}
function toggleMap(){if(state==='map'){state=mapPreviousState;$('#mapPanel').hidden=true;}else{mapPreviousState=state;state='map';clearInputs();$('#mapPanel').hidden=false;}}
$('#menu').hidden=true;$('#hud').hidden=false;$('#controls').hidden=false;$('#mobile').classList.add('playing');
$('#mapButton').onclick=toggleMap;$('#closeMap').onclick=toggleMap;$('#pause').onclick=()=>pause();$('#resume').onclick=resume;
$('#helpButton').onclick=()=>{if(state==='playing')pause('guide');$('#helpDialog').showModal();};
$('#closeHelp').onclick=()=>{$('#helpDialog').close();if(state==='paused'&&pauseReason==='guide')resume();};
$('#sound').onclick=()=>$('#sound').setAttribute('aria-pressed',String($('#sound').getAttribute('aria-pressed')!=='true'));
$('#presentation').value='immersive';document.body.classList.add('immersive');
$('#presentation').onchange=()=>document.body.classList.toggle('immersive',$('#presentation').value==='immersive');
$('#trackedTitle').textContent='Le carillon des âmes';$('#trackedAction').textContent='Retrouver les signes de la fresque, puis observer le chant du Carillon.';$('#trackedDistance').textContent='Repère à 24 m';
$('#cooldown').textContent='Bouclier prêt · esquive prête';$('#classMeter').textContent='Fusil de cuivre · Chaleur 47/100';$('#heroIdentity').textContent='Dernier Rempart';$('#pactStatus').textContent='Serment de Braise';$('#runClock').textContent='2:14 · ancre 2';$('#objective').textContent='Chapitre 1 · Retrouver le carillon';
'''
# Early module capture, real focus/input/chronicle code, followed by game keydown.
html=template+'<script>'+bootstrap+'</script>'
for name in ['interface-polish-v18.js','modal-focus.js','input-settings.js','story-audio.js']:
 html+='<script>'+(ROOT/'src'/name).read_text()+'</script>'
html+=r'''<script>
initStoryPresentation();initModalFocus();initInputSettings();initInterfacePolishV18();initInterfacePolishV18();
addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.repeat){if(state==='map')toggleMap();else if(state==='playing')pause();else if(state==='paused')resume();}});
</script></body></html>'''
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu','--disable-software-rasterizer'])
 page=b.new_page(viewport={'width':1366,'height':768});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html);run=page.evaluate
 assert run('interfacePolishV18.initialized&&interfacePolishV18.wide')
 assert page.locator('#interfaceStyleV18').count()==1
 assert page.locator('#interfaceToolsButtonV18').text_content()=='Outils'
 page.click('#interfaceToolsButtonV18');assert run('interfacePolishV18.open&&document.activeElement.id==="chronicleButton"');page.keyboard.press('Escape');assert run('!interfacePolishV18.open&&document.activeElement.id==="interfaceToolsButtonV18"')
 assert run('$("#interfaceHealthV18").textContent==="150/150 PV"&&$("#hp").getAttribute("aria-valuenow")==="150"')
 assert run('$("#interfaceDetailsV18").parentNode.id==="interfaceToolsV18"')
 page.select_option('#presentation','detailed',force=True);assert run('$("#interfaceDetailsV18").open')
 page.select_option('#presentation','immersive',force=True);assert run('$("#interfaceDetailsV18").parentNode.id==="interfaceToolsV18"')
 page.set_viewport_size({'width':1024,'height':768});page.wait_for_timeout(60)
 assert page.locator('#interfaceToolsButtonV18').is_visible()
 page.click('#interfaceToolsButtonV18');assert run('interfacePolishV18.open&&document.activeElement.id==="chronicleButton"')
 old=run('({dodgeCalls,powerCalls,attackCalls,pauseCalls})');page.keyboard.press('Space')
 # Space activates Récit natively instead of dodging.
 assert run('state==="chronicle"&&!interfacePolishV18.open&&dodgeCalls===0')
 page.keyboard.press('Escape');assert run('state==="playing"&&document.activeElement.id==="interfaceToolsButtonV18"'),run('({state,focus:document.activeElement.id,cls:document.body.className,target:interfacePolishV18.screenReturnTarget?.id,storyFocus:storyFocus?.id,open:interfacePolishV18.open})')
 # Opening and closing with Space retains native activation despite remapping guard.
 page.keyboard.press('Space');assert run('interfacePolishV18.open')
 page.keyboard.press('e');assert run('powerCalls===0')
 page.keyboard.press('Escape');assert run('!interfacePolishV18.open&&pauseCalls===0')
 page.keyboard.press('Escape');assert run('state==="paused"&&pauseCalls===1');run('resume()')
 page.click('#interfaceToolsButtonV18');page.click('#inputSettingsButton');assert run('state==="input-settings"&&!interfacePolishV18.open')
 page.keyboard.press('Escape');assert run('state==="playing"&&document.activeElement.id==="interfaceToolsButtonV18"')
 page.click('#interfaceToolsButtonV18');page.click('#helpButton');assert run('$("#helpDialog").open&&!interfacePolishV18.open')
 page.keyboard.press('Escape');assert run('!$("#helpDialog").open&&state==="playing"')
 page.click('#interfaceToolsButtonV18');page.mouse.click(500,350);assert run('!interfacePolishV18.open')
 page.click('#interfaceToolsButtonV18');page.focus('#sound');page.keyboard.press('Tab');assert run('document.activeElement===interfacePolishV18.detailsSummary&&interfacePolishV18.open');page.keyboard.press('Tab');assert run('document.activeElement.id==="pause"&&!interfacePolishV18.open')
 # Remapped labels remain owned by input-settings.
 run('inputBindings.map={code:"KeyK",label:"K"};refreshInputHints()');page.wait_for_timeout(20)
 assert run('$("#mapButton").dataset.shortcutV18==="K"')
 page.keyboard.press('k');assert run('state==="map"');page.keyboard.press('Escape');assert run('state==="playing"')
 # Outils remains available on wide PC; a breakpoint change closes the drawer.
 page.click('#interfaceToolsButtonV18');page.set_viewport_size({'width':1366,'height':768});page.wait_for_timeout(60)
 assert run('!interfacePolishV18.open&&interfacePolishV18.wide&&$("#interfaceToolsButtonV18").textContent==="Outils"&&!$("#interfaceToolsButtonV18").hidden')
 # Detailed disclosure choice is stable on resize.
 page.select_option('#presentation','detailed',force=True);run('$("#interfaceDetailsV18").open=false');page.set_viewport_size({'width':1400,'height':800});page.wait_for_timeout(40)
 assert run('$("#interfaceDetailsV18").parentNode.id==="interfaceToolsV18"&&!$("#interfaceDetailsV18").open')
 # State changes always dismiss the tools, including menu and map.
 page.set_viewport_size({'width':1024,'height':768});page.wait_for_timeout(40);page.click('#interfaceToolsButtonV18');run('state="menu";$("#menu").hidden=false');page.wait_for_timeout(20);assert run('!interfacePolishV18.open');run('state="playing";$("#menu").hidden=true')
 # Both presentations: concise objective/vitality remain visible; full context,
 # weapon and hero details stay accessible in Outils rather than covering play.
 layouts=[]
 for mobile in [False,True]:
  ctx=b.new_context(is_mobile=mobile,has_touch=mobile)
  pg=ctx.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_content(html)
  for width,height in [(390,844),(844,390),(1024,768),(1366,768),(1920,1080),(320,568)]:
   pg.set_viewport_size({'width':width,'height':height})
   for presentation in ['immersive','detailed']:
    pg.select_option('#presentation',presentation,force=True);pg.wait_for_timeout(35)
    data=pg.evaluate('''()=>{const R=s=>{const r=document.querySelector(s).getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}},visible=el=>!el.closest('[hidden]')&&getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden';return{width:innerWidth,height:innerHeight,mobile:matchMedia('(pointer:coarse)').matches,plate:R('.plate'),bar:R('.hudButtons'),boss:R('#bossHUD'),overflow:document.documentElement.scrollWidth>innerWidth,actions:['mapButton','guidePing','interfaceToolsButtonV18','pause'].map(id=>{const el=document.getElementById(id);return{id,hidden:!visible(el),rect:R('#'+id)}}),essentials:['trackedTitle','trackedAction','interfaceHealthV18'].map(id=>({id,visible:visible(document.getElementById(id))})),cooldownInTools:document.getElementById('interfaceToolsV18').contains(document.getElementById('cooldown')),weaponInTools:document.getElementById('interfaceToolsV18').contains(document.getElementById('classMeter')),hp:document.getElementById('interfaceHealthV18').textContent};}''')
    data['presentation']=presentation;layouts.append(data)
    assert not data['overflow'],data
    for action in data['actions']:
     assert not action['hidden'] and action['rect']['height']>=44 and action['rect']['width']>=44,(data,action)
    assert all(e['visible'] for e in data['essentials']),data
    assert data['cooldownInTools']==mobile and data['weaponInTools'] and data['hp']=='150/150 PV',data
    assert data['bar']['right']<=data['width'] and data['bar']['x']>=0,data
    assert data['plate']['right']<=data['width'] and data['plate']['x']>=0,data
    if width>600:assert data['plate']['right']+4<=data['bar']['x'],data
    else:assert data['bar']['bottom']<=data['plate']['y'],data
    if mobile and width<=600 and height>500:assert max(data['plate']['bottom'],data['bar']['bottom'])-min(data['plate']['y'],data['bar']['y'])<=125,data
   if pg.locator('#interfaceToolsButtonV18').is_visible():
    pg.click('#interfaceToolsButtonV18');r=pg.locator('#interfaceToolsV18').bounding_box();assert r['x']>=0 and r['x']+r['width']<=width,r
    assert pg.locator('#interfaceToolsV18 button').count()==4
    assert pg.locator('#classMeter').is_visible() and pg.locator('#cooldown').is_visible()
    assert 'Retrouver les signes de la fresque' in pg.locator('#interfaceObjectiveFullV110').text_content()
    for btn in pg.locator('#interfaceToolsV18 button').all():
     r=btn.bounding_box();assert r['height']>=44 and r['width']>=44,r
    pg.keyboard.press('Escape')
  ctx.close()
 assert not errors,errors
 Path('/tmp/interface-v18-dom-results.json').write_text(json.dumps(layouts,indent=2))
 print('PASS: real template/input/focus/chronicle; idempotence, native keyboard, remap, dismiss, modal focus, 24 viewport/presentation/pointer layouts, 44px targets, compact objective/vitality HUD and full details in Outils, no horizontal overflow; GPU disabled.')
 b.close()
