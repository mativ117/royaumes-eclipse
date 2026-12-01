"""Original Oracle, Sentinel and Porter assets. Blender4.3+, CPU authoring.
Run: blender --background --threads 4 --python scripts/author_enemy_families_v110.py
Reuses our preserved1.9 Sculpt/PNG library; all geometry/rig/motions here CC0.
"""
from pathlib import Path
import bpy,math,json,hashlib,sys,importlib.util
from mathutils import Vector,Matrix
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('preserved_boss_sculpt',ROOT/'scripts/author_boss_v19.py');M=importlib.util.module_from_spec(spec);spec.loader.exec_module(M)
OUT=ROOT/'assets/creatures';SOURCE=ROOT/'assets/source/enemies-v110';TMP=Path('/tmp/royaumes-families-v110')
for p in [OUT,SOURCE,TMP]:p.mkdir(parents=True,exist_ok=True)
FILES={role:role+'-v110' for role in ['oracle','sentinel','porter']};NAMES={'oracle':'L’Oracle des noms perdus','sentinel':'La Sentinelle du seuil','porter':'Le Porte-Ancre'}
M.FILES=FILES;M.TMP=TMP
M.MATERIALS=['Chased eclipse iron','Worn votive bronze','Burial ivory','Layered mourning textile','Amber ritual inlay','Load-bearing rootwood','Veined hide','Anchored obsidian']

def human_specs(role):
 h=1.04 if role=='oracle' else 1.0;c=1.81 if role=='oracle' else 1.60;q=2.27 if role=='oracle' else 1.88
 specs=[('root',(0,0,.09),(0,0,.3),None),('pelvis',(0,0,h),(0,0,h+.21),'root'),('spine',(0,0,h+.21),(0,0,c-.15),'pelvis'),('chest',(0,0,c-.15),(0,0,c+.18),'spine'),('neck',(0,0,c+.18),(0,0,q),'chest'),('head',(0,0,q),(0,0,q+.32),'neck')]
 for side,sg in [('L',-1),('R',1)]:
  shoulder=.28 if role=='oracle' else .38;elbow=.43 if role=='oracle' else .49;wz=1.13 if role=='oracle' else 1.10
  specs += [('upper_'+side,(sg*shoulder,0,c+.08),(sg*elbow,-.025,c-.28),'chest'),('lower_'+side,(sg*elbow,-.025,c-.28),(sg*.43,-.17,wz),'upper_'+side),('hand_'+side,(sg*.43,-.17,wz),(sg*.43,-.20,wz-.17),'lower_'+side),('thigh_'+side,(sg*.185,0,h),(sg*.205,-.13,.54),'pelvis'),('shin_'+side,(sg*.205,-.13,.54),(sg*.205,0,.12),'thigh_'+side),('foot_'+side,(sg*.205,0,.12),(sg*.205,-.2,.06),'shin_'+side),('drape_'+side,(sg*.25,.10,c+.1),(sg*.28,.14,1.05),'chest'),('hem_'+side,(sg*.28,.14,1.05),(sg*.29,.16,.2),'drape_'+side)]
 if role=='oracle':
  for i in range(5):
   x=(i-2)*.15;specs.append(('tablet_'+str(i),(x,.15,1.90),(x*1.25,.18,2.50+(.18 if i%2 else 0)),'chest'))
 else:specs += [('shield',(-.43,-.17,1.13),(-.43,-.36,1.35),'hand_L'),('weapon',(.43,-.17,1.1),(.43,-.43,1.40),'hand_R')]
 return specs

def porter_specs():
 specs=[('root',(0,0,.06),(0,0,.27),None),('pelvis',(0,.24,.68),(0,.1,.91),'root'),('spine',(0,.1,.91),(0,-.1,1.05),'pelvis'),('chest',(0,-.1,1.05),(0,-.30,1.15),'spine'),('neck',(0,-.3,1.15),(0,-.43,1.22),'chest'),('head',(0,-.43,1.22),(0,-.56,1.43),'neck'),('burden',(0,.08,1.13),(0,.14,1.8),'spine')]
 for family,y in [('fore',-.35),('mid',0),('hind',.35)]:
  for side,sg in [('L',-1),('R',1)]:
   parent='chest' if family=='fore' else 'pelvis' if family=='hind' else 'spine'
   specs += [(family+'_upper_'+side,(sg*.22,y,.78),(sg*.45,y-.02,.43),parent),(family+'_lower_'+side,(sg*.45,y-.02,.43),(sg*.48,y-.11,.09),family+'_upper_'+side),(family+'_foot_'+side,(sg*.48,y-.11,.09),(sg*.48,y-.24,.035),family+'_lower_'+side)]
 return specs

