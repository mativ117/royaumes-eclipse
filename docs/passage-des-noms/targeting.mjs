/** Stable same-world target selection. Collision/attack authority stays outside. */
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const headingTo=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
export const turnDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function createTargeting({isClear=()=>true,range=13}={}){
 let id=null,manualUntil=0,hiddenFor=0;
 const eligible=(player,a)=>a?.team==='enemy'&&a.alive&&a.active&&!a.pacified&&distance(player.position,a.position)<=range;
 const visible=(p,a)=>isClear({x:p.position.x,y:p.position.y+1.4,z:p.position.z},{x:a.position.x,y:a.position.y+1.2,z:a.position.z});
 function candidates(player,actors){return actors.filter(a=>eligible(player,a)&&visible(player,a)).sort((a,b)=>distance(player.position,a.position)-distance(player.position,b.position)||a.id.localeCompare(b.id));}
 return {
  acquire(player,actors){const old=actors.find(a=>a.id===id);if(eligible(player,old)&&visible(player,old))return old;const next=candidates(player,actors)[0]||null;id=next?.id||null;hiddenFor=0;manualUntil=0;return next;},
  preview(player,actors){return candidates(player,actors)[0]||null;},
  toggle(player,actors){manualUntil=0;if(id){id=null;return null;}return this.acquire(player,actors);},
  update(dt,player,actors){const a=actors.find(a=>a.id===id);if(!eligible(player,a)){id=null;hiddenFor=0;return null;}hiddenFor=visible(player,a)?0:hiddenFor+dt;if(hiddenFor>.7){id=null;return null;}return a;},
  manualLook(now){manualUntil=now+1.4;},
  cameraYaw(now,player,target,current,dt){if(!target||now<manualUntil)return current;return current+turnDelta(current,headingTo(player.position,target.position))*(1-Math.exp(-dt*5));},
  reset(){id=null;manualUntil=hiddenFor=0;},
  get id(){return id;},
 };
}
