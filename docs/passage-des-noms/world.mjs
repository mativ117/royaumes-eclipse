import {shadowAnchor} from './presentation.mjs?v=2.0-sequence-6';
import {CAMERA_SOFT_ROLES} from './camera.mjs?v=2.0-sequence-6';
import {createCameraOcclusion} from './occlusion.mjs?v=2.0-sequence-6';
import {createNameDoor} from './portal.mjs?v=2.0-sequence-6';
/**
 * Passage des noms — original authored scene, independent of game rules.
 * Box collider data and rendered support volumes share the same source records.
 * Decorative upper arches / draped cloth are marked as unreachable scenery.
 * No old model, texture, source or published file is changed by this module.
 */
const IDENTITY = Object.freeze([0, 0, 0, 1]);
const qx = angle => [Math.sin(angle / 2), 0, 0, Math.cos(angle / 2)];
const copy = value => JSON.parse(JSON.stringify(value));
const LANTERNS = [[-7.7, 0, 7], [7.7, 0, 7], [-11.4, 3, -31], [11.4, 3, -31], [-17, 3, -39], [-17, 3, -46], [-11.5, 3, -54], [11.5, 3, -54]];

export function createPassageDefinition() {
  const boxes = [], colliders = [];
  const box = (id, position, size, material = 'stone', role = 'scenery', rotation = IDENTITY, collision = true) => {
    const record = { id, position: [...position], size: [...size], material, role, rotation: [...rotation] };
    boxes.push(record);
    if (collision) colliders.push({ id, type: 'box', position: [...position], halfExtents: size.map(x => x / 2), rotation: [...rotation], enabled: true, role });
    return record;
  };
  const floor = (id, x, top, z, width, depth, material = 'stone') => box(id, [x, top - .4, z], [width, .8, depth], material, 'floor');
  floor('arrival-slab', 0, 0, 8, 20, 20);
  floor('arrival-wings', 0, 0, -5.5, 28, 7);
  floor('ramp-apron', 0, 0, -9, 28, 3);
  floor('refuge-floor', -13, 0, 3.8, 7, 12, 'warmStone');
  const pitch = Math.atan2(3, 12);
  box('processional-ramp', [0, 1.5 - .2 * Math.cos(pitch), -16], [8, .4, Math.hypot(12, 3)], 'stone', 'ramp', qx(pitch));
  for (let i = 1; i <= 12; i++) {
    const top = i * .25;
    box(`east-stair-${i}`, [11.5, (top - .4) / 2, -9.5 - i], [4.5, top + .4, 1.1], 'paleStone', 'step');
  }
  floor('upper-court', 0, 3, -29.5, 28, 16);
  floor('detour-entry', -16, 3, -34, 8, 5, 'warmStone');
  floor('detour-walk', -17, 3, -42, 4.4, 18, 'warmStone');
  floor('detour-exit', -14, 3, -51, 12, 5, 'warmStone');
  box('bridge-deck', [0, 2.7, -43], [4.8, .6, 13.4], 'bridge', 'bridge');
  for (const side of [-1, 1]) box(`bridge-rail-${side < 0 ? 'west' : 'east'}`, [side * 2.43, 3.62, -43], [.16, 1.24, 13.4], 'bronze', 'bridge-rail');
  box('bridge-gate', [0, 4.12, -36.8], [5.1, 2.24, .38], 'gate', 'gate');
  floor('last-court', 0, 3, -57.5, 30, 16, 'paleStone');
  for (let i = 1; i <= 4; i++) {
    const top = 3 + i * .15;
    box(`carillon-step-${i}`, [0, top - .3, -64.8 - i * .8], [10 - i * .45, .6, 1], 'paleStone', 'step');
  }
  floor('carillon-dais', 0, 3.6, -69.1, 8.2, 2.8, 'paleStone');
  box('exit-gate', [0, 4.25, -64.35], [9, 2.5, .28], 'gate', 'exit-gate');

  // Every exposed terrace edge is derived from the union of real supports.
  // Neighbours at the next climbable height leave ramp/stair/door openings.
  const supports=boxes.filter(v=>['floor','ramp','step','bridge'].includes(v.role));
  const heightAt=(v,x,z)=>{
    const [cx,cy,cz]=v.position,[w,h,d]=v.size;
    if(Math.abs(x-cx)>w/2+.015)return null;
    const angle=2*Math.atan2(v.rotation[0],v.rotation[3]),co=Math.cos(angle),si=Math.sin(angle);
    const localZ=(z-cz-si*h/2)/co;
    if(Math.abs(localZ)>d/2+.015)return null;
    return cy+h/(2*co)-Math.tan(angle)*(z-cz);
  };
  const lines=new Map();
  for(const slab of supports.filter(v=>v.role==='floor')){
    const [x,y,z]=slab.position,[w,h,d]=slab.size,top=y+h/2;
    for(const [axis,fixed,lo,hi,sign] of [['x',x-w/2,z-d/2,z+d/2,-1],['x',x+w/2,z-d/2,z+d/2,1],['z',z-d/2,x-w/2,x+w/2,-1],['z',z+d/2,x-w/2,x+w/2,1]]){
      const n=Math.ceil((hi-lo)/.4);
      for(let i=0;i<n;i++){
        const a=lo+(hi-lo)*i/n,b=lo+(hi-lo)*(i+1)/n,q=(a+b)/2;
        const px=axis==='x'?fixed+sign*.14:q,pz=axis==='z'?fixed+sign*.14:q;
        const connected=supports.some(v=>v!==slab&&heightAt(v,px,pz)!==null&&Math.abs(heightAt(v,px,pz)-top)<.34);
        if(connected)continue;
        const key=axis+':'+fixed.toFixed(3)+':'+top.toFixed(3);
        if(!lines.has(key))lines.set(key,{axis,fixed,top,intervals:[]});lines.get(key).intervals.push([a,b]);
      }
    }
  }
  let edgeSerial=0;
  for(const line of lines.values()){
    const spans=[];for(const [a,b] of line.intervals.sort((a,b)=>a[0]-b[0])){const last=spans.at(-1);if(last&&a<=last[1]+.02)last[1]=Math.max(last[1],b);else spans.push([a,b]);}
    for(const [a,b] of spans){const along=(a+b)/2,len=b-a,x=line.axis==='x'?line.fixed:along,z=line.axis==='z'?line.fixed:along;
      box('terrace-edge-'+edgeSerial++,[x,line.top+.53,z],line.axis==='x'?[.22,1.06,len]:[len,1.06,.22],'paleStone','parapet');
    }
  }
  // Continuous slope rails match the actual ramp, with stepped stair flanks.
  for(const side of [-1,1]){
    box('ramp-edge-'+side,[side*4,1.5+.54*Math.cos(pitch),-16+.54*Math.sin(pitch)],[.20,1.08,Math.hypot(12,3)],'paleStone','parapet',qx(pitch));
    for(let i=1;i<=12;i++)box('stair-edge-'+side+'-'+i,[11.5+side*2.25,i*.25+.5,-9.5-i],[.2,1,1.04],'paleStone','parapet');
  }
  // The slabs are the tops of masonry buildings, rather than floating sheets.
  for(const slab of supports.filter(v=>v.role==='floor')){
    const [x,y,z]=slab.position,[w,h,d]=slab.size,bottom=-11.7,top=y-h/2;
    box(slab.id+'-foundation',[x,(top+bottom)/2,z],[w,top-bottom,d],'masonry','foundation');
  }
  box('ramp-foundation',[0,1.5-2*Math.cos(pitch),-16-2*Math.sin(pitch)],[8,3.6,Math.hypot(12,3)],'masonry','foundation',qx(pitch));
  box('bridge-broken-stop',[0,3.53,-49.62],[4.8,1.06,.22],'bronze','remnant-blocker');
  colliders.find(v=>v.id==='bridge-broken-stop').enabled=false;
  box('refuge-back-wall', [-15.9, 1.7, 3.8], [.8, 3.4, 10.8], 'masonry', 'wall');
  box('refuge-north-wall', [-13.3, 1.6, -1.6], [5.4, 3.2, .65], 'masonry', 'wall');
  // Paired shafts make three architectural thresholds. Arches above are scenery.
  for (const [label, z, base, span] of [['arrival', 13.4, 0, 8.8], ['upper', -25, 3, 11.6], ['carillon', -60.5, 3, 13.3]]) {
    for (const side of [-1, 1]) {
      box(`${label}-shaft-${side}`, [side * span, base + 4.7, z], [1.35, 9.4, 1.7], 'paleStone', 'column');
      box(`${label}-plinth-${side}`, [side * span, base + .35, z], [1.9, .7, 2.25], 'paleStone', 'column');
      box(`${label}-capital-${side}`, [side * span, base + 8.7, z], [1.95, .8, 2.15], 'paleStone', 'scenery', IDENTITY, false);
    }
  }
  // Low readable props have matching collision, and never rely on visibility.
  box('name-door-body', [-5.7, 1.5, 2.6], [1.7, 3, .7], 'blackStone', 'door');
  for(const side of [-1,1])box(`name-door-jamb-${side}`,[-5.7+side*1.22,2.175,2.6],[.66,4.35,.88],'blackStone','column');
  box('counterweight-socket', [5.8, 3.6, -32.2], [1.8, 1.2, 1.5], 'blackStone', 'prop');
  box('refuge-table', [-12.4, .45, 2.2], [2.4, .9, 1.2], 'wood', 'prop');
  box('upper-refuge-bench', [11.4, 3.4, -24.8], [2.3, .8, 1.1], 'wood', 'prop');
  box('upper-refuge-screen', [12.5, 4.5, -26.4], [.32, 3, 3.1], 'masonry', 'prop');
  for (const z of [1.1, 6.5]) for (const x of [-15.2, -10.3]) box(`refuge-shaft-${x}-${z}`, [x, 1.7, z], [.35, 3.4, .45], 'warmStone', 'column');
  for (let i = 0; i < LANTERNS.length; i++) { const [x, y, z] = LANTERNS[i]; box(`lantern-base-${i}`, [x, y + .45, z], [.45, .9, .45], 'blackStone', 'prop'); }
  box('serment-pedestal', [0, 3.28, -34.2], [1.55, .56, 1.55], 'blackStone', 'prop');
  box('carillon-foundation', [0, 4.25, -70.8], [7, 1.3, 1.8], 'blackStone', 'prop');

  const anchors = {
    spawn: { x: 0, y: 0, z: 14 },
    Iria: { x: -3.2, y: 0, z: 5.2 }, iria: { x: -3.2, y: 0, z: 5.2 },
    Sorel: { x: 9.6, y: 3, z: -25.4 }, sorel: { x: 9.6, y: 3, z: -25.4 },
    nameDoor: { x: -5.7, y: 0, z: 3.5 }, refuge: { x: 9.6, y: 3, z: -25.4 }, lowerRefuge: { x: -12, y: 0, z: 5 },
    nameDoorInside:{x:-5.7,y:0,z:1.5},doorTouch:{x:-5.7,y:0,z:3.48},
    rampStart: { x: 0, y: 0, z: -9.2 }, rampEnd: { x: 0, y: 3, z: -22.4 },
    stairsStart: { x: 11.5, y: 0, z: -9 }, stairsEnd: { x: 11.5, y: 3, z: -22.5 },
    upperEntry: { x: 0, y: 3, z: -23.8 },
    sentinel: { x: 0, y: 3, z: -29 }, firstArena: { x: 0, y: 3, z: -28 },
    lise: { x: -2.3, y: 3, z: -32.2 }, Lise: { x: -2.3, y: 3, z: -32.2 }, serment: { x: 0, y: 3, z: -33.1 }, counterweight: { x: 5.8, y: 3, z: -31.1 },
    bridge: { x: 0, y: 3, z: -43 }, bridgeStart: { x: 0, y: 3, z: -35.2 }, bridgeEnd: { x: 0, y: 3, z: -50.2 },
    detour: { x: -17, y: 3, z: -42 }, detourEntry: { x: -16, y: 3, z: -34 }, detourMid: { x: -17, y: 3, z: -42 }, detourExit: { x: -13, y: 3, z: -51 },
    arena: { x: 0, y: 3, z: -56.2 }, oracle: { x: -6, y: 3, z: -52 }, porter: { x: 6.5, y: 3, z: -52 },
    finalSentinel: { x: 0, y: 3, z: -51 }, carillonneur: { x: 0, y: 3, z: -58 }, boss: { x: 0, y: 3, z: -58 },
    exit: { x: 0, y: 3, z: -64 }, carillon: { x: 0, y: 3, z: -64 }, dais: { x: 0, y: 3.6, z: -68.6 },
  };
  return { version: 1, id: 'passage-des-noms', units: 'meters', boxes, colliders, anchors, fallY: -8,
    bounds: { min: [-22, -9, -74], max: [22, 27, 21] },
    navPaths: {
      liseReturn:[{x:-3,y:3,z:-27},{x:-2.2,y:3,z:-23.5},{x:-2.2,y:2.5,z:-20},{x:-2.2,y:1.5,z:-16},{x:-2.2,y:.5,z:-12},{x:-2.2,y:0,z:-8.5},{x:-3.2,y:0,z:0},{x:-3.2,y:0,z:4.5},{x:-5.7,y:0,z:4.5}],
      approach: [{x:-3.2,y:0,z:5.2},{x:0,y:0,z:0},{x:0,y:0,z:-8.5},{x:0,y:.5,z:-12},{x:0,y:1.5,z:-16},{x:0,y:2.5,z:-20},{x:0,y:3,z:-23},{x:3,y:3,z:-25.4}],
      bridge: [{x:0,y:3,z:-33.1},{x:1.8,y:3,z:-33.1},{x:1.8,y:3,z:-35.2},{x:0,y:3,z:-39},{x:0,y:3,z:-44},{x:0,y:3,z:-50},{x:2,y:3,z:-54.4},{x:0,y:3,z:-62}],
      detour: [{x:-8,y:3,z:-33},{x:-15.5,y:3,z:-34},{x:-16.1,y:3,z:-36},{x:-16.1,y:3,z:-42},{x:-16.1,y:3,z:-49},{x:-12,y:3,z:-51},{x:-6,y:3,z:-53},{x:2,y:3,z:-54.4},{x:0,y:3,z:-62}],
    },
    routes: {
      main: ['spawn', 'rampStart', 'rampEnd', 'upperEntry', 'bridgeStart', 'bridgeEnd', 'arena', 'exit'],
      detour: ['upperEntry', 'detourEntry', 'detourMid', 'detourExit', 'arena', 'exit'],
      stairs: ['spawn', 'stairsStart', 'stairsEnd', 'upperEntry'],
    },
  };
}