def hands(s,x,z,side,mat=2):
 sg=-1 if side=='L' else 1;s.tube('Long palm '+side,[(x,-.17,z+.06),(x,-.20,z-.07)],[.067,.06],mat,'hand_'+side,12,3)
 for j in range(4):
  q=x+(j-1.5)*.032;s.tube('Separate tapered finger '+side+str(j),[(q,-.225,z-.015),(q+sg*.008,-.25,z-.11),(q+sg*.012,-.225,z-.16)],[.014,.012,.006],mat,'hand_'+side,7,3)
 s.tube('Opposing thumb '+side,[(x-sg*.06,-.18,z+.02),(x-sg*.08,-.24,z-.05)],[.02,.012],mat,'hand_'+side,8,2)

def human_legs(s,role):
 h=1.04 if role=='oracle' else 1.0
 for side,sg in [('L',-1),('R',1)]:
  s.tube('Continuous leg '+side,[(sg*.185,0,h),(sg*.205,-.13,.54),(sg*.205,0,.12)],[(.105,.12),(.08,.095),(.064,.07)],0 if role=='sentinel' else 3,lambda c,i,si=side:M.blend('thigh_'+si,'shin_'+si,(.62-c[2])/.22),16,5)
  s.loft('Grounded articulated boot '+side,[(.003,sg*.205,-.065,.079,.17),(.08,sg*.205,-.065,.084,.175),(.14,sg*.205,-.015,.064,.10)],0,'foot_'+side,14,caps=True)
  if role=='sentinel':s.plate('Layered high greave '+side,[(sg*.125,-.115,.77),(sg*.28,-.115,.76),(sg*.29,-.18,.39),(sg*.24,-.12,.21),(sg*.15,-.12,.24)],1,'shin_'+side,.024)

def oracle(s):
 s.loft('Long layered ritual torso',[(1.03,0,.015,.19,.15),(1.2,0,.01,.18,.15),(1.57,0,.02,.22,.17),(1.82,0,.035,.28,.18),(2.,0,.04,.16,.12)],3,lambda c,i:M.blend('spine','chest',(c[2]-1.5)/.35),36,fold=.018,caps=True);human_legs(s,'oracle')
 for side,sg in [('L',-1),('R',1)]:
  s.tube('Oracle long anatomical arm '+side,[(sg*.25,0,1.88),(sg*.38,0,1.73),(sg*.43,-.025,1.53),(sg*.43,-.17,1.13)],[(.095,.10),(.1,.095),(.068,.072),(.047,.05)],2,lambda c,i,si=side:M.blend('upper_'+si,'lower_'+si,(1.62-c[2])/.23),16,5);hands(s,sg*.43,1.09,side,2)
  s.ribbon('Open divided ritual skirt '+side,[(sg*.17,-.16,1.34),(sg*.22,-.16,.94),(sg*.25,-.15,.42),(sg*.25,-.14,.20)],[.20,.24,.18,.10],3,lambda c,i,si=side:M.blend('pelvis','hem_'+si,(1.-c[2])/.8),.025)
  s.ribbon('Narrow skirt border '+side,[(sg*.25,-.175,1.32),(sg*.32,-.175,.94),(sg*.33,-.165,.42),(sg*.28,-.16,.20)],[.014]*4,1,lambda c,i,si=side:M.blend('pelvis','hem_'+si,(1.-c[2])/.8),.005)
  s.ribbon('Shoulder folded pall '+side,[(sg*.20,.09,1.96),(sg*.28,.19,1.65),(sg*.29,.23,1.08),(sg*.29,.25,.33)],[.23,.26,.23,.17],3,lambda c,i,si=side:M.blend('drape_'+si,'hem_'+si,(1.15-c[2])/.65),.027)
 s.loft('Vertical cowl and concealed head',[(1.97,0,.04,.12,.12),(2.18,0,.055,.17,.14),(2.42,0,.06,.16,.13),(2.57,0,.075,.075,.07)],3,'head',32,fold=.008,caps=True)
 s.plate('Oracle recessed ivory face',[(-.135,-.12,2.45),(-.09,-.195,2.50),(.09,-.195,2.50),(.135,-.12,2.45),(.115,-.215,2.24),(.06,-.23,2.13),(0,-.235,2.09),(-.06,-.23,2.13),(-.115,-.215,2.24)],2,'head',.02)
 for sg in[-1,1]:
  s.plate('Oracle incised eye',[(sg*.025,-.243,2.36),(sg*.103,-.232,2.37),(sg*.099,-.238,2.345),(sg*.025,-.246,2.343)],0,'head',.005)
  s.plate('Oracle amber slit',[(sg*.04,-.25,2.355),(sg*.087,-.245,2.36),(sg*.083,-.249,2.35),(sg*.04,-.253,2.347)],4,'head',.002)
 s.tube('Vertical closed mouth incision',[(0,-.262,2.30),(0,-.27,2.18)],[.006,.003],0,'head',7,3)
 for i in range(5):
  x=(i-2)*.15;top=2.57+(.15 if i%2 else 0);bone='tablet_'+str(i)
  s.plate('Folded ivory scripture tablet '+str(i),[(x-.044,.125,1.95),(x+.043,.125,1.95),(x*1.25+.047,.16,top-.10),(x*1.25,.18,top),(x*1.25-.047,.16,top-.10)],2,bone,.018)
  s.tube('Tablet bronze binding '+str(i),[(x,.095,2.02),(x*1.25,.13,top-.11)],[.009,.007],1,bone,7,3)
 s.plate('Sternum reliquary',[(-.085,-.18,1.82),(0,-.205,1.93),(.085,-.18,1.82),(.07,-.195,1.57),(0,-.21,1.48),(-.07,-.195,1.57)],1,'chest',.023)
 s.tube('Memory seam',[(0,-.236,1.81),(0,-.238,1.59)],[.011,.006],4,'chest',8,3)

