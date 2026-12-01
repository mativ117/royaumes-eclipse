'use strict';
// Editable procedural scenery. This layer never extends ground, modifies a
// collider, moves an interaction, or supplies a new movement/height system.
let chapterCompositionV19=null;

function chapterProfileGeometryV19(){
 const rings=[[-.5,.49],[-.46,.49],[-.43,.46],[-.36,.46],[-.31,.36],[-.24,.33],[.27,.33],[.34,.37],[.39,.46],[.44,.46],[.47,.49],[.5,.49]],segments=64,positions=[],uv=[],indices=[];
 for(let j=0;j<rings.length;j++)for(let i=0;i<=segments;i++){
  const [y,r]=rings[j],a=i/segments*Math.PI*2,flute=j>3&&j<8?1-.1*Math.pow(.5+.5*Math.cos(a*8),3):1;
  positions.push(Math.cos(a)*r*flute,y,Math.sin(a)*r*flute);uv.push(i/segments*3,(y+.5)*2.5);
 }
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+segments+1;indices.push(a,b,a+1,b,b+1,a+1);}
 // Closed plinth/capital: the visual footprint remains within the native box.
 for(const [j,flip]of[[0,true],[rings.length-1,false]]){
  const center=positions.length/3;positions.push(0,rings[j][0],0);uv.push(.5,.5);
  for(let i=0;i<segments;i++){const a=j*(segments+1)+i;indices.push(center,flip?a:a+1,flip?a+1:a);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();return g;
}

function chapterSailGeometryV19({torn=false,curve=1}={}){
 const positions=[],uv=[],indices=[],nx=28,ny=26;
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,v=j/ny,fan=.23+.77*v;
  // Cloth drops from a narrow suspension; long folds and a curved hem carry
  // readable thickness/weight rather than a flat rectangular flag.
  positions.push((u-.5)*fan,1-v,curve*(.055*Math.sin(u*Math.PI*16)*(.2+v)+.24*v*v+.045*Math.sin(v*Math.PI)*Math.cos(u*Math.PI)));
  uv.push(u*2,v*3);
 }
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  if(torn&&j>ny-5&&((i>4&&i<7)||(i>23&&i<25))&&j>ny-1-(i%3))continue;
  const a=j*(nx+1)+i;indices.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();return g;
}

function chapterCompositionOwnerV19(parent,level){
 const owner=environmentOwnedStateV16(parent,level);owner.root.name='ChapterCompositionV19_'+level;owner.attachments=[];owner.replacements=[];owner.stats.piers=0;owner.stats.lamps=0;parent.add(owner.root);return owner;
}
function chapterSwapGeometryV19(owner,object,geometry){
 const previous=object.geometry;object.geometry=geometry;owner.restores.push(()=>{if(object.geometry===geometry)object.geometry=previous;});owner.replacements.push(object);
}
function chapterSwapMaterialV19(owner,object,material){
 const previous=object.material;object.material=material;owner.restores.push(()=>{if(object.material===material)object.material=previous;});
}
function chapterScenicBatchV19(owner,geometry,material,items,name){
 const object=environmentBatchV16(owner,geometry,material,items);if(object){object.name=name;object.userData.chapterSceneryV19=true;object.userData.shadowRole='overhead';}return object;
}
function chapterScenicCurvesV19(owner,material,paths,radius,name){
 const parts=paths.map(points=>({geo:environmentCurveGeometryV16(points,radius),pos:[0,0,0],size:[1,1,1]}));
 const object=environmentMergedV16(owner,parts,material);parts.forEach(p=>p.geo.dispose());object.name=name;object.userData.chapterSceneryV19=true;object.userData.shadowRole='overhead';return object;
}

