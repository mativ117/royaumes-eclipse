/** Bounded presentation effects; contacts and danger positions come from combat. */
export function createEffects(T,scene){
 const g=new T.Group();scene.add(g);const geo=new T.ConeGeometry(.035,.22,4),mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,depthWrite:false}),mesh=new T.InstancedMesh(geo,mat,96);mesh.frustumCulled=false;mesh.count=0;g.add(mesh);
 const pool=Array.from({length:96},()=>({life:0})),dummy=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0);let cursor=0,time=0,reducedMotion=false;
 const lineGeo=new T.BufferGeometry().setFromPoints(Array.from({length:20},()=>new T.Vector3())),lineMat=new T.LineBasicMaterial({color:'#e4bc75',transparent:true,opacity:.65}),bond=new T.Line(lineGeo,lineMat);g.add(bond);
 const trailGeo=new T.BufferGeometry(),trailPos=new Float32Array(18*18);trailGeo.setAttribute('position',new T.BufferAttribute(trailPos,3));trailGeo.setDrawRange(0,0);const trailMat=new T.MeshBasicMaterial({color:'#edcf98',side:T.DoubleSide,transparent:true,opacity:.42,depthWrite:false});trailMat.forceSinglePass=true;const trail=new T.Mesh(trailGeo,trailMat);trail.frustumCulled=false;g.add(trail);let samples=[];
 const danger=new T.Group();g.add(danger);const dangers=new Map();let sequence=0;
 function burst(position,kind='hit',strength=1){if(!position)return;const count=reducedMotion?2:kind==='parry'?13:kind==='dodge'?4:7;for(let i=0;i<count;i++){const p=pool[cursor++%pool.length],angle=(i*2.399963+sequence*.3);Object.assign(p,{life:kind==='dodge'?.3:.24,max:kind==='dodge'?.3:.24,x:position.x,y:position.y??.1,z:position.z,vx:Math.cos(angle)*(1+i%3)*strength,vy:kind==='dodge'?.3:1.2+i%4*.3,vz:Math.sin(angle)*(1+i%3)*strength,tint:kind==='parry'?'#ffebc1':kind==='hurt'?'#d85e4e':kind==='dodge'?'#9b8b74':'#dfbb80'});}sequence++;}
 function cancel(id){const d=dangers.get(id);if(!d)return false;d.o.removeFromParent();d.geometry.dispose();d.material.dispose();dangers.delete(id);return true;}
 function telegraph(id,point,radius,seconds,options={}){
  if(!point||!Number.isFinite(radius))return;cancel(id);
  let geometry;
  if(options.kind==='sentinel'){
   const shape=new T.Shape();shape.moveTo(-.12,0);shape.lineTo(.12,0);shape.lineTo(.12,2.4);shape.lineTo(.42,2.4);shape.lineTo(0,3.2);shape.lineTo(-.42,2.4);shape.lineTo(-.12,2.4);shape.closePath();geometry=new T.ShapeGeometry(shape);
  }else geometry=new T.RingGeometry(Math.max(.05,radius-.07),radius,48);
  const material=new T.MeshBasicMaterial({color:'#d37362',side:T.DoubleSide,transparent:true,opacity:.65,depthWrite:false}),o=new T.Mesh(geometry,material);o.rotation.set(-Math.PI/2,0,options.kind==='sentinel'?options.heading:0);o.position.set(point.x,point.y+.04,point.z);danger.add(o);dangers.set(id,{o,geometry,material,until:time+seconds+.12,max:seconds});
 }

 function update(dt,{bondFrom,bondTo,bondPhase,weapon,attacking=false}={}){time+=dt;let count=0;for(const p of pool){p.life-=dt;if(p.life<=0)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=5*dt;dummy.position.set(p.x,p.y,p.z);dummy.quaternion.setFromUnitVectors(up,new T.Vector3(p.vx,p.vy,p.vz).normalize());dummy.scale.setScalar(Math.max(.1,p.life/p.max));dummy.updateMatrix();mesh.setMatrixAt(count,dummy.matrix);color.set(p.tint);mesh.setColorAt(count,color);count++;}mesh.count=count;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  bond.visible=!!bondFrom&&!!bondTo&&!['released','broken'].includes(bondPhase);if(bond.visible){const a=lineGeo.attributes.position;for(let i=0;i<20;i++){const u=i/19;a.setXYZ(i,bondFrom.x*(1-u)+bondTo.x*u,bondFrom.y*(1-u)+bondTo.y*u-Math.sin(u*Math.PI)*.35,bondFrom.z*(1-u)+bondTo.z*u);}a.needsUpdate=true;bond.material.color.set(bondPhase==='exposed'?'#f8eaca':'#c49157');}
  if(!reducedMotion&&attacking&&weapon){samples.push({base:weapon.base.clone(),tip:weapon.tip.clone(),life:.11});if(samples.length>9)samples.shift();}for(const s of samples)s.life-=dt;samples=samples.filter(s=>s.life>0);let n=0;for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i];for(const v of[a.base,a.tip,b.tip,a.base,b.tip,b.base]){trailPos[n++]=v.x;trailPos[n++]=v.y;trailPos[n++]=v.z;}}trailGeo.attributes.position.needsUpdate=true;trailGeo.setDrawRange(0,n/3);
  for(const[id,d]of dangers){const left=d.until-time;d.material.opacity=Math.max(0,Math.min(.7,left*2));if(left<=0){d.o.removeFromParent();d.geometry.dispose();d.material.dispose();dangers.delete(id);}}
 }
 function clear(){for(const p of pool)p.life=0;samples=[];mesh.count=0;trailGeo.setDrawRange(0,0);for(const d of dangers.values()){d.o.removeFromParent();d.geometry.dispose();d.material.dispose();}dangers.clear();}
 return {burst,telegraph,cancel,update,clear,get stats(){return{particles:mesh.count,capacity:pool.length,telegraphs:dangers.size};},setOptions(options={}){reducedMotion=!!options.reducedMotion;if(reducedMotion)samples=[];},dispose(){clear();g.removeFromParent();for(const a of[geo,mat,lineGeo,lineMat,trailGeo,trailMat])a.dispose();}};
}
