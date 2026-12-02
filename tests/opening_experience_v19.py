"""Real menu/hero-preview/input modules, simulated progression, no WebGL renderer."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
template=(ROOT/'src/template.html').read_text().split('<!-- Three.js')[0]
bootstrap=r'''
const $=s=>document.querySelector(s),ROYAUMES_VERSION='1.9-test',keys=new Set();
let state='menu',hero='rempart',boon='',p=null,campaign={trials:{escort:{done:false},bells:{done:false}}},journey={level:1,step:0,route:''},battle=null,enemies=[],boss=null;
let last=0,accumulator=0,pauseReason='',partyLoading=false,observing=false,audio=null,soundOn=false;
let dodgeCalls=0,powerCalls=0,attackCalls=0,startCalls=0,clearCalls=0;
let lanSession={peer:null,remote:null},avatarRuntime={status:'ready',heroes:{}};
const EclipseLanPeer={supported:()=>false},EclipseLanProtocol={MAX_PACKET_BYTES:10000};
function lanActive(){return false;} function closeLanSession(){}
function selectedMode(){return $('#playMode').value||'solo';}
function clearInputs(){keys.clear();clearCalls++;if(typeof clearRemappedInput==='function')clearRemappedInput();}
function readRun(){return null;}function applyHero(){for(const b of document.querySelectorAll('[data-hero]'))b.setAttribute('aria-pressed',String(b.dataset.hero===hero));}
function trialActive(){return true;}function releaseMenuFocus(){document.activeElement?.blur();}
function start(){startCalls++;p={x:0,z:23,hp:150,max:150};boon='';journey={level:1,step:0,route:''};campaign={trials:{escort:{done:false},bells:{done:false}}};state='playing';$('#menu').hidden=true;$('#pausePanel').hidden=true;$('#hud').hidden=false;$('#mobile').classList.add('playing');}
function requestDodge(){dodgeCalls++;}function requestAttack(){attackCalls++;}function power(){powerCalls++;}
function interact(){}function revealGuide(){}function activateIncarnation(){}function persistNothing(){}
function beginBattle(){}function beginDuelMatch(){return Promise.resolve();}function setupLocalParty(){}
function pause(){state='paused';$('#pausePanel').hidden=false;}function resume(){state='playing';$('#pausePanel').hidden=true;}
function toggleMap(){state=state==='map'?'playing':'map';$('#mapPanel').hidden=state!=='map';}
function enterChapter(level,step=0){journey={level,step,route:''};campaign.trials={escort:{done:false},bells:{done:false}};state='playing';}
'''
html=template+'<script>'+bootstrap+'</script>'
for name in ['lore-v19.js','opening-experience-v19.js','interface-polish-v18.js','roster.js','complete-ui.js','session-ui.js','story-audio.js','modal-focus.js','input-settings.js','hero-preview.js']:
 html+='<script>'+(ROOT/'src'/name).read_text()+'</script>'
html+=r'''<script>
for(const id of Object.keys(HERO_DEFS))avatarRuntime.heroes[id]={};
initCompleteUI();initStoryPresentation();initModalFocus();initInputSettings();initHeroPreview();initSessionUI();initInterfacePolishV18();initOpeningExperienceV19();initOpeningExperienceV19();
$('#start').onclick=beginCompleteRun;$('#pause').onclick=pause;
addEventListener('keydown',e=>{if(state==='playing'&&e.key==='Escape')pause();});
</script></body></html>'''
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu','--disable-software-rasterizer'])
 page=browser.new_page(viewport={'width':1366,'height':900});errors=[];page.on('pageerror',lambda error:errors.append(str(error)));page.set_content(html);run=page.evaluate
 assert run('openingExperienceV19.initialized')
 assert page.locator('#openingStyleV19').count()==1
 assert page.locator('[data-hero]').count()==11
 assert page.locator('[data-hero=eclipse]').is_disabled()
 for id in ['start','continueJourney','continueRun','heroPreviewPlay','heroPreviewStage','chapterSelect','playMode','profileName','volume','quality','presentation','exportSave','importSave','inputSettingsMenuButton','storyMenuOpen','duelOptions','lanPanel']:
  assert page.locator('#'+id).count()==1,id
 assert run('$("#start").onclick===beginCompleteRun&&$("#heroPreviewPlay").onclick!==null')
 page.click('[data-hero=lame]');assert run('hero==="lame"&&heroPreviewRuntime.selected==="lame"&&$("#heroPreviewName").textContent===HERO_DEFS.lame.name')
 assert 'Trancher' in page.locator('#openingMotiveV19').text_content()
 run('localProfile.secret=[true,true,true];buildHeroGallery();refreshProfileUI()');page.click('[data-hero=eclipse]');assert run('hero==="eclipse"&&heroPreviewRuntime.selected==="eclipse"')
 page.click('[data-opening-chapter="3"]');assert run('$("#chapterSelect").value==="3"');assert 'lanterne' in page.locator('#openingFirstStepV19').text_content()
 page.click('#openingModesV19 summary');page.select_option('#playMode','duel');assert page.locator('#openingChaptersV19').is_hidden() and page.locator('#duelOptions').is_visible()
 page.select_option('#playMode','solo');assert page.locator('#openingChaptersV19').is_visible()
 page.click('#openingProfileButtonV19');assert run('$("#openingProfileV19").open&&document.activeElement.tagName==="SUMMARY"')
 page.click('#openingComfortButtonV19');assert run('$("#openingComfortV19").open')
 page.click('#inputSettingsMenuButton');assert run('state==="input-settings"');page.keyboard.press('Escape');assert run('state==="menu"&&document.activeElement.id==="inputSettingsMenuButton"')
 page.click('#storyMenuOpen');assert run('state==="chronicle"');page.keyboard.press('Escape');assert run('state==="menu"')
 layouts=[]
 for width,height in [(320,568),(390,844),(680,800),(844,390),(1024,768),(1366,768),(1920,1080)]:
  page.set_viewport_size({'width':width,'height':height})
  page.wait_for_timeout(30)
  data=run('''()=>{const r=el=>{const b=el.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height}};return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth,menuOverflow:document.querySelector('#menu').scrollWidth>innerWidth,stage:r(document.querySelector('#heroPreviewStage')),targets:[...document.querySelectorAll('#menu button,#menu summary,#menu select')].filter(el=>!el.disabled&&!el.closest('[hidden]')&&getComputedStyle(el).display!=='none'&&!el.classList.contains('opening-source-v19')&&el.getClientRects().length).map(el=>({id:el.id||el.dataset.hero||el.dataset.openingChapter||el.textContent.slice(0,20),...r(el)}))}}''')
  assert not data['overflow'] and not data['menuOverflow'],data
  for target in data['targets']:
   assert target['height']>=44 and target['width']>=44,(width,height,target)
   assert target['left']>=0 and target['right']<=width+1,(width,height,target)
  layouts.append(data)
 page.set_viewport_size({'width':1366,'height':900});run('$("#chapterSelect").value="1";start();updateOpeningExperienceV19(0)')
 assert run('state==="playing"&&openingExperienceV19.current.id==="arrival"&&!$("#openingDialogueV19").hidden')
 assert run('!openingExperienceV19.expanded&&$("#openingDialogueNextV19").textContent==="Lire"&&$("#openingDialogueV19").getBoundingClientRect().height<=56')
 original=run('JSON.stringify(p)');run('for(let i=0;i<40;i++)updateOpeningExperienceV19(.1)');assert run('openingExperienceV19.current.id==="arrival"&&JSON.stringify(p)=== '+json.dumps(original)), 'Narrative playback must not move or damage the hero'
 # Native Space opens the complete reading before it advances the hero reply.
 page.focus('#openingDialogueNextV19');page.keyboard.press('Space');assert run('openingExperienceV19.expanded&&openingExperienceV19.line===0&&dodgeCalls===0&&attackCalls===0')
 assert page.locator('#openingDialogueV19 p').text_content()==run('openingExperienceV19.current.text')
 run('for(let i=0;i<1000;i++)updateOpeningExperienceV19(.1)');assert run('openingExperienceV19.current.id==="arrival"&&JSON.stringify(p)=== '+json.dumps(original)), 'Voluntary reading has no timer and cannot advance simulation'
 page.keyboard.press('Space');assert run('openingExperienceV19.line===1&&dodgeCalls===0&&attackCalls===0')
 page.keyboard.press('Space');assert run('openingExperienceV19.current===null&&dodgeCalls===0')
 # Automatic subtitles retire, while their complete latest text remains in Outils.
 run('resetOpeningExperienceV19();updateOpeningExperienceV19(0);for(let i=0;i<61;i++)updateOpeningExperienceV19(.1)');assert run('openingExperienceV19.current===null&&openingExperienceV19.recent.id==="arrival"&&JSON.stringify(p)=== '+json.dumps(original))
 assert run('$("#interfaceToolsV18").contains($("#openingRecallV19"))')
 page.click('#interfaceToolsButtonV18');page.click('#openingRecallV19');assert run('!interfacePolishV18.open&&openingExperienceV19.expanded&&openingExperienceV19.current.id==="arrival"&&state==="playing"')
 page.keyboard.press('Escape');assert run('state==="playing"&&openingExperienceV19.current===null&&document.activeElement.id==="interfaceToolsButtonV18"')
 run('boon="vigor";updateOpeningExperienceV19(0)');assert run('openingExperienceV19.current.id==="oath"')
 run('$("#notice").hidden=false;updateOpeningExperienceV19(0)');assert page.locator('#openingDialogueV19').is_hidden()
 run('$("#notice").hidden=true;enemies=[{x:0,z:24,type:"archer",mode:"windup"}];updateOpeningExperienceV19(0)');assert page.locator('#openingDialogueV19').is_hidden()
 run('enemies[0].mode="idle";updateOpeningExperienceV19(0)');assert page.locator('#openingDialogueV19').is_visible()
 page.click('#openingDialogueSkipV19');assert run('openingExperienceV19.muted&&openingExperienceV19.current===null')
 run('campaign.trials.escort.done=true;updateOpeningExperienceV19(0)');assert page.locator('#openingDialogueV19').is_hidden()
 page.click('#interfaceToolsButtonV18');page.click('#openingRecallV19');assert run('!openingExperienceV19.muted&&openingExperienceV19.expanded&&openingExperienceV19.current.id==="oath"&&state==="playing"')
 page.keyboard.press('Escape');assert run('state==="playing"&&openingExperienceV19.current===null')
 # Restoring the same actor with a new trial object must reset the entire narrative lifecycle.
 run('campaign.trials={escort:{done:true},bells:{done:false}};updateOpeningExperienceV19(0)');assert run('!openingExperienceV19.muted&&openingExperienceV19.seen.has("arrival")&&!openingExperienceV19.seen.has("escort")')
 # First encounter is earned by proximity and is not fired on chapter entry.
 run('enemies=[];enterChapter(2);resetOpeningExperienceV19("start");updateOpeningExperienceV19(0);dismissOpeningBeatV19();updateOpeningExperienceV19(0)');assert run('!openingExperienceV19.seen.has("first-encounter")')
 run('enemies=[{x:0,z:24,type:"sentinel",mode:"idle"}];updateOpeningExperienceV19(0)');assert run('openingExperienceV19.current.id==="first-encounter"')
 run('journey.step=1;updateOpeningExperienceV19(0)');assert run('openingExperienceV19.current.id==="trace"')
 run('journey.step=3;updateOpeningExperienceV19(0)');assert run('openingExperienceV19.current.id==="observatory"')
 run('campaign.bossAwake=true;updateOpeningExperienceV19(0)');assert run('openingExperienceV19.current.id==="sovereign"')
 run('enemies=[];campaign.bossAwake=false;enterChapter(3);resetOpeningExperienceV19("start");updateOpeningExperienceV19(0);journey.step=1;updateOpeningExperienceV19(0)');assert run('openingExperienceV19.current.id==="wake"')
 run('journey.step=2;updateOpeningExperienceV19(0)');assert run('openingExperienceV19.current.id==="repair"')
 run('journey.route="storm";journey.step=3;updateOpeningExperienceV19(0);dismissOpeningBeatV19();updateOpeningExperienceV19(0)');assert run('openingExperienceV19.current.id==="route"')
 run('journey.step=4;updateOpeningExperienceV19(0)');assert run('openingExperienceV19.current.id==="heart"')
 run('campaign.bossAwake=true;updateOpeningExperienceV19(0)');assert run('openingExperienceV19.current.id==="dawn"')
 run('state="won";$("#pausePanel").hidden=false;updateOpeningExperienceV19(0)');assert page.locator('#openingEndingV19').is_visible() and 'matin' in page.locator('#openingEndingV19').text_content()
 run('start();updateOpeningExperienceV19(0)');assert run('openingExperienceV19.current.id==="arrival"&&!openingExperienceV19.completed&&$("#openingEndingV19").hidden')
 # Use the real studio HTML/CSS without its renderer: compact embedded controls
 # still own 44px targets and leave an unobstructed, taller canvas on narrow phones.
 studio_html=(ROOT/'src/character-review.html').read_text().split('<!-- THREE_ENGINE -->')[0]
 studio_page=browser.new_page();studio_page.set_content(studio_html);studio_page.evaluate('document.body.classList.add("embedded")')
 studio_layouts=[]
 for width,height in [(280,340),(320,340),(350,340),(495,420),(672,560)]:
  studio_page.set_viewport_size({'width':width,'height':height})
  data=studio_page.evaluate('''()=>{const R=el=>{const r=el.getBoundingClientRect();return{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};return{width:innerWidth,height:innerHeight,canvas:R(document.getElementById('view')),panel:R(document.querySelector('aside')),overflow:document.documentElement.scrollWidth>innerWidth,controls:['motion','quality','replay','rotate'].map(id=>({id,...R(document.getElementById(id))}))}}''')
  assert not data['overflow'] and data['canvas']['bottom']<=data['panel']['top']+1,data
  assert data['canvas']['height']>=height-109,data
  for control in data['controls']:
   assert control['height']>=44 and control['width']>=44,data
   assert control['left']>=0 and control['right']<=width,data
  studio_layouts.append(data)
 studio_page.close()
 Path('/tmp/opening-v19-studio-dom-layouts.json').write_text(json.dumps(studio_layouts,indent=2))
 assert not errors,errors
 Path('/tmp/opening-v19-dom-layouts.json').write_text(json.dumps(layouts,indent=2))
 page.evaluate('state="menu";$("#menu").hidden=false;$("#hud").hidden=true;$("#menu").scrollTop=0');page.screenshot(path='/tmp/opening-v19-menu-dom.png')
 print('PASS: preserved controls and hero-preview selection/secret gate; compact Lire/Reply with native keyboard without dodge, voluntary reading without timer, automatic retirement and full reread in Outils; 7 menu + 5 compact studio layouts, 44px actions; true progression across 3 chapters, priority, skip/recall, resume/retry lifecycle; GPU disabled.')
 browser.close()