export function buildPassageWorld(THREE, scene, options = {}) {
  if (!THREE?.Group || !scene?.add) throw new TypeError('Three scene required');
  const spec = createPassageDefinition(), root = new THREE.Group(); root.name = 'Passage des noms — authored world'; scene.add(root);
  const occlusion=createCameraOcclusion(THREE);
  const textures = new Set(), materials = new Set(), geometries = new Set(), meshes = [], batches = new Map(), pending = [], cloths = [];
  const textureBase = options.assetBase || './assets/environment/';
  const loader = new THREE.TextureLoader(); let disposed = false, quality = options.quality === 'light' ? 'light' : 'standard';
  const texture = (file, color = false) => {
    let done; pending.push(new Promise(resolve => { done = resolve; }));
    const map = loader.load(textureBase + file, () => done(true), undefined, () => done(false)); textures.add(map);
    map.wrapS = map.wrapT = THREE.RepeatWrapping; map.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.anisotropy = quality === 'light' ? 2 : 4;
    return map;
  };
  const stoneMap = texture('stone-map.jpg', true), stoneNormal = texture('stone-normal.jpg'), stoneRough = texture('stone-rough.jpg');
  const wallMap = texture('masonry-map.jpg', true), wallNormal = texture('masonry-normal.jpg'), wallRough = texture('masonry-rough.jpg');
  const material = values => { const m = new THREE.MeshStandardMaterial(values); materials.add(m); occlusion.apply(m); return m; };
  const palette = {
    stone: material({ color: '#b5ada2', map: stoneMap, normalMap: stoneNormal, roughnessMap: stoneRough, normalScale: new THREE.Vector2(.45, .45), roughness: .88, metalness: .04 }),
    paleStone: material({ color: '#c9c4b6', map: stoneMap, normalMap: stoneNormal, roughnessMap: stoneRough, normalScale: new THREE.Vector2(.30, .30), roughness: .9, metalness: .03 }),
    warmStone: material({ color: '#bba181', map: stoneMap, normalMap: stoneNormal, roughnessMap: stoneRough, normalScale: new THREE.Vector2(.4, .4), roughness: .88, metalness: .03 }),
    masonry: material({ color: '#867a75', map: wallMap, normalMap: wallNormal, roughnessMap: wallRough, normalScale: new THREE.Vector2(.45, .45), roughness: .9 }),
    blackStone: material({ color: '#333640', roughness: .6, metalness: .18, normalMap:stoneNormal, normalScale:new THREE.Vector2(.09,.09) }),
    bronze: material({ color: '#98815c', roughness: .42, metalness: .72 }),
    bridge: material({ color: '#655844', roughness: .78, metalness: .20 }),
    wood: material({ color: '#5d4c3b', roughness: .95 }),
    ivory: material({ color: '#e1d5b9', roughness: .67, metalness: .06 }),
    brass: material({ color: '#c6a267', roughness: .4, metalness: .77, normalMap:stoneNormal, normalScale:new THREE.Vector2(.045,.045) }),
    glow: material({ color: '#f2c77f', emissive: '#edaa4d', emissiveIntensity: 1.15, roughness: .6 }),
    gate: material({ color: '#627882', metalness: .68, roughness: .38 }),
  };
  const addGeometry = (geometry, matrix, key, target = root, occludes=false) => {
    const batchKey = target === root ? key : `${target.uuid}:${key}`;
    let b = batches.get(batchKey); if (!b) { b = { positions: [], normals: [], uvs: [], indices: [], mins:[], maxs:[], masks:[], target, material: key }; batches.set(batchKey, b); }
    const p = geometry.attributes.position, n = geometry.attributes.normal, index = geometry.index, normalMatrix = new THREE.Matrix3().getNormalMatrix(matrix), vector = new THREE.Vector3(), norm = new THREE.Vector3(), offset = b.positions.length / 3;
    geometry.computeBoundingBox();const bounds=geometry.boundingBox.clone().applyMatrix4(matrix);
    for (let i = 0; i < p.count; i++) {
      b.mins.push(occludes?bounds.min.x:0,occludes?bounds.min.y:0,occludes?bounds.min.z:0);b.maxs.push(occludes?bounds.max.x:0,occludes?bounds.max.y:0,occludes?bounds.max.z:0);b.masks.push(occludes?1:0);
      vector.fromBufferAttribute(p, i).applyMatrix4(matrix); norm.fromBufferAttribute(n, i).applyNormalMatrix(normalMatrix);
      b.positions.push(vector.x, vector.y, vector.z); b.normals.push(norm.x, norm.y, norm.z);
      if (Math.abs(norm.y) > .65) b.uvs.push(vector.x * .21, vector.z * .21);
      else if (Math.abs(norm.x) > Math.abs(norm.z)) b.uvs.push(vector.z * .21, vector.y * .21);
      else b.uvs.push(vector.x * .21, vector.y * .21);
    }
    if (index) for (let i = 0; i < index.count; i++) b.indices.push(offset + index.getX(i));
    else for (let i = 0; i < p.count; i++) b.indices.push(offset + i);
    geometry.dispose(); return null;
  };
  const transform = (position = [0, 0, 0], rotation = IDENTITY, scale = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(...position), new THREE.Quaternion(...rotation), new THREE.Vector3(...scale));
  const box = (position, size, key = 'stone', rotation = IDENTITY, target = root, occludes=false) => addGeometry(new THREE.BoxGeometry(...size), transform(position, rotation), key, target, occludes);
  const bridgeRoot = new THREE.Group(); bridgeRoot.name = 'physical bridge'; root.add(bridgeRoot);
  const gateRoot = new THREE.Group(); gateRoot.name = 'bridge locking gate'; root.add(gateRoot);
  const exitRoot = new THREE.Group(); exitRoot.name = 'carillon threshold'; root.add(exitRoot);
  const brokenRoot=new THREE.Group();brokenRoot.name='broken bridge boundary';brokenRoot.visible=false;root.add(brokenRoot);
  for (const item of spec.boxes) {
    if(item.id.startsWith('name-door-'))continue; // Authored GLB, same collider footprint.
    if (item.id === 'bridge-gate' || item.id === 'exit-gate') {
      // The physical slab contains an ornamental portcullis; it never becomes a
      // visually open structure that still blocks the capsule after release.
      const target = item.id === 'bridge-gate' ? gateRoot : exitRoot;
      const [x, y, z] = item.position, [w, h, d] = item.size;
      box([x, y + h / 2 - .09, z], [w, .18, d], 'bronze', IDENTITY, target);
      for (let i = 0; i <= Math.floor(w / .32); i++) box([x - w / 2 + i * w / Math.floor(w / .32), y, z], [.065, h, d], 'gate', IDENTITY, target);
    } else {
      const target=item.id==='bridge-broken-stop'?brokenRoot:item.role.startsWith('bridge')?bridgeRoot:root;
      box(item.position,item.size,item.material,item.rotation,target,CAMERA_SOFT_ROLES.includes(item.role));
      if(item.role==='parapet')box([item.position[0],item.position[1]+item.size[1]/2+.035,item.position[2]],[item.size[0]+.055,.07,item.size[2]+.055],'bronze',item.rotation,target,true);
    }
  }

  const archGeometry = (width, shoulder, rise, depth, thickness = .48) => {
    const half = width / 2, s = new THREE.Shape();
    s.moveTo(-half - thickness, shoulder); s.bezierCurveTo(-half - thickness, shoulder + rise * .57, -half * .40, shoulder + rise * .84, 0, shoulder + rise + thickness);
    s.bezierCurveTo(half * .40, shoulder + rise * .84, half + thickness, shoulder + rise * .57, half + thickness, shoulder);
    s.lineTo(half, shoulder); s.bezierCurveTo(half, shoulder + rise * .46, half * .32, shoulder + rise * .73, 0, shoulder + rise);
    s.bezierCurveTo(-half * .32, shoulder + rise * .73, -half, shoulder + rise * .46, -half, shoulder); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .065, bevelThickness: .06, bevelSegments: 1, steps: 1, curveSegments: 12 }); g.translate(0, 0, -depth / 2); return g;
  };
  for (const [z, base, half, rise] of [[13.4, 0, 8.8, 7.8], [-25, 3, 11.6, 8.8], [-60.5, 3, 13.3, 9.8]]) {
    addGeometry(archGeometry(half * 2, 8.5, rise, 1.15, .55), transform([0, base, z]), 'paleStone',root,true);
    addGeometry(archGeometry(half * 2 - .36, 8.5, rise - .10, 1.22, .10), transform([0, base, z]), 'bronze',root,true);
  }
  // A low arcade gives the refuge a human scale under the monumental approach.
  for (const z of [1.1, 6.5]) {
    addGeometry(archGeometry(4.9, 2.7, 2.1, .34, .27), transform([-12.75, 0, z]), 'warmStone',root,true);
  }
  box([-13.25, 4.5, 3.8], [5.8, .25, 7.9], 'blackStone',IDENTITY,root,true);

  // Original name-mark slabs, inlays and a counterweight physically explain use.
  for (const [cx, cy, cz, r] of [[0, .018, 6, 3.1], [0, 3.018, -29.5, 4.8], [0, 3.018, -56.6, 6.1]]) {
    const ring = new THREE.RingGeometry(r - .035, r + .035, 64); ring.rotateX(-Math.PI / 2); addGeometry(ring, transform([cx, cy, cz]), 'brass');
    for (let i = 0; i < 9; i++) { const a = i * .71; box([cx + Math.sin(a) * r, cy + .008, cz + Math.cos(a) * r], [.055, .025, .32], 'brass', [0, Math.sin(a / 2), 0, Math.cos(a / 2)]); }
  }
  for (const [x, y, z] of [[5.8, 4.15, -31.4]]) {
    for (let i = -2; i <= 2; i++) box([x + i * .19, y + .14 * Math.sin(i), z], [.025, .55 - Math.abs(i) * .06, .035], 'glow');
  }
  const counterWeight = new THREE.Group(); root.add(counterWeight); counterWeight.position.set(6.7, 7.3, -32.2);
  const weightGeo = new THREE.CylinderGeometry(.48, .54, 1.7, 7); geometries.add(weightGeo); const weight = new THREE.Mesh(weightGeo, palette.blackStone); weight.castShadow = true; counterWeight.add(weight);weightGeo.computeBoundingBox();const weightBounds=weightGeo.boundingBox.clone().translate(counterWeight.position);weightBounds.min.y-=1.3;occlusion.attributes(weightGeo,weightBounds);
  box([6.7, 8.3, -32.2], [.055, 2.6, .055], 'bronze');
  box([3.35, 9.6, -32.2], [7.6, .24, .3], 'bronze',IDENTITY,root,true);
  box([0, 6.45, -32.2], [.055, 6.5, .055], 'brass');

  // Carillon bells: differing profiles / sizes instead of enlarged spheres.
  const bellProfile = [[.02, 0], [.35, .02], [.72, .12], [.90, .28], [.60, .40], [.46, 1.05], [.36, 1.65], [.15, 1.82], [0, 1.85]].map(([x, y]) => new THREE.Vector2(x, y));
  for (const [x, y, scale] of [[-2.3, 8.4, .85], [0, 9.6, 1.3], [2.3, 8.5, .95]]) {
    const geo = new THREE.LatheGeometry(bellProfile, 24); addGeometry(geo, transform([x, y, -70.8], IDENTITY, [scale, scale, scale]), 'brass');
    box([x, y + 3.2, -70.8], [.065, 4.4, .065], 'bronze');
  }
  box([0, 14.5, -70.8], [9.5, .36, .55], 'blackStone',IDENTITY,root,true);
  for (const x of [-4.3, 4.3]) box([x, 9.6, -70.8], [.7, 10.5, .85], 'blackStone',IDENTITY,root,true);

  // World props placed off travel lanes; solid lower objects own their colliders.
  for (const [x, y, z] of LANTERNS) {
    addGeometry(new THREE.CylinderGeometry(.35, .18, .24, 8), transform([x, y + .95, z]), 'bronze');
    addGeometry(new THREE.IcosahedronGeometry(.15, 1), transform([x, y + 1.2, z]), 'glow');
  }
  // A chasm must look like an absence of support, not a walkable tiled floor.
  box([0, -8.7, -43], [33, 1, 13.5], 'blackStone');
  // Distant lower foundations / buttresses are unreachable and carry no false
  // walking surfaces. Their offsets break the old repeated-cylinder silhouette.
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? -1 : 1, x = side * (21 + (i % 3) * 3.4), z = 18 - i * 6.9, top = 5 + (i % 4) * 2.7;
    // Tapered ribs / broken crowns replace the repeated cubic skyline. They
    // are unreachable vertical masses, never additional walking platforms.
    addGeometry(new THREE.CylinderGeometry(.40,2.2,top+14,6),transform([x,top/2-3,z]),'blackStone',root,true);
    addGeometry(new THREE.CylinderGeometry(.035,.65,6+i%3,6),transform([x,top+4,z]),'bronze',root,true);
    if(i%3===0){addGeometry(archGeometry(6.1,top-1,4.7,.65,.6),transform([x+side*3.3,-1,z]),'blackStone',root,true);}
  }

  for (const [batchKey, b] of batches) {
    const key = b.material;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2)); g.setAttribute('passageOcclusionMin',new THREE.Float32BufferAttribute(b.mins,3));g.setAttribute('passageOcclusionMax',new THREE.Float32BufferAttribute(b.maxs,3));g.setAttribute('passageOcclusionMask',new THREE.Float32BufferAttribute(b.masks,1));g.setIndex(b.indices); g.computeBoundingSphere(); geometries.add(g);
    const mesh = new THREE.Mesh(g, palette[key]); mesh.name = `authored static scene / ${key}`; mesh.castShadow = !['glow', 'brass'].includes(key); mesh.receiveShadow = true; b.target.add(mesh); meshes.push(mesh);
  }

  const bondRoot = new THREE.Group(); bondRoot.name = 'visible serment attachment'; root.add(bondRoot);
  const bondCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-2.3, 4.1, -32.2), new THREE.Vector3(-1.3, 5.2, -33.2), new THREE.Vector3(0, 4.2, -34.2), new THREE.Vector3(3.2, 7.5, -33.1), new THREE.Vector3(6.7, 7.3, -32.2)]);
  const bondGeometry = new THREE.TubeGeometry(bondCurve, 36, .025, 5, false); geometries.add(bondGeometry); const bond = new THREE.Mesh(bondGeometry, palette.glow); bondRoot.add(bond); meshes.push(bond);
  const nameThread=new THREE.CatmullRomCurve3([new THREE.Vector3(-5.7,2.75,3.05),new THREE.Vector3(-4.4,6.2,-2),new THREE.Vector3(-2,7,-12),new THREE.Vector3(0,7.8,-23),new THREE.Vector3(0,6.45,-32.2)]);
  const nameThreadGeometry=new THREE.TubeGeometry(nameThread,64,.014,4,false);geometries.add(nameThreadGeometry);const thread=new THREE.Mesh(nameThreadGeometry,palette.glow);thread.name='Lise — one name, door and bridge';bondRoot.add(thread);
  const nameDoor=createNameDoor(THREE,options.gltfLoader,{parent:root,palette,occlusion,base:textureBase});pending.push(nameDoor.ready);

  const clothMat = material({ color: '#ac9679', roughness: .98, metalness: 0, side: THREE.DoubleSide }); clothMat.forceSinglePass = true;
  const makeVeil = (side, z, length, height, width) => {
    const cols = 8, rows = 36, p = [], uv = [], idx = [], normals = [];
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
      const u = c / cols, v = r / rows, x = side * (9 + u * width), y = height - v * length, zz = z - v * 3 + Math.sin(u * Math.PI * 8) * (.12 + v * .16);
      p.push(x, y, zz); uv.push(u, v); normals.push(0, 0, 1);
      if (r < rows && c < cols) { const i = r * (cols + 1) + c; idx.push(i, i + 1, i + cols + 1, i + 1, i + cols + 2, i + cols + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();g.computeBoundingBox();occlusion.attributes(g,g.boundingBox); geometries.add(g);
    const mesh = new THREE.Mesh(g, clothMat); mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = 'suspended memorial veil'; root.add(mesh); meshes.push(mesh); cloths.push({ mesh, base: [...p], side, phase: z * .13 });
  };
  makeVeil(-1, 10.5, 12, 18.3, 5.5); makeVeil(1, -22.7, 13, 23, 8); makeVeil(-1, -58.8, 16, 27, 8.2);

  const skyGeometry = new THREE.SphereGeometry(140, 32, 16); geometries.add(skyGeometry);
  const skyMaterial = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: {}, vertexShader: 'varying vec3 vDirection;void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'varying vec3 vDirection;void main(){float h=normalize(vDirection).y;vec3 lo=vec3(.70,.26,.055),hi=vec3(.035,.045,.075);float t=smoothstep(-.05,.72,h);gl_FragColor=vec4(mix(lo,hi,t),1.0);}' }); materials.add(skyMaterial);
  const sky = new THREE.Mesh(skyGeometry, skyMaterial); sky.name = 'composed twilight sky'; sky.renderOrder = -10; root.add(sky);
  const sunMaterial = new THREE.MeshBasicMaterial({ color: '#e4a247', fog:false, toneMapped: false, depthWrite: false }); materials.add(sunMaterial);
  const sunGeo = new THREE.CircleGeometry(12, 80); geometries.add(sunGeo); const sun = new THREE.Mesh(sunGeo, sunMaterial); sun.position.set(0, 14, -93); root.add(sun);
  const eclipseMaterial = new THREE.MeshBasicMaterial({ color: '#131218', fog:false, toneMapped: false, depthWrite: false }); materials.add(eclipseMaterial); const eclipseGeo = new THREE.CircleGeometry(10.8, 80); geometries.add(eclipseGeo); const eclipse = new THREE.Mesh(eclipseGeo, eclipseMaterial); eclipse.position.set(1.7, 15.2, -92.9); root.add(eclipse);

  const hemisphere = new THREE.HemisphereLight('#bbc7d8', '#39303b', 1.05); hemisphere.name = 'sky / stone fill'; root.add(hemisphere);
  const key = new THREE.DirectionalLight('#ffe3b4', 3.0); key.position.set(18, 30, 4); key.target.position.set(0, 1, -24); key.castShadow = true; root.add(key, key.target); key.shadow.mapSize.set(quality === 'light' ? 1024 : 2048, quality === 'light' ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: .5, far: 85 }); key.shadow.bias = -.00012; key.shadow.normalBias = .025; key.shadow.radius = 2;
  const fill = new THREE.DirectionalLight('#a5bfd5', .65); fill.position.set(-16, 10, 13); root.add(fill);
  const warmth = new THREE.PointLight('#efb86a', 8, 9, 2); warmth.position.set(-12, 2.1, 3.8); root.add(warmth);
  const sermentLight = new THREE.PointLight('#e5b977', 7, 8, 2); sermentLight.position.set(0, 5.1, -34.1); root.add(sermentLight);
  const bellLight = new THREE.PointLight('#c3d4d7', 7, 12, 2); bellLight.position.set(0, 9, -69.5); root.add(bellLight);

  root.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial&&!o.geometry.attributes.passageOcclusionMask)occlusion.attributes(o.geometry);});
  let time = 0, clothTime = 0, bridgePhase = 'bound', exitOpen = false;
  const bridgeIds = ['bridge-deck', 'bridge-rail-west', 'bridge-rail-east'];
  const api = {
    root, colliders: spec.colliders, anchors: copy(spec.anchors), routes: copy(spec.routes), navPaths: copy(spec.navPaths), definition: spec,
    lights: { key, fill, hemisphere, warmth, sermentLight, bellLight }, meshes, fallY: spec.fallY,
    ready: Promise.all(pending),
    get nameDoorState(){return nameDoor.state;},get nameDoorAperture(){return nameDoor.aperture;},
    setNameDoorState(phase){nameDoor.setState(phase);const enabled=phase!=='released',item=spec.colliders.find(c=>c.id==='name-door-body');item.enabled=enabled;return[{id:item.id,enabled}];},
    callName(){nameDoor.pulse(1);},
    setBridgeState(phase) {
      if (!['bound', 'released', 'broken'].includes(phase)) throw new TypeError('Unknown bridge phase');
      bridgePhase = phase; const deck = phase !== 'broken', gate = phase !== 'released'; bridgeRoot.visible = deck; gateRoot.visible = gate; bondRoot.visible = phase === 'bound';
      brokenRoot.visible=phase==='broken';
      counterWeight.position.y = phase === 'released' ? 6.55 : phase === 'broken' ? 6.0 : 7.3;
      const changes = [...bridgeIds.map(id => ({ id, enabled: deck })), { id: 'bridge-gate', enabled: gate },{id:'bridge-broken-stop',enabled:phase==='broken'}];
      for (const change of changes) { const item = spec.colliders.find(c => c.id === change.id); item.enabled = change.enabled; }
      return changes;
    },
    setExitOpen(open = true) { exitOpen = !!open; exitRoot.visible = !exitOpen; const item = spec.colliders.find(c => c.id === 'exit-gate'); item.enabled = !exitOpen; return [{ id: 'exit-gate', enabled: !exitOpen }]; },
    setQuality(next) { const choice=next === 'light' ? 'light' : 'standard';if(choice===quality)return;quality=choice; for (const t of textures) { t.anisotropy = quality === 'light' ? 2 : 4; t.needsUpdate = true; } key.shadow.mapSize.set(quality === 'light' ? 1024 : 2048, quality === 'light' ? 1024 : 2048); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } key.shadow.needsUpdate = true; },
    update(dt, context = {}) {
      if (disposed) return; dt = Math.min(.1, Math.max(0, Number.isFinite(dt) ? dt : 0)); time += dt; clothTime += dt;
      nameDoor.update(dt);
      occlusion.update(context);
      const player = context.player || (Number.isFinite(context.x) ? context : null);
      if (player) { const anchor=shadowAnchor(player,key.shadow.mapSize.x);key.position.set(anchor.x+18,anchor.y+27,anchor.z+12);key.target.position.set(anchor.x,anchor.y,anchor.z);sky.position.set(player.x,player.y,player.z); }
      if (!context.reducedMotion && quality !== 'light' && clothTime > 1 / 20) { clothTime = 0; for (const cloth of cloths) { const p = cloth.mesh.geometry.attributes.position, base = cloth.base; for (let i = 0; i < p.count; i++) { const v = 1 - (i % 9) / 8, fall = (i / 9) / 36; p.setZ(i, base[i * 3 + 2] + Math.sin(time * .75 + cloth.phase + fall * 4) * fall * .20 + Math.sin(time * 1.15 + v * 6) * fall * .06); } p.needsUpdate = true; cloth.mesh.geometry.computeVertexNormals(); } }
      sermentLight.intensity = bridgePhase === 'released' ? 9 : bridgePhase === 'broken' ? 2.5 : 6.5 + Math.sin(time * .8) * .4;
      bellLight.intensity = exitOpen ? 11 : 7;
    },
    dispose() { if (disposed) return; disposed = true; nameDoor.dispose();root.removeFromParent(); for (const g of geometries) g.dispose(); for (const m of materials) m.dispose(); for (const t of textures) t.dispose(); key.shadow.map?.dispose(); root.clear(); },
  };
  return api;
}
