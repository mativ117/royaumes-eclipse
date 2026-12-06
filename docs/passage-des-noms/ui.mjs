/** UI and input for the Passage. Rendering, simulation and damage stay outside. */
const STORAGE_KEY = 'royaumes-eclipse-refonte-ui-v1';
const DEFAULT_BINDINGS = Object.freeze({ up:'KeyW', down:'KeyS', left:'KeyA', right:'KeyD', attack:'KeyJ', guard:'KeyK', dodge:'Space', power:'KeyE', interact:'KeyF',target:'KeyR' });
const LABELS = Object.freeze({ up:'Avancer', down:'Reculer', left:'Aller à gauche', right:'Aller à droite', attack:'Frapper / charger', guard:'Parer', dodge:'Esquive', power:'Traversée', interact:'Interagir',target:'Cible / recentrer' });
const DEFAULT_SETTINGS = Object.freeze({ quality:'high', volume:.7, reducedMotion:false, hints:true, camera:'drag' });
const VALID_CODE = /^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Control(Left|Right)|Alt(Left|Right)|Enter|Backspace|Tab)$/;
const text = (value,max=4096) => typeof value==='string'?value.slice(0,max):'';
const finite = (value,fallback=0) => Number.isFinite(value)?value:fallback;
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
const put = (element,value) => {if(element.textContent===value)return false;element.textContent=value;return true;};
function codeLabel(code) { return ({Space:'Espace',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',ShiftLeft:'Maj G',ShiftRight:'Maj D',ControlLeft:'Ctrl G',ControlRight:'Ctrl D',AltLeft:'Alt G',AltRight:'Alt D',Backspace:'Retour',Enter:'Entrée',Tab:'Tab'})[code] || code?.replace(/^Key|^Digit/,'') || '—'; }
function loadSettings(storage,win) {
  const settings={...DEFAULT_SETTINGS,reducedMotion:!!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches,bindings:{...DEFAULT_BINDINGS}};
  try { const raw=JSON.parse(storage?.getItem(STORAGE_KEY)||'null'); if(!raw||raw.version!==1)return settings;
    if(raw.quality==='high'||raw.quality==='light')settings.quality=raw.quality;
    if(Number.isFinite(raw.volume))settings.volume=clamp(raw.volume,0,1);
    for(const key of ['reducedMotion','hints'])if(typeof raw[key]==='boolean')settings[key]=raw[key];
    if(['drag','captured'].includes(raw.camera))settings.camera=raw.camera;
    const oldKeys=Object.keys(DEFAULT_BINDINGS).filter(k=>k!=='target'),oldCodes=oldKeys.map(k=>raw.bindings?.[k]);
    if(oldCodes.every(c=>typeof c==='string'&&VALID_CODE.test(c))&&new Set(oldCodes).size===oldCodes.length){
      settings.bindings=Object.fromEntries(oldKeys.map(k=>[k,raw.bindings[k]]));
      const preferred=raw.bindings?.target;
      settings.bindings.target=typeof preferred==='string'&&VALID_CODE.test(preferred)&&!oldCodes.includes(preferred)?preferred:['KeyR','KeyT','KeyV','KeyC','Digit0'].find(c=>!oldCodes.includes(c));
    }
  }catch{}return settings;
}

export function createUI(callbacks={},options={}) {
  const doc=options.document||document,win=doc.defaultView||window,$=id=>doc.getElementById(id),canvas=$('world');
  if(!canvas)throw new Error('Le passage attend son écran de jeu.');
  let storage;try{storage=win.localStorage;}catch{}
  const settings=loadSettings(storage,win),keys=new Set(),holds={attack:new Set(),guard:new Set()},cleanup=[],resetPointers=[];
  const input={moveX:0,moveZ:0,lookX:0,lookY:0,zoomDelta:0,pointerX:0,pointerY:0,attackHeld:false,guardHeld:false,heavyHeld:false,usingTouch:!!win.matchMedia?.('(pointer:coarse)').matches,actions:[]};
  let mode='menu',ready=false,resumeAvailable=false,pendingStart=false,disposed=false,captureAction=null,settingsReturnMode='menu',readingReturnMode='menu',previousFocus=null,lastSubtitle='',subtitleSpeaker='',interaction=null,stickPointer=null,lookPointer=null,lookLastX=0,lookLastY=0,stickX=0,stickZ=0,attackSince=0,hintTimeout=null,blurTimer=null,layoutFrame=0,objectiveReturnMode='menu',lastObjective={title:'',detail:''},lessonAvailable=false,targetData=null,wasLocked=false;
  const listen=(target,type,fn,opts)=>{target.addEventListener(type,fn,opts);cleanup.push(()=>target.removeEventListener(type,fn,opts));};
  const invoke=(name,...args)=>{if(typeof callbacks[name]==='function')return callbacks[name](...args);};
  const getSettings=()=>({...settings,bindings:{...settings.bindings}});
  function emit(action,detail={}){if(input.actions.length>=24)input.actions.shift();const event={type:action,...detail};input.actions.push(event);invoke('onAction',action,detail);}
  function saveSettings(){try{storage?.setItem(STORAGE_KEY,JSON.stringify({version:1,...getSettings()}));}catch{}doc.body.classList.toggle('reduced-motion',settings.reducedMotion);syncControlLabels();invoke('onSettings',getSettings());}
  function setHeld(action,source,active,cancelled=false){const group=holds[action],before=group.size>0;if(active)group.add(source);else group.delete(source);const held=group.size>0;input[action+'Held']=held;
    if(before===held)return;if(held){if(action==='attack')attackSince=performance.now();emit(action+'-start');}else{if(action==='attack'){input.heavyHeld=false;emit(cancelled?'attack-cancel':'attack-release',{heldSeconds:Math.max(0,(performance.now()-attackSince)/1000)});}else emit('guard-end');}
    doc.querySelector(`[data-action="${action}"]`)?.classList.toggle('is-held',held);
  }
  function clearInput(){keys.clear();for(const reset of resetPointers)reset();for(const action of ['attack','guard'])for(const source of [...holds[action]])setHeld(action,source,false,true);stickPointer=lookPointer=null;stickX=stickZ=0;input.moveX=input.moveZ=input.lookX=input.lookY=input.zoomDelta=0;input.heavyHeld=false;$('stickKnob').style.translate='0px 0px';for(const button of doc.querySelectorAll('.touch-action'))button.classList.remove('is-held');}
  function updateMove(){
    if(mode!=='playing'||$('settingsDialog').open||$('readingDialog').open||$('objectiveDialog').open){input.moveX=input.moveZ=0;return;}
    const has=(action,arrow,alias)=>{const free=code=>!Object.entries(settings.bindings).some(([a,key])=>a!==action&&key===code);return keys.has(settings.bindings[action])||(free(arrow)&&keys.has(arrow))||(settings.bindings[action]===DEFAULT_BINDINGS[action]&&alias.some(code=>free(code)&&keys.has(code)));};
    let x=stickX+(has('right','ArrowRight',['KeyD'])?1:0)-(has('left','ArrowLeft',['KeyA','KeyQ'])?1:0),z=stickZ+(has('down','ArrowDown',['KeyS'])?1:0)-(has('up','ArrowUp',['KeyW','KeyZ'])?1:0),length=Math.hypot(x,z);if(length>1){x/=length;z/=length;}input.moveX=x;input.moveZ=z;
  }
  function updateTouch(){doc.body.classList.toggle('ui-touch',input.usingTouch);$('touchControls').hidden=mode!=='playing'||!input.usingTouch;syncControlLabels();}
  function setTouch(){if(!input.usingTouch){input.usingTouch=true;updateTouch();}}
  function focusCanvas(){if(mode==='playing')canvas.focus({preventScroll:true});}
  function requestPause(reason='manual') {if(mode!=='playing')return;if(typeof callbacks.onPause==='function')invoke('onPause',reason);else showPause(reason);clearInput();}
  function requestResume(){if(typeof callbacks.onResume==='function')invoke('onResume');else showPlaying();}
  function scheduleHUDLayout(){if(layoutFrame)return;layoutFrame=win.requestAnimationFrame(()=>{layoutFrame=0;const r=doc.querySelector('.status-block').getBoundingClientRect();doc.documentElement.style.setProperty('--hud-bottom',`${Math.round(r.bottom)}px`);});}
  function showMenu(){mode='menu';if(doc.pointerLockElement===canvas)doc.exitPointerLock?.();clearInput();closeDialogs(false);$('front').hidden=false;$('gameHUD').hidden=true;$('pauseScreen').hidden=$('endScreen').hidden=true;updateTouch();doc.body.dataset.uiMode=mode;syncLoading();$('enterJourney').focus({preventScroll:true});}
  function showPlaying(){mode='playing';closeDialogs(false);$('front').hidden=$('pauseScreen').hidden=$('endScreen').hidden=true;$('gameHUD').hidden=false;doc.body.dataset.uiMode=mode;updateTouch();updateMove();scheduleHUDLayout();focusCanvas();win.clearTimeout(hintTimeout);$('controlHints').classList.remove('faded');hintTimeout=win.setTimeout(()=>$('controlHints').classList.add('faded'),10000);}
  function showPause(reason='manual'){mode='paused';if(doc.pointerLockElement===canvas)doc.exitPointerLock?.();clearInput();$('front').hidden=$('endScreen').hidden=true;$('gameHUD').hidden=false;$('pauseScreen').hidden=false;$('pauseReason').textContent=reason==='hidden'||reason==='blur'?'Le voyage attend votre retour.':'Le passage vous attend.';doc.body.dataset.uiMode=mode;updateTouch();$('resumeJourney').focus({preventScroll:true});}
  function showEnd(data={}){mode='ended';if(doc.pointerLockElement===canvas)doc.exitPointerLock?.();clearInput();closeDialogs(false);$('front').hidden=$('gameHUD').hidden=$('pauseScreen').hidden=true;$('endScreen').hidden=false;$('endTitle').textContent=text(data.title)||'Un nom retrouve sa voix.';$('endText').textContent=text(data.text||data.message);$('endEyebrow').textContent=text(data.eyebrow)||'CE QUI DEMEURE';doc.body.dataset.uiMode=mode;updateTouch();$('replayJourney').focus({preventScroll:true});}
  function syncLoading(){const button=$('enterJourney');if(button._passageRetry){button.disabled=pendingStart;button.textContent='Réessayer le passage';}else{button.disabled=!ready||pendingStart;button.textContent=ready?(resumeAvailable?'Recommencer depuis l’entrée':'Suivre Iria →'):'Préparation du passage…';}button.classList.toggle('primary',!resumeAvailable);button.classList.toggle('secondary',resumeAvailable);$('continueJourney').disabled=!ready||pendingStart;$('continueJourney').hidden=!resumeAvailable;$('loadStatus').classList.toggle('ready',ready);}
  function setResumeAvailable(value,label){resumeAvailable=!!value;$('restartJourney').textContent=resumeAvailable?'Reprendre au dernier refuge':'Recommencer le passage';$('replayJourney').textContent=resumeAvailable?'Reprendre au dernier refuge':'Rejouer le passage';$('continueJourney').textContent=typeof label==='string'&&label?text(label,120):'Reprendre le passage →';syncLoading();}
  function setLoading(value,label='',isReady){let data;if(typeof value==='object'&&value)data=value;else if(typeof value==='boolean')data={ready:!value};else if(typeof value==='number')data={progress:value,label,ready:isReady??value>=1};else data={label:value};
    if(Number.isFinite(data.progress))$('loadProgress').value=clamp(data.progress,0,1);if(typeof data.label==='string')$('loadLabel').textContent=text(data.label,280);if(typeof data.ready==='boolean')ready=data.ready;if(ready){$('enterJourney')._passageRetry=null;delete $('enterJourney').dataset.retry;$('loadStatus').classList.remove('load-error');$('loadProgress').value=1;if(!data.label)$('loadLabel').textContent='Le passage est prêt.';}syncLoading();}
  function setError(data={}){if(mode!=='menu')showMenu();const message=typeof data==='string'?data:text(data.message)||'Le passage n’a pas pu se préparer.';setLoading({label:message,ready:false});$('loadStatus').classList.add('load-error');if(typeof data.retry==='function'){const button=$('enterJourney');button.disabled=false;button.textContent='Réessayer le passage';button.dataset.retry='true';button._passageRetry=data.retry;}else{delete $('enterJourney').dataset.retry;$('enterJourney')._passageRetry=null;}invoke('onError',message);}
  async function begin(){const button=$('enterJourney');if(button._passageRetry){button._passageRetry();return;}if(!ready||pendingStart)return;clearInput();pendingStart=true;syncLoading();try{if(typeof callbacks.onStart==='function')await invoke('onStart',getSettings());else showPlaying();}catch(error){setError({message:error?.message||'Le passage ne peut pas commencer.'});}finally{pendingStart=false;syncLoading();}}
  function syncControlLabels(){for(const el of doc.querySelectorAll('[data-binding]'))el.textContent=el.dataset.binding==='pause'?'Échap':codeLabel(settings.bindings[el.dataset.binding]);$('controlHints').hidden=!settings.hints;for(const button of doc.querySelectorAll('[data-binding-action]')){button.textContent=button.dataset.bindingAction===captureAction?'Pressez une touche…':codeLabel(settings.bindings[button.dataset.bindingAction]);button.classList.toggle('capturing',button.dataset.bindingAction===captureAction);}const move=doc.querySelector('[data-hint="move"]');if(move)move.textContent=[settings.bindings.up,settings.bindings.left,settings.bindings.down,settings.bindings.right].map(codeLabel).join(' / ')+' : se déplacer';$('mouseHint').textContent=settings.camera==='captured'?'Clic : capturer la souris · Échap : libérer':'Souris : glisser pour regarder';const actions=doc.querySelector('[data-hint="actions"]');if(actions)actions.textContent=`${codeLabel(settings.bindings.dodge)} : esquive · ${codeLabel(settings.bindings.power)} : traversée · ${codeLabel(settings.bindings.interact)} : interagir · ${codeLabel(settings.bindings.target)} : cible`;}
  function renderBindings(){const list=$('bindingList');list.replaceChildren();for(const [action,label]of Object.entries(LABELS)){const row=doc.createElement('label');row.className='binding-row';const title=doc.createElement('span');title.textContent=label;const button=doc.createElement('button');button.type='button';button.dataset.bindingAction=action;button.setAttribute('aria-label',`Changer la touche : ${label}`);button.addEventListener('click',()=>{captureAction=action;$('bindingStatus').textContent=`${label} : pressez une nouvelle touche. Échap annule.`;syncControlLabels();});row.append(title,button);list.append(row);}syncControlLabels();}
  function openSettings(){if($('settingsDialog').open)return;settingsReturnMode=mode;previousFocus=doc.activeElement;if(mode==='playing')requestPause('settings');clearInput();$('cameraSetting').value=settings.camera;$('qualitySetting').value=settings.quality;$('volumeSetting').value=String(settings.volume);$('volumeValue').textContent=Math.round(settings.volume*100)+' %';$('reducedMotionSetting').checked=settings.reducedMotion;$('hintsSetting').checked=settings.hints;$('settingsDialog').showModal();$('closeSettings').focus();}
  function closeSettings(resume=true){if(!$('settingsDialog').open)return;captureAction=null;syncControlLabels();$('settingsDialog').close();if(resume&&settingsReturnMode==='playing')requestResume();else if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});}
  function openReading(){if(!lastSubtitle||$('readingDialog').open||$('objectiveDialog').open)return;readingReturnMode=mode;previousFocus=doc.activeElement;if(mode==='playing')requestPause('reading');clearInput();$('readingTitle').textContent=subtitleSpeaker||'Une voix près de vous.';$('readingText').textContent=lastSubtitle;$('readingDialog').showModal();$('closeReading').focus();}
  function closeReading(resume=true){if(!$('readingDialog').open)return;$('readingDialog').close();if(resume&&readingReturnMode==='playing')requestResume();else if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});}
  function openObjective(){if($('objectiveDialog').open)return;objectiveReturnMode=mode;previousFocus=doc.activeElement;if(mode==='playing')requestPause('objective');clearInput();$('objectiveTitle').textContent=lastObjective.title;$('objectiveComplete').textContent=lastObjective.detail;$('beginEncounter').hidden=!lessonAvailable;$('objectiveDialog').showModal();$('closeObjective').focus();}
  function closeObjective(resume=true){if(!$('objectiveDialog').open)return;$('objectiveDialog').close();if(resume&&objectiveReturnMode==='playing')requestResume();else if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});}
  function closeDialogs(resume=false){closeSettings(resume);closeReading(resume);closeObjective(resume);}
  function say(value,speaker=''){const data=typeof value==='object'&&value?value:{text:value,speaker};const body=text(data.text||data.message),speakerName=text(data.speaker,100);if(body===lastSubtitle&&speakerName===subtitleSpeaker)return;lastSubtitle=body;subtitleSpeaker=speakerName;$('subtitleText').textContent=body;$('subtitleSpeaker').textContent=subtitleSpeaker;$('subtitleSpeaker').hidden=!subtitleSpeaker;$('subtitle').hidden=!body;scheduleHUDLayout();}
  function updateHUD(data={}){
    const hp=finite(data.hp,NaN),maximum=finite(data.maxHp??data.max,NaN);if(Number.isFinite(hp)&&Number.isFinite(maximum)&&maximum>0){const value=clamp(hp,0,maximum);put($('healthText'),`${Math.ceil(value)} / ${Math.ceil(maximum)}`);const scale=`scaleX(${value/maximum})`;if($('healthFill').style.transform!==scale)$('healthFill').style.transform=scale;const track=doc.querySelector('.health-track');if(track.getAttribute('aria-valuemax')!==String(maximum))track.setAttribute('aria-valuemax',String(maximum));if(track.getAttribute('aria-valuenow')!==String(value))track.setAttribute('aria-valuenow',String(value));}
    if(typeof data.area==='string')put($('areaName'),text(data.area,100));
    if(Object.hasOwn(data,'objective')){const objective=typeof data.objective==='object'&&data.objective?data.objective:{title:data.objective,detail:data.objectiveDetail};lastObjective={title:text(objective.title||objective.text,250),detail:text(objective.detail,1200)};const changed=put($('objectiveText'),text(objective.title||objective.text,250));const detail=text(objective.detail,250),detailChanged=put($('objectiveDetail'),detail);$('objectiveDetail').hidden=!detail;if(changed||detailChanged)scheduleHUDLayout();}
    if(Object.hasOwn(data,'lessonAvailable')){lessonAvailable=!!data.lessonAvailable;$('beginEncounter').hidden=!lessonAvailable;}
    if(Object.hasOwn(data,'target')){targetData=data.target;doc.querySelector('.status-block').classList.toggle('has-target',!!targetData);$('targetLock').hidden=!targetData;if(targetData){
      $('targetLock').title=codeLabel(settings.bindings.target)+' : cible / recentrer';$('targetLock').setAttribute('aria-label',targetData.canRelease?'Délier le serment':targetData.locked?'Libérer la cible':'Verrouiller la cible');put($('targetName'),targetData.name+(targetData.locked?' · Ciblé':' · Cible'));
      put($('targetValues'),targetData.exposed?(targetData.canRelease?'Délier maintenant':'Fil ouvert · approchez')+` · ${Math.max(0,targetData.remaining||0).toFixed(1)} s`:`Vie ${Math.ceil(targetData.hp)} · ${targetData.poiseLabel||'Attache'} ${Math.ceil(targetData.posture)}/${Math.ceil(targetData.maxPosture)}`);
      $('targetHealth').style.transform=`scaleX(${clamp(targetData.hp/targetData.maxHp,0,1)})`;$('targetPosture').style.transform=`scaleX(${clamp(targetData.posture/targetData.maxPosture,0,1)})`;
      $('targetLock').classList.toggle('exposed',!!targetData.exposed);
    }scheduleHUDLayout();}
    if(Object.hasOwn(data,'feedback')){put($('combatFeedback'),text(data.feedback,160));$('combatFeedback').hidden=!data.feedback;scheduleHUDLayout();}
    if(Object.hasOwn(data,'interaction')){interaction=data.interaction;const label=typeof interaction==='string'?interaction:text(interaction?.label,180);put($('interactionLabel'),label);$('interaction').hidden=!label;$('interaction').disabled=interaction?.enabled===false;}
    if(Object.hasOwn(data,'subtitle'))say(data.subtitle);
    for(const action of ['power','dodge','guard']){const amount=finite(data.cooldowns?.[action],0),button=doc.querySelector(`[data-action="${action}"]`),label=doc.querySelector(`[data-timer="${action}"]`);button.classList.toggle('cooling',amount>0);put(label,amount>0?`${amount.toFixed(amount<10?1:0)} s`:'');}
    if(data.labels&&typeof data.labels==='object')for(const action of ['power','attack','guard','dodge'])if(typeof data.labels[action]==='string')doc.querySelector(`[data-label="${action}"]`).textContent=text(data.labels[action],35);
    input.heavyHeld=input.attackHeld&&performance.now()-attackSince>=380;
  }
  const editable=target=>target?.closest?.('input,select,textarea,button,a,[contenteditable="true"]');
  const movementKey=code=>Object.entries(settings.bindings).some(([action,key])=>['up','down','left','right'].includes(action)&&key===code)||['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyZ','KeyQ','KeyS','KeyD'].includes(code);
  listen(win,'keydown',event=>{
    if(disposed)return;
    if(captureAction){event.preventDefault();event.stopPropagation();if(event.code==='Escape'){captureAction=null;$('bindingStatus').textContent='Changement annulé.';syncControlLabels();return;}if(!VALID_CODE.test(event.code)){ $('bindingStatus').textContent='Choisissez une lettre, une flèche ou une touche de commande.';return;}const conflict=Object.keys(settings.bindings).find(key=>key!==captureAction&&settings.bindings[key]===event.code);if(conflict){$('bindingStatus').textContent=`Cette touche sert déjà à « ${LABELS[conflict]} ».`;return;}settings.bindings[captureAction]=event.code;captureAction=null;$('bindingStatus').textContent='Commande enregistrée.';saveSettings();return;}
    if(event.code==='Escape'){if($('settingsDialog').open){event.preventDefault();closeSettings();return;}if($('readingDialog').open){event.preventDefault();closeReading();return;}if($('objectiveDialog').open){event.preventDefault();closeObjective();return;}if(mode==='playing'){event.preventDefault();requestPause('manual');}else if(mode==='paused'){event.preventDefault();requestResume();}return;}
    if(mode!=='playing'||editable(event.target)||$('settingsDialog').open||$('readingDialog').open||$('objectiveDialog').open)return;
    if(movementKey(event.code)){event.preventDefault();keys.add(event.code);updateMove();}
    const action=Object.keys(settings.bindings).find(key=>settings.bindings[key]===event.code);if(!action||['up','down','left','right'].includes(action))return;event.preventDefault();if(event.repeat)return;
    if(action==='attack'||action==='guard')setHeld(action,'key:'+event.code,true);else emit(action);
  });
  listen(win,'keyup',event=>{keys.delete(event.code);for(const action of ['attack','guard'])setHeld(action,'key:'+event.code,false);updateMove();});
  listen(win,'blur',event=>{
    if(event.target!==win)return;
    win.clearTimeout(blurTimer);
    if(doc.hidden){if(mode==='playing')requestPause('hidden');else clearInput();return;}
    // On touch browsers a visible canvas/control focus transition may emit a
    // window blur. The owned pointer stays valid; visibility owns suspension.
    if(input.usingTouch||win.matchMedia?.('(pointer:coarse)').matches)return;
    blurTimer=win.setTimeout(()=>{if(mode==='playing'&&doc.hasFocus?.()===false)requestPause('blur');},120);
  });
  listen(win,'focus',()=>win.clearTimeout(blurTimer));
  listen(doc,'visibilitychange',()=>{if(doc.hidden&&mode==='playing')requestPause('hidden');});
  listen(win,'resize',scheduleHUDLayout);
  const coarse=win.matchMedia?.('(pointer:coarse)');if(coarse?.addEventListener)listen(coarse,'change',event=>{input.usingTouch=event.matches;updateTouch();});
  listen(canvas,'contextmenu',event=>{if(mode==='playing')event.preventDefault();});
  listen(canvas,'pointerdown',event=>{if(mode!=='playing')return;event.preventDefault();if(event.pointerType==='touch'){setTouch();if(lookPointer===null){lookPointer=event.pointerId;lookLastX=event.clientX;lookLastY=event.clientY;canvas.setPointerCapture?.(event.pointerId);}}else{focusCanvas();if(settings.camera==='captured'&&doc.pointerLockElement!==canvas){if(typeof canvas.requestPointerLock==='function'){try{Promise.resolve(canvas.requestPointerLock()).catch(()=>{settings.camera='drag';saveSettings();$('announcement').textContent='Capture indisponible : glissez pour regarder.';});return;}catch{}}settings.camera='drag';saveSettings();}if(event.button===0)setHeld('attack','mouse',true);if(event.button===2)setHeld('guard','mouse',true);}});
  listen(canvas,'pointermove',event=>{if(mode!=='playing')return;const rect=canvas.getBoundingClientRect();input.pointerX=(event.clientX-rect.left)/rect.width*2-1;input.pointerY=1-(event.clientY-rect.top)/rect.height*2;if(event.pointerType==='touch'){if(event.pointerId===lookPointer){input.lookX+=finite(event.clientX-lookLastX);input.lookY+=finite(event.clientY-lookLastY);lookLastX=event.clientX;lookLastY=event.clientY;event.preventDefault();}}else if(doc.pointerLockElement===canvas||event.buttons){input.lookX+=finite(event.movementX);input.lookY+=finite(event.movementY);}});
  const endCanvas=event=>{if(event.pointerId===lookPointer)lookPointer=null;if(event.pointerType!=='touch'){if(event.button===0||event.type!=='pointerup')setHeld('attack','mouse',false,event.type!=='pointerup');if(event.button===2||event.type!=='pointerup')setHeld('guard','mouse',false);}};
  listen(win,'pointerup',endCanvas);listen(canvas,'pointercancel',endCanvas);listen(canvas,'lostpointercapture',endCanvas);
  listen(canvas,'wheel',event=>{if(mode==='playing'){event.preventDefault();input.zoomDelta+=clamp(event.deltaY,-100,100);}},{passive:false});
  const stick=$('moveStick');
  for(const node of[canvas,$('touchControls')])listen(node,'contextmenu',event=>{if(mode==='playing')event.preventDefault();});
  function moveStick(event){if(event.pointerId!==stickPointer)return;const rect=stick.getBoundingClientRect(),radius=rect.width*.31,dx=event.clientX-rect.left-rect.width*.5,dz=event.clientY-rect.top-rect.height*.5,length=Math.hypot(dx,dz),gain=length>radius?radius/length:1;const magnitude=Math.min(1,length/radius),response=magnitude<=.1?0:(magnitude-.1)/.9;stickX=length?dx/length*response:0;stickZ=length?dz/length*response:0;$('stickKnob').style.translate=`${dx*gain}px ${dz*gain}px`;updateMove();}
  listen(stick,'pointerdown',event=>{if(mode!=='playing'||stickPointer!==null)return;event.preventDefault();setTouch();stickPointer=event.pointerId;stick.setPointerCapture?.(event.pointerId);moveStick(event);});
  listen(stick,'pointermove',event=>{if(event.pointerId===stickPointer){event.preventDefault();moveStick(event);}});
  const stopStick=event=>{if(event.pointerId!==stickPointer)return;stickPointer=null;stickX=stickZ=0;$('stickKnob').style.translate='0px 0px';updateMove();};for(const kind of ['pointerup','pointercancel','lostpointercapture'])listen(stick,kind,stopStick);
  for(const button of doc.querySelectorAll('.touch-action')){
    let pointer=null,lastX=0,lastY=0,lastPointerAt=-Infinity;resetPointers.push(()=>{pointer=null;});const action=button.dataset.action;
    listen(button,'pointerdown',event=>{if(mode!=='playing'||pointer!==null)return;event.preventDefault();setTouch();pointer=event.pointerId;lastX=event.clientX;lastY=event.clientY;lastPointerAt=performance.now();button.setPointerCapture?.(event.pointerId);if(action==='attack'||action==='guard')setHeld(action,'touch:'+event.pointerId,true);else{button.classList.add('is-held');emit(action);}});
    listen(button,'pointermove',event=>{if(event.pointerId!==pointer||mode!=='playing'||!['attack','guard'].includes(action))return;event.preventDefault();input.lookX+=finite(event.clientX-lastX);input.lookY+=finite(event.clientY-lastY);lastX=event.clientX;lastY=event.clientY;});
    const end=event=>{if(event.pointerId!==pointer)return;lastPointerAt=performance.now();if(action==='attack'||action==='guard')setHeld(action,'touch:'+pointer,false,event.type!=='pointerup');pointer=null;button.classList.remove('is-held');};
    for(const kind of ['pointerup','pointercancel','lostpointercapture'])listen(button,kind,end);
    listen(button,'click',event=>{if(event.detail===0&&performance.now()-lastPointerAt>600&&mode==='playing'){if(action==='attack'||action==='guard'){setHeld(action,'accessible',true);setHeld(action,'accessible',false);}else emit(action);}});
  }
  listen(doc,'pointerlockchange',()=>{const locked=doc.pointerLockElement===canvas;if(wasLocked&&!locked&&mode==='playing')requestPause('manual');wasLocked=locked;});
  listen($('objectiveHelp'),'click',openObjective);listen($('closeObjective'),'click',()=>closeObjective());listen($('objectiveDialog'),'cancel',event=>{event.preventDefault();closeObjective();});
  listen($('beginEncounter'),'click',()=>{closeObjective(false);invoke('onBeginEncounter');});
  listen($('targetLock'),'click',()=>{if(mode==='playing')emit(targetData?.canRelease?'interact':'target');});

  listen($('interaction'),'click',()=>{if(mode==='playing')emit('interact',interaction&&typeof interaction==='object'&&typeof interaction.id==='string'?{id:interaction.id}:{});});
  listen($('enterJourney'),'click',begin);listen($('continueJourney'),'click',async()=>{if(!ready||pendingStart)return;clearInput();pendingStart=true;syncLoading();try{if(typeof callbacks.onContinue==='function')await invoke('onContinue',getSettings());else if(typeof callbacks.onStart==='function')await invoke('onStart',{...getSettings(),resume:true});else showPlaying();}catch(error){setError({message:error?.message||'La reprise n’a pas pu être ouverte.'});}finally{pendingStart=false;syncLoading();}});listen($('pauseJourney'),'click',()=>requestPause('manual'));listen($('resumeJourney'),'click',requestResume);
  for(const id of ['frontSettings','pauseSettings'])listen($(id),'click',openSettings);
  listen($('closeSettings'),'click',()=>closeSettings());listen($('settingsDialog'),'cancel',event=>{event.preventDefault();closeSettings();});
  listen($('readSubtitle'),'click',openReading);listen($('closeReading'),'click',()=>closeReading());listen($('readingDialog'),'cancel',event=>{event.preventDefault();closeReading();});
  for(const id of ['restartJourney','replayJourney'])listen($(id),'click',()=>{clearInput();closeDialogs(false);if(typeof callbacks.onRestart==='function')invoke('onRestart',getSettings());else begin();});
  for(const id of ['returnFront','endReturnFront'])listen($(id),'click',()=>{invoke('onMenu');showMenu();});
  listen($('cameraSetting'),'change',event=>{settings.camera=event.target.value==='captured'?'captured':'drag';saveSettings();});
  listen($('qualitySetting'),'change',event=>{settings.quality=event.target.value==='light'?'light':'high';saveSettings();});
  listen($('volumeSetting'),'input',event=>{settings.volume=clamp(Number(event.target.value)||0,0,1);$('volumeValue').textContent=Math.round(settings.volume*100)+' %';saveSettings();});
  listen($('reducedMotionSetting'),'change',event=>{settings.reducedMotion=event.target.checked;saveSettings();});listen($('hintsSetting'),'change',event=>{settings.hints=event.target.checked;saveSettings();});
  listen($('resetBindings'),'click',()=>{settings.bindings={...DEFAULT_BINDINGS};captureAction=null;renderBindings();$('bindingStatus').textContent='Commandes rétablies.';saveSettings();});
  renderBindings();doc.body.classList.toggle('reduced-motion',settings.reducedMotion);updateTouch();syncLoading();scheduleHUDLayout();
  return {input,settings,getSettings,updateHUD,say,setLoading,setError,setResumeAvailable,showMenu,showPlaying,showPause,showEnd,openSettings,closeSettings,openObjective,closeObjective,clearInput,
    chapter(visible){$('chapterReveal').hidden=!visible;},
    announce(message){$('announcement').textContent=text(message,350);},
    consumeLook(){const out={x:input.lookX,y:input.lookY,zoom:input.zoomDelta,lookX:input.lookX,lookY:input.lookY};input.lookX=input.lookY=input.zoomDelta=0;return out;},
    consumeActions(){const out=input.actions.splice(0);return out;},
    requestPointerLock(){if(mode==='playing')return canvas.requestPointerLock?.();},
    get mode(){return mode;},
    dispose(){if(disposed)return;disposed=true;clearInput();win.clearTimeout(hintTimeout);win.clearTimeout(blurTimer);if(layoutFrame)win.cancelAnimationFrame(layoutFrame);closeDialogs(false);for(const off of cleanup)off();},
  };
}
export { STORAGE_KEY, DEFAULT_BINDINGS };