def sentinel(s):
 s.loft('Armored anatomical torso',[(.92,0,0,.23,.16),(1.15,0,0,.25,.17),(1.45,0,.01,.34,.22),(1.68,0,.02,.39,.2),(1.77,0,.025,.21,.13)],0,lambda c,i:M.blend('spine','chest',(c[2]-1.24)/.28),36,caps=True);human_legs(s,'sentinel')
 for side,sg in [('L',-1),('R',1)]:
  s.tube('Sentinel articulated arm '+side,[(sg*.32,0,1.68),(sg*.43,0,1.59),(sg*.49,-.025,1.32),(sg*.43,-.17,1.10)],[(.12,.14),(.145,.13),(.082,.083),(.065,.065)],0,lambda c,i,si=side:M.blend('upper_'+si,'lower_'+si,(1.42-c[2])/.22),18,5)
  s.loft('Hewn shoulder plate '+side,[(1.55,sg*.38,.015,.17,.17),(1.72,sg*.38,.015,.18,.18),(1.81,sg*.36,.025,.105,.12)],2,'upper_'+side,20,caps=True);hands(s,sg*.43,1.06,side,0)
  s.ribbon('Parted thigh tabard '+side,[(sg*.10,-.18,1.12),(sg*.14,-.24,.85),(sg*.15,-.25,.45)],[.19,.21,.16],3,'pelvis',.02)
  s.ribbon('Weighted back pall '+side,[(sg*.22,.15,1.73),(sg*.34,.25,1.40),(sg*.31,.31,.89),(sg*.26,.31,.3)],[.24,.27,.25,.17],3,lambda c,i,si=side:M.blend('drape_'+si,'hem_'+si,(1.10-c[2])/.6),.024)
 s.loft('Deep iron gorget and helmet',[(1.66,0,.03,.13,.13),(1.83,0,.025,.18,.16),(2.08,0,.035,.18,.16),(2.20,0,.05,.08,.08)],0,'head',28,caps=True)
 s.plate('Broken votive face',[(-.13,-.12,2.10),(-.095,-.21,2.16),(.095,-.21,2.16),(.13,-.12,2.10),(.115,-.22,1.90),(.06,-.235,1.81),(0,-.245,1.78),(-.06,-.235,1.81),(-.115,-.22,1.90)],2,'head',.025)
 for sg in[-1,1]:
  s.plate('Sentinel recessed eye',[(sg*.025,-.258,2.02),(sg*.105,-.246,2.03),(sg*.095,-.253,2.003),(sg*.025,-.263,2.)],0,'head',.004)
  s.tube('Sentinel ember slit',[(sg*.035,-.269,2.014),(sg*.085,-.263,2.019)],[.004,.003],4,'head',6,2)
 s.plate('Tall forearm kite shield',[(-.80,-.31,1.66),(-.59,-.34,1.83),(-.27,-.32,1.66),(-.24,-.37,.93),(-.49,-.40,.61),(-.77,-.37,.93)],0,'shield',.045)
 s.plate('Chased shield bronze rim',[(-.76,-.375,1.63),(-.59,-.39,1.75),(-.31,-.375,1.63),(-.29,-.42,.97),(-.49,-.445,.70),(-.72,-.42,.97)],1,'shield',.015)
 s.plate('Shield inset dark field',[(-.70,-.414,1.58),(-.58,-.425,1.66),(-.36,-.414,1.58),(-.35,-.456,1.),(-.49,-.48,.8),(-.66,-.456,1.)],0,'shield',.012)
 s.tube('Shield broken sun seam',[(-.50,-.50,1.52),(-.50,-.52,1.02)],[.012,.008],4,'shield',8,3)
 s.tube('Short glaive hand grip',[(.43,-.17,.92),(.43,-.17,1.28)],[.022,.023],1,'weapon',10,3)
 s.plate('Tapered ritual glaive',[(.39,-.21,1.20),(.47,-.21,1.20),(.49,-.38,1.66),(.43,-.52,1.88),(.37,-.38,1.66)],0,'weapon',.022)
 s.tube('Glaive chased edge',[(.39,-.25,1.22),(.385,-.4,1.65),(.43,-.55,1.86)],[.009,.008,.003],1,'weapon',7,4)
 s.plate('Chased sternum',[(-.11,-.22,1.54),(0,-.24,1.65),(.11,-.22,1.54),(.09,-.25,1.29),(0,-.26,1.22),(-.09,-.25,1.29)],1,'chest',.018)

