'use strict';
const referenceMaterialLoads=[];
function restoreAuthoredAtlasEncoding(root,assetId){
 // Compatibility for our existing Blender atlases: their embedded pixels are
 // already linear (see design/RENDU-1.8.md). glTF normally requires sRGB base
 // colour, so the loader correctly tags them sRGB and would decode them twice.
 // Opt in only at the loading boundary of these measured, original assets.
 const heroIds=['rempart','voltigeur','lame','tisseuse','cendres','voleur','bergere','colosse','accordeur','neant','eclipse'];
 const atlas=heroIds.includes(assetId)?'color':({warden:'base',archer:'archer_color',shade:'shade_color'})[assetId];
 if(!root?.traverse||!atlas)return 0;
 const materials=new Set(),changed=new Set();root.traverse(o=>{if(o.isMesh)for(const material of(Array.isArray(o.material)?o.material:[o.material]))if(material?.isMeshStandardMaterial&&material.map?.name===atlas)materials.add(material);});
 for(const material of materials){const map=material.map;if(map.colorSpace!==THREE.LinearSRGBColorSpace){map.colorSpace=THREE.LinearSRGBColorSpace;map.needsUpdate=true;changed.add(map);}}
 for(const material of materials)if(changed.has(material.map))material.needsUpdate=true;
 return changed.size;
}
function referenceSurface(kind,renderer){
 const data=typeof ROYAUMES_SURFACES!=='undefined'&&ROYAUMES_SURFACES[kind];if(!data)return null;
 const surface={dependents:new Set(),source:'Poly Haven CC0'};
 for(const field of ['map','normal','rough']){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const context=canvas.getContext('2d');context.fillStyle=field==='normal'?'#8080ff':field==='rough'?'#bcbcbc':'#5c5852';context.fillRect(0,0,512,512);
  const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(field==='map')texture.colorSpace=THREE.SRGBColorSpace;surface[field]=texture;
  referenceMaterialLoads.push(new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{context.drawImage(image,0,0,512,512);texture.needsUpdate=true;for(const clone of surface.dependents)clone.needsUpdate=true;resolve();};image.onerror=()=>reject(Error('Matière non chargée : '+kind+'/'+field));image.src=data[field];}));
 }
 return surface;
}
function waitReferenceMaterials(){return Promise.all(referenceMaterialLoads);}