function buildChapterCompositionV19(parent,level){
 const owner=chapterCompositionOwnerV19(parent,level),stone=environmentMaterialV16(owner,level===2?'#a5b2a0':'#b7b0a0','masonry'),dark=environmentMaterialV16(owner,level===2?'#444f48':'#343b3d','masonry'),bronze=environmentMaterialV16(owner,'#a38457','metal',.7),cloth=environmentMaterialV16(owner,level===3?'#303b3e':'#3c3839','cloth'),amber=environmentMaterialV16(owner,level===2?'#7e5d40':'#ad7545','cloth');
 cloth.side=amber.side=THREE.DoubleSide;
 if(level===1){
  const geometry=chapterProfileGeometryV19();owner.geometries.add(geometry);
  const obstacles=typeof baseWorld!=='undefined'&&baseWorld?.obstacles||world.obstacles;
  for(const obstacle of obstacles||[])if([12,23].includes(obstacle.x)&&[-9,-21,-31].includes(obstacle.z)&&obstacle.mesh){
   chapterSwapGeometryV19(owner,obstacle.mesh,geometry);chapterSwapMaterialV19(owner,obstacle.mesh,stone);owner.stats.piers++;
  }
  // Processional veils stand beyond the arrival floor, not across its camera
  // or the side exits. They expose the same cloth language as the protagonists.
  const veils=[],suspensions=[];
  for(const side of[-1,1])for(const [z,height,width]of[[10,12,6],[23,15,7]]){
   const x=side*24.8;veils.push({p:[x,.1,z],s:[width,height,1.5],r:[0,side*.18,side*.035]});
   suspensions.push({p:[x,height*.5,z-.15],s:[.09,height+.6,.09]});
  }
  chapterScenicBatchV19(owner,chapterSailGeometryV19({torn:true}),cloth,veils,'Votive veils — outside atrium');
  chapterScenicBatchV19(owner,new THREE.CylinderGeometry(1,1,1,8),bronze,suspensions,'Votive suspension standards');
  const buttresses=[],shrouds=[];
  for(const side of[-1,1])for(const [z,h]of[[-85,10],[-99,15]]){
   const x=side*30;buttresses.push({p:[x,h*.5,z],s:[2.7,h,2.9]});shrouds.push({p:[x,.2,z+1.7],s:[3.8,h*.8,1]});
  }
  chapterScenicBatchV19(owner,chapterProfileGeometryV19(),dark,buttresses,'Court memorial buttresses');
  chapterScenicBatchV19(owner,chapterSailGeometryV19({torn:true}),amber,shrouds,'Court memorial shrouds');
 }else if(level===2){
  const roots=[],branches=[];
  // These roots take a broad, asymmetrical silhouette, not the copied arches
  // of the cathedral. Every root remains beyond the route's maximum x=29.
  for(const side of[-1,1])for(const [z,height]of[[17,14],[-28,18],[-87,16]]){
   roots.push([[side*38,-2,z+4],[side*37,height*.32,z+2],[side*35,height*.78,z],[side*32,height,z-4]]);
   branches.push([[side*35,height*.7,z],[side*39,height*.9,z-2],[side*43,height*.96,z-7]]);
   branches.push([[side*36,height*.5,z+1],[side*32,height*.7,z+3],[side*31,height*.73,z+6]]);
  }
  chapterScenicCurvesV19(owner,dark,roots,.8,'The garden remembers — monumental roots');
  chapterScenicCurvesV19(owner,dark,branches,.23,'The garden remembers — crown branches');
  const remembrance=[];for(const side of[-1,1])for(const z of[15,-30,-88])remembrance.push({p:[side*34.2,2,z],s:[3,8.5,.8],r:[0,side*.25,side*.09]});
  chapterScenicBatchV19(owner,chapterSailGeometryV19({torn:true,curve:.7}),amber,remembrance,'Names caught in the roots');
  // Central cradles occupy the existing unwalkable water between both routes.
  // They are not a new bridge, relief or obstacle.
  chapterScenicCurvesV19(owner,stone,[[[-4.7,-1,-18],[-5,3,-18],[-3.2,8,-18],[0,10,-18]],[[4.7,-1,-18],[4.2,4,-18],[2.8,8.7,-18],[0,10,-18]]],.24,'The cradle of names — drowned memorial');
  chapterScenicBatchV19(owner,chapterSailGeometryV19({curve:.5}),cloth,[{p:[0,1,-18.1],s:[5,8,1]}],'The cradle of names — funerary mantle');
 }else{
  const sails=[],standards=[],ribs=[];
  // The convoy uses wind-bent sail spars and anatomical ribs. The secret island
  // east of x=30 is deliberately left free, even before it is revealed.
  for(const side of[-1,1])for(const [x,z,h,w]of[[22,20,15,7],[16,-1,12,5],[25,-29,17,7],[40,-46,16,6],[54,-62,19,7],[31,-98,18,6]]){
   sails.push({p:[side*x,.2,z],s:[w,h,2],r:[0,side*.3,side*.055]});
   standards.push({p:[side*x,h*.5,z-.18],s:[.10,h+.8,.10],r:[0,0,side*.025]});
  }
  chapterScenicBatchV19(owner,chapterSailGeometryV19({torn:true}),cloth,sails,'The last convoy — great wind sails');
  chapterScenicBatchV19(owner,new THREE.CylinderGeometry(1,1,1,8),bronze,standards,'The last convoy — tension spars');
  // Raised rib tips emerge outboard; their base connects visually to the hull,
  // never through the existing deck or its rail/collision envelope.
  for(const side of[-1,1])for(const [x,z,h]of[[15,15,5],[9,-7,4],[22,-29,6],[36,-47,7],[16,-75,5],[28,-101,8]])ribs.push([[side*x,-5,z+2],[side*(x+2),-1,z+1],[side*(x+3),h*.65,z],[side*(x+2),h,z-1.8]]);
  chapterScenicCurvesV19(owner,stone,ribs,.3,'The last convoy — living hull rib tips');
 }
 owner.root.updateMatrixWorld(true);return owner;
}

