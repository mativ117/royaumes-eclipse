"""Compact gameplay UI using actual DOM/input/focus/story modules; GPU disabled."""
from pathlib import Path
import ast,json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
tree=ast.parse((ROOT/'tests/opening_experience_v19.py').read_text())
bootstrap=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='bootstrap' for t in n.targets))
html=(ROOT/'src/template.html').read_text().split('<!-- Three.js')[0]+'<script>'+bootstrap+'</script>'
for name in ['lore-v19.js','opening-experience-v19.js','interface-polish-v18.js','roster.js','complete-ui.js','session-ui.js','story-audio.js','modal-focus.js','input-settings.js','hero-preview.js']:
 html+='<script>'+(ROOT/'src'/name).read_text()+'</script>'
html+='''<script>
for(const id of Object.keys(HERO_DEFS))avatarRuntime.heroes[id]={};
initCompleteUI();initStoryPresentation();initModalFocus();initInputSettings();initHeroPreview();initSessionUI();initInterfacePolishV18();initOpeningExperienceV19();
$('#start').onclick=beginCompleteRun;$('#pause').onclick=pause;
addEventListener('keydown',e=>{if(state==='playing'&&e.key==='Escape')pause();});
function prepareCompactCase(){
 if(interfacePolishV18.open)interfacePolishV18.closeTools(false);
 start();$('#notice').hidden=true;$('#bossHUD').hidden=true;$('#interact').hidden=true;
 $('#chapter').textContent='CLOÎTRE DES CENDRES';$('#trackedTitle').textContent='Le carillon du cloître';$('#trackedAction').textContent='Lire la fresque pour connaître la mélodie et retrouver les voix dans leur ordre.';$('#trackedDistance').textContent='26 m';
 $('#cooldown').textContent='Esquive prête · Bastion prêt';$('#classMeter').textContent='Fusil de cuivre';
 interfacePolishV18.refreshMode();interfacePolishV18.refreshLayout();resetOpeningExperienceV19();updateOpeningExperienceV19(0);
}
</script></body></html>'''
rows=[];errors=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu','--disable-software-rasterizer'])
 for width,height,mobile in [(320,568,True),(390,700,True),(390,844,True),(844,390,True),(1024,768,False),(1366,768,False),(1920,1080,False)]:
  ctx=browser.new_context(viewport={'width':width,'height':height},is_mobile=mobile,has_touch=mobile);page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html);run=page.evaluate
  run('prepareCompactCase()');page.wait_for_timeout(40)
  for presentation in ['immersive','detailed']:
   page.select_option('#presentation',presentation,force=True);run('interfacePolishV18.refreshLayout();updateOpeningExperienceV19(0)')
   row=run('''()=>{const R=el=>{const r=el.getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};const visible=e=>!e.closest('[hidden]')&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden';return{viewport:[innerWidth,innerHeight],plate:R(document.querySelector('#hud .plate')),bar:R(document.querySelector('#hud .hudButtons')),hud:R(document.querySelector('#hud')),dialogue:visible(openingExperienceV19.dialogue)?R(openingExperienceV19.dialogue):null,targets:['mapButton','guidePing','interfaceToolsButtonV18','pause'].map(id=>({id,...R(document.getElementById(id))})),controls:[...document.querySelectorAll('#mobile .pad')].filter(visible).map(R),overflow:document.documentElement.scrollWidth>innerWidth,cooldownInTools:document.getElementById('interfaceToolsV18').contains(document.getElementById('cooldown')),weaponInTools:document.getElementById('interfaceToolsV18').contains(document.getElementById('classMeter')),recallInTools:document.getElementById('interfaceToolsV18').contains(document.getElementById('openingRecallV19'))};}''')
   row['presentation']=presentation
   row['topPanelAreaPct']=round(sum(row[k]['width']*row[k]['height'] for k in ['plate','bar'])/(width*height)*100,2)
   row['subtitleAreaPct']=round((row['dialogue']['width']*row['dialogue']['height'] if row['dialogue'] else 0)/(width*height)*100,2)
   rows.append(row)
   assert not row['overflow'] and row['cooldownInTools']==mobile and row['weaponInTools'] and row['recallInTools'],row
   if width<=600 and height>500:assert max(row['plate']['bottom'],row['bar']['bottom'])-row['hud']['y']<=125,row
   for target in row['targets']:assert target['width']>=44 and target['height']>=44 and target['x']>=0 and target['right']<=width,row
   if row['dialogue']:
    d=row['dialogue'];assert d['height']<=56 and d['y']>=row['plate']['bottom']+7,row
    assert not(d['x']<width*.70 and d['right']>width*.30 and d['y']<height*.78 and d['bottom']>height*.40),row
    for c in row['controls']:assert not(d['x']<c['right'] and d['right']>c['x'] and d['y']<c['bottom'] and d['bottom']>c['y']),row
   full='La fresque chante : Cendre → Nuit → Aube. Accordez ces trois lanternes dans cet ordre. Chaque accord juste réveille le Carillon.'
   run('(text)=>{$("#notice").textContent=text;$("#notice").hidden=false;interfacePolishV18.refreshLayout();updateOpeningExperienceV19(0);}',full)
   notice=page.locator('#notice').bounding_box();row['notice']=notice;assert notice['height']<=46,(row,notice)
   page.click('#interfaceToolsButtonV18');assert full in page.locator('#interfaceObjectiveFullV110').text_content()
   assert page.locator('#cooldown').is_visible() and page.locator('#classMeter').is_visible()
   drawer=page.locator('#interfaceToolsV18').bounding_box();row['drawer']=drawer;assert drawer['x']>=0 and drawer['x']+drawer['width']<=width+1 and drawer['y']+drawer['height']<=height+1,drawer
   page.keyboard.press('Escape');assert run('!interfacePolishV18.open&&state==="playing"&&document.activeElement.id==="interfaceToolsButtonV18"')
   run('$("#notice").hidden=true;updateOpeningExperienceV19(0)')
   page.click('#interfaceToolsButtonV18');assert full in page.locator('#interfaceObjectiveFullV110').text_content();page.keyboard.press('Escape')
  run('resetOpeningExperienceV19();updateOpeningExperienceV19(0)')
  if page.locator('#openingDialogueV19').is_visible():
   page.focus('#openingDialogueNextV19');run('for(let i=0;i<70;i++)updateOpeningExperienceV19(.1)');assert run('openingExperienceV19.current!==null&&!openingExperienceV19.expanded')
   page.focus('#interfaceToolsButtonV18')
  run('resetOpeningExperienceV19();updateOpeningExperienceV19(0);updateOpeningExperienceV19(1.7);var actorStartX=p.x;p.x+=1.3;updateOpeningExperienceV19(.2)')
  assert run('openingExperienceV19.current===null&&openingExperienceV19.recent')
  run('p.x=actorStartX')
  run('resetOpeningExperienceV19();updateOpeningExperienceV19(0);var beforeActor=JSON.stringify(p);for(let i=0;i<61;i++)updateOpeningExperienceV19(.1)')
  assert run('openingExperienceV19.current===null&&openingExperienceV19.recent&&JSON.stringify(p)===beforeActor')
  page.click('#interfaceToolsButtonV18');page.click('#openingRecallV19')
  if height<=500:
   assert run('state==="chronicle"&&$("#openingChronicleBeatV110").textContent.includes(openingExperienceV19.recent.text)')
   page.keyboard.press('Escape');page.wait_for_timeout(20);assert run('state==="playing"&&document.activeElement.id==="interfaceToolsButtonV18"'),run('({state,focus:document.activeElement.id,ret:interfacePolishV18.screenReturnTarget?.id})')
  else:assert run('!interfacePolishV18.open&&openingExperienceV19.expanded&&openingExperienceV19.current!==null&&state==="playing"')
  run('updateOpeningExperienceV19(0)')
  if page.locator('#openingDialogueV19').is_visible():
   assert page.locator('#openingDialogueV19 p').text_content()==run('openingExperienceV19.current.text')
   page.focus('#openingDialogueNextV19');page.keyboard.press('Space');assert run('openingExperienceV19.line===1&&dodgeCalls===0&&attackCalls===0');page.keyboard.press('Escape');assert run('openingExperienceV19.current===null&&state==="playing"&&document.activeElement.id==="interfaceToolsButtonV18"')
  page.click('#interfaceToolsButtonV18');page.click('#chronicleButton');assert run('state==="chronicle"');page.keyboard.press('Escape');assert run('state==="playing"')
  if width==390 and height==700:
   run('prepareCompactCase()');page.screenshot(path='/tmp/compact-interface-v110-dom.png')
  ctx.close()
 assert not errors,errors;browser.close()
Path('/tmp/compact-interface-v110-report.json').write_text(json.dumps({'scope':'DOM only; no renderer or device performance/art grade','layouts':rows},ensure_ascii=False,indent=2)+'\n')
print('PASS compact UI: 7 sizes / 2 presentations, <=125px phone HUD, <=56px automatic speech,44px targets, no default hero/control overlap, full text in tools, reread/auto-retire and native focus/input. GPU disabled.')