def porter(s):
 s.tube('Six limbed porter continuous trunk',[(0,.40,.65),(0,.23,.83),(0,.04,.96),(0,-.18,1.08),(0,-.38,1.10)],[(.18,.22),(.30,.28),(.33,.31),(.31,.28),(.19,.20)],6,lambda c,i:M.blend('pelvis','chest',(.26-c[1])/.5),28,5)
 for family,y in [('fore',-.35),('mid',0),('hind',.35)]:
  for side,sg in [('L',-1),('R',1)]:
   s.tube('Load-bearing limb '+family+side,[(sg*.22,y,.78),(sg*.35,y,.63),(sg*.45,y-.02,.43),(sg*.48,y-.11,.09)],[(.105,.11),(.10,.10),(.075,.075),(.05,.05)],5,lambda c,i,fa=family,si=side:M.blend(fa+'_upper_'+si,fa+'_lower_'+si,(.53-c[2])/.19),14,4)
   s.loft('Grounded split support '+family+side,[(.003,sg*.48,y-.15,.065,.115),(.055,sg*.48,y-.15,.07,.12),(.11,sg*.48,y-.11,.052,.065)],7,family+'_foot_'+side,12,caps=True)
   s.tube('Burden limb amber tendon',[(sg*.36,y-.09,.61),(sg*.47,y-.15,.38)],[.008,.005],4,family+'_lower_'+side,7,3)
 s.loft('Hidden porter cranium',[(.91,0,-.40,.14,.12),(1.12,0,-.44,.17,.13),(1.34,0,-.43,.13,.11),(1.43,0,-.40,.045,.045)],5,'head',24,caps=True)
 s.plate('Porter vertical hollow visor',[(-.13,-.54,1.30),(0,-.57,1.42),(.13,-.54,1.30),(.12,-.59,1.03),(0,-.61,.91),(-.12,-.59,1.03)],7,'head',.025)
 for x in[-.06,.06]:s.tube('Vertical porter eye fissure',[(x,-.626,1.24),(x,-.64,1.10)],[.008,.005],4,'head',7,3)
 p=s.loft('Carried sepulchral anchor',[(1.02,0,.12,.25,.22),(1.18,0,.14,.29,.24),(1.71,0,.18,.23,.20),(1.93,0,.19,.15,.13),(2.01,0,.19,.02,.025)],7,'burden',8,caps=True)
 for face in p.data.polygons:face.use_smooth=False
 for sg in[-1,1]:
  s.tube('Continuous burden binding',[(sg*.20,-.08,1.69),(sg*.29,-.04,1.30),(sg*.33,-.09,.98),(sg*.29,-.04,.68)],[.025,.027,.028,.02],1,'burden',10,4)
  s.ribbon('Mourning flank sling',[(sg*.23,.21,1.19),(sg*.36,.28,.97),(sg*.35,.27,.58)],[.20,.24,.14],3,'pelvis',.025)
  for k in range(3):
   y=-.12+k*.17;s.tube('Supporting thorax rib',[(sg*.04,y,1.12),(sg*.24,y-.02,1.10),(sg*.33,y-.03,.88)],[.025,.035,.012],2,'chest' if k==0 else 'spine',10,3)
 s.plate('Anchor recessed tablet',[(-.12,-.09,1.72),(0,-.09,1.85),(.12,-.09,1.72),(.10,-.125,1.30),(-.10,-.125,1.30)],1,'burden',.02)
 s.tube('Anchor amber incision',[(0,-.17,1.69),(0,-.18,1.38)],[.013,.008],4,'burden',8,4)

