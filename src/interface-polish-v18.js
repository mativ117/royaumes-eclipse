'use strict';
// Include before input-settings.js; initialise after its dynamic buttons exist.
// This is a disclosure, not a menu/modal: the existing screens own game state.
const interfacePolishV18={initialized:false,open:false,wide:false,healthKey:'',layoutPending:false};
function hudVitalStatusPrefixV18(actor){return interfacePolishV18.initialized?'':Math.ceil(actor.hp)+'/'+actor.max+' PV · ';}
function interfaceToolsKeyV18(event){
 const ui=interfacePolishV18;if(!ui.initialized)return;
 if(!ui.open){
  // These two disclosures own their native activation, not a combat dodge.
  if([' ','Enter'].includes(event.key)&&(event.target===ui.toggle||event.target===ui.detailsSummary))event.stopImmediatePropagation();
  return;
 }
 if(event.key==='Escape'){
  event.preventDefault();event.stopImmediatePropagation();if(!event.repeat)ui.closeTools(true);return;
 }
 if(event.ctrlKey||event.metaKey||event.altKey||event.isComposing)return;
 // Preserve native Tab and button activation while stopping held combat keys.
 event.stopImmediatePropagation();
 if(!['Tab',' ','Enter'].includes(event.key))event.preventDefault();
}
// Must precede the game's configured-key capture listener. Closed = no Escape
// interception; no permanent replacement or wrapping of existing input handlers.
addEventListener('keydown',interfaceToolsKeyV18,true);
addEventListener('keyup',event=>{
 const ui=interfacePolishV18;if(!ui.initialized)return;
 if(!ui.open){if([' ','Enter'].includes(event.key)&&(event.target===ui.toggle||event.target===ui.detailsSummary))event.stopImmediatePropagation();return;}
 if(event.ctrlKey||event.metaKey||event.altKey)return;
 event.stopImmediatePropagation();
},true);