function buildChapterLampsV19(models){
 const owner=chapterCompositionOwnerV19(world.root,0);owner.root.name='CarillonProductionV19';owner.modelArray=models;
 const stone=environmentMaterialV16(owner,'#858c85','masonry'),metal=environmentMaterialV16(owner,'#ad8957','metal',.7);
 const crystal=new THREE.LatheGeometry([new THREE.Vector2(0,-.62),new THREE.Vector2(.14,-.45),new THREE.Vector2(.23,-.13),new THREE.Vector2(.16,.33),new THREE.Vector2(.05,.66),new THREE.Vector2(0,.77)],7);owner.geometries.add(crystal);
 const base=new THREE.LatheGeometry([new THREE.Vector2(0,0),new THREE.Vector2(.78,0),new THREE.Vector2(.78,.17),new THREE.Vector2(.6,.24),new THREE.Vector2(.51,.3),new THREE.Vector2(.35,.45),new THREE.Vector2(.19,.55),new THREE.Vector2(.15,1.14),new THREE.Vector2(.35,1.22),new THREE.Vector2(.33,1.28),new THREE.Vector2(0,1.28)],12);owner.geometries.add(base);
 const ring=new THREE.TorusGeometry(.35,.026,5,24);owner.geometries.add(ring);
 const ribs=[];for(let i=0;i<4;i++){const a=i*Math.PI*.5;ribs.push([[Math.cos(a)*.32,1.25,Math.sin(a)*.32],[Math.cos(a)*.39,1.66,Math.sin(a)*.39],[Math.cos(a)*.22,2.3,Math.sin(a)*.22],[0,2.59,0]]);}
 const ribParts=ribs.map(points=>({geo:environmentCurveGeometryV16(points,.022),pos:[0,0,0],size:[1,1,1]})),ribGeometry=mergedStageParts(ribParts);ribParts.forEach(part=>part.geo.dispose());ensureSurfaceUv(ribGeometry);owner.geometries.add(ribGeometry);
 for(const model of models||[])if(model.kind==='lamp'&&model.root&&model.crystal){
  const pedestal=model.root.children[0];if(!pedestal?.isMesh)continue;
  chapterSwapGeometryV19(owner,pedestal,base);chapterSwapMaterialV19(owner,pedestal,stone);chapterSwapGeometryV19(owner,model.crystal,crystal);
  for(const y of[1.24,2.4]){const object=new THREE.Mesh(ring,metal);object.rotation.x=Math.PI/2;object.position.y=y;object.castShadow=false;object.receiveShadow=true;model.root.add(object);owner.attachments.push(object);}
  const cage=new THREE.Mesh(ribGeometry,metal);cage.castShadow=false;cage.receiveShadow=true;model.root.add(cage);owner.attachments.push(cage);owner.stats.lamps++;
 }
 return owner;
}

function disposeChapterCompositionOwnerV19(owner){
 if(!owner)return;for(const object of owner.attachments)object.removeFromParent();
 // Identity-guarded restores do not undo a newer room or a V16 rebuild.
 for(const restore of owner.restores)restore();owner.root.removeFromParent();
 for(const geometry of owner.geometries)geometry.dispose();for(const material of owner.materials)material.dispose();for(const texture of owner.textures)texture.dispose();
}
function disposeChapterCompositionV19(){
 if(!chapterCompositionV19)return;for(const owner of[chapterCompositionV19.lamps,chapterCompositionV19.journey,chapterCompositionV19.base])disposeChapterCompositionOwnerV19(owner);chapterCompositionV19=null;
}
function initChapterCompositionV19(){
 if(typeof world==='undefined'||!world.root||typeof presentation==='undefined'||!presentation)return;
 if(chapterCompositionV19?.worldRoot===world.root)return;
 disposeChapterCompositionV19();chapterCompositionV19={worldRoot:world.root,base:buildChapterCompositionV19(world.root,1),journey:null,lamps:null};
}
function updateChapterCompositionV19(dt=0){
 initChapterCompositionV19();const state=chapterCompositionV19;if(!state)return;
 const chapter=typeof battle!=='undefined'&&battle?null:typeof journey!=='undefined'&&journey.level>1?journey:null;
 if(state.journey?.parent!==chapter?.root){disposeChapterCompositionOwnerV19(state.journey);state.journey=chapter?.root?buildChapterCompositionV19(chapter.root,chapter.level):null;}
 const models=typeof campaign==='undefined'?null:campaign?.trialModels??null;
 if(state.lamps?.modelArray!==models){disposeChapterCompositionOwnerV19(state.lamps);state.lamps=models?.length?buildChapterLampsV19(models):null;}
}
