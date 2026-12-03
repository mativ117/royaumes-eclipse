/** Batched foreground cutaway. No transparency sorting or per-object draw call.
 * Only tagged architecture is eligible. Floors and hard walls never disappear.
 * Shadow/depth geometry and all Rapier colliders keep their original authority.
 */
export function createCameraOcclusion(THREE){
 const uniforms={passageCameraFrom:{value:new THREE.Vector3()},passageCameraBody:{value:new THREE.Vector3()},passageCameraFocus:{value:new THREE.Vector3()},passageOcclusionEnabled:{value:0}};
 const vertex=`
attribute vec3 passageOcclusionMin;
attribute vec3 passageOcclusionMax;
attribute float passageOcclusionMask;
uniform vec3 passageCameraFrom;
uniform vec3 passageCameraBody;
uniform vec3 passageCameraFocus;
uniform float passageOcclusionEnabled;
varying float passageCameraFade;
float passageSegmentBox(vec3 endPoint){
 vec3 delta=endPoint-passageCameraFrom;
 vec3 safe=mix(vec3(0.0001),delta,step(vec3(0.0001),abs(delta)));
 vec3 lo=(passageOcclusionMin-vec3(.42,.55,.42)-passageCameraFrom)/safe;
 vec3 hi=(passageOcclusionMax+vec3(.42,.55,.42)-passageCameraFrom)/safe;
 vec3 entry=min(lo,hi),exitPoint=max(lo,hi);
 float first=max(entry.x,max(entry.y,entry.z));
 float last=min(exitPoint.x,min(exitPoint.y,exitPoint.z));
 return smoothstep(-.028,.028,last-max(0.0,first))*(1.0-smoothstep(.95,1.02,first))*smoothstep(0.0,.03,last);
}
`;
 return{
  apply(material){
   material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=vertex+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npassageCameraFade=passageOcclusionEnabled*passageOcclusionMask*max(passageSegmentBox(passageCameraBody),passageSegmentBox(passageCameraFocus));');
    shader.fragmentShader='varying float passageCameraFade;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat passageDither=fract(dot(gl_FragCoord.xy,vec2(.75487766,.56984029)));\nif(passageDither<passageCameraFade)discard;');
   };
   material.customProgramCacheKey=()=> 'passage-foreground-cutaway-1';return material;
  },
  attributes(geometry,box=null){
   const n=geometry.attributes.position.count,lo=new Float32Array(n*3),hi=new Float32Array(n*3),mask=new Float32Array(n);
   if(box)for(let i=0;i<n;i++){lo.set([box.min.x,box.min.y,box.min.z],i*3);hi.set([box.max.x,box.max.y,box.max.z],i*3);mask[i]=1;}
   geometry.setAttribute('passageOcclusionMin',new THREE.BufferAttribute(lo,3));geometry.setAttribute('passageOcclusionMax',new THREE.BufferAttribute(hi,3));geometry.setAttribute('passageOcclusionMask',new THREE.BufferAttribute(mask,1));
  },
  update({camera,player,focus}={}){
   uniforms.passageOcclusionEnabled.value=camera&&player?1:0;
   if(camera&&player){
    const body=uniforms.passageCameraBody.value,aim=uniforms.passageCameraFocus.value;
    uniforms.passageCameraFrom.value.copy(camera);body.set(player.x,player.y+1.25,player.z);aim.copy(focus||body);
    // The second sight line ends at the actor plane. Cover ahead of the hero
    // remains visible and solid, even when it lies under the aiming reticle.
    const bodyDistance=body.distanceTo(camera),aimDistance=aim.distanceTo(camera);
    if(aimDistance>bodyDistance)aim.lerpVectors(camera,aim,bodyDistance/aimDistance);
   }
  }
 };
}