def smooth(f):f=max(0,min(1,f));return f*f*(3-2*f)
def targets(role,name,f):
 result=[];cycle={'oracle':1.3,'sentinel':2.2,'porter':1.8}[role]
 if role!='porter':
  for index,(side,sg) in enumerate([('L',-1),('R',1)]):
   y=0;z=.12
   if name=='move':
    phase=(f+index*.5)%1;stance=.5 if role=='sentinel' else .6;span=cycle*stance
    if phase<stance:y=-span*.5+span*phase/stance
    else:q=(phase-stance)/(1-stance);y=span*.5-span*smooth(q);z+=math.sin(q*math.pi)*(.19 if role=='sentinel' else .11)
   if name=='death':z=-.02*smooth(f)
   result.append(('thigh_'+side,'shin_'+side,'foot_'+side,(sg*.205,y,z),(0,-1,0)))
 else:
  for family,y0 in [('fore',-.35),('mid',0),('hind',.35)]:
   for index,(side,sg) in enumerate([('L',-1),('R',1)]):
    y=y0-.11;z=.09
    if name=='move':
     phase=(f+index*.5+{'fore':0,'mid':.33,'hind':.66}[family])%1
     if phase<.6:y+=-.20+.4*phase/.6
     else:q=(phase-.6)/.4;y+=.20-.4*smooth(q);z+=.10*math.sin(q*math.pi)
    if name=='death':z=-.045*smooth(f)
    result.append((family+'_upper_'+side,family+'_lower_'+side,family+'_foot_'+side,(sg*.48,y,z),(sg,0,0)))
 return result

def ik(rig,upper,lower,foot,target,pole):
 P=rig.pose.bones;u=P[upper];l=P[lower];f=P[foot];bpy.context.view_layer.update();hip=u.head.copy();a=u.bone.length;b=l.bone.length;goal=Vector(target);d=(goal-hip).length;distance=max(abs(a-b)+1e-5,min(a+b-1e-5,d));direction=(goal-hip).normalized();normal=Vector(pole);normal-=direction*normal.dot(direction)
 if normal.length<1e-6:normal=direction.cross(Vector((1,0,0)))
 normal.normalize();along=(a*a-b*b+distance*distance)/(2*distance);height=max(0,a*a-along*along)**.5;knee=hip+direction*along+normal*height;ankle=hip+direction*distance
 def place(pose,head,tail):
  axis=(pose.bone.tail_local-pose.bone.head_local).normalized();q=axis.rotation_difference((tail-head).normalized())@pose.bone.matrix_local.to_quaternion();pose.matrix=Matrix.Translation(head)@q.to_matrix().to_4x4();bpy.context.view_layer.update()
 place(u,hip,knee);place(l,knee,ankle);f.matrix=Matrix.Translation(ankle)@f.bone.matrix_local.to_quaternion().to_matrix().to_4x4();bpy.context.view_layer.update();return max(0,d-(a+b-1e-5))

