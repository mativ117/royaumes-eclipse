'use strict';
// Shared contact owner: the hit reaction must not layer a second generic impact.
let combatAudioV18={context:null,guards:new WeakMap()};
function playCombatContactSoundV18(target,amount,blocked=false){
 if(!target||![target.x,target.z].every(Number.isFinite)||!blocked&&!(amount>0))return null;
 if(typeof audio==='undefined'||!audio)return null;
 if(combatAudioV18.context!==audio)combatAudioV18={context:audio,guards:new WeakMap()};
 const now=audio.currentTime,last=combatAudioV18.guards.get(target);
 if(blocked){if(last!==undefined&&now-last<.12)return null;combatAudioV18.guards.set(target,now);}
 else if(last!==undefined&&now-last<.025)return null;
 const id=target.heroId||(typeof p!=='undefined'&&target===p&&typeof hero!=='undefined'?hero:'');
 const bossMaterial=target.authoredBoss?({bell:'metal',root:'stone',abyss:'void'}[target.authoredBoss.role]):null;
 const material=blocked?'guard':bossMaterial||(target.type==='warden'||target.type==='archer'?'ceramic':target.type==='shade'||id==='neant'||id==='eclipse'?'void':target.type==='sentinel'||target.type==='boss'||id==='rempart'?'metal':target.type==='anchor'||target.type==='porter'||id==='colosse'?'stone':'cloth');
 const voice=encounterSound(material+'_hit',{x:target.x,z:target.z},blocked?.8:Math.min(1.25,.45+amount/90));
 if(voice)voice.contactMaterial=material;return voice;
}
