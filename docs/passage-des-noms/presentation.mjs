/** Presentation helpers. They never own collisions, contacts, damage or time. */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,f=0)=>Number.isFinite(v)?v:f;
export function createLocomotion(){
 let x=0,z=0;
 return {
  next(dt,desired,locked=false){
   if(locked){x=z=0;return{x:0,y:0,z:0};}
   dt=clamp(finite(dt),0,.1);const dx=finite(desired.x),dz=finite(desired.z);
   const rate=Math.hypot(dx,dz)<.01?24:x*dx+z*dz<0?22:14,a=1-Math.exp(-dt*rate);
   x+=(dx-x)*a;z+=(dz-z)*a;
   if(Math.hypot(dx,dz)<.01&&Math.hypot(x,z)<.015)x=z=0;
   return{x,y:0,z};
  },
  resolved(velocity){x=finite(velocity.x);z=finite(velocity.z);},
  reset(){x=z=0;},
  get velocity(){return{x,y:0,z};},
 };
}

/** Slow resolution changes with hysteresis; geometry and gameplay stay intact. */
export function createRenderBudget(){
 let ceiling=1,current=1,floor=1,mean=1/60,slow=0,fast=0,sinceChange=0,changes=0;
 return {
  configure(value,light=false){ceiling=clamp(finite(value,1),.75,2);floor=Math.min(ceiling,light?.8:ceiling>1?1:.85);current=ceiling;mean=1/60;slow=fast=sinceChange=0;return current;},
  observe(dt,active=true){
   if(!active||!Number.isFinite(dt)||dt<=0||dt>.25){slow=fast=0;return null;}
   sinceChange+=dt;mean+=(dt-mean)*(1-Math.exp(-dt*2));
   slow=mean>.026?slow+dt:0;fast=mean<.018?fast+dt:0;
   let next=current;
   if(slow>=1.5&&sinceChange>=1.5)next=Math.max(floor,current-.125);
   else if(fast>=4&&sinceChange>=8)next=Math.min(ceiling,current+.125);
   if(Math.abs(next-current)<.001)return null;
   current=Math.round(next*1000)/1000;slow=fast=sinceChange=0;changes++;return current;
  },
  get stats(){return{dpr:current,ceiling,floor,adjustments:changes};},
 };
}

/** Fixed light direction, snapped in its projection plane to shadow texels. */
export function shadowAnchor(player,mapSize=2048){
 const length=Math.hypot(18,27,12),nx=18/length,ny=27/length,nz=12/length;
 const r=Math.hypot(12,18),rx=12/r,rz=-18/r;
 const ux=ny*rz,uy=nz*rx-nx*rz,uz=-ny*rx;
 const step=48/mapSize,px=player.x,py=player.y+1,pz=player.z;
 const right=Math.round((px*rx+pz*rz)/step)*step;
 const up=Math.round((px*ux+py*uy+pz*uz)/step)*step;
 const depth=px*nx+py*ny+pz*nz;
 return{x:right*rx+up*ux+depth*nx,y:up*uy+depth*ny,z:right*rz+up*uz+depth*nz};
}
