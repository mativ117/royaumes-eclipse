/** Original sculpted landmark; presentation only. World owns collider changes. */
export function createNameDoor(T,loader,{parent,palette,occlusion,base='./assets/environment/'}={}){
 const root=new T.Group();root.name='La Porte qui oublie';root.position.set(-5.7,0,2.6);parent.add(root);
 const geometry=new Set(),owned=new Set(),leaves=[];let disposed=false,time=0,state='closed',pulse=0,opening=0,nameMaterial;
 const ready=new Promise((resolve,reject)=>loader.load(base+'porte-des-noms.glb',gltf=>{
  if(disposed){reject(new Error('Door disposed during loading'));return;}
  const model=gltf.scene;root.add(model);root.updateMatrixWorld(true);
  const old=new Set();
  model.traverse(o=>{
   if(o.name==='leaf-left'||o.name==='leaf-right')leaves.push({node:o,x:o.position.x,y:o.position.y,side:o.name==='leaf-left'?-1:1});
   if(!o.isMesh)return;geometry.add(o.geometry);const m=o.material;old.add(m);
   if(m.name==='name-light'){
    if(!nameMaterial){nameMaterial=palette.glow.clone();owned.add(nameMaterial);occlusion.apply(nameMaterial);}
    o.material=nameMaterial;
   }else o.material=m.name==='aged-bronze'?palette.brass:m.name==='pale-stone'?palette.paleStone:palette.blackStone;
   o.castShadow=o.receiveShadow=true;o.geometry.computeBoundingBox();occlusion.attributes(o.geometry,o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
  });for(const m of old)m.dispose();
  if(leaves.length!==2){reject(new Error('Door requires two authored leaves'));return;}
  resolve(true);
 },undefined,reject));
 return Object.freeze({root,ready,
  setState(value){if(!['closed','released','broken'].includes(value))throw new TypeError('Unknown door presentation');state=value;if(value==='closed'){opening=0;for(const l of leaves){l.node.position.setX(l.x);l.node.scale.x=1;}}},
  pulse(value=1){pulse=Math.max(0,Math.min(1,value));},
  update(dt){time+=dt;pulse=Math.max(0,pulse-dt*.42);const target=state==='released'?1:0;opening+=(target-opening)*(1-Math.exp(-dt*2.7));for(const l of leaves){l.node.position.x=l.x+l.side*opening*.60;l.node.scale.x=Math.max(.001,1-opening);}
   if(nameMaterial)nameMaterial.emissiveIntensity=state==='broken'?.08:state==='released'?2.1:.25+pulse*2.6;
  },
  get state(){return state;},get aperture(){return opening;},
  dispose(){disposed=true;root.removeFromParent();for(const g of geometry)g.dispose();for(const m of owned)m.dispose();},
 });
}
