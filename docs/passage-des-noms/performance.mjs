/** Additive acted reactions. No movement, collision, invulnerability or damage. */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
export function createPerformance(){
 let clock=0,lastHeading=null,lastVelocity={x:0,z:0},leanX=0,leanZ=0,turn=0,reaction=null;
 return {
  react(kind,{direction=1,intensity=1}={}){
   const duration={impact:.32,heavy:.48,block:.23,rebound:.38,parry:.32,parried:.52}[kind];
   if(!duration)return false;
   reaction={kind,start:clock,duration,direction:direction<0?-1:1,intensity:clamp(intensity,.35,1.4)};return true;
  },
  sample(dt,{heading=0,velocity={x:0,z:0},state='idle',actionTime=0}={}){
   clock+=Math.max(0,dt);const a=dt>0?clamp((velocity.x-lastVelocity.x)/dt,-12,12):0,b=dt>0?clamp((velocity.z-lastVelocity.z)/dt,-12,12):0;
   const forward=-Math.sin(heading)*a-Math.cos(heading)*b,right=Math.cos(heading)*a-Math.sin(heading)*b;
   const angular=dt>0&&lastHeading!==null?clamp(wrap(heading-lastHeading)/dt,-7,7):0;
   const s=1-Math.exp(-dt*12);leanX+=(clamp(forward*.009,-.1,.1)-leanX)*s;leanZ+=(clamp(-right*.009,-.09,.09)-leanZ)*s;turn+=(angular*.018-turn)*s;
   lastHeading=heading;lastVelocity={...velocity};
   let hit=0,twist=0,brace=0,kind=null;
   if(reaction){const u=(clock-reaction.start)/reaction.duration;if(u>=1)reaction=null;else{
    kind=reaction.kind;const pulse=Math.sin(Math.PI*Math.min(1,u/.28))*Math.exp(-u*2.7)+(u>=.28?Math.sin((u-.28)/.72*Math.PI)*.25:0),v=pulse*reaction.intensity;
    if(kind==='impact'||kind==='heavy'){hit=-v*(kind==='heavy'?.27:.16);twist=v*reaction.direction*.14;}
    if(kind==='block'){brace=v*.2;hit=-v*.05;}
    if(kind==='rebound'||kind==='parried'){hit=-v*.16;twist=-v*reaction.direction*(kind==='parried'?.35:.17);}
    if(kind==='parry'){brace=-v*.32;twist=v*.12;}
   }}
   const dead=['death','dead'].includes(state),collapse=dead?Math.min(1,actionTime/1.1):0;
   return{leanX:dead?0:leanX,leanZ:dead?0:leanZ,turn:dead?0:turn,hit,twist,brace,kind,collapse};
  }
 };
}
