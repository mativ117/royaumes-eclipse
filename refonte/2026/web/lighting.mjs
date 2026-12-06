/** One baked, filtered sky environment. Original lighting, no HDR download.
 * Metals need broad reflected light as well as a point-like sun. Bake once;
 * never regenerate a PMREM in the animation loop or on a quality change.
 */
export function bakePassageEnvironment(T,renderer){
 const stage=new T.Scene(),geometry=new T.SphereGeometry(30,24,16);
 const material=new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:`
 varying vec3 direction;
 void main(){
  vec3 d=normalize(direction);
  vec3 ground=vec3(.055,.045,.037),horizon=vec3(.42,.245,.105),zenith=vec3(.16,.205,.28);
  vec3 light=mix(horizon,zenith,smoothstep(.03,.85,d.y));
  light=mix(ground,light,smoothstep(-.45,.06,d.y));
  float sun=pow(max(0.0,dot(d,normalize(vec3(18.,30.,4.)))),24.);
  float sky=pow(max(0.0,dot(d,normalize(vec3(-12.,9.,8.)))),3.);
  gl_FragColor=vec4(light+sun*vec3(3.1,2.4,1.5)+sky*vec3(.17,.23,.33),1.);
 }`});stage.add(new T.Mesh(geometry,material));
 const generator=new T.PMREMGenerator(renderer);
 try{return generator.fromScene(stage,.06,.1,80);}
 finally{generator.dispose();geometry.dispose();material.dispose();stage.clear();}
}
