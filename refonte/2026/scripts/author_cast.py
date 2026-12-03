"""Original Passage cast, editable Blender sources and local GLB exports.
Blender --background --threads 4 --python refonte/2026/scripts/author_cast.py
Reuses our CC0 sculpt/atlas helpers; never writes frozen 1.10 exports.
"""
from pathlib import Path
import bpy, math, json, hashlib, importlib.util
import numpy as np
ROOT=Path(__file__).resolve().parents[3]
production=ROOT/'refonte/2026'
if (production/'PUBLICATION.json').exists() and json.loads((production/'PUBLICATION.json').read_text()).get('version')==(production/'VERSION').read_text().strip():
 raise RuntimeError('Published version is frozen. Increment refonte/2026/VERSION before authoring.')
spec=importlib.util.spec_from_file_location('family_library',ROOT/'scripts/author_enemy_families_v110.py')
F=importlib.util.module_from_spec(spec);spec.loader.exec_module(F);M=F.M
OUT=ROOT/'refonte/2026/assets/cast';SOURCE=ROOT/'refonte/2026/source/cast'
OUT.mkdir(parents=True,exist_ok=True);SOURCE.mkdir(parents=True,exist_ok=True)
M.TMP=Path('/tmp/eclipse-cast-sequence4');M.TMP.mkdir(exist_ok=True)
M.FILES={role:'cast4-'+role for role in ['sentinel','oracle','porter','bell']}
NAMES={'sentinel':'Le Gardien cousu','oracle':'L’Oracle voilé','porter':'Le Porte-Ancre','bell':'Le Carillonneur'}

def remove(s,prefixes):
 for o in list(s.parts):
  if any(o.name.startswith(p) for p in prefixes):s.parts.remove(o);bpy.data.objects.remove(o,do_unlink=True)

def visor(s,z,width,depth,bone='head'):
 # Deep, closed face: a single vertical seam, no protruding muzzle or beak.
 s.plate('Recessed black split visor',[(-width,-depth+.05,z+.19),(-width*.65,-depth,z+.27),(width*.65,-depth,z+.27),(width,-depth+.05,z+.19),(width*.75,-depth,z-.13),(0,-depth-.015,z-.21),(-width*.75,-depth,z-.13)],7,bone,.018)
 s.tube('Fine amber vertical incision',[(0,-depth-.049,z+.13),(0,-depth-.055,z-.10)],[.006,.003],4,bone,8,3)
 for sg in [-1,1]:s.tube('Visor bronze folded edge',[(sg*width*.73,-depth-.015,z+.19),(sg*width*.75,-depth-.02,z-.10),(0,-depth-.04,z-.21)],[.012,.01,.004],1,bone,8,3)

def geometry(role,s):
 if role=='bell':
  M.bell_geometry(s)
  remove(s,['Long monumental','Deep eye','Amber narrow eye','Vertical mask','Incised lower mask','Stone shoulder'])
  visor(s,1.98,.16,.25)
  for sg in [-1,1]:
   s.plate('Broken bell shoulder crown',[(sg*.22,.08,1.7),(sg*.42,.10,2.1),(sg*.53,.11,1.95),(sg*.67,.10,2.28),(sg*.58,-.02,1.60),(sg*.32,-.12,1.58)],1,'chest',.027)
   s.ribbon('Long divided funeral train',[(sg*.2,.2,1.73),(sg*.36,.36,1.20),(sg*.49,.48,.54),(sg*.57,.62,.06)],[.31,.4,.42,.3],3,lambda c,i,si='L' if sg<0 else 'R':M.blend('drape_'+si,'hem_'+si,(1.1-c[2])/.8),.04)
 elif role=='sentinel':
  F.sentinel(s)
  remove(s,['Deep iron gorget','Broken votive face','Sentinel recessed','Sentinel incised','Sentinel amber','Sentinel ember','Hewn shoulder'])
  # Discard the old face pieces by their actual semantic names, too.
  remove(s,['Burial','Helmet','Narrow sentinel','Vertical sentinel'])
  s.loft('Closed angular mourning helm',[(1.72,0,.03,.13,.14),(1.88,0,.04,.18,.17),(2.12,0,.06,.15,.15),(2.30,0,.08,.015,.045)],0,'head',12,caps=True)
  visor(s,1.98,.145,.22)
  for sg in [-1,1]:
   s.plate('Swept segmented shoulder',[(sg*.24,-.12,1.68),(sg*.29,-.03,1.91),(sg*.48,.06,1.98),(sg*.57,.11,1.72),(sg*.47,-.17,1.60)],0,'upper_L' if sg<0 else 'upper_R',.025)
   s.tube('Shoulder bronze ridge',[(sg*.29,-.055,1.91),(sg*.48,.04,1.98),(sg*.55,.08,1.73)],[.018,.019,.01],1,'upper_L' if sg<0 else 'upper_R',9,3)
 elif role=='oracle':
  F.oracle(s)
  remove(s,['Vertical cowl','Oracle recessed','Oracle incised','Oracle amber','Vertical closed'])
  s.loft('Folded high eclipse hood',[(1.97,0,.075,.15,.15),(2.20,0,.09,.19,.18),(2.46,0,.10,.18,.17),(2.69,0,.12,.02,.04)],3,'head',32,fold=.025,open_back=True)
  visor(s,2.29,.115,.19)
  for sg in [-1,1]:
   s.ribbon('Falling split face veil',[(sg*.105,-.18,2.49),(sg*.15,-.20,2.16),(sg*.18,-.19,1.86),(sg*.22,-.16,1.52)],[.08,.12,.14,.08],3,'head',.015)
   s.tube('Oracle floating script crescent',[(sg*.2,.16,2.13),(sg*.42,.19,2.43),(sg*.34,.2,2.72)],[.017,.023,.005],1,'chest',10,4)
 else:
  F.porter(s)
  remove(s,['Hidden porter','Porter vertical','Vertical porter'])
  s.loft('Low armored anchor cranium',[(.93,0,-.40,.17,.13),(1.15,0,-.43,.22,.17),(1.37,0,-.4,.15,.13),(1.46,0,-.35,.055,.06)],0,'head',18,caps=True)
  visor(s,1.18,.15,.57)
  for sg in [-1,1]:
   s.tube('Backward swept load horn',[(sg*.15,-.34,1.30),(sg*.28,-.14,1.53),(sg*.32,.15,1.62),(sg*.23,.37,1.59)],[.075,.07,.045,.004],5,'chest',14,5)
   for family,y in [('fore',-.35),('mid',0),('hind',.35)]:
    s.plate('Overlapping limb carapace',[(sg*.27,y-.07,.77),(sg*.46,y-.05,.60),(sg*.5,y-.1,.36),(sg*.4,y-.16,.44)],0,family+'_lower_'+('L' if sg<0 else 'R'),.021)

