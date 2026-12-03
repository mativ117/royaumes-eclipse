/** Camera-only clearance. These roles remain solid for actors and combat. */
export const CAMERA_SOFT_ROLES=Object.freeze(['column','parapet','bridge-rail','prop','door']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export function cameraProbeRadius(aspect=1,fov=51,near=.1){return clamp(near*Math.tan(fov*Math.PI/360)*Math.hypot(1,aspect)+.10,.22,.34);}

/** Fixed FOV, explicit hard clearance, delayed/limited return to full distance.
 * Slender scenery never changes the boom length; the world fades its occluders.
 */
export function createCameraRig({sweep}){
 if(typeof sweep!=='function')throw new TypeError('Camera needs a clearance query');
 let position=null,target=null,lastPlayer=null,arm=0,clearFor=0,blockedBy=null;
 const reset=()=>{position=target=lastPlayer=null;arm=0;clearFor=0;blockedBy=null;};
 return{
  reset,
  update(dt,{player,yaw=0,pitch=.25,aspect=1,fov=51,near=.1}){
   dt=clamp(Number.isFinite(dt)?dt:0,0,.1);
   if(lastPlayer&&distance(lastPlayer,player)>6)reset();lastPlayer={...player};
   const wanted=aspect<1?9:7.7,s=Math.sin(yaw),c=Math.cos(yaw),eye={x:player.x,y:player.y+1.45,z:player.z};
   const goal={x:player.x+s*wanted+c*.65,y:player.y+2.3+Math.sin(pitch)*wanted,z:player.z+c*wanted-s*.65};
   const aim={x:player.x-s*2.7,y:player.y+1.6,z:player.z-c*2.7};
   const length=distance(eye,goal),radius=cameraProbeRadius(aspect,fov,near),options={excludeActors:true,excludeRoles:CAMERA_SOFT_ROLES};
   const hit=sweep(eye,goal,radius,options);blockedBy=hit?.colliderId||null;
   const allowed=hit?Math.max(.15,length*hit.fraction-.06):length;
   if(!position){arm=allowed;const k=arm/length;position={x:mix(eye.x,goal.x,k),y:mix(eye.y,goal.y,k),z:mix(eye.z,goal.z,k)};target={...aim};}
   if(allowed<arm){arm=allowed;clearFor=0;}
   else if(allowed>arm+.12){clearFor+=dt;if(clearFor>.22)arm=Math.min(allowed,arm+2.6*dt);}
   else clearFor=0;
   const k=arm/length,desired={x:mix(eye.x,goal.x,k),y:mix(eye.y,goal.y,k),z:mix(eye.z,goal.z,k)};
   const a=1-Math.exp(-dt*11),b=1-Math.exp(-dt*14);
   position={x:mix(position.x,desired.x,a),y:mix(position.y,desired.y,a),z:mix(position.z,desired.z,a)};
   target={x:mix(target.x,aim.x,b),y:mix(target.y,aim.y,b),z:mix(target.z,aim.z,b)};
   // Keep the interpolated near plane out of real walls during an orbit.
   const guard=sweep(eye,position,radius,options);
   if(guard){const d=distance(eye,position),t=Math.max(0,guard.fraction-.06/Math.max(.001,d));position={x:mix(eye.x,position.x,t),y:mix(eye.y,position.y,t),z:mix(eye.z,position.z,t)};}
   return{position:{...position},target:{...target},radius,boom:distance(eye,position),allowed,blockedBy};
  }
 };
}