def clips(role,rig):
 durations={'idle':2.4,'move':.8 if role=='sentinel' else 1.2,'windup':1.,'attack':.4,'recover':1.2,'hit':.32,'death':1.25 if role!='porter' else 1.5};P=rig.pose.bones;max_reach=0;max_root_fit=0
 for b in P:b.rotation_mode='XYZ'
 for name,duration in durations.items():
  a=bpy.data.actions.new(name);rig.animation_data_create();rig.animation_data.action=a;n=round(duration*30)
  for k in range(n+1):
   f=k/n;wave=math.sin(f*math.tau)
   for b in P:b.rotation_euler=(0,0,0);b.location=(0,0,0);b.scale=(1,1,1)
   def rot(b,x=0,y=0,z=0):
    if b in P:P[b].rotation_euler=(x,y,z)
   if name=='idle':
    rot('chest',.012*wave);rot('head',.012*wave,0,.015*math.sin(f*math.tau+.3))
    if role=='porter':rot('burden',.018*wave,0,.009*wave)
   if name=='move':
    P['root'].location.y=-.16 if role=='sentinel' else -.04 if role=='oracle' else -.02;rot('chest',.07 if role=='sentinel' else .025,0,.025*wave)
    if role=='porter':rot('burden',.025*wave)
    else:
     for side,sg in [('L',-1),('R',1)]:rot('upper_'+side,.18*wave*sg if role=='oracle' else 0);rot('drape_'+side,-.06+.05*wave,0,sg*.02*wave)
   if name in ['windup','attack','recover']:
    load=smooth(f) if name=='windup' else 1-smooth(f/.5) if name=='attack' else 0;strike=0 if name=='windup' else smooth(f/.5) if name=='attack' else 1-smooth(f)
    if role=='oracle':
     rot('spine',-.09*load+.08*strike);rot('chest',-.08*load+.16*strike);rot('head',.07*load-.07*strike)
     for side,sg in [('L',-1),('R',1)]:rot('upper_'+side,-.75*load+.25*strike,0,-sg*.37*load);rot('lower_'+side,-.65*load+.12*strike);rot('hand_'+side,.20*load-.22*strike,0,sg*.20*load);rot('drape_'+side,.07*load-.10*strike)
     for j in range(5):rot('tablet_'+str(j),-.18*load+.11*strike,0,(j-2)*.065*load)
    elif role=='sentinel':
     P['root'].location.y=-.09*load-.16*strike;rot('chest',-.14*load+.20*strike,0,-.10*load);rot('head',.10*load-.12*strike);rot('upper_L',-.55*load-.85*strike,0,.08*load);rot('lower_L',-.52*load-.22*strike);rot('shield',-.10*load+.15*strike);rot('upper_R',-.70*load-.25*strike,0,-.18*load);rot('lower_R',-.40*load+.30*strike);rot('weapon',-.06*load-.30*strike)
     for side,sg in [('L',-1),('R',1)]:rot('drape_'+side,.10*load-.18*strike);rot('hem_'+side,-.10*load+.20*strike)
    else:P['root'].location.y=-.04*load-.16*strike;rot('spine',-.10*load+.17*strike);rot('chest',-.12*load+.18*strike);rot('head',.12*load-.12*strike);rot('burden',-.13*load+.21*strike,0,.035*load)
   if name=='hit':
    h=math.sin(f*math.pi);rot('chest',-.13*h,0,.06*h);rot('head',-.07*h);rot('spine',-.05*h)
   if name=='death':
    d=smooth(f);P['root'].location.y=-(.22 if role!='porter' else .30)*d;rot('pelvis',.10*d,0,.11*d);rot('spine',.25*d);rot('chest',.30*d);rot('head',.25*d)
    if role=='porter':rot('burden',.36*d,0,.12*d)
    else:
     for side,sg in [('L',-1),('R',1)]:rot('upper_'+side,.40*d,0,sg*.17*d);rot('lower_'+side,.25*d);rot('drape_'+side,-.19*d)
   # Root bone local Y is Blender world Z; fit the pelvis vertically before IK.
   bpy.context.view_layer.update();goals=targets(role,name,f);drop=0
   for upper,lower,foot,target,pole in goals:
    hip=P[upper].head;v=hip-Vector(target);L=P[upper].bone.length+P[lower].bone.length-.001;vertical=math.sqrt(max(.0001,L*L-v.x*v.x-v.y*v.y));drop=max(drop,v.z-vertical)
   if drop>0:P['root'].location.y-=drop;max_root_fit=max(max_root_fit,drop);bpy.context.view_layer.update()
   for args in goals:max_reach=max(max_reach,ik(rig,*args))
   for b in P:
    b.keyframe_insert(data_path='rotation_euler',frame=k,group=b.name);b.keyframe_insert(data_path='location',frame=k,group=b.name);b.keyframe_insert(data_path='scale',frame=k,group=b.name)
  a.use_fake_user=True
 rig.animation_data.action=None
 for b in P:b.rotation_euler=(0,0,0);b.location=(0,0,0);b.scale=(1,1,1)
 return durations,max_reach,max_root_fit