def animate(role,rig):
 P=rig.pose.bones
 for b in P:b.rotation_mode='XYZ'
 durations={'idle':2.4,'move':1.12 if role=='oracle' else .86,'windup':1.,'attack':.5,'recover':1.2,'guard':1.2,'exposed':1.4,'hit':.32,'death':1.4}
 if role=='bell':durations.update(windup_swing=1.,attack_swing=.5,windup_wave=1.,attack_wave=.5)
 for name,duration in durations.items():
  action=bpy.data.actions.new(name);rig.animation_data_create();rig.animation_data.action=action
  for k in range(round(duration*30)+1):
   f=k/round(duration*30);wave=math.sin(f*math.tau)
   for b in P:b.rotation_euler=(0,0,0);b.location=(0,0,0);b.scale=(1,1,1)
   def rot(b,x=0,y=0,z=0):
    if b in P:P[b].rotation_euler=(x,y,z)
   base=name.split('_')[0];load=M.smooth(f) if base=='windup' else 1-M.smooth(f/.42) if base=='attack' else 0
   strike=M.smooth(f/.42) if base=='attack' else 1-M.smooth(f) if base=='recover' else 0
   if name=='idle':rot('chest',.016*wave);rot('head',-.009*wave,0,.01*wave)
   if name=='move':
    rot('chest',.07 if role=='sentinel' else .025,0,.035*wave)
    for side,sg in [('L',-1),('R',1)]:rot('upper_'+side,.22*wave*sg if role=='oracle' else -.16,0,sg*.03);rot('drape_'+side,-.07+.04*wave)
   if base in ['windup','attack','recover']:
    if role=='sentinel':
     rot('pelvis',.03*load-.07*strike,0,.16*load-.15*strike);rot('spine',-.15*load+.28*strike,0,-.22*load+.23*strike)
     rot('chest',-.12*load+.18*strike,0,-.12*load+.16*strike);rot('head',.14*load-.12*strike)
     rot('upper_L',-.72*load-1.10*strike,0,.14*load);rot('lower_L',-.6*load-.12*strike);rot('shield',-.18*load+.3*strike)
     rot('upper_R',-.85*load-.22*strike,0,-.25*load+.12*strike);rot('lower_R',-.5*load+.35*strike);rot('weapon',-.12*load-.40*strike)
    elif role=='oracle':
     rot('spine',-.13*load+.12*strike);rot('chest',-.08*load+.20*strike);rot('head',.12*load-.10*strike)
     for side,sg in [('L',-1),('R',1)]:rot('upper_'+side,-.95*load-1.2*strike,0,-sg*.65*load+sg*.23*strike);rot('lower_'+side,-.9*load+.25*strike);rot('hand_'+side,.3*load-.42*strike,0,sg*.25*load)
     for j in range(5):rot('tablet_'+str(j),-.22*load+.16*strike,0,(j-2)*.12*load)
    elif role=='porter':rot('spine',-.18*load+.32*strike);rot('chest',-.23*load+.3*strike);rot('head',.28*load-.22*strike);rot('burden',-.22*load+.32*strike,0,.05*load)
    else:
     swing=name.endswith('swing');rot('pelvis',0,0,.12*load-.18*strike if swing else 0);rot('spine',-.15*load+.24*strike,0,.5*load-.55*strike if swing else 0);rot('head',.12*load-.1*strike)
     rot('upper_R',-1.75*load-.25*strike,0,-.35*load+.65*strike if swing else -.15*load);rot('lower_R',-.65*load+.35*strike)
     rot('upper_L',-.5*load-1.0*strike,0,.45*load-.2*strike);rot('lower_L',-.7*load+.2*strike)
   if name=='guard':rot('upper_L',-.9);rot('lower_L',-.6);rot('chest',.08,0,-.07)
   if name=='exposed':rot('spine',.22);rot('chest',.32+.015*wave);rot('head',.25);rot('burden',.28);P['root'].location.y=-.12
   if name=='hit':rot('chest',-.22*math.sin(f*math.pi),0,.1*math.sin(f*math.pi));rot('head',-.16*math.sin(f*math.pi))
   if name=='death':rot('pelvis',.12*M.smooth(f),0,.18*M.smooth(f));rot('spine',.36*M.smooth(f));rot('chest',.4*M.smooth(f));rot('head',.35*M.smooth(f));P['root'].location.y=-.24*M.smooth(f)
   for side,sg in [('L',-1),('R',1)]:rot('drape_'+side,.10*load-.24*strike-.05*wave);rot('hem_'+side,-.10*load+.21*strike+.035*wave)
   bpy.context.view_layer.update()
   # Reach-limited two-link legs; collision/root travel remains in the game.
   goals=F.targets('sentinel' if role=='bell' else role,base,f)
   drop=0
   for upper,lower,foot,target,pole in goals:
    if upper not in P:continue
    v=P[upper].head-F.Vector(target);length=P[upper].bone.length+P[lower].bone.length-.001
    drop=max(drop,v.z-math.sqrt(max(.0001,length*length-v.x*v.x-v.y*v.y)))
   if drop>0:P['root'].location.y-=drop;bpy.context.view_layer.update()
   for upper,lower,foot,target,pole in goals:
    if upper not in P:continue
    F.ik(rig,upper,lower,foot,target,pole)
   for b in P:
    b.keyframe_insert(data_path='rotation_euler',frame=k,group=b.name);b.keyframe_insert(data_path='location',frame=k,group=b.name);b.keyframe_insert(data_path='scale',frame=k,group=b.name)
  action.use_fake_user=True
 rig.animation_data.action=None
 for b in P:b.rotation_euler=(0,0,0);b.location=(0,0,0);b.scale=(1,1,1)
 return durations