function initInterfacePolishV18(){
 const ui=interfacePolishV18;if(ui.initialized)return ui;
 const byId=id=>document.getElementById(id),hud=byId('hud'),toolbar=hud?.querySelector('.hudButtons'),plate=hud?.querySelector('.plate');
 if(!toolbar||!plate||!byId('inputSettingsButton')||!byId('chronicleButton'))return null;
 ui.initialized=true;ui.hud=hud;ui.toolbar=toolbar;
 const style=document.createElement('style');style.id='interfaceStyleV18';style.textContent=`
 body.interface-v18{--ui-edge-v18:max(12px,env(safe-area-inset-left));--ui-top-v18:max(12px,env(safe-area-inset-top))}
 body.interface-v18 #hud{top:var(--ui-top-v18);left:var(--ui-edge-v18);right:max(12px,env(safe-area-inset-right));gap:18px;z-index:4;align-items:start}
 body.interface-v18 #hud .plate,body.interface-v18.immersive #hud .plate{width:326px;max-width:calc(100vw - 344px);padding:12px 14px;background:linear-gradient(115deg,#12131cf5,#14121de8);border:1px solid #bc986752;border-left:2px solid #bc9867;border-radius:4px 9px 9px 4px;font-size:12px;box-shadow:0 4px 20px #0003}
 .interface-heading-v18{display:flex;gap:12px;align-items:baseline;justify-content:space-between}
 body.interface-v18 #chapter,body.interface-v18.immersive #chapter{font:500 10px/1.4 system-ui;letter-spacing:.09em;text-transform:uppercase;color:#d9c4a5}
 #interfaceHealthV18{flex-shrink:0;font:600 11px/1.4 system-ui;font-variant-numeric:tabular-nums;color:#fff0d6}
 body.interface-v18 #hp{width:100%;height:5px;margin-top:8px;background:#58434a;border-radius:3px;overflow:hidden}
 body.interface-v18 #hp i{background:linear-gradient(90deg,#ca9764,#ffcf8f)}
 body.interface-v18 #missionTracker,body.interface-v18.immersive #missionTracker{margin-top:10px;padding-top:0;border-top:0;gap:9px;max-width:none;align-items:start}
 body.interface-v18 #missionTracker>div{min-width:0}
 body.interface-v18 #trackedTitle,body.interface-v18.immersive #trackedTitle{font:400 17px/1.2 Georgia,serif;letter-spacing:.01em;color:#ffe1aa;overflow-wrap:anywhere}
 body.interface-v18 #trackedAction,body.interface-v18.immersive #trackedAction{font:12px/1.45 system-ui;color:#f3ebe1;margin-top:4px;max-width:none;overflow-wrap:anywhere}
 body.interface-v18 #trackedDistance,body.interface-v18.immersive #trackedDistance{display:block;font:11px/1.4 system-ui;color:#c2c4c9;margin-top:4px}
 body.interface-v18 #guideArrow,body.interface-v18.immersive #guideArrow{font-size:22px;min-width:18px;align-self:center;color:#dfc08e}
 body.interface-v18 #cooldown,body.interface-v18.immersive #cooldown{font:11px/1.5 system-ui;color:#f4e5cc;margin-top:9px}
 body.interface-v18 #classMeter{font:11px/1.45 system-ui;color:#c9bdb1;margin-top:2px}
 body.interface-v18 #objective{font:11px/1.4 system-ui;color:#c9bdb1;margin-top:7px}
 body.interface-v18.interface-session-v18 #objective{display:block;font-weight:600;color:#ffe1aa}
 #interfaceDetailsV18{margin-top:7px;border-top:1px solid #a9885933;font-size:12px}
 #interfaceDetailsV18>summary{min-height:30px;display:list-item;align-content:center;cursor:pointer;color:#d0b995;font:11px/1.5 system-ui;list-style-position:inside;pointer-events:auto}
 #interfaceDetailsV18>summary:focus-visible{outline:2px solid #ffe1aa;outline-offset:2px}
 body.interface-v18 #interfaceDetailsV18 #heroIdentity,body.interface-v18 #interfaceDetailsV18 #pactStatus,body.interface-v18 #interfaceDetailsV18 #secretStatus,body.interface-v18 #interfaceDetailsV18 #runClock{display:block;font:12px/1.5 system-ui;margin-top:5px;color:#e4d7c7}
 #interfaceDetailsV18:has(>summary:only-child){display:none}
 body.interface-v18 #hud .hudButtons{display:flex;flex-direction:row;flex-wrap:nowrap;align-items:start;gap:6px;width:auto;max-width:none;position:relative}
 body.interface-v18 #hud .hudButtons button{min-width:56px;min-height:44px;padding:9px 11px;font:500 12px/1.3 system-ui;border:1px solid #ad8d665c;border-radius:5px;background:#17151fee;color:#efe4d5;white-space:nowrap;touch-action:manipulation}
 body.interface-v18 #hud .hudButtons button:hover{background:#322a2af5;border-color:#e2bc83}
 body.interface-v18 #hud .hudButtons button:focus-visible{outline:2px solid #ffe1aa;outline-offset:3px}
 body.interface-v18 #hud #pause{border-color:#d0ad76a6;color:#ffe4b4;background:#30241de8}
 body.interface-v18 #hud #interfaceToolsButtonV18[aria-expanded=true]{background:#3b2d23;border-color:#efc58d;color:#ffe4b4}
 body.interface-v18 #hud .hudButtons button[data-shortcut-v18]::after{content:attr(data-shortcut-v18);margin-left:7px;border:1px solid #8f7e675e;border-radius:3px;padding:1px 4px;color:#d3c2ac;font:10px/1.2 system-ui}
 .interface-secondary-v18{display:flex;gap:6px}
 body.interface-v18 #interfaceToolsV18{position:absolute;right:0;top:54px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;width:min(320px,calc(100vw - 24px));padding:12px;background:#18151ffb;border:1px solid #ac8a60;border-radius:8px;box-shadow:0 12px 35px #0009;max-height:calc(100dvh - 86px - env(safe-area-inset-top) - env(safe-area-inset-bottom));overflow:auto;overscroll-behavior:contain;pointer-events:auto;z-index:1}
 #interfaceToolsV18 .interface-secondary-v18{display:contents}
 #interfaceToolsV18 #interfaceDetailsV18{grid-column:1/-1;margin-top:2px}
 #interfaceToolsHeadingV18{grid-column:1/-1;font:12px/1.5 system-ui;color:#cbb69a;margin:0 0 3px}
 body.interface-v18 #miniMap{right:max(12px,env(safe-area-inset-right));width:120px;height:133px;top:var(--minimap-top,82px);border-color:#ac8a6066;border-radius:6px}
 body.interface-v18 #bossHUD{top:var(--boss-top-v18,82px);left:var(--boss-center-v18,50%);right:auto;transform:translateX(-50%);width:min(36vw,460px);padding:9px 13px;letter-spacing:.06em;background:#15131de8;border-color:#c99d6b75;border-radius:5px}
 body.interface-v18 #notice{top:var(--notice-top-v18,210px);bottom:auto;left:var(--ui-edge-v18);transform:none;max-width:326px;width:calc(100vw - 24px);font:12px/1.5 system-ui;padding:10px 12px;border-radius:5px;border-color:#bc98676b;background:#19151ff5}
 body.interface-v18 #controls{bottom:12px;left:50%;right:auto;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 40px);padding:7px 12px;font:11px/1.45 system-ui;color:#c4b7a7;background:#121019d9;border:1px solid #ae8e6040;border-radius:5px}
 body.interface-v18.ui-overlay-open #hud{visibility:hidden}
 @media(pointer:coarse){body.interface-v18 #hud .hudButtons button[data-shortcut-v18]::after{display:none}#interfaceDetailsV18>summary{min-height:44px}body.interface-v18 #controls{display:none}}
 @media(max-width:1199px){body.interface-v18 #hud .hudButtons button[data-shortcut-v18]::after{display:none}}
 @media(max-width:600px) and (min-height:501px){
  body.interface-v18 #hud{display:flex;flex-direction:column;gap:8px}
  body.interface-v18 #hud .hudButtons{order:-1;width:100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
  body.interface-v18 #hud .hudButtons button{padding:8px 6px;min-width:0;min-height:44px;font-size:12px}
  body.interface-v18 #hud .plate,body.interface-v18.immersive #hud .plate{max-width:none;width:100%;padding:10px 12px}
  body.interface-v18 #trackedTitle,body.interface-v18.immersive #trackedTitle{font-size:16px}
  body.interface-v18 #hud #interfaceToolsV18{top:52px;width:min(320px,calc(100vw - 24px))}
  body.interface-v18 #bossHUD{top:var(--boss-top-v18,250px);width:calc(100% - 24px);max-width:460px}
  body.interface-v18 #notice{max-width:calc(100vw - 24px)}
 }
 @media(max-height:500px){
  body.interface-v18 #hud{gap:10px}
  body.interface-v18 #hud .plate,body.interface-v18.immersive #hud .plate{width:min(290px,40vw);max-width:40vw;padding:9px 11px}
  body.interface-v18 #trackedTitle,body.interface-v18.immersive #trackedTitle{font-size:15px}
  body.interface-v18 #trackedAction,body.interface-v18.immersive #trackedAction{font-size:12px}
  body.interface-v18 #hud .hudButtons button{padding:8px;min-width:48px}
  body.interface-v18 #bossHUD{left:auto;right:max(12px,env(safe-area-inset-right));transform:none;width:32%;max-width:360px;top:var(--boss-top-v18,70px)}
  body.interface-v18 #notice{max-width:min(290px,40vw);font-size:11px}
  body.interface-v18 #controls{display:none}
 }
 @media(max-width:600px) and (max-height:500px){
  body.interface-v18 #hud .hudButtons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
  body.interface-v18 #hud .hudButtons button{font-size:11px;min-width:50px}
  body.interface-v18 #hud .plate,body.interface-v18.immersive #hud .plate{width:calc(100vw - 150px);max-width:calc(100vw - 150px)}
  body.interface-v18 #hud #interfaceToolsV18{top:103px}
 }

 /* 1.10: only vital information owns permanent world-space screen area. */
 body.interface-v18 #hud{gap:10px}
 body.interface-v18 #hud .plate,body.interface-v18.immersive #hud .plate{width:274px;max-width:calc(100vw - 310px);padding:8px 10px;border-radius:4px;background:linear-gradient(110deg,#14121cde,#14121bc9);box-shadow:none}
 body.interface-v18 #chapter,body.interface-v18.immersive #chapter{font-size:9px;line-height:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #interfaceHealthV18{font-size:10px;line-height:12px}
 body.interface-v18 #hp{height:3px;margin-top:5px}
 body.interface-v18 #missionTracker,body.interface-v18.immersive #missionTracker{display:grid;grid-template-columns:13px minmax(0,1fr);margin-top:5px;gap:6px;min-height:29px}
 body.interface-v18 #missionTracker>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 5px;align-content:start}
 body.interface-v18 #trackedTitle,body.interface-v18.immersive #trackedTitle{font:400 14px/16px Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 body.interface-v18 #trackedAction,body.interface-v18.immersive #trackedAction{grid-column:1/-1;font:11px/14px system-ui;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 body.interface-v18 #trackedDistance,body.interface-v18.immersive #trackedDistance{grid-column:2;grid-row:1;font:10px/16px system-ui;margin:0;white-space:nowrap}
 body.interface-v18 #guideArrow,body.interface-v18.immersive #guideArrow{font-size:17px;min-width:13px;line-height:20px}
 body.interface-v18 #hud .plate>#cooldown,body.interface-v18.immersive #hud .plate>#cooldown{font:10px/13px system-ui;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 body.interface-v18 #hud #objective{display:none}
 body.interface-v18.interface-session-v18 #hud #objective{display:block;font:11px/14px system-ui;margin-top:5px}
 body.interface-v18 #hud .hudButtons button{min-width:44px;padding:8px 9px;font-size:11px}
 body.interface-v18 #interfaceToolsV18{top:50px}
 body.interface-v18 #interfaceToolsV18 #interfaceDetailsV18{grid-column:1/-1}
 body.interface-v18 #interfaceToolsV18 #cooldown,body.interface-v18 #interfaceToolsV18 #classMeter{font:12px/1.5 system-ui;margin-top:7px}
 #interfaceObjectiveFullV110{grid-column:1/-1;padding:8px 0;margin:0;border-bottom:1px solid #ac8a6038;font:12px/1.55 system-ui;color:#e1d4c2;white-space:pre-line;overflow-wrap:anywhere;max-width:none}
 body.interface-v18 #notice{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;max-height:46px;font:11px/14px system-ui;padding:7px 9px;border-radius:4px;background:#19151fe8;max-width:320px;box-shadow:none}
 body.interface-v18 #bossHUD{padding:7px 10px;font-size:10px}
 @media(max-width:600px) and (min-height:501px){
  body.interface-v18 #hud{gap:4px}
  body.interface-v18 #hud .hudButtons{gap:5px}
  body.interface-v18 #hud .hudButtons button{min-width:44px;min-height:44px;padding:7px 5px;font-size:11px}
  body.interface-v18 #hud .plate,body.interface-v18.immersive #hud .plate{width:100%;max-width:none;padding:7px 9px}
  body.interface-v18 #trackedTitle,body.interface-v18.immersive #trackedTitle{font-size:14px;line-height:16px}
  body.interface-v18 #hud #interfaceToolsV18{top:49px}
  body.interface-v18 #notice{max-width:calc(100vw - 24px)}
 }
 @media(max-height:500px){
  body.interface-v18 #hud .plate,body.interface-v18.immersive #hud .plate{width:min(270px,40vw);max-width:40vw;padding:7px 9px}
  body.interface-v18 #notice{max-width:min(310px,40vw);font:11px/14px system-ui;padding:7px 9px}
  body.interface-v18 #hud .hudButtons button{min-width:44px;padding:7px 8px}
 }
 @media(max-width:600px) and (max-height:500px){
  body.interface-v18 #hud .plate,body.interface-v18.immersive #hud .plate{width:calc(100vw - 138px);max-width:calc(100vw - 138px)}
  body.interface-v18 #hud .hudButtons{gap:4px}
 }
 @media(prefers-reduced-motion:reduce){body.interface-v18 #hud *{scroll-behavior:auto}}
 `;document.head.append(style);document.body.classList.add('interface-v18');

 const heading=document.createElement('div');heading.className='interface-heading-v18';
 const chapter=byId('chapter');chapter.before(heading);heading.append(chapter);
 const health=document.createElement('span');health.id='interfaceHealthV18';heading.append(health);ui.health=health;
 byId('hp').setAttribute('role','progressbar');byId('hp').setAttribute('aria-label','Vitalité');byId('hp').setAttribute('aria-valuemin','0');
 const details=document.createElement('details');details.id='interfaceDetailsV18';
 const summary=document.createElement('summary');summary.textContent='Héros & voyage';details.append(summary);plate.append(details);ui.details=details;ui.detailsSummary=summary;
 for(const id of ['cooldown','classMeter','heroIdentity','pactStatus','secretStatus','runClock']){const node=byId(id);if(node)details.append(node);}

 const toggle=document.createElement('button');toggle.id='interfaceToolsButtonV18';toggle.type='button';toggle.textContent='Outils';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','interfaceToolsV18');ui.toggle=toggle;
 const tools=document.createElement('div');tools.id='interfaceToolsV18';tools.setAttribute('role','group');tools.setAttribute('aria-label','Outils du voyage');ui.tools=tools;
 const toolsHeading=document.createElement('p');toolsHeading.id='interfaceToolsHeadingV18';toolsHeading.textContent='Récit, aide et confort';tools.append(toolsHeading);
 const objectiveCopy=document.createElement('p');objectiveCopy.id='interfaceObjectiveFullV110';objectiveCopy.setAttribute('aria-label','Objectif et dernier message complets');tools.append(objectiveCopy);ui.objectiveCopy=objectiveCopy;
 const secondary=document.createElement('div');secondary.className='interface-secondary-v18';tools.append(secondary);
 for(const id of ['chronicleButton','helpButton','inputSettingsButton','sound']){const button=byId(id);if(button){button.type='button';secondary.append(button);}}
 // Reparent the original buttons; all IDs, handlers and remapped hints survive.
 toolbar.append(byId('mapButton'),byId('guidePing'),toggle,tools,byId('pause'));
 toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label','Navigation et pause');
 for(const button of toolbar.querySelectorAll('button'))button.type='button';

 const overlayOpen=()=>[...document.querySelectorAll('.screen')].some(panel=>!panel.hidden)||!!document.querySelector('dialog[open]');
 const canUse=()=>!hud.hidden&&!overlayOpen()&&(typeof state!=='string'||state==='playing');
 ui.closeTools=(returnFocus=false)=>{
  if(!ui.open)return;ui.open=false;toggle.setAttribute('aria-expanded','false');tools.hidden=true;
  if(returnFocus&&canUse()&&!toggle.hidden)toggle.focus({preventScroll:true});
  else if(tools.hidden&&tools.contains(document.activeElement))document.activeElement.blur();
 };
 ui.openTools=()=>{
  if(toggle.hidden||!canUse())return false;
  // announce() keeps its last full text after the transient notice expires.
  objectiveCopy.textContent=[byId('trackedTitle')?.textContent,byId('trackedAction')?.textContent,byId('notice')?.textContent].filter(Boolean).join('\n');
  if(typeof clearInputs==='function')clearInputs();ui.open=true;tools.hidden=false;toggle.setAttribute('aria-expanded','true');
  (tools.querySelector('button:not(:disabled)')||summary).focus({preventScroll:true});return true;
 };
 toggle.onclick=()=>ui.open?ui.closeTools(true):ui.openTools();
 // Focus a visible opener before existing screen handlers save their return
 // focus. Closing chronicle/commands never returns to a hidden tool button.
 tools.addEventListener('click',event=>{
  if(!ui.open)return;const action=event.target.closest('button');if(!action)return;ui.closeTools(true);
  // Existing screens restore focus synchronously, while ui-overlay-open is
  // removed in a microtask. Retry only this drawer's return, after visibility.
  if(action&&['chronicleButton','helpButton','inputSettingsButton'].includes(action.id))ui.screenReturnTarget=action;
 },true);
 document.addEventListener('pointerdown',event=>{
  if(!ui.open||tools.contains(event.target)||event.target===toggle)return;
  ui.closeTools(false);
  // A dismissal tap on the world must not also fire a shot or start moving.
  if(event.target.closest?.('#world,#mobile')){event.preventDefault();event.stopImmediatePropagation();}
 },true);
 document.addEventListener('focusin',event=>{if(ui.open&&!tools.contains(event.target)&&event.target!==toggle)ui.closeTools(false);},true);
 addEventListener('blur',()=>ui.closeTools(false));

 function refreshHealth(){
  if(typeof p==='undefined'||!p)return;
  const maximum=Math.max(1,Math.round(Number(p.max)||1)),current=Math.max(0,Math.min(maximum,Math.ceil(Number(p.hp)||0))),key=current+'/'+maximum;
  if(key===ui.healthKey)return;ui.healthKey=key;health.textContent=key+' PV';
  const hp=byId('hp');hp.setAttribute('aria-valuenow',String(current));hp.setAttribute('aria-valuemax',String(maximum));
 }
 function refreshLayout(){
  ui.layoutPending=false;
  if(hud.hidden||overlayOpen()){
   ui.closeTools(false);if(hud.hidden||typeof state==='string'&&state==='menu')ui.screenReturnTarget=null;return;
  }
  if(ui.screenReturnTarget){
   const focused=document.activeElement;
   if(canUse()&&(focused===document.body||focused?.closest('.screen[hidden],dialog:not([open])'))){
    const target=!toggle.hidden?toggle:ui.screenReturnTarget;target.focus({preventScroll:true});
   }
   ui.screenReturnTarget=null;
  }
  const plateRect=plate.getBoundingClientRect(),barRect=toolbar.getBoundingClientRect(),portrait=innerWidth<=600&&innerHeight>500;
  const boss=byId('bossHUD'),bossTop=portrait?Math.max(plateRect.bottom,barRect.bottom)+10:barRect.bottom+14;
  document.body.style.setProperty('--boss-top-v18',Math.round(bossTop)+'px');
  if(portrait)document.body.style.setProperty('--boss-center-v18','50%');
  else if(innerHeight>500&&boss&&!boss.hidden){
   const width=boss.getBoundingClientRect().width,miniMap=byId('miniMap');
   const right=miniMap&&getComputedStyle(miniMap).display!=='none'?miniMap.getBoundingClientRect().left-14:innerWidth-12;
   const center=Math.max(plateRect.right+14+width/2,Math.min(innerWidth/2,right-width/2));
   document.body.style.setProperty('--boss-center-v18',Math.round(center)+'px');
  }
  let noticeTop=plateRect.bottom+10;
  if(boss&&!boss.hidden){const rect=boss.getBoundingClientRect();if(portrait||(rect.left<plateRect.right&&rect.right>plateRect.left))noticeTop=Math.max(noticeTop,rect.bottom+10);}
  document.body.style.setProperty('--notice-top-v18',Math.round(noticeTop)+'px');
  byId('miniMap')?.style.setProperty('--minimap-top',Math.round(barRect.bottom+14)+'px');
  refreshHealth();
 }
 function queueLayout(){if(ui.layoutPending)return;ui.layoutPending=true;queueMicrotask(refreshLayout);}
 function refreshMode(){
  const wide=innerWidth>=1200&&matchMedia('(pointer:fine)').matches;
  if(wide!==ui.wide||!canUse())ui.closeTools(false);
  ui.wide=wide;document.body.classList.toggle('interface-compact-v18',!wide);tools.hidden=!ui.open;
  const mode=byId('playMode')?.value||'solo';document.body.classList.toggle('interface-session-v18',mode!=='solo');
  const presentationMode=document.body.classList.contains('immersive')?'immersive':'detailed';
  if(ui.presentationMode!==presentationMode){ui.presentationMode=presentationMode;details.open=true;ui.closeTools(false);}
  if(secondary.parentNode!==tools)tools.insertBefore(secondary,details.parentNode===tools?details:null);
  if(details.parentNode!==tools)tools.append(details);
  const readinessParent=matchMedia('(pointer:coarse)').matches?details:plate,readiness=byId('cooldown');if(readiness&&readiness.parentNode!==readinessParent)readinessParent.append(readiness);
  toggle.hidden=false;toggle.textContent='Outils';
  toolsHeading.textContent=wide?'Votre héros et le voyage':'Récit, aide et confort';
  if(toggle.hidden&&document.activeElement===toggle)toggle.blur();
  queueLayout();
 }
 function refreshShortcuts(){
  for(const [id,action]of [['mapButton','map'],['guidePing','guide']]){const button=byId(id);if(typeof inputActionLabel==='function')button.dataset.shortcutV18=inputActionLabel(action);}
 }
 byId('presentation')?.addEventListener('change',refreshMode);byId('playMode')?.addEventListener('change',refreshMode);
 details.addEventListener('toggle',queueLayout);addEventListener('resize',refreshMode);
 if(typeof ResizeObserver!=='undefined'){ui.resizeObserver=new ResizeObserver(queueLayout);ui.resizeObserver.observe(plate);ui.resizeObserver.observe(toolbar);if(byId('bossHUD'))ui.resizeObserver.observe(byId('bossHUD'));}
 // Observe only semantic changes: no whole-scene/per-frame DOM surveillance.
 const screens=new MutationObserver(()=>{if(!canUse())ui.closeTools(false);queueLayout();});ui.screensObserver=screens;
 for(const panel of document.querySelectorAll('.screen,dialog,#hud,#bossHUD'))screens.observe(panel,{attributes:true,attributeFilter:['hidden','open']});
 const hints=new MutationObserver(refreshShortcuts);ui.hintsObserver=hints;
 for(const id of ['mapButton','guidePing'])hints.observe(byId(id),{attributes:true,attributeFilter:['title']});
 const healthObserver=new MutationObserver(refreshHealth);ui.healthObserver=healthObserver;healthObserver.observe(byId('hp').querySelector('i'),{attributes:true,attributeFilter:['style']});
 ui.refreshLayout=refreshLayout;ui.refreshMode=refreshMode;refreshMode();refreshShortcuts();refreshHealth();return ui;
}
