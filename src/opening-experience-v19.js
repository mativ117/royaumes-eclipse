'use strict';
// Load before input-settings.js so native dialogue buttons own Space/Enter.
// All game state, chapter conditions, save schemas and hero-preview transport stay owned by their original modules.
const openingExperienceV19={initialized:false,session:null,seen:new Set(),pending:[],current:null,line:0,muted:false,last:null,completed:false,menuKey:'',layoutKey:'',expanded:false,currentAge:0,origin:null,recent:null};
function openingNativeKeyV19(event){
 const target=event.target,inside=target?.closest?.('#openingDialogueV19,#openingRecallV19');
 if(!inside||!openingExperienceV19.initialized||inside.closest('[hidden]')||typeof state!=='string'||state!=='playing')return;
 if((event.key===' '||event.key==='Enter')&&!event.ctrlKey&&!event.metaKey&&!event.altKey){event.stopImmediatePropagation();return;}
 if(event.key==='Escape'&&openingExperienceV19.current){event.preventDefault();event.stopImmediatePropagation();dismissOpeningBeatV19();}
}
addEventListener('keydown',openingNativeKeyV19,true);
addEventListener('keyup',event=>{if(event.target?.closest?.('#openingDialogueV19,#openingRecallV19')&&[' ','Enter'].includes(event.key))event.stopImmediatePropagation();},true);
function openingNodeV19(tag,id='',className='',text=''){const el=document.createElement(tag);if(id)el.id=id;if(className)el.className=className;if(text)el.textContent=text;return el;}
function openingButtonV19(id,text,action,className='secondary'){const button=openingNodeV19('button',id,className,text);button.type='button';button.onclick=action;return button;}
function openingChapterV19(level){return LORE_DIRECTION_V19.chapters[level]||LORE_DIRECTION_V19.chapters[1];}
function openingSnapshotV19(){
 if(typeof p==='undefined'||!p||typeof journey==='undefined')return null;
 const c=typeof campaign==='undefined'?null:campaign,q=c?.trials;
 return {actor:p,world:journey,level:journey.level||1,trials:q,boon:typeof boon==='string'?boon:'',step:journey.step||0,route:journey.route||'',escort:!!q?.escort?.done,bells:!!q?.bells?.done,bossAwake:!!c?.bossAwake,bossDead:!!(typeof boss!=='undefined'&&boss?.dead)};
}
function openingQueueV19(id,data,priority=1){
 const s=openingExperienceV19;if(!data||s.seen.has(id))return;s.seen.add(id);
 // Progress can overtake a line while the player fights. Keep the latest consequence, never an exhibition queue.
 if(id!=='arrival')s.pending=s.pending.filter(beat=>beat.priority>priority);
 s.pending.push({...data,id,priority});s.pending.sort((a,b)=>b.priority-a.priority);if(s.pending.length>2)s.pending.length=2;
}
function openingArrivalV19(level,resume=false){const c=openingChapterV19(level);return{title:c.numeral+' · '+c.place,voice:resume?'Le voyage reprend':c.voice,text:resume?c.resume:c.intro,reply:resume?c.first:c.reply};}
function resetOpeningExperienceV19(reason='start'){
 const s=openingExperienceV19;if(!s.initialized)return;
 s.session=openingSnapshotV19();s.last=s.session;s.seen.clear();s.pending=[];s.current=null;s.line=0;s.muted=false;s.completed=false;s.expanded=false;s.currentAge=0;s.origin=null;s.recent=null;
 s.dialogue.hidden=true;s.recall.hidden=true;document.body.classList.remove('opening-speaking-v19');
 const ending=document.getElementById('openingEndingV19');if(ending)ending.hidden=true;
 if(!s.session||typeof battle!=='undefined'&&battle)return;
 const resumed=reason==='restore'||reason==='resume'||s.session.step>0||s.session.boon!==''&&s.session.level===1;
 openingQueueV19('arrival',openingArrivalV19(s.session.level,resumed),0);return s;
}
function dismissOpeningBeatV19(){
 const s=openingExperienceV19;if(!s.initialized)return;
 const focus=s.dialogue.contains(document.activeElement);if(s.current)s.recent={...s.current};s.current=null;s.line=0;s.expanded=false;s.currentAge=0;s.dialogue.hidden=true;document.body.classList.remove('opening-speaking-v19');
 s.recall.hidden=typeof state!=='string'||state!=='playing';if(focus&&!s.recall.hidden){const target=s.recall.closest('[hidden]')?document.getElementById('interfaceToolsButtonV18'):s.recall;target?.focus({preventScroll:true});}
}
function skipOpeningNarrativeV19(){const s=openingExperienceV19;s.muted=true;s.pending=[];dismissOpeningBeatV19();s.recall.textContent='Paroles du lieu';}
function openOpeningChronicleV110(beat){
 if(!beat||typeof openChronicle!=='function')return false;
 const s=openingExperienceV19;s.recent={...beat};dismissOpeningBeatV19();
 if(typeof interfacePolishV18!=='undefined'&&interfacePolishV18.initialized)interfacePolishV18.closeTools(false);
 document.getElementById('interfaceToolsButtonV18')?.focus({preventScroll:true});if(typeof interfacePolishV18!=='undefined'&&interfacePolishV18.initialized)interfacePolishV18.screenReturnTarget=s.recall;openChronicle();
 const notes=document.getElementById('chronicleNotes');if(!notes)return true;
 const entry=openingNodeV19('section','openingChronicleBeatV110');entry.append(openingNodeV19('h3','','',beat.title),openingNodeV19('p','','',beat.voice+' — '+beat.text));
 if(beat.reply)entry.append(openingNodeV19('p','','','Votre héros — '+beat.reply));notes.prepend(entry);return true;
}
function recallOpeningNarrativeV19(){
 const s=openingExperienceV19;if(typeof state!=='string'||state!=='playing'||!s.session)return;
 if(innerHeight<=500&&openOpeningChronicleV110(s.current||s.recent||openingArrivalV19(s.session.level,!!(s.last?.step||s.last?.boon))))return;
 s.muted=false;s.pending=[];s.current=s.current?{...s.current}:s.recent?{...s.recent}:openingArrivalV19(s.session.level,!!(s.last?.step||s.last?.boon));s.line=0;s.expanded=true;s.currentAge=0;
 if(typeof interfacePolishV18!=='undefined'&&interfacePolishV18.initialized)interfacePolishV18.closeTools(false);
 if(typeof clearInputs==='function')clearInputs();renderOpeningBeatV19();s.next.focus({preventScroll:true});
}
function renderOpeningBeatV19(){
 const s=openingExperienceV19,b=s.current;if(!b)return;
 s.title.textContent=b.title;s.voice.textContent=s.line===0?b.voice:'Votre héros';s.text.textContent=s.line===0?b.text:b.reply;
 s.dialogue.classList.toggle('opening-expanded-v110',s.expanded);
 s.next.textContent=!s.expanded?'Lire':s.line===0&&b.reply?'Réponse →':'Poursuivre';s.next.setAttribute('aria-label',!s.expanded?'Lire les paroles complètes':s.line===0&&b.reply?'Écouter la réponse du héros':'Fermer la parole et poursuivre');s.skip.textContent=s.expanded?'Passer':'×';s.skip.setAttribute('aria-label','Passer les paroles');
 s.dialogue.hidden=false;s.recall.hidden=true;document.body.classList.add('opening-speaking-v19');
}
function openingThreatV19(){
 if(typeof enemies==='undefined'||!Array.isArray(enemies)||typeof p==='undefined'||!p)return false;
 return enemies.some(e=>!e.dead&&Math.hypot(e.x-p.x,e.z-p.z)<16&&['windup','charge','attack','release'].includes(e.mode));
}
function openingPresentationBusyV19(){
 const visible=id=>{const el=document.getElementById(id);return el&&!el.hidden&&getComputedStyle(el).visibility!=='hidden';};
 return typeof state!=='string'||state!=='playing'||!!document.querySelector('dialog[open]')||[...document.querySelectorAll('.screen')].some(el=>!el.hidden)||visible('notice')||visible('interact')||openingThreatV19()||!!(typeof p!=='undefined'&&p?.attack);
}
function openingSafeLayoutV19(){
 const s=openingExperienceV19;if(!s.current||s.dialogue.hidden)return;
 const rect=s.dialogue.getBoundingClientRect(),hud=document.querySelector('#hud .plate'),controls=document.getElementById('mobile');
 const plate=hud?.getBoundingClientRect(),bottom=(controls&&getComputedStyle(controls).display!=='none')?Math.min(...[...controls.querySelectorAll('.pad')].filter(el=>!el.hidden).map(el=>el.getBoundingClientRect().top)):innerHeight-54;
 // A short phone display has no safe reading space during play. The place remains recallable in Récit.
 const centerRisk=!s.expanded&&rect.left<innerWidth*.7&&rect.right>innerWidth*.3&&rect.top<innerHeight*.78&&rect.bottom>innerHeight*.4;
 const blocked=plate&&rect.top<plate.bottom+8||rect.bottom>bottom-8||centerRisk;
 if(blocked){const focused=s.dialogue.contains(document.activeElement);s.dialogue.hidden=true;document.body.classList.remove('opening-speaking-v19');s.recall.hidden=false;if(focused)document.getElementById('interfaceToolsButtonV18')?.focus({preventScroll:true});}
}
function finishOpeningChapterV19(won=true){
 const s=openingExperienceV19;if(!s.initialized||!won||s.completed||typeof battle!=='undefined'&&battle)return;
 const level=typeof journey==='undefined'?1:journey.level;s.completed=true;s.pending=[];s.current=null;s.dialogue.hidden=true;s.recall.hidden=true;document.body.classList.remove('opening-speaking-v19');
 const panel=document.querySelector('#pausePanel .panel');if(!panel)return;
 let quote=document.getElementById('openingEndingV19');if(!quote){quote=openingNodeV19('p','openingEndingV19','opening-ending-v19');document.getElementById('endText').after(quote);}quote.textContent=openingChapterV19(level).ending;quote.hidden=false;
}
function updateOpeningExperienceV19(dt=0){
 const s=openingExperienceV19;if(!s.initialized)return;
 if(typeof state==='string'&&state==='won'){finishOpeningChapterV19(true);return;}
 if(typeof state!=='string'||state!=='playing'||typeof battle!=='undefined'&&battle){s.dialogue.hidden=true;s.recall.hidden=true;document.body.classList.remove('opening-speaking-v19');return;}
 const now=openingSnapshotV19();if(!now)return;
 if(!s.session||s.session.actor!==now.actor||s.session.world!==now.world||s.session.trials!==now.trials||s.session.level!==now.level)resetOpeningExperienceV19(now.step>0?'restore':'start');
 const previous=s.last||now,beats=LORE_DIRECTION_V19.beats;
 if(now.level===1){
  if(!previous.boon&&now.boon)openingQueueV19('oath',beats.oath,2);
  if(!previous.escort&&now.escort)openingQueueV19('escort',beats.escort,3);
  if(!previous.bells&&now.bells)openingQueueV19('bells',beats.bells,3);
  if(!previous.bossAwake&&now.bossAwake)openingQueueV19('threshold',beats.cathedralThreshold,4);
 }else if(now.level===2){
  if(previous.step<1&&now.step>=1)openingQueueV19('trace',beats.trace,2);
  if(previous.step<3&&now.step>=3)openingQueueV19('observatory',beats.observatory,3);
  if(!previous.bossAwake&&now.bossAwake)openingQueueV19('sovereign',beats.sovereign,4);
 }else if(now.level===3){
  if(previous.step<1&&now.step>=1)openingQueueV19('wake',beats.wake,2);
  if(previous.step<2&&now.step>=2)openingQueueV19('repair',beats.repair,3);
  if(!previous.route&&now.route)openingQueueV19('route',beats.route,3);
  if(previous.step<4&&now.step>=4)openingQueueV19('heart',beats.heart,4);
  if(!previous.bossAwake&&now.bossAwake)openingQueueV19('dawn',beats.dawn,5);
 }
 const near=typeof enemies==='undefined'?[]:enemies.filter(e=>!e.dead&&Math.hypot(e.x-p.x,e.z-p.z)<12&&(typeof trialActive!=='function'||trialActive(e)));
 if(near.length){const enemy=near.find(e=>e.type==='archer')||near[0],b={...beats.encounter};if(enemy.type==='archer'){b.text='Un arc se tend. Sa ligne de tir traverse le passage.';b.reply='Je quitterai sa ligne avant de lui répondre.';}openingQueueV19('first-encounter',b,1);}
 s.last=now;
 const busy=openingPresentationBusyV19();
 if(s.current&&s.pending[0]?.priority>s.current.priority){s.current=null;s.line=0;s.expanded=false;s.currentAge=0;}
 if(!s.current&&!s.muted&&s.pending.length&&!busy){s.current=s.pending.shift();s.line=0;s.expanded=false;s.currentAge=0;s.origin={x:p.x,z:p.z};renderOpeningBeatV19();}
 if(s.current&&!s.expanded&&!busy&&!s.dialogue.contains(document.activeElement)){s.currentAge+=Math.max(0,Number(dt)||0);const moving=s.origin&&Math.hypot(p.x-s.origin.x,p.z-s.origin.z)>1.2;if(s.currentAge>=6||(moving&&s.currentAge>=1.8))dismissOpeningBeatV19();}
 if(s.current){s.dialogue.hidden=busy;s.recall.hidden=true;document.body.classList.toggle('opening-speaking-v19',!busy);if(!busy)openingSafeLayoutV19();}
 else{s.dialogue.hidden=true;s.recall.hidden=busy;document.body.classList.remove('opening-speaking-v19');}
 // The previous encounter text uses the same visual channel. Never stack it under this presentation.
 if(typeof encounterPresentationV16!=='undefined'&&encounterPresentationV16.element)encounterPresentationV16.element.hidden=true;
}
function refreshOpeningMenuV19(){
 const s=openingExperienceV19;if(!s.initialized)return;
 const mode=document.getElementById('playMode')?.value||'solo',level=Number(document.getElementById('chapterSelect').value)||1,selected=typeof hero==='string'?hero:'rempart',c=openingChapterV19(level);
 const key=mode+'|'+level+'|'+selected;if(s.menuKey===key)return;s.menuKey=key;
 s.motive.textContent=LORE_DIRECTION_V19.motives[selected]||LORE_DIRECTION_V19.motives.rempart;
 s.chapterTitle.textContent=c.hook;s.chapterText.textContent=c.goal;s.first.textContent=c.first;
 s.chapters.hidden=mode!=='solo';s.chapterContext.hidden=mode!=='solo';
 for(const button of s.chapters.querySelectorAll('[data-opening-chapter]'))button.setAttribute('aria-pressed',String(Number(button.dataset.openingChapter)===level));
 s.modeLabel.textContent=mode==='duel'?'Le Cercle des deux lunes':mode==='lan'?'Duel en réseau local':'Le voyage des trois reflets';
}
function initOpeningExperienceV19(){
 const s=openingExperienceV19;if(s.initialized)return s;
 const get=id=>document.getElementById(id),menu=get('menu'),panel=menu?.querySelector('.panel'),gallery=menu?.querySelector('.heroChoices'),preview=menu?.querySelector('.hero-preview');
 if(!panel||!gallery||!preview||!get('chapterSelect')||typeof LORE_DIRECTION_V19==='undefined')return null;
 s.initialized=true;document.body.classList.add('opening-v19');
 const style=openingNodeV19('style','openingStyleV19');style.textContent=`
 body.opening-v19 #menu{display:block;padding:0;background:#0e0d0f;isolation:isolate;scrollbar-color:#826341 #181416}
 body.opening-v19 #menu::before{content:'';position:fixed;inset:0;pointer-events:none;z-index:-1;background:radial-gradient(ellipse at 79% 25%,#8e5e2b24,transparent 48%),linear-gradient(111deg,transparent 15%,#d0a16b09 15.15%,transparent 15.4%,transparent 31%,#d0a16b08 31.1%,transparent 31.4%),repeating-linear-gradient(92deg,#0c0b0d 0,#201a1b 8%,#100e11 13%,#171316 17%,#0e0c10 23%)}
 body.opening-v19 #menu::after{content:'';position:fixed;right:8%;top:13%;width:min(44vw,600px);aspect-ratio:1;z-index:-1;border:1px solid #d3a1693d;border-radius:50%;box-shadow:0 0 80px #c2832812,inset 0 0 80px #a8772a0a;pointer-events:none}
 body.opening-v19 #menu>.panel{width:min(1440px,100%);max-width:none;margin:0 auto;padding:22px clamp(20px,4.5vw,72px) 28px}
 .opening-mast-v19{display:flex;justify-content:space-between;align-items:center;gap:20px;border-bottom:1px solid #d2ad742e;padding-bottom:16px}
 .opening-mark-v19{font:13px/1.4 Georgia,serif;letter-spacing:.2em;text-transform:uppercase;color:#ecd8b9;max-width:320px}
 .opening-mast-v19 nav{display:flex;gap:12px;flex-wrap:wrap}.opening-mast-v19 nav button{min-width:44px;font:13px/1.3 system-ui;min-height:44px;border:0;background:none;color:#dac8b0;padding:7px 3px;border-radius:0}
 .opening-main-v19{display:grid;grid-template-columns:minmax(290px,.92fr) minmax(400px,1.25fr);gap:clamp(28px,5vw,80px);align-items:center;padding:26px 0 24px}
 .opening-identity-v19{min-width:0}.opening-identity-v19>.eyebrow{font:11px/1.5 system-ui;letter-spacing:.2em;color:#d6ac74}
 body.opening-v19 #menu h1{font:400 clamp(48px,5.2vw,82px)/.97 Georgia,serif;letter-spacing:-.045em;margin:20px 0 22px;color:#f5ebda}body.opening-v19 #menu h1 em{font-style:normal;color:#e6b879}
 body.opening-v19 #menu #intro{font:16px/1.65 system-ui;color:#d7caba;margin:0;max-width:480px}
 .opening-promise-v19{padding-left:17px;border-left:1px solid #cda365;max-width:460px;margin:25px 0}.opening-promise-v19 .eyebrow{font-size:10px;letter-spacing:.15em;color:#b99c77}.opening-promise-v19 p{font:italic 20px/1.4 Georgia,serif;color:#f0d4a9;margin:7px 0 0}
 .opening-actions-v19{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:24px}.opening-actions-v19 button{min-height:48px;margin:0!important}.opening-actions-v19 .primary{background:#e7b678;border:1px solid #f3cf98;border-radius:2px;font:600 14px/1.3 system-ui;padding:15px 22px;box-shadow:0 5px 30px #bc77251a}.opening-actions-v19 .secondary{border-radius:2px;background:#20191ae0;padding:13px 16px;font-size:13px}
 .opening-hint-v19{font:12px/1.5 system-ui!important;color:#ad9e8b!important;margin:12px 0 0!important;max-width:430px!important}
 body.opening-v19 .hero-selection{display:contents;margin:0}body.opening-v19 .hero-preview{position:relative;min-width:0;padding:0;border:0;border-radius:0;background:none;margin:0}
 body.opening-v19 .hero-preview>.eyebrow{font:10px/1.5 system-ui;letter-spacing:.19em;color:#c1a67f}
 body.opening-v19 .hero-preview h2{font:400 clamp(26px,2.7vw,40px)/1.15 Georgia,serif;margin:6px 0;color:#f3d7ad}
 body.opening-v19 #heroPreviewKit{font:13px/1.5 system-ui;color:#cdbfae;margin:6px 0 12px;max-width:590px;min-height:39px}
 body.opening-v19 .hero-preview-stage{height:clamp(420px,56dvh,560px);border:0;border-bottom:1px solid #c49b623a;border-radius:0;background:radial-gradient(ellipse at 50% 70%,#74492533,#110e1300 64%);overflow:hidden}
 body.opening-v19 .hero-preview-frame{height:100%;width:100%;background:transparent}body.opening-v19 .hero-preview-placeholder{font-size:14px;line-height:1.6;color:#d5b992}
 body.opening-v19 #heroPreviewTruth{display:none}body.opening-v19 #heroPreviewFeedback{font:12px/1.5 system-ui;color:#baa890!important;margin:8px 0;min-height:18px}body.opening-v19 #heroPreviewPlay{width:auto;min-height:44px;background:none;border:0;border-bottom:1px solid #b98f59;border-radius:0;color:#f0d2a6;font:13px/1.3 system-ui;padding:10px 0;margin:0}
 .opening-roster-v19{border-top:1px solid #d2ad742e;border-bottom:1px solid #d2ad742e;padding:18px 0 20px}.opening-roster-v19>header{display:flex;align-items:baseline;justify-content:space-between;gap:15px;margin-bottom:12px}.opening-roster-v19 h2{font:400 23px/1.3 Georgia,serif;margin:0;color:#eadac3}.opening-roster-v19 header span{font:11px/1.5 system-ui;color:#b7a38a}
 body.opening-v19 .heroChoices,body.opening-v19 .hero-selection .heroChoices{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));max-height:215px;overflow-y:auto;overscroll-behavior:contain;gap:0 16px;margin:0;padding:3px}
 body.opening-v19 .heroChoices .heroCard{width:100%;min-width:0;min-height:56px;border:0;border-left:2px solid transparent;border-bottom:1px solid #ab896029;border-radius:0;padding:8px 10px;background:none;text-align:left;color:#d2c4af}
 body.opening-v19 .heroChoices .heroCard strong{font:400 16px/1.3 Georgia,serif;margin:2px 0;overflow-wrap:anywhere}.opening-v19 .heroChoices .heroCard .eyebrow{font:9px/1.3 system-ui;letter-spacing:.12em;color:#a99278}.opening-v19 .heroChoices .heroCard small{display:none}
 body.opening-v19 .heroChoices .heroCard[aria-pressed=true]{border-left-color:#efbe7f;background:linear-gradient(90deg,#bc8c5224,transparent);color:#ffdfad}.opening-v19 .heroChoices .heroCard:disabled{opacity:.46}.opening-v19 .heroChoices .heroCard:hover:not(:disabled){background:#b58a4812}
 .opening-journey-v19{padding:21px 0}.opening-journey-v19>.eyebrow{font-size:10px;letter-spacing:.2em}.opening-chapters-v19{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin:12px 0 16px}.opening-chapters-v19 button{display:flex;align-items:center;gap:14px;min-height:68px;text-align:left;border:0;border-bottom:1px solid #9d7f544f;border-radius:0;padding:8px 0;background:none;color:#b6a58f}.opening-chapters-v19 button>span:first-child{font:32px/1 Georgia,serif;color:#aa8253}.opening-chapters-v19 strong{display:block;font:400 17px/1.3 Georgia,serif}.opening-chapters-v19 small{display:block;font:12px/1.4 system-ui;margin-top:5px;color:#baaa95}.opening-chapters-v19 button[aria-pressed=true]{border-color:#efbe7f;color:#ffe2b6}.opening-chapters-v19 button[aria-pressed=true]>span:first-child{color:#efbe7f}
 .opening-chapter-context-v19{display:grid;grid-template-columns:1fr 1fr;gap:25px;align-items:start}.opening-chapter-context-v19 h2{font:400 23px/1.3 Georgia,serif;color:#e8d1ae;margin:0 0 6px}.opening-chapter-context-v19 p{font:14px/1.6 system-ui;color:#cabbab;margin:0;max-width:none}.opening-first-v19{border-left:1px solid #b18c574f;padding-left:20px}.opening-first-v19 span{display:block;font:10px/1.5 system-ui;letter-spacing:.15em;text-transform:uppercase;color:#c6a679;margin-bottom:6px}
 .opening-support-v19{border-top:1px solid #d2ad742e;padding-top:9px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}.opening-support-v19>details{min-width:0}.opening-support-v19 summary{min-height:48px;cursor:pointer;align-content:center;color:#d7b98f;font:14px/1.5 system-ui}.opening-support-v19 p,.opening-support-v19 label{font:13px/1.6 system-ui!important;color:#cabbab!important;max-width:none}.opening-support-v19 label{display:block;margin:12px 0}.opening-support-v19 select,.opening-support-v19 input:not([type=checkbox]){max-width:100%;min-height:44px}.opening-support-v19 select,.opening-support-v19 input[type=text]{width:100%;font-size:14px;background:#19151b;border:1px solid #7b6146;color:#f0dfc7;padding:10px;border-radius:2px}.opening-support-v19 input[type=range]{width:100%}.opening-support-v19 input[type=checkbox]{min-width:22px;min-height:22px;vertical-align:middle;margin-right:9px}.opening-support-v19 button{min-height:44px;font-size:13px;border-radius:2px;margin:7px 7px 7px 0}.opening-support-v19 .session-options{border:0;border-top:1px solid #70573e;background:none;border-radius:0;padding:16px 0}.opening-support-v19 .completeOptions{padding:0;border:0;background:none}.opening-footer-v19{display:flex;justify-content:space-between;gap:20px;margin-top:20px;border-top:1px solid #d2ad741b;padding-top:16px;color:#867864;font:11px/1.5 system-ui}.opening-footer-v19 p{font:inherit;color:inherit;margin:0;max-width:none}
 body.opening-v19 #menu button:focus-visible,body.opening-v19 #menu summary:focus-visible,body.opening-v19 #menu select:focus-visible,body.opening-v19 #menu input:focus-visible{outline:2px solid #ffe3ac;outline-offset:4px}
 .opening-source-v19{position:absolute!important;width:1px!important;height:1px!important;margin:-1px!important;padding:0!important;border:0!important;overflow:hidden!important;clip-path:inset(50%)!important;white-space:nowrap!important}
 body.opening-v19 #encounterV16{display:none!important}
 #openingDialogueV19{position:fixed;left:50%;bottom:70px;transform:translateX(-50%);width:min(560px,calc(100vw - 40px));z-index:3;padding:13px 18px 8px;background:linear-gradient(95deg,#151113f5,#181216eb);border-left:2px solid #dfb27b;box-shadow:0 6px 28px #0004;pointer-events:none}
 #openingDialogueV19 h2{font:400 20px/1.2 Georgia,serif;color:#f2d1a2;margin:0 0 8px}#openingDialogueV19 .opening-speaker-v19{font:10px/1.4 system-ui;color:#d8ae7b;text-transform:uppercase;letter-spacing:.14em}#openingDialogueV19 p{font:15px/1.55 system-ui;color:#f0e3d1;margin:4px 0;max-width:none}#openingDialogueV19 .opening-dialogue-actions-v19{display:flex;align-items:center;justify-content:space-between;gap:16px;pointer-events:auto}#openingDialogueV19 button{background:none;border:0;color:#d4b78f;min-height:44px;min-width:44px;padding:8px 0;font:12px/1.4 system-ui}#openingDialogueV19 button:first-child{color:#ffe1af;font-weight:600}#openingDialogueV19 button:focus-visible,#openingRecallV19:focus-visible{outline:2px solid #ffe1a1;outline-offset:3px}
 #openingRecallV19{position:fixed;left:50%;bottom:70px;transform:translateX(-50%);z-index:3;min-height:44px;min-width:44px;padding:9px 14px;font:12px/1.4 system-ui;background:#171219db;color:#d7b88f;border:1px solid #b88e5655;border-radius:2px}.opening-ending-v19{font:italic 22px/1.55 Georgia,serif!important;color:#e9c492!important;border-left:1px solid #b48a54;padding-left:20px;margin:22px 0!important}
 @media(max-width:900px){.opening-main-v19{grid-template-columns:minmax(250px,.95fr) minmax(300px,1.05fr);gap:26px}.opening-mast-v19{gap:12px}.opening-mark-v19{font-size:11px;letter-spacing:.1em}.opening-mast-v19 nav{gap:10px}.opening-mast-v19 nav button{font-size:12px}body.opening-v19 #menu h1{font-size:54px}.opening-support-v19{grid-template-columns:1fr}.opening-support-v19>details{border-bottom:1px solid #d2ad7420}body.opening-v19 .heroChoices{grid-template-columns:repeat(3,minmax(0,1fr))}}
 @media(max-width:680px){body.opening-v19 #menu>.panel{padding:15px 20px 26px}.opening-mast-v19{align-items:flex-start}.opening-mark-v19{max-width:180px}.opening-mast-v19 nav{justify-content:flex-end;gap:2px 10px;max-width:180px}.opening-mast-v19 nav button{font-size:11px;min-height:44px}.opening-main-v19{display:flex;flex-direction:column;align-items:stretch;padding-top:27px;gap:30px}.opening-identity-v19>.eyebrow{font-size:10px}body.opening-v19 #menu h1{font-size:clamp(47px,11vw,70px);margin:17px 0}body.opening-v19 #menu #intro{font-size:15px;line-height:1.6}.opening-promise-v19{margin:19px 0}.opening-promise-v19 p{font-size:20px}.opening-actions-v19{margin-top:18px;gap:8px}.opening-actions-v19 #start{width:100%}.opening-actions-v19 .secondary{font-size:12px;flex:1 1 130px}.opening-hint-v19{font-size:11px!important}.opening-v19 .hero-preview-stage{height:340px!important}.opening-v19 .hero-preview h2{font-size:30px}.opening-v19 #heroPreviewKit{min-height:0}.opening-roster-v19{padding:17px 0}.opening-roster-v19>header{display:block}.opening-roster-v19 h2{font-size:23px;margin-bottom:4px}body.opening-v19 .heroChoices,body.opening-v19 .hero-selection .heroChoices{grid-template-columns:repeat(2,minmax(0,1fr));gap:0 8px;max-height:246px}.opening-v19 .heroChoices .heroCard strong{font-size:15px}.opening-chapters-v19{gap:10px;grid-template-columns:1fr}.opening-chapters-v19 button{min-height:64px}.opening-chapters-v19 button>span:first-child{min-width:35px}.opening-chapters-v19 strong{font-size:18px}.opening-chapter-context-v19{grid-template-columns:1fr;gap:18px}.opening-chapter-context-v19 h2{font-size:23px}.opening-footer-v19{display:block}.opening-footer-v19 p+p{margin-top:5px}#openingDialogueV19{bottom:244px;width:calc(100vw - 28px);padding:10px 13px 5px}#openingDialogueV19 h2{font-size:17px}#openingDialogueV19 p{font-size:13px;line-height:1.5}#openingDialogueV19 .opening-dialogue-actions-v19{gap:12px}#openingDialogueV19 button{font-size:11px}#openingRecallV19{bottom:244px;font-size:11px}}
 @media(pointer:coarse){#openingDialogueV19,#openingRecallV19{bottom:244px}}
 @media(max-height:500px){.opening-main-v19{align-items:start}body.opening-v19 #menu h1{font-size:48px}.opening-v19 .hero-preview-stage{height:280px!important}#openingDialogueV19{bottom:74px;width:min(390px,calc(100vw - 310px));padding:9px 13px 4px}#openingDialogueV19 h2{font-size:17px}#openingDialogueV19 p{font-size:12px;line-height:1.4}#openingRecallV19{bottom:70px}}

 /* 1.10: automatic speech is a subtitle below the objective; explicit reading expands it. */
 #openingDialogueV19{top:var(--notice-top-v18,112px);bottom:auto;left:var(--ui-edge-v18,12px);transform:none;width:min(480px,calc(100vw - 24px));display:grid;grid-template-columns:minmax(0,1fr) 88px;gap:8px;padding:5px 8px 5px 10px;border-left-width:1px;box-shadow:none;background:linear-gradient(95deg,#151113e8,#181216d9)}
 #openingDialogueV19 h2{display:none}
 #openingDialogueV19>div[role=status]{min-width:0;line-height:12px}
 #openingDialogueV19 .opening-speaker-v19{display:block;font:9px/12px system-ui;letter-spacing:.08em}
 #openingDialogueV19 p{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font:12px/15px system-ui;margin:1px 0 0}
 #openingDialogueV19 .opening-dialogue-actions-v19{display:flex;align-items:center;justify-content:flex-end;gap:0;grid-column:2;grid-row:1}
 #openingDialogueV19 button{min-width:44px;width:44px;min-height:44px;padding:6px 0;font:11px/1.3 system-ui}
 #openingDialogueV19 button:last-child{font-size:20px}
 #openingDialogueV19.opening-expanded-v110{display:block;width:min(460px,calc(100vw - 24px));padding:9px 12px 4px}
 #openingDialogueV19.opening-expanded-v110 h2{display:block;font:400 15px/18px Georgia,serif;margin:0 0 4px}
 #openingDialogueV19.opening-expanded-v110 p{display:block;font:13px/18px system-ui;overflow:visible;margin:3px 0}
 #openingDialogueV19.opening-expanded-v110 .opening-dialogue-actions-v19{justify-content:space-between;gap:12px}
 #openingDialogueV19.opening-expanded-v110 button{width:auto;padding:6px 0;font-size:12px}
 #openingRecallV19{top:var(--notice-top-v18,112px);bottom:auto;left:var(--ui-edge-v18,12px);transform:none}
 #interfaceToolsV18 #openingRecallV19{position:static;transform:none;grid-column:1/-1;width:100%;margin:0;padding:9px 10px;min-height:44px;border-radius:4px;text-align:left;background:#26202b;border-color:#bc986744;font:12px/1.4 system-ui}
 @media(max-width:680px){#openingDialogueV19{width:calc(100vw - 24px)}#openingDialogueV19 p{font-size:12px;line-height:15px}#openingDialogueV19.opening-expanded-v110 p{font-size:13px;line-height:18px}}
 @media(max-height:500px){#openingDialogueV19{width:min(380px,calc(100vw - 24px));top:var(--notice-top-v18,92px);bottom:auto}#openingDialogueV19.opening-expanded-v110{width:min(380px,calc(100vw - 24px))}}
 @media(prefers-reduced-motion:reduce){body.opening-v19 #menu *{scroll-behavior:auto!important}}
 `;document.head.append(style);
 const oldChildren=[...panel.children],h1=panel.querySelector('h1'),intro=get('intro');
 const mast=openingNodeV19('header','','opening-mast-v19'),mark=openingNodeV19('div','','opening-mark-v19','Les Royaumes de l’Éclipse'),nav=openingNodeV19('nav');nav.setAttribute('aria-label','Le voyage et vos options');mast.append(mark,nav);
 const main=openingNodeV19('div','','opening-main-v19'),identity=openingNodeV19('div','','opening-identity-v19'),eyebrow=openingNodeV19('div','','eyebrow');s.modeLabel=eyebrow;
 intro.textContent=LORE_DIRECTION_V19.premise;
 const promise=openingNodeV19('div','','opening-promise-v19');promise.append(openingNodeV19('span','','eyebrow','Votre promesse'));s.motive=openingNodeV19('p','openingMotiveV19');promise.append(s.motive);
 const actions=openingNodeV19('div','','opening-actions-v19');for(const id of ['start','continueJourney','continueRun'])if(get(id))actions.append(get(id));
 const hint=openingNodeV19('p','','opening-hint-v19','Explorez trois royaumes. Votre serment et les souvenirs retrouvés vous accompagnent.');
 identity.append(eyebrow,h1,intro,promise,actions,hint);main.append(identity,preview);
 const roster=openingNodeV19('section','','opening-roster-v19');roster.setAttribute('aria-labelledby','openingRosterTitleV19');const rosterHead=openingNodeV19('header');rosterHead.append(openingNodeV19('h2','openingRosterTitleV19','','Qui portera votre promesse ?'),openingNodeV19('span','','','Dix héros · un onzième reflet à découvrir'));roster.append(rosterHead,gallery);
 const journeySection=openingNodeV19('section','','opening-journey-v19');journeySection.setAttribute('aria-label','Choisir le début du voyage');journeySection.append(openingNodeV19('span','','eyebrow','Votre point de départ'));
 s.chapters=openingNodeV19('div','openingChaptersV19','opening-chapters-v19');s.chapters.setAttribute('role','group');s.chapters.setAttribute('aria-label','Chapitre de départ');
 for(let level=1;level<=3;level++){const c=openingChapterV19(level),button=openingButtonV19('','',()=>{get('chapterSelect').value=String(level);get('chapterSelect').dispatchEvent(new Event('change',{bubbles:true}));refreshOpeningMenuV19();});button.dataset.openingChapter=String(level);button.setAttribute('aria-pressed',String(level===Number(get('chapterSelect').value)));const label=openingNodeV19('span');label.append(openingNodeV19('strong','','',c.place),openingNodeV19('small','','',c.hook));button.append(openingNodeV19('span','','',c.numeral),label);s.chapters.append(button);}
 s.chapterContext=openingNodeV19('div','','opening-chapter-context-v19');const chapterCopy=openingNodeV19('div');s.chapterTitle=get('storyMenuTitle')||openingNodeV19('h2','storyMenuTitle');s.chapterText=get('storyMenuText')||openingNodeV19('p','storyMenuText');chapterCopy.append(s.chapterTitle,s.chapterText);const first=openingNodeV19('div','','opening-first-v19');s.first=openingNodeV19('p','openingFirstStepV19');first.append(openingNodeV19('span','','','Le premier geste'),s.first);s.chapterContext.append(chapterCopy,first);journeySection.append(s.chapters,s.chapterContext);
 const chapterSelect=get('chapterSelect'),chapterLabel=panel.querySelector('label[for=chapterSelect]');chapterSelect.classList.add('opening-source-v19');chapterSelect.tabIndex=-1;chapterSelect.setAttribute('aria-hidden','true');if(chapterLabel)chapterLabel.classList.add('opening-source-v19');journeySection.append(chapterSelect);if(chapterLabel)journeySection.append(chapterLabel);
 const support=openingNodeV19('div','openingSupportV19','opening-support-v19');
 function disclosure(id,label){const detail=openingNodeV19('details',id);detail.append(openingNodeV19('summary','','',label));support.append(detail);return detail;}
 const modes=disclosure('openingModesV19','Autres façons de jouer'),modeSelect=get('playMode'),modeLabel=panel.querySelector('label[for=playMode]');if(modeLabel)modes.append(modeLabel);modes.append(modeSelect);for(const id of ['modeDescription','duelOptions','lanPanel'])if(get(id))modes.append(get(id));
 const oldDetails=[...panel.querySelectorAll('.completeOptions details')],profile=oldDetails.find(el=>el.querySelector('#profileName')),comfort=oldDetails.find(el=>el.querySelector('#volume'));
 if(profile){profile.id='openingProfileV19';support.append(profile);}if(comfort){comfort.id='openingComfortV19';support.append(comfort);}
 const comfortTarget=comfort||disclosure('openingComfortV19','Son et confort');for(const id of ['quality','presentation']){const control=get(id);if(control)comfortTarget.append(control.closest('p')||control);}if(get('inputSettingsMenuButton'))comfortTarget.append(get('inputSettingsMenuButton'));
 const appendix=openingNodeV19('details','openingGuideV19');appendix.append(openingNodeV19('summary','','','Avant de partir'));
 const legend=panel.querySelector('.legend');if(legend)appendix.append(legend);if(get('heroDetails')){get('heroDetails').hidden=true;appendix.append(get('heroDetails'));}
 for(const child of oldChildren){if(child.parentNode!==panel)continue;if(child.matches('.completeOptions,.hero-selection,.story-premise'))continue;if(child.matches('p')&&child.id!=='menuFeedback')appendix.append(child);}
 comfortTarget.append(appendix);
 const feedback=get('menuFeedback');if(feedback){feedback.setAttribute('aria-live','polite');identity.append(feedback);}
 const footer=openingNodeV19('footer','','opening-footer-v19');footer.append(openingNodeV19('p','','','Une aventure solo · PC et téléphone · Sans compte'),openingNodeV19('p','','','Les Royaumes de l’Éclipse · '+(typeof ROYAUMES_VERSION==='string'?ROYAUMES_VERSION:'1.9')));
 panel.replaceChildren(mast,main,roster,journeySection,support,footer);
 function reveal(id){const target=get(id);if(!target)return;target.open=true;target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});target.querySelector('summary')?.focus({preventScroll:true});}
 const storyButton=get('storyMenuOpen')||openingButtonV19('storyMenuOpen','La chronique',()=>{if(typeof openChronicle==='function')openChronicle();});storyButton.textContent='La chronique';nav.append(storyButton,openingButtonV19('openingModesButtonV19','Duels',()=>reveal('openingModesV19')),openingButtonV19('openingProfileButtonV19','Voyageur',()=>reveal('openingProfileV19')),openingButtonV19('openingComfortButtonV19','Confort',()=>reveal('openingComfortV19')));
 const dialogue=openingNodeV19('section','openingDialogueV19');dialogue.hidden=true;dialogue.setAttribute('aria-labelledby','openingDialogueTitleV19');s.dialogue=dialogue;
 s.title=openingNodeV19('h2','openingDialogueTitleV19');s.voice=openingNodeV19('span','','opening-speaker-v19');s.text=openingNodeV19('p');const live=openingNodeV19('div');live.setAttribute('role','status');live.setAttribute('aria-live','polite');live.setAttribute('aria-atomic','true');live.append(s.voice,s.text);
 const dialogueActions=openingNodeV19('div','','opening-dialogue-actions-v19');s.next=openingButtonV19('openingDialogueNextV19','Réponse →',()=>{if(!s.current)return;if(!s.expanded){if(innerHeight<=500&&openOpeningChronicleV110(s.current))return;s.expanded=true;renderOpeningBeatV19();s.next.focus({preventScroll:true});return;}if(s.line===0&&s.current.reply){s.line=1;renderOpeningBeatV19();}else dismissOpeningBeatV19();});s.skip=openingButtonV19('openingDialogueSkipV19','Passer les paroles',skipOpeningNarrativeV19);dialogueActions.append(s.next,s.skip);dialogue.append(s.title,live,dialogueActions);document.body.append(dialogue);
 s.recall=openingButtonV19('openingRecallV19','Paroles du lieu',recallOpeningNarrativeV19);s.recall.hidden=true;s.recall.setAttribute('aria-label','Relire les paroles complètes du lieu');(get('interfaceToolsV18')||document.body).append(s.recall);
 dialogue.addEventListener('pointerdown',event=>event.stopPropagation());dialogue.addEventListener('focusin',()=>{if(typeof clearInputs==='function')clearInputs();});
 gallery.addEventListener('click',()=>queueMicrotask(refreshOpeningMenuV19));
 const selectionObserver=new MutationObserver(()=>{s.menuKey='';refreshOpeningMenuV19();});selectionObserver.observe(gallery,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed','disabled']});s.selectionObserver=selectionObserver;
 get('chapterSelect').addEventListener('change',()=>{s.menuKey='';refreshOpeningMenuV19();});get('playMode').addEventListener('change',()=>{s.menuKey='';refreshOpeningMenuV19();});
 const lifecycleObserver=new MutationObserver(()=>{if(!menu.hidden){s.dialogue.hidden=true;s.recall.hidden=true;document.body.classList.remove('opening-speaking-v19');s.menuKey='';refreshOpeningMenuV19();}else updateOpeningExperienceV19(0);});for(const id of ['menu','pausePanel','choicePanel','journeyChoice','mapPanel','chronicle','inputSettings'])if(get(id))lifecycleObserver.observe(get(id),{attributes:true,attributeFilter:['hidden']});s.lifecycleObserver=lifecycleObserver;
 addEventListener('resize',()=>{s.layoutKey='';if(s.current)updateOpeningExperienceV19(0);});
 refreshOpeningMenuV19();return s;
}