for role in ['sentinel','oracle','porter','bell']:
 M.reset();M.PALETTE=np.array([[43,46,49],[152,106,52],[128,126,112],[36,33,38],[244,163,66],[74,65,48],[63,50,43],[25,28,30]],float)
 mats,atlas=M.materials(role);s=M.Sculpt(mats)
 rig=M.armature(role,F.porter_specs() if role=='porter' else M.humanoid_specs('bell') if role=='bell' else F.human_specs(role))
 geometry(role,s);body=s.finish(rig,NAMES[role]);F.collapse_materials(body,mats);durations=animate(role,rig)
 meta={'version':4,'role':role,'name':NAMES[role],'clips':durations,'attack_contact_at':.21,'attack_total':.5,'move_cycle_distance':{'sentinel':2.2,'oracle':1.3,'porter':.67,'bell':1.8}[role],'source_fps':30,'material_groups':2,'front':'positiveZ','no_gameplay_override':True}
 rig['enemyFamilyV110']=json.dumps(meta,ensure_ascii=False)
 bpy.context.scene.frame_set(0);bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);body.select_set(True);bpy.context.view_layer.objects.active=rig
 target=OUT/(role+'.glb');bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,export_animation_mode='ACTIONS',export_nla_strips=False,export_force_sampling=True,export_skins=True,export_def_bones=False,export_materials='EXPORT',export_cameras=False,export_lights=False,export_yup=True,export_extras=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/(role+'.blend')),compress=True)
 proof={'asset':target.name,'name':NAMES[role],'source':'refonte/2026/source/cast/'+role+'.blend','generator':'refonte/2026/scripts/author_cast.py','helpers':['scripts/author_enemy_families_v110.py','scripts/author_boss_v19.py'],'license':'CC0-1.0','original_art':True,'external_assets':[],'vertices':len(body.data.vertices),'polygons':len(body.data.polygons),'joints':len(rig.data.bones),'motion':meta,'bytes':target.stat().st_size,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'limitations':['Original procedural sculpture; not scanned anatomy or motion capture.','No cloth simulation; physical mobile performance not measured.']}
 (OUT/(role+'-PROVENANCE.json')).write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n');print('CAST_READY',role,target.stat().st_size,flush=True)