def collapse_materials(body,mats):
 original=list(body.data.materials);indices=[1 if original[p.material_index]==mats[4] else 0 for p in body.data.polygons];body.data.materials.clear();body.data.materials.append(mats[0]);body.data.materials.append(mats[4])
 for p,i in zip(body.data.polygons,indices):p.material_index=i

def main(role):
 M.reset();M.PALETTE=np.array([[52,54,55],[150,109,62],[181,176,158],[49,45,52],[244,163,66],[78,70,51],[75,58,48],[47,50,53]],float)
 if role=='oracle':M.PALETTE[3]=[48,42,55];M.PALETTE[2]=[191,187,172]
 mats,atlas=M.materials(role);s=M.Sculpt(mats);rig=M.armature(role,porter_specs() if role=='porter' else human_specs(role));{'oracle':oracle,'sentinel':sentinel,'porter':porter}[role](s);body=s.finish(rig,NAMES[role]+'_AuthoredSkin');collapse_materials(body,mats);durations,reach,fit=clips(role,rig)
 meta={'version':110,'role':role,'name':NAMES[role],'front':'positiveZ','units':'model','clips':durations,'attack_contact_at':.2,'attack_total':.4,'move_cycle_distance':{'oracle':1.3,'sentinel':2.2,'porter':1.8}[role],'source_fps':30,'material_groups':2,'health_height':{'oracle':2.9,'sentinel':2.45,'porter':2.2}[role],'native_contact':{'oracle':'windup1.3 contact1.25','sentinel':'windup1 -> first physical charge step','porter':'windup1.1 contact1.05'}[role],'atlas_encoding':'actual sRGB PNG, ORM and normal Non-Color','no_gameplay_override':True}
 rig['enemyFamilyV110']=json.dumps(meta,ensure_ascii=False);bpy.context.scene.frame_set(0);bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);body.select_set(True);bpy.context.view_layer.objects.active=rig
 target=OUT/(FILES[role]+'.glb');bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,export_animation_mode='ACTIONS',export_nla_strips=False,export_force_sampling=True,export_skins=True,export_def_bones=False,export_materials='EXPORT',export_cameras=False,export_lights=False,export_yup=True,export_extras=True);bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/(FILES[role]+'.blend')),compress=True)
 proof={'asset':target.name,'name':NAMES[role],'role':role,'source':'assets/source/enemies-v110/'+FILES[role]+'.blend','generator':'scripts/author_enemy_families_v110.py','sculpt_library':'scripts/author_boss_v19.py','license':'CC0-1.0','original_art':True,'external_assets':[],'vertices':len(body.data.vertices),'polygons':len(body.data.polygons),'joints':len(rig.data.bones),'clips':durations,'metadata':meta,'atlas':atlas,'max_ik_reach_excess':reach,'max_pose_root_reach_fit':fit,'material_groups':2,'glb_bytes':target.stat().st_size,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'limitations':['No cloth simulation or scanned/anatomically finished art','Native creature rules are retained','CPU joints/maps do not certify artistic quality or physical device performance']}
 (OUT/(FILES[role]+'-PROVENANCE.json')).write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n');print('FAMILY_V110 '+json.dumps(proof,ensure_ascii=False))
if __name__=='__main__':
 args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
 for role in ([r for r in args if r in FILES]or list(FILES)):main(role)
