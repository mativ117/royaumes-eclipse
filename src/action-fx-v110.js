'use strict';
// Visual state only. The game owns movement, hit timing, health and collisions.
const actionFxV110={root:null,lines:null,dust:null,clock:0,stamp:0,cursor:0,actors:new Map(),classes:new Map(),shots:new Map(),particles:[],sessionActor:null,sessionWorld:null,events:0,stats:{emitted:0,dropped:0,peakLines:0,peakDust:0,drawCalls:0}};
const ACTION_PALETTE_V110=Object.freeze({rempart:[.58,.82,.86],voltigeur:[.87,.69,.43],lame:[.82,.85,.77],tisseuse:[.62,.65,.82],cendres:[.95,.37,.11],voleur:[.63,.65,.71],bergere:[.83,.82,.60],colosse:[.65,.56,.40],accordeur:[.91,.73,.38],neant:[.38,.49,.59],eclipse:[.90,.69,.34]});
const ACTION_LIMITS_V110=Object.freeze({reduced:Object.freeze({lines:88,dust:16,events:4,reduced:true}),light:Object.freeze({lines:176,dust:40,events:7,reduced:false}),high:Object.freeze({lines:336,dust:72,events:12,reduced:false})});
const ACTION_QUAD_V110=Object.freeze([[0,-1,.18],[0,1,.18],[1,-.2,1],[0,1,.18],[1,.2,1],[1,-.2,1]]);
function actionFxLimitsV110(){return typeof localProfile!=='undefined'&&localProfile.settings?.reduced?ACTION_LIMITS_V110.reduced:typeof quality!=='undefined'&&quality==='light'?ACTION_LIMITS_V110.light:ACTION_LIMITS_V110.high;}
function actionFxBatchV110(capacity,name){
 const geometry=new THREE.BufferGeometry(),positions=new THREE.BufferAttribute(new Float32Array(capacity*18),3),colors=new THREE.BufferAttribute(new Float32Array(capacity*24),4);positions.setUsage(THREE.DynamicDrawUsage);colors.setUsage(THREE.DynamicDrawUsage);geometry.setAttribute('position',positions);geometry.setAttribute('color',colors);geometry.setDrawRange(0,0);
 const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:1,depthWrite:false,depthTest:true,side:THREE.DoubleSide,fog:true,toneMapped:true});material.forceSinglePass=true;const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.frustumCulled=false;mesh.renderOrder=2;actionFxV110.root.add(mesh);return{geometry,material,positions,colors,mesh,capacity,count:0};
}
function actionFxActiveV110(){return !!actionFxV110.root;}
function initActionFxV110(){
 if(actionFxV110.root)return actionFxV110;if(typeof scene==='undefined'||!scene||typeof THREE==='undefined')return null;
 const s=actionFxV110;s.root=new THREE.Group();s.root.name='ActionFxV110 — physical gestures and powers';scene.add(s.root);s.lines=actionFxBatchV110(384,'Thin action strokes');s.dust=actionFxBatchV110(80,'Grounded foot dust');for(let i=0;i<176;i++)s.particles.push({life:0,max:1,color:[0,0,0]});return s;
}
function actionFxSessionV110(){const s=actionFxV110,actor=typeof p==='undefined'?null:p,root=typeof journey!=='undefined'?journey.root:null;if(s.sessionActor!==actor||s.sessionWorld!==root){clearActionFxV110();s.sessionActor=actor;s.sessionWorld=root;}}
function actionFxColorV110(id){return Object.hasOwn(ACTION_PALETTE_V110,id)?ACTION_PALETTE_V110[id]:ACTION_PALETTE_V110.rempart;}
function actionFxHeroV110(actor,id){return id||actor?.heroId||(typeof p!=='undefined'&&actor===p&&typeof hero==='string'?hero:'rempart');}
function actionFxHeadingV110(actor,heading){return Number.isFinite(heading)?heading:Number.isFinite(actor?.aim)?actor.aim:typeof p!=='undefined'&&actor===p&&typeof aim==='number'?aim:0;}
function actionFxHeightV110(actor){const root=typeof p!=='undefined'&&actor===p&&typeof player!=='undefined'?player.root:actor?.root;return Number.isFinite(root?.position?.y)?root.position.y:0;}
function actionFxActorV110(actor){
 if(!actor||![actor.x,actor.z].every(Number.isFinite))return null;const s=initActionFxV110();if(!s)return null;let a=s.actors.get(actor);if(!a){a={actor,stamp:s.stamp,x:actor.x,z:actor.z,dodging:false,dustDistance:0,powerSerial:actor.powerVisualSerial||0,powerId:'',powerClock:9,powerFromX:actor.x,powerFromZ:actor.z,cut:false,block:0};s.actors.set(actor,a);}return a;
}
function actionFxParticleV110(type,x,y,z,dx,dy,dz,length,width,life,color,opacity=.6,speed=0,gravity=0){
 const s=actionFxV110;if(!s.root)return false;const q=s.particles[s.cursor++%s.particles.length];if(q.life>0)s.stats.dropped++;q.color[0]=color[0];q.color[1]=color[1];q.color[2]=color[2];Object.assign(q,{type,x,y,z,dx,dy,dz,length,width,life,max:life,opacity,speed,gravity,vx:dx*speed,vy:dy*speed,vz:dz*speed});s.stats.emitted++;return true;
}
function actionFxStripV110(batch,x0,y0,z0,x1,y1,z1,width,color,alpha,ground=false){
 const limit=batch===actionFxV110.dust?actionFxLimitsV110().dust:actionFxLimitsV110().lines;if(batch.count>=Math.min(batch.capacity,limit)){actionFxV110.stats.dropped++;return false;}
 let wx,wy,wz;const dx=x1-x0,dy=y1-y0,dz=z1-z0;
 if(ground){const n=Math.hypot(dx,dz)||1;wx=-dz/n*width;wy=0;wz=dx/n*width;}else{const cam=typeof camera==='undefined'?null:camera.position,cx=(cam?.x??0)-(x0+x1)*.5,cy=(cam?.y??8)-(y0+y1)*.5,cz=(cam?.z??10)-(z0+z1)*.5;wx=dy*cz-dz*cy;wy=dz*cx-dx*cz;wz=dx*cy-dy*cx;const n=Math.hypot(wx,wy,wz)||1;wx=wx/n*width;wy=wy/n*width;wz=wz/n*width;}
 const index=batch.count++*6,pos=batch.positions,col=batch.colors;for(let i=0;i<6;i++){const c=ACTION_QUAD_V110[i],end=c[0],side=c[1];pos.setXYZ(index+i,(end?x1:x0)+wx*side,(end?y1:y0)+wy*side,(end?z1:z0)+wz*side);col.setXYZW(index+i,color[0],color[1],color[2],alpha*c[2]);}return true;
}
function actionFxLocalLineV110(x,z,h,ax,ay,az,bx,by,bz,width,color,alpha){const c=Math.cos(h),s=Math.sin(h);return actionFxStripV110(actionFxV110.lines,x+c*ax+s*az,ay,z-s*ax+c*az,x+c*bx+s*bz,by,z-s*bx+c*bz,width,color,alpha);}
function actionFxDustV110(actor,dx,dz,count=2){const color=[.54,.43,.31],x=actor.x,z=actor.z,n=Math.hypot(dx,dz)||1;dx/=n;dz/=n;for(let i=0;i<count;i++){const side=i%2?1:-1;actionFxParticleV110('dust',x-dx*.16-dz*side*.17,.055,z-dz*.16+dx*side*.17,-dx+dz*side*.18,.18+i*.06,-dz-dx*side*.18,.15+i*.035,.07,.28,color,.25,.65+i*.1,1.1);}}
function emitActionFxV110(type,actor,options={}){
 const s=initActionFxV110();if(s)actionFxSessionV110();const a=actionFxActorV110(actor);if(!s||!a)return false;const limits=actionFxLimitsV110();if(s.events++>=limits.events){s.stats.dropped++;return true;}
 const id=actionFxHeroV110(actor,options.id),h=actionFxHeadingV110(actor,options.heading),color=actionFxColorV110(id),dx=-Math.sin(h),dz=-Math.cos(h),base=actionFxHeightV110(actor);a.stamp=s.stamp;
 if(type==='dodge'){a.dodging=true;a.dustDistance=0;a.x=actor.x;a.z=actor.z;actionFxDustV110(actor,actor.dx??dx,actor.dz??dz,limits.reduced?1:3);return true;}
 if(type==='block'){a.block=.24;return true;}
 if(type==='shot'){
  const o=options.origin||{x:actor.x,y:base+1.35,z:actor.z};if(![o.x,o.y,o.z].every(Number.isFinite))return false;const rifle=id==='rempart',r=rifle?[1,.77,.41]:color,n=limits.reduced?2:rifle?5:3;
  for(let i=0;i<n;i++){const spread=(i-(n-1)*.5)*(rifle?.12:.23),c=Math.cos(spread),sn=Math.sin(spread),vx=dx*c-dz*sn,vz=dx*sn+dz*c;actionFxParticleV110('line',o.x,o.y,o.z,vx,i%2?.13:-.09,vz,rifle?.20:.13,rifle?.018:.025,rifle?.055:.12,r,rifle?.95:.76);}if(!limits.reduced)actionFxParticleV110('dust',o.x,o.y+.02,o.z,-dx,.6,-dz,.13,.052,.19,[.46,.44,.40],.18,.36,0);return true;
 }
 if(type==='power'){
  a.powerId=id;a.powerClock=0;a.powerSerial=actor.powerVisualSerial||0;a.powerFromX=options.from?.x??actor.x;a.powerFromZ=options.from?.z??actor.z;a.cut=false;
  if(id==='rempart'){const n=limits.reduced?4:8;for(let i=0;i<n;i++){const q=i/n*Math.PI*2,vx=Math.sin(q),vz=Math.cos(q);actionFxParticleV110('line',actor.x+vx*2.7,.12,actor.z+vz*2.7,vx,.28,vz,.40,.025,.32,color,.48,5,0);}return true;}
  if(id==='voltigeur'){for(const side of[-1,1])actionFxParticleV110('line',actor.x+Math.cos(h)*side*.24,.1,actor.z-Math.sin(h)*side*.24,dx*.14,.96,dz*.14,.6,.025,.3,color,.62,.65,0);actionFxDustV110(actor,dx,dz,2);return true;}
  if(id==='colosse'){for(const side of[-1,1])actionFxParticleV110('line',actor.x+Math.cos(h)*side*.35,1.1,actor.z-Math.sin(h)*side*.35,0,-1,0,.7,.04,.22,[.75,.65,.48],.7);return true;}
  if(id==='cendres'){for(let i=0;i<(limits.reduced?3:6);i++)actionFxParticleV110('line',actor.x+Math.cos(i)*.45,.1,actor.z+Math.sin(i)*.45,Math.sin(i)*.3,1,Math.cos(i)*.3,.28,.035,.35,color,.68,.8,.2);return true;}
  if(id==='lame'){for(const side of[-1,1])actionFxParticleV110('line',actor.x+Math.cos(h)*side*.18,base+1.15,actor.z-Math.sin(h)*side*.18,dx,-.1,dz,.38,.018,.16,color,.75);return true;}
  for(let i=0;i<(limits.reduced?2:3);i++)actionFxParticleV110('line',actor.x+Math.cos(h)*(i-1)*.18,base+1.1,actor.z-Math.sin(h)*(i-1)*.18,dx*.2,1,dz*.2,.2+i*.05,.019,.24,color,.66);return true;
 }
 if(type==='land'){const n=limits.reduced?4:8;for(let i=0;i<n;i++){const q=i/n*Math.PI*2;actionFxParticleV110('dust',actor.x+Math.sin(q)*.3,.06,actor.z+Math.cos(q)*.3,Math.sin(q),.5,Math.cos(q),.30,.09,.38,[.64,.52,.36],.48,2.2,2.7);}return true;}
 return false;
}
function actionFxLaunchV110(b,source){if(!b||b.enemy)return false;const owner=b.owner||source?.owner||source||(typeof p==='undefined'?null:p);if(!owner||!initActionFxV110())return false;emitActionFxV110('shot',owner,{id:b.heroId||owner.heroId,heading:Math.atan2(-b.dx,-b.dz),origin:{x:b.x,y:b.y??1.35,z:b.z}});return actionFxProjectileV110(b,b.x,b.z,b.y??1.35);}
function actionFxProjectileV110(b,oldX,oldZ,oldY=b?.y??1.35){
 const s=initActionFxV110();if(!s||!b||b.enemy||![b.x,b.z,b.y??1.35,oldX,oldZ,oldY].every(Number.isFinite))return false;actionFxSessionV110();let r=s.shots.get(b);if(!r){if(s.shots.size>=96){s.stats.dropped++;return false;}r={shot:b,x:oldX,y:oldY,z:oldZ,visible:b.mesh?.visible,stamp:s.clock};s.shots.set(b,r);if(b.mesh)b.mesh.visible=false;}r.stamp=s.clock;return true;
}
function syncClassFxV110(fx){const s=initActionFxV110();if(!s||!fx?.root)return false;let r=s.classes.get(fx);if(r){r.stamp=s.stamp;return true;}if(!['rift','burn','double','bergere','neant','eclipse','rhythm','incarnation','cover'].includes(fx.kind)||s.classes.size>=24)return false;r={fx,stamp:s.stamp,visible:fx.root.visible,pulses:0};s.classes.set(fx,r);if(fx.kind!=='cover')fx.root.visible=false;return true;}
function actionFxDrawGuardV110(a){
 const actor=a.actor;if(!(actor.shield>0)||actor.downed)return;const h=actionFxHeadingV110(actor),base=actionFxHeightV110(actor),edge=[.10,.72,.95],core=[.76,.97,1],pulse=Math.min(1,Math.max(0,a.block)/.24),width=.055+pulse*.018,alpha=.72+pulse*.14,batch=actionFxV110.lines,c=Math.cos(h),sn=Math.sin(h);
 // Guard architecture is a constant-width rib, not a tapered projectile streak.
 // Two nested strips share the existing batch: saturated edge + bright core.
 const rib=(ax,ay,az,bx,by,bz,w,color,opacity)=>{
  const first=batch.count*6;if(!actionFxLocalLineV110(actor.x,actor.z,h,ax,ay,az,bx,by,bz,w,color,opacity))return;
  const ex=actor.x+c*bx+sn*bz,ey=by,ez=actor.z-sn*bx+c*bz;
  for(let i=0;i<6;i++){const j=first+i;if(i===2||i===4||i===5)batch.positions.setXYZ(j,ex+(batch.positions.getX(j)-ex)*5,ey+(batch.positions.getY(j)-ey)*5,ez+(batch.positions.getZ(j)-ez)*5);batch.colors.setXYZW(j,color[0],color[1],color[2],opacity);}
 };
 const edgeRib=(ax,ay,az,bx,by,bz,weight=1)=>{rib(ax,ay,az,bx,by,bz,width*weight,edge,alpha);rib(ax,ay,az,bx,by,bz,width*.30*weight,core,.90+pulse*.08);};
 for(const side of[-1,1]){const x=.68*side;edgeRib(x,base+.5,.10,x*1.12,base+1.14,.18);edgeRib(x*1.12,base+1.14,.18,x*.88,base+1.85,.05);edgeRib(x*.88,base+1.85,.05,side*.34,base+1.92,.17,.80);for(const y of[.78,1.16,1.55])edgeRib(x*.90,base+y,-.26,x*1.10,base+y+.06,.23,.55);}
}
function actionFxDrawClassV110(r){
 const s=actionFxV110,fx=r.fx,actor=fx.owner,id=actionFxHeroV110(actor),color=actionFxColorV110(id),opacity=Math.min(1,Math.max(0,fx.life??1))*.58,age=s.clock,h=actionFxHeadingV110(actor,fx.heading),origin=fx.root.position,x=Number.isFinite(fx.x)?fx.x:origin.x,z=Number.isFinite(fx.z)?fx.z:origin.z,limits=actionFxLimitsV110(),line=(ax,ay,az,bx,by,bz,w,c=color,a=opacity)=>actionFxStripV110(s.lines,ax,ay,az,bx,by,bz,w,c,a);
 if(fx.kind==='rift'){for(const q of[fx.entrance,fx.exit])if(q)for(const side of[-1,1]){const wobble=Math.sin(age*2+side)*.04;line(q.x+side*.16,.08,q.z,q.x+side*(.29+wobble),1.1,q.z,.018);line(q.x+side*(.29+wobble),1.1,q.z,q.x+side*.10,2.35,q.z,.018);}return;}
 if(fx.kind==='cover'){for(const o of fx.collider||[]){const c=[.70,.57,.37];for(const side of[-1,1]){line(o.x+side*o.w*.5,.1,o.z+o.d*.5,o.x+side*o.w*.5,1.6,o.z+o.d*.5,.018,c,.50);line(o.x+side*o.w*.5,1.6,o.z+o.d*.5,o.x+side*o.w*.5,1.6,o.z-o.d*.5,.018,c,.50);}line(o.x-o.w*.5,1.6,o.z+o.d*.5,o.x+o.w*.5,1.6,o.z+o.d*.5,.018,c,.50);}return;}
 if(fx.kind==='burn'){const n=limits.reduced?5:limits.lines<200?9:13;for(let i=0;i<n;i++){const a=i*2.399963,rad=4.3*Math.sqrt((i+.4)/n),cx=x+Math.sin(a)*rad,cz=z+Math.cos(a)*rad,phase=(age*.8+i*.27)%1;line(cx,.035,cz,cx+Math.sin(i)*.12,.1+phase*.28,cz+Math.cos(i)*.1,.022,[.88,.27,.055],opacity*(1-phase)*.75);}return;}
 if(fx.kind==='double'){for(const side of[-1,1]){actionFxLocalLineV110(x,z,h,side*.12,1.95,0,side*.39,1.5,0,.022,color,opacity);actionFxLocalLineV110(x,z,h,side*.39,1.5,0,side*.47,.11,.08,.019,color,opacity*.75);actionFxLocalLineV110(x,z,h,side*.18,1.47,-.02,side*.20,.10,.08,.014,color,opacity*.35);}actionFxLocalLineV110(x,z,h,-.09,1.7,-.02,.09,1.7,-.02,.012,[.85,.82,.69],opacity);return;}
 if(fx.kind==='rhythm'){
  if((fx.pulses||0)>r.pulses){r.pulses=fx.pulses;const radius=5+fx.pulses*.7,n=limits.reduced?4:7;for(let i=0;i<n;i++){const a=i/n*Math.PI*2;actionFxParticleV110('line',actor.x+Math.sin(a)*radius,.08,actor.z+Math.cos(a)*radius,0,1,0,.35+(i%3)*.10,.018,.24,color,.68);}}
  for(let i=0;i<3;i++)actionFxLocalLineV110(actor.x,actor.z,h,(i-1)*.19,1.3,-.25,(i-1)*.19,1.50+(i%2)*.12,-.25,.017,color,opacity*.7);return;
 }
 if(fx.kind==='bergere'){for(let i=0;i<(limits.reduced?2:3);i++){const a=age*1.5+i*2.1,cx=origin.x+Math.sin(a)*.24,cz=origin.z+Math.cos(a)*.24,y=1.3+Math.sin(a*.7)*.18;line(cx,y,cz,cx-Math.sin(a)*.25,y+.24,cz-Math.cos(a)*.25,.016,[.87,.84,.64],opacity*.75);}return;}
 if(fx.kind==='neant'){for(let i=0;i<3;i++){const a=age*.8+i*2.094;line(origin.x+Math.sin(a)*.28,.65,origin.z+Math.cos(a)*.28,origin.x+Math.sin(a+.3)*.18,1.60,origin.z+Math.cos(a+.3)*.18,.023,[.34,.46,.58],opacity);}return;}
 if(fx.kind==='eclipse'){
  for(let j=0;j<3;j++){const a=j*2.094+age*.15,radius=.65;let px=x+Math.sin(a)*radius,pz=z+Math.cos(a)*radius,py=.18;for(let i=1;i<=5;i++){const u=i/5,theta=a+u*.85,qx=x+Math.sin(theta)*radius*(1-u*.5),qz=z+Math.cos(theta)*radius*(1-u*.5),qy=.18+u*2.6;line(px,py,pz,qx,qy,qz,.024,[.71,.56,.32],opacity);px=qx;py=qy;pz=qz;}}
  if(!limits.reduced)for(let i=0;i<6;i++){const a=i/6*Math.PI*2;line(x+Math.sin(a)*6.8,.04,z+Math.cos(a)*6.8,x+Math.sin(a+.035)*7,.04,z+Math.cos(a+.035)*7,.021,color,opacity*.5);}return;
 }
 if(fx.kind==='incarnation'){const y=actionFxHeightV110(actor);for(const side of[-1,1])actionFxLocalLineV110(actor.x,actor.z,h,side*.58,y+1.5,.1,side*.33,y+2.55,.04,.025,[.94,.76,.39],opacity);}
}
function clearActionFxV110(){
 const s=actionFxV110;if(!s.root)return;for(const [fx,r]of s.classes)if(fx.root)fx.root.visible=r.visible;for(const [shot,r]of s.shots)if(shot.mesh)shot.mesh.visible=r.visible;s.classes.clear();s.actors.clear();s.shots.clear();for(const q of s.particles)q.life=0;for(const b of[s.lines,s.dust]){b.count=0;b.geometry.setDrawRange(0,0);}s.events=0;
}
function updateActionFxV110(dt=0){
 const s=initActionFxV110();if(!s)return;const playing=typeof state==='undefined'||state==='playing';s.root.visible=playing||typeof state!=='undefined'&&state==='paused';if(!s.root.visible)return;
 dt=playing?Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0)):0;s.clock+=dt;s.stamp++;s.events=0;s.lines.count=s.dust.count=0;
 const playerActor=typeof p==='undefined'?null:p,worldRoot=typeof journey!=='undefined'?journey.root:null;
 if(s.sessionActor!==playerActor||s.sessionWorld!==worldRoot){clearActionFxV110();s.sessionActor=playerActor;s.sessionWorld=worldRoot;}
 const touchActor=actor=>{
  const a=actionFxActorV110(actor);if(!a)return;a.stamp=s.stamp;a.block=Math.max(0,a.block-dt);const id=actionFxHeroV110(actor),on=(actor.dashT||0)>0&&!actor.downed,dx=actor.x-a.x,dz=actor.z-a.z,travel=Math.hypot(dx,dz);
  if(on&&!a.dodging)emitActionFxV110('dodge',actor,{id});if(on&&travel>.025){a.dustDistance+=travel;let n=0;while(a.dustDistance>.30&&n++<4){a.dustDistance-=.30;actionFxDustV110(actor,dx,dz,actionFxLimitsV110().reduced?1:2);}}if(!on&&a.dodging)actionFxDustV110(actor,actor.dx||0,actor.dz||-1,2);a.dodging=on;
  if((actor.powerVisualSerial||0)!==a.powerSerial)emitActionFxV110('power',actor,{id,from:{x:a.x,z:a.z}});a.powerClock+=dt;
  if(a.powerId==='lame'&&!a.cut&&a.powerClock<.35&&Math.hypot(actor.x-a.powerFromX,actor.z-a.powerFromZ)>.12){const n=Math.hypot(actor.x-a.powerFromX,actor.z-a.powerFromZ),vx=(actor.x-a.powerFromX)/n,vz=(actor.z-a.powerFromZ)/n;actionFxParticleV110('line',(actor.x+a.powerFromX)*.5,1.1,(actor.z+a.powerFromZ)*.5,vx,.02,vz,Math.min(n,3.8),.025,.20,ACTION_PALETTE_V110.lame,.70);a.cut=true;}
  a.x=actor.x;a.z=actor.z;actionFxDrawGuardV110(a);
 };
 if(playerActor)touchActor(playerActor);if(typeof localParty!=='undefined')for(const actor of localParty)touchActor(actor);for(const [actor,a]of s.actors)if(a.stamp!==s.stamp)s.actors.delete(actor);
 if(typeof classEffects!=='undefined')for(const fx of classEffects){if(syncClassFxV110(fx))actionFxDrawClassV110(s.classes.get(fx));}
 for(const [fx,r]of s.classes)if(r.stamp!==s.stamp){if(fx.root)fx.root.visible=r.visible;s.classes.delete(fx);}
 for(const [shot,r]of s.shots){
  if(shot.t<=0||s.clock-r.stamp>.18){if(shot.mesh)shot.mesh.visible=r.visible;s.shots.delete(shot);continue;}const y=shot.y??1.35,color=actionFxColorV110(shot.heroId),dx=shot.dx||0,dz=shot.dz||-1,n=Math.hypot(dx,dz)||1,length=shot.heroId==='rempart'?.44:.26;actionFxStripV110(s.lines,shot.x-dx/n*length,y,shot.z-dz/n*length,shot.x,y,shot.z,shot.heroId==='rempart'?.018:.026,shot.heroId==='rempart'?[1,.85,.57]:color,.95);const travel=Math.hypot(shot.x-r.x,shot.z-r.z);if(travel>.02&&travel<2.5)actionFxStripV110(s.lines,r.x,r.y,r.z,shot.x,y,shot.z,.012,color,.35);r.x=shot.x;r.y=y;r.z=shot.z;
 }
 for(const q of s.particles){
  if(q.life<=0)continue;q.life=Math.max(0,q.life-dt);if(!q.life)continue;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vy-=q.gravity*dt;const f=q.life/q.max,alpha=q.opacity*f*f,color=q.color;
  if(q.type==='dust')actionFxStripV110(s.dust,q.x-Math.max(.02,q.length*f)*q.dx,q.y,q.z-Math.max(.02,q.length*f)*q.dz,q.x,q.y+.035*f,q.z,q.width*(.7+f*.3),color,alpha,true);else actionFxStripV110(s.lines,q.x-q.dx*q.length*.5,q.y-q.dy*q.length*.5,q.z-q.dz*q.length*.5,q.x+q.dx*q.length*.5,q.y+q.dy*q.length*.5,q.z+q.dz*q.length*.5,q.width,color,alpha);
 }
 for(const b of[s.lines,s.dust]){b.positions.needsUpdate=b.colors.needsUpdate=true;b.geometry.setDrawRange(0,b.count*6);b.mesh.visible=b.count>0;}
 s.stats.peakLines=Math.max(s.stats.peakLines,s.lines.count);s.stats.peakDust=Math.max(s.stats.peakDust,s.dust.count);s.stats.drawCalls=(s.lines.count>0?1:0)+(s.dust.count>0?1:0);
}
function disposeActionFxV110(){const s=actionFxV110;if(!s.root)return;clearActionFxV110();for(const b of[s.lines,s.dust]){b.geometry.dispose();b.material.dispose();}s.root.removeFromParent();s.root=s.lines=s.dust=null;s.particles=[];s.sessionActor=s.sessionWorld=null;}
