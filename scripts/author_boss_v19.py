"""Original boss production 1.9. Blender 4.3+, deterministic CPU authoring.

Run: blender --background --python scripts/author_boss_v19.py -- [bell root abyss]
No downloaded mesh, texture, rig or motion. Exported atlas PNG bytes are authored
in sRGB (not linear pixels mislabeled sRGB); data maps are Non-Color.
"""
from pathlib import Path
import bpy, math, json, hashlib, struct, zlib, sys
from mathutils import Vector
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/creatures'; SOURCE=ROOT/'assets/source/bosses'; TMP=Path('/tmp/royaumes-boss-v19')
for folder in [OUT,SOURCE,TMP]:folder.mkdir(parents=True,exist_ok=True)
FILES={'bell':'boss-veilleur-v19','root':'boss-souverain-v19','abyss':'boss-mange-aube-v19'}
NAMES={'bell':'Le Veilleur des cloches','root':'Le Souverain sans nom','abyss':'Le Mange-Aube'}
PALETTE=np.array([[65,64,62],[146,105,57],[163,155,137],[61,57,50],[244,161,60],[91,79,53],[88,53,43],[52,52,61]],float)
MATERIALS=['Forged night iron','Chased toll bronze','Eroded cathedral stone','Tensioned mourning cloth','Amber contact inlay','Living heartwood','Exposed tendon','Abyss carapace']

def png(path,array):
 h,w,c=array.shape
 def chunk(t,d):return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
 data=b''.join(b'\0'+row.tobytes() for row in array)
 path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2 if c==3 else 6,0,0,0))+chunk(b'IDAT',zlib.compress(data,9))+chunk(b'IEND',b''))

def reset():
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for collection in [bpy.data.meshes,bpy.data.armatures,bpy.data.actions,bpy.data.materials,bpy.data.images]:
  for obj in list(collection):collection.remove(obj,do_unlink=True)
 bpy.context.scene.render.fps=30;bpy.context.scene.frame_start=0

def materials(role):
 # Eight original material fields in a 4x2 atlas. Exact byte construction avoids
 # Blender-generated image interpretation, the defect documented in 1.8.
 size=512;yy,xx=np.mgrid[0:size,0:size];tx=xx*4//size;ty=yy*2//size;tile=ty*4+tx;u=(xx*4/size)%1;v=(yy*2/size)%1
 rng=np.random.default_rng(19019);noise=rng.random((size,size))-.5
 grain=np.sin(u*209+np.sin(v*33)*2)*np.sin(v*183+u*17)
 crack=np.exp(-((v-.43-.07*np.sin(u*13)-.015*np.sin(u*39))/.008)**2)
 edge=np.maximum(0,1-np.minimum.reduce([u,1-u,v,1-v])*12)
 weave=np.sin(u*math.pi*256)*np.sin(v*math.pi*128)
 stitch=((abs(np.sin(u*math.pi*17))>.86)&((v<.08)|(v>.92)))
 engraved=np.exp(-((np.sqrt((u-.5)**2+(v-.5)**2)-.29)/.01)**2)
 ray=(np.sin(np.arctan2(v-.5,u-.5)*12)>.9)&(np.sqrt((u-.5)**2+(v-.5)**2)>.20)&(np.sqrt((u-.5)**2+(v-.5)**2)<.36)
 brightness=1+noise*.055+grain*.027-crack*.11
 brightness=np.where(tile==3,1+weave*.07+noise*.03+stitch*.14,brightness)
 brightness=np.where(tile==1,brightness-engraved*.21-ray*.09+edge*.12,brightness)
 brightness=np.where(tile==5,1+np.sin(u*105+np.sin(v*8)*7)*.09+noise*.04-crack*.2,brightness)
 pal=PALETTE.copy()
 if role=='root':pal[3]=[75,70,52];pal[2]=[146,147,117]
 if role=='abyss':pal[3]=[54,49,60];pal[2]=[143,140,147];pal[1]=[122,92,63]
 color=np.clip(pal[tile]*brightness[:,:,None],0,255).astype(np.uint8)
 normal=np.empty((size,size,3),np.uint8);normal[:,:,0]=np.clip(128+grain*3+crack*4,0,255);normal[:,:,1]=np.clip(128+np.sin(v*121)*2,0,255);normal[:,:,2]=255
 orm=np.empty_like(normal);orm[:,:,0]=255;orm[:,:,1]=np.clip(np.array([.6,.49,.82,.91,.36,.85,.66,.45])[tile]*255+grain*3,0,255);orm[:,:,2]=np.array([210,235,0,0,135,0,0,90])[tile]
 textures={};proof={}
 for kind,data in [('color',color),('normal',normal),('orm',orm)]:
  # PNG rows run top-to-bottom; Blender/glTF UV v runs bottom-to-top.
  stored=np.flipud(data).copy();path=TMP/(role+'-'+kind+'.png');png(path,stored);image=bpy.data.images.load(str(path),check_existing=False);image.name=FILES[role]+'-'+kind
  image.colorspace_settings.name='sRGB' if kind=='color' else 'Non-Color';image.pack();textures[kind]=image
  proof[kind]={'space':image.colorspace_settings.name,'size':[size,size],'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'sample_0_0':stored[0,0].tolist(),'sample_uv_origin':stored[-1,0].tolist()}
 result=[]
 for i,name in enumerate(MATERIALS):
  material=bpy.data.materials.new(name);material.use_nodes=True;material.diffuse_color=(*[float(c/255) for c in pal[i]],1)
  nodes=material.node_tree.nodes;links=material.node_tree.links;p=nodes.get('Principled BSDF')
  for kind,image in textures.items():
   node=nodes.new('ShaderNodeTexImage');node.image=image;node.interpolation='Linear'
   if kind=='color':links.new(node.outputs['Color'],p.inputs['Base Color'])
   elif kind=='normal':
    n=nodes.new('ShaderNodeNormalMap');n.inputs['Strength'].default_value=.3;links.new(node.outputs['Color'],n.inputs['Color']);links.new(n.outputs['Normal'],p.inputs['Normal'])
   else:
    n=nodes.new('ShaderNodeSeparateColor');links.new(node.outputs['Color'],n.inputs[0]);links.new(n.outputs['Green'],p.inputs['Roughness']);links.new(n.outputs['Blue'],p.inputs['Metallic'])
  if i==4:p.inputs['Emission Color'].default_value=(1,.31,.035,1);p.inputs['Emission Strength'].default_value=.35
  material.use_backface_culling=False;result.append(material)
 return result,proof

def blend(a,b,t):
 t=max(0,min(1,t));return {a:1-t,b:t}

def interp(points,steps=5):
 out=[]
 for i in range(len(points)-1):
  a=np.array(points[max(0,i-1)]);b=np.array(points[i]);c=np.array(points[i+1]);d=np.array(points[min(len(points)-1,i+2)])
  for k in range(steps):
   t=k/steps;out.append((.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)).tolist())
 out.append(points[-1]);return out

class Sculpt:
 def __init__(self,mats):self.parts=[];self.mats=mats
 def mesh(self,name,verts,faces,mat,weights,uv=None):
  data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update();obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj);data.materials.append(self.mats[mat]);layer=data.uv_layers.new(name='Authored material atlas')
  for loop in data.loops:
   u,v=uv[loop.vertex_index] if uv else (.5+verts[loop.vertex_index][0]*.3,.5+verts[loop.vertex_index][2]*.2)
   layer.data[loop.index].uv=((mat%4+.025+.95*max(0,min(1,u)))/4,(mat//4+.025+.95*max(0,min(1,v)))/2)
  for i,c in enumerate(verts):
   w=weights(c,i) if callable(weights) else {weights:1}
   for bone,value in w.items():
    if bone not in obj.vertex_groups:obj.vertex_groups.new(name=bone)
    obj.vertex_groups[bone].add([i],value,'REPLACE')
  for f in data.polygons:f.use_smooth=True
  self.parts.append(obj);return obj
 def tube(self,name,points,radii,mat,weights,segments=16,steps=4,caps=True):
  rows=interp([list(p)+([r,r] if isinstance(r,(int,float)) else list(r)) for p,r in zip(points,radii)],steps);vs=[];uv=[]
  for i,row in enumerate(rows):
   c=Vector(row[:3]);axis=Vector(rows[min(len(rows)-1,i+1)][:3])-Vector(rows[max(0,i-1)][:3]);axis.normalize();a=axis.cross(Vector((0,0,1)))
   if a.length<.1:a=axis.cross(Vector((0,1,0)))
   a.normalize();b=axis.cross(a).normalized()
   for j in range(segments):
    q=j/segments*math.tau;p=c+a*(math.cos(q)*row[3])+b*(math.sin(q)*row[4]);vs.append(tuple(p));uv.append((j/segments,i/(len(rows)-1)))
  fs=[(i*segments+j,i*segments+(j+1)%segments,(i+1)*segments+(j+1)%segments,(i+1)*segments+j) for i in range(len(rows)-1) for j in range(segments)]
  if caps:fs.extend([tuple(reversed(range(segments))),tuple((len(rows)-1)*segments+j for j in range(segments))])
  return self.mesh(name,vs,fs,mat,weights,uv)
 def loft(self,name,rows,mat,weights,segments=40,fold=0,phase=0,open_back=False,caps=False):
  rows=interp(rows,5);vs=[];uv=[]
  for i,(z,cx,cy,rx,ry) in enumerate(rows):
   for j in range(segments+1):
    a=j/segments*math.tau;fl=fold*(.25+.75*(1-i/(len(rows)-1)))*math.cos(a*12+phase);vs.append((cx+math.cos(a)*(rx+fl),cy+math.sin(a)*(ry+fl*.65),z));uv.append((j/segments,i/(len(rows)-1)))
  fs=[(i*(segments+1)+j,i*(segments+1)+j+1,(i+1)*(segments+1)+j+1,(i+1)*(segments+1)+j) for i in range(len(rows)-1) for j in range(segments) if not(open_back and j<segments*.18)]
  if caps:fs.extend([tuple(reversed(range(segments))),tuple((len(rows)-1)*(segments+1)+j for j in range(segments))])
  return self.mesh(name,vs,fs,mat,weights,uv)
 def ribbon(self,name,points,widths,mat,weights,fold=.025):
  rows=interp([list(p)+[w] for p,w in zip(points,widths)],5);vs=[];uv=[];n=12
  for i,(x,y,z,w) in enumerate(rows):
   for j in range(n+1):
    u=j/n;vs.append((x+(u-.5)*w,y+math.sin(u*math.pi*6)*fold*(.3+.7*i/(len(rows)-1)),z+math.cos(u*math.pi*2)*.008));uv.append((u,i/(len(rows)-1)))
  fs=[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(len(rows)-1) for j in range(n)];return self.mesh(name,vs,fs,mat,weights,uv)
 def plate(self,name,points,mat,bone,thickness=.025):
  # Solid, bevelled hard-surface silhouette; no primitive cone approximation.
  pts=[Vector(p) for p in points];center=sum(pts,Vector())/len(pts);n=len(pts);front=[tuple(p*.91+center*.09+Vector((0,-thickness,0))) for p in pts];verts=[tuple(p) for p in pts]+front+[tuple(center+Vector((0,-thickness*1.4,0)))];faces=[tuple(reversed(range(n)))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[(i+n,(i+1)%n+n,n*2) for i in range(n)];o=self.mesh(name,verts,faces,mat,bone)
  for f in o.data.polygons:f.use_smooth=False
  return o
 def finish(self,rig,name):
  bpy.ops.object.select_all(action='DESELECT')
  for o in self.parts:o.select_set(True)
  bpy.context.view_layer.objects.active=self.parts[0];bpy.ops.object.join();o=bpy.context.object;o.name=name;o.parent=rig;mod=o.modifiers.new('Authored anatomical skin','ARMATURE');mod.object=rig;return o

def armature(role,specs):
 data=bpy.data.armatures.new('Independent '+role+' anatomical rig');rig=bpy.data.objects.new('Boss_'+role+'_Rig',data);bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
 for name,head,tail,parent in specs:
  b=data.edit_bones.new(name);b.head=head;b.tail=tail
  if parent:b.parent=data.edit_bones[parent]
 bpy.ops.object.mode_set(mode='OBJECT');return rig

def humanoid_specs(role):
 specs=[('root',(0,0,.12),(0,0,.38),None),('pelvis',(0,0,.90),(0,0,1.15),'root'),('spine',(0,0,1.15),(0,0,1.48),'pelvis'),('chest',(0,0,1.48),(0,0,1.73),'spine'),('neck',(0,0,1.73),(0,0,1.88),'chest'),('head',(0,0,1.88),(0,0,2.17),'neck')]
 for side,sign in [('L',-1),('R',1)]:
  specs.extend([('upper_'+side,(sign*.40,0,1.65),(sign*.51,-.05,1.30),'chest'),('lower_'+side,(sign*.51,-.05,1.30),(sign*.49,-.16,1.01),'upper_'+side),('hand_'+side,(sign*.49,-.16,1.01),(sign*.49,-.17,.88),'lower_'+side),('thigh_'+side,(sign*.18,0,.92),(sign*.21,-.02,.49),'pelvis'),('shin_'+side,(sign*.21,-.02,.49),(sign*.22,0,.12),'thigh_'+side),('foot_'+side,(sign*.22,0,.12),(sign*.22,-.20,.06),'shin_'+side),('drape_'+side,(sign*.3,.13,1.62),(sign*.32,.15,.8),'chest'),('hem_'+side,(sign*.32,.15,.8),(sign*.32,.16,.15),'drape_'+side)])
 if role=='root':
  for k in range(5):
   a=k*math.tau/5;specs.append(('groundroot_'+str(k),(math.cos(a)*.13,math.sin(a)*.13,.77),(math.cos(a)*.6,math.sin(a)*.6,.06),'root'))
  for side,sign in [('L',-1),('R',1)]:specs.extend([('crown_'+side,(sign*.14,0,2.0),(sign*.36,0,2.35),'head'),('crown_tip_'+side,(sign*.36,0,2.35),(sign*.52,.04,2.5),'crown_'+side)])
 return specs

def mask(s,bone='head',organic=False):
 # Human burial mask with flat brow, recessed eye channels, long vertical face.
 z0=1.85;front=-.238;mat=2 if organic else 1
 pts=[(-.165,-.12,z0+.24),(-.105,front,z0+.29),(.105,front,z0+.29),(.165,-.12,z0+.24),(.148,front,z0+.08),(.083,front-.015,z0-.09),(0,front-.025,z0-.145),(-.083,front-.015,z0-.09),(-.148,front,z0+.08)]
 s.plate('Long monumental funerary mask',pts,mat,bone,.025)
 for sign in [-1,1]:
  s.plate('Deep eye cut '+str(sign),[(sign*.027,front-.049,z0+.116),(sign*.124,front-.035,z0+.125),(sign*.113,front-.04,z0+.084),(sign*.028,front-.05,z0+.091)],0,bone,.005)
  s.plate('Amber narrow eye '+str(sign),[(sign*.040,front-.058,z0+.108),(sign*.103,front-.051,z0+.113),(sign*.098,front-.055,z0+.099),(sign*.041,front-.06,z0+.098)],4,bone,.003)
 s.plate('Vertical mask keystone',[(-.023,front-.036,z0+.19),(.023,front-.036,z0+.19),(.033,front-.06,z0-.005),(0,front-.07,z0-.045),(-.033,front-.06,z0-.005)],mat,bone,.014)
 for x in [-.055,0,.055]:s.tube('Incised lower mask',[(x,front-.047,z0+.01),(x*.8,front-.052,z0-.07)],[.004,.003],0,bone,6,2)

def bell_geometry(s):
 s.loft('Forged breast torso',[(.90,0,0,.25,.17),(1.08,0,0,.28,.18),(1.43,0,0,.36,.22),(1.66,0,0,.41,.19),(1.78,0,.015,.22,.14)],0,lambda c,i:blend('spine','chest',(c[2]-1.2)/.32),caps=True)
 s.loft('Tailored slitted lower drape',[(.13,0,.05,.40,.27),(.48,0,.025,.37,.25),(.94,0,.005,.27,.19),(1.10,0,0,.28,.18)],3,lambda c,i:blend('pelvis','spine',(c[2]-.98)/.2),fold=.033,open_back=True)
 for side,sign in [('L',-1),('R',1)]:
  s.tube('Continuous armored arm '+side,[(sign*.32,0,1.65),(sign*.46,0,1.57),(sign*.51,-.05,1.30),(sign*.49,-.16,1.04)],[(.12,.14),(.15,.135),(.086,.09),(.07,.065)],0,lambda c,i,si=side:blend('upper_'+si,'lower_'+si,(1.4-c[2])/.19),18)
  s.loft('Stone shoulder mantle '+side,[(1.56,sign*.40,0,.19,.2),(1.71,sign*.40,0,.17,.2),(1.78,sign*.38,0,.11,.14)],2,'upper_'+side,24,caps=True)
  s.tube('Long armored hand '+side,[(sign*.49,-.16,1.05),(sign*.49,-.18,.94),(sign*.49,-.17,.88)],[(.075,.07),(.08,.07),(.06,.05)],1,'hand_'+side,16)
  for j in range(4):
   x=sign*.49+(j-1.5)*.031;s.tube('Articulated finger '+side,[(x,-.227,.98),(x,-.245,.92),(x,-.21,.895)],[.014,.013,.01],0,'hand_'+side,7,2)
  s.tube('Greave '+side,[(sign*.18,0,.90),(sign*.21,-.02,.49),(sign*.22,0,.11)],[(.105,.11),(.088,.09),(.075,.065)],0,lambda c,i,si=side:blend('thigh_'+si,'shin_'+si,(.57-c[2])/.20),16)
  s.loft('Narrow long sabaton '+side,[(.002,sign*.22,-.075,.085,.18),(.09,sign*.22,-.075,.09,.19),(.15,sign*.22,-.015,.07,.10)],0,'foot_'+side,12,caps=True)
  s.ribbon('Tensioned shoulder pall '+side,[(sign*.29,.14,1.72),(sign*.42,.20,1.47),(sign*.35,.29,.93),(sign*.37,.31,.23)],[.27,.31,.29,.23],3,lambda c,i,si=side:blend('drape_'+si,'hem_'+si,(1.05-c[2])/.5),.025)
  s.ribbon('Bronze stitched pall border '+side,[(sign*.39,.17,1.67),(sign*.52,.23,1.42),(sign*.46,.32,.88),(sign*.46,.34,.24)],[.023]*4,1,lambda c,i,si=side:blend('drape_'+si,'hem_'+si,(1.05-c[2])/.5),.009)
 s.loft('Deep hood crown',[(1.72,0,.045,.19,.17),(1.95,0,.045,.205,.175),(2.15,0,.04,.19,.17),(2.26,0,.055,.08,.09)],3,'head',36,fold=.009,caps=True)
 mask(s)
 # Staff integrated with grasp: vertical shaft and hollow, curved bronze bell.
 s.tube('Toll staff hand shaft',[(.49,-.19,.27),(.49,-.19,.94),(.49,-.19,1.64)],[.027,.026,.021],1,'hand_R',12,3)
 s.loft('Open bronze toll bell',[(.27,.49,-.19,.15,.15),(.31,.49,-.19,.16,.16),(.36,.49,-.19,.13,.13),(.48,.49,-.19,.105,.105),(.56,.49,-.19,.07,.07),(.58,.49,-.19,.035,.035)],1,'hand_R',32)
 s.loft('Bell dark inner chamber',[(.275,.49,-.19,.135,.135),(.33,.49,-.19,.13,.13),(.47,.49,-.19,.087,.087)],0,'hand_R',24)
 s.tube('Bell clapper',[(.49,-.19,.45),(.49,-.19,.25)],[.015,.026],1,'hand_R',10,3)
 # Chest clasp + structural bronze ribs rather than scattered decorative primitives.
 s.plate('Sunless central breast seal',[(-.1,-.22,1.58),(0,-.25,1.69),(.1,-.22,1.58),(.078,-.24,1.37),(0,-.25,1.32),(-.078,-.24,1.37)],1,'chest',.02)
 s.tube('Sternum amber seam',[(0,-.287,1.59),(0,-.287,1.40)],[.008,.006],4,'chest',8,2)
 for sign in [-1,1]:
  s.ribbon('Overlapping funeral tabard',[(sign*.09,-.205,1.05),(sign*.12,-.27,.75),(sign*.15,-.31,.24)],[.16,.20,.18],3,'pelvis',.019)
  s.ribbon('Fine tabard bronze stitch',[(sign*.17,-.21,1.04),(sign*.22,-.28,.75),(sign*.24,-.32,.25)],[.012,.012,.012],1,'pelvis',.007)
 for sign in [-1,1]:
  for k in range(3):
   z=1.5-k*.12;s.tube('Swept cuirass rib',[(sign*.09,-.228,z+.04),(sign*.22,-.205,z),(sign*.31,-.12,z+.045)],[.018,.024,.017],1,'chest' if k<2 else 'spine',10,3)

def root_geometry(s):
 s.loft('Twisted living trunk',[(.32,0,0,.18,.17),(.68,.04,0,.23,.19),(1.04,-.05,0,.22,.18),(1.35,.02,.025,.30,.21),(1.64,0,.03,.36,.19),(1.77,0,.02,.19,.13)],5,lambda c,i:blend('spine','chest',(c[2]-1.18)/.3),40,fold=.016,phase=1)
 for k in range(5):
  a=k*math.tau/5;x,y=math.cos(a),math.sin(a);bone='groundroot_'+str(k)
  s.tube('Broad load bearing root '+str(k),[(x*.09,y*.09,.73),(x*.29,y*.22,.40),(x*.47,y*.46,.13),(x*.62,y*.60,.035)],[(.14,.13),(.14,.11),(.10,.065),(.028,.025)],5,bone,18,5)
  s.tube('Root amber fissure '+str(k),[(x*.15,y*.15-.02,.62),(x*.33,y*.29-.025,.33),(x*.49,y*.47-.027,.13)],[.009,.01,.004],4,bone,7,3)
 for side,sign in [('L',-1),('R',1)]:
  s.tube('Sinuous crown arm '+side,[(sign*.29,0,1.67),(sign*.45,.01,1.56),(sign*.52,-.04,1.24),(sign*.49,-.13,.94)],[(.12,.14),(.125,.12),(.085,.075),(.07,.055)],5,lambda c,i,si=side:blend('upper_'+si,'lower_'+si,(1.4-c[2])/.2),18,5)
  for j in range(3):
   x=sign*.49+(j-1)*.05;s.tube('Root sovereign reaching finger '+side,[(x,-.13,.98),(x+sign*.02,-.21,.86),(x+sign*.025,-.23,.78)],[.022,.018,.007],5,'hand_'+side,8,3)
  s.ribbon('Royal bark weave drape '+side,[(sign*.24,.13,1.68),(sign*.32,.23,1.35),(sign*.28,.24,.83),(sign*.24,.2,.31)],[.26,.29,.21,.10],3,lambda c,i,si=side:blend('drape_'+si,'hem_'+si,(1.05-c[2])/.5),.028)
  # Branched crown grows from the cranium; each section has authored motion.
  s.tube('Antler crown main '+side,[(sign*.13,.055,2.02),(sign*.26,.045,2.18),(sign*.36,.03,2.36),(sign*.43,.05,2.51)],[.062,.049,.032,.006],5,lambda c,i,si=side:blend('crown_'+si,'crown_tip_'+si,(c[2]-2.26)/.15),14,4)
  for j in range(2):
   z=2.18+j*.16;x=sign*(.26+j*.10);s.tube('Crown living bifurcation '+side,[(x,.04,z),(x+sign*.14,-.005,z+.13),(x+sign*.22,.015,z+.19)],[.031,.019,.003],5,'crown_'+side if j==0 else 'crown_tip_'+side,10,3)
  s.tube('Sculpted clavicle arc '+side,[(sign*.05,-.19,1.60),(sign*.22,-.17,1.72),(sign*.40,-.05,1.65)],[.027,.045,.026],1,'chest',12,4)
 s.loft('Buried crown neck',[(1.67,0,.025,.12,.12),(1.88,0,.03,.16,.14),(2.09,0,.06,.16,.13)],5,'head',28,fold=.01,caps=True)
 mask(s,organic=True)
 s.plate('Exposed amber heart',[(-.085,-.21,1.37),(-.065,-.24,1.56),(0,-.25,1.61),(.065,-.24,1.56),(.085,-.21,1.37),(0,-.24,1.22)],4,'chest',.015)
 for sign in [-1,1]:
  s.tube('Heartwood protective ribs',[(sign*.03,-.21,1.67),(sign*.13,-.26,1.53),(sign*.15,-.24,1.36),(sign*.04,-.22,1.19)],[.035,.041,.027,.015],5,'chest',12,4)
  s.ribbon('Hanging royal chest stole',[(sign*.14,-.19,1.66),(sign*.21,-.225,1.34),(sign*.15,-.23,.80),(sign*.18,-.21,.49)],[.06,.07,.065,.045],1,lambda c,i:blend('chest','spine',(1.3-c[2])/.25),.006)

def abyss_specs():
 specs=[('root',(0,0,.1),(0,0,.3),None),('pelvis',(0,.26,.68),(0,.12,.92),'root'),('spine',(0,.12,.92),(0,-.08,1.1),'pelvis'),('chest',(0,-.08,1.1),(0,-.3,1.25),'spine'),('neck',(0,-.3,1.25),(0,-.42,1.41),'chest'),('head',(0,-.42,1.41),(0,-.53,1.66),'neck'),('jaw',(0,-.40,1.23),(0,-.62,1.13),'head'),('tail',(0,.36,.76),(0,.62,.70),'pelvis')]
 for side,sign in [('L',-1),('R',1)]:
  for family,h,k,f in [('fore',(sign*.32,-.21,1.0),(sign*.48,-.25,.48),(sign*.47,-.48,.08)),('hind',(sign*.27,.28,.77),(sign*.43,.43,.4),(sign*.44,.49,.07))]:
   specs.extend([(family+'_upper_'+side,h,k,'chest' if family=='fore' else 'pelvis'),(family+'_lower_'+side,k,f,family+'_upper_'+side),(family+'_foot_'+side,f,(f[0],f[1]-.12,.04),family+'_lower_'+side)])
  specs.extend([('gill_'+side,(sign*.25,-.07,1.17),(sign*.46,.13,1.28),'chest'),('drape_'+side,(sign*.32,.07,1.1),(sign*.39,.27,.4),'spine')])
 return specs

def abyss_geometry(s):
 # Horizontal deep body, four load-bearing limbs, recessed circular throat.
 s.tube('Devourer continuous thorax',[(0,.47,.67),(0,.28,.85),(0,.02,1.01),(0,-.25,1.15),(0,-.39,1.30)],[(.15,.19),(.30,.28),(.35,.30),(.33,.30),(.23,.25)],6,lambda c,i:blend('pelvis','chest',(.3-c[1])/.5),32,6)
 for side,sign in [('L',-1),('R',1)]:
  for family,points in [('fore',[(sign*.29,-.17,1.04),(sign*.40,-.17,.82),(sign*.48,-.25,.48),(sign*.47,-.48,.10)]),('hind',[(sign*.23,.26,.81),(sign*.38,.37,.62),(sign*.43,.43,.40),(sign*.44,.49,.09)])]:
   s.tube('Anatomical abyss '+family+' limb '+side,points,[(.14,.13),(.13,.12),(.082,.075),(.060,.052)],6,lambda c,i,fa=family,si=side:blend(fa+'_upper_'+si,fa+'_lower_'+si,(.58-c[2])/.22),18,5)
   y=-.49 if family=='fore' else .47
   s.tube('Long split support claw '+family+side,[(sign*(.47 if family=='fore' else .44),y+.04,.09),(sign*(.47 if family=='fore' else .44),y-.07,.055),(sign*(.47 if family=='fore' else .44),y-.15,.025)],[(.07,.045),(.07,.032),(.023,.018)],7,family+'_foot_'+side,14,4)
   for offset in [-.035,.035]:
    x=sign*(.47 if family=='fore' else .44)+offset;s.tube('Bone toe blade',[(x,y-.07,.06),(x,y-.18,.028)],[.018,.005],2,family+'_foot_'+side,7,2)
  s.ribbon('Abyss mourning flank '+side,[(sign*.27,.13,1.2),(sign*.39,.25,.96),(sign*.41,.32,.56),(sign*.33,.34,.24)],[.25,.29,.24,.15],3,'drape_'+side,.023)
  for k in range(4):
   y=-.25+k*.15;z=1.13-k*.055
   s.tube('Integrated plated rib '+side,[(sign*.04,y,z+.18),(sign*.25,y-.015,z+.13),(sign*.36,y-.02,z-.02),(sign*.31,y-.035,z-.14)],[.038,.055,.040,.014],7,'chest' if k<2 else 'spine',12,4)
  s.plate('Swept gill plate '+side,[(sign*.24,-.12,1.24),(sign*.41,-.03,1.32),(sign*.52,.20,1.29),(sign*.42,.12,1.12),(sign*.28,-.11,1.10)],7,'gill_'+side,.025)
 # Tall split brow framing the throat: no muzzle, beak, cartoon eyes or toy paws.
 s.tube('Left cranium arch',[(-.20,-.40,1.26),(-.25,-.46,1.44),(-.18,-.49,1.65),(-.055,-.49,1.75)],[(.10,.09),(.10,.095),(.095,.085),(.075,.065)],7,'head',18,5)
 s.tube('Right cranium arch',[(.20,-.40,1.26),(.25,-.46,1.44),(.18,-.49,1.65),(.055,-.49,1.75)],[(.10,.09),(.10,.095),(.095,.085),(.075,.065)],7,'head',18,5)
 # A tapered open oral chamber points toward -Y, inset inside an armored ring.
 points=[];radii=[]
 for y,rx,rz,z in [(-.38,.15,.17,1.40),(-.49,.17,.19,1.40),(-.59,.16,.17,1.39)]:points.append((0,y,z));radii.append((rx,rz))
 s.tube('Recessed living throat',points,radii,0,'head',28,3,caps=False)
 s.plate('Cranial brow keystone',[(-.12,-.53,1.68),(0,-.57,1.77),(.12,-.53,1.68),(.08,-.57,1.58),(0,-.58,1.61),(-.08,-.57,1.58)],7,'head',.018)
 s.tube('Split weight bearing lower jaw',[(-.20,-.48,1.27),(-.13,-.59,1.15),(0,-.62,1.13),(.13,-.59,1.15),(.20,-.48,1.27)],[(.055,.05),(.06,.055),(.07,.06),(.06,.055),(.055,.05)],2,'jaw',14,4)
 for sign in [-1,1]:
  for j in range(3):
   x=sign*(.05+j*.05);z=1.26+(.02 if j==2 else 0);s.tube('Inward oral tooth',[(x,-.584,z),(x*.76,-.60,z+.10)],[.019,.003],2,'jaw',8,2)
  s.tube('Amber sensory slit',[(sign*.16,-.575,1.59),(sign*.21,-.556,1.52)],[.009,.005],4,'head',8,3)
 for sign in [-1,1]:s.tube('Descending inner fang',[(sign*.09,-.56,1.59),(sign*.07,-.59,1.48)],[.019,.003],2,'head',8,2)
 s.tube('Amber exposed throat core',[(0,-.43,1.35),(0,-.44,1.43)],[.028,.019],4,'head',12,3)
 s.tube('Short armored tail keel',[(0,.39,.73),(0,.59,.69),(0,.69,.62)],[(.12,.10),(.09,.075),(.025,.025)],7,'tail',16,5)
 for k in range(4):
  y=.36-k*.16;z=.94+k*.075
  s.plate('Dorsal overlapping ossicle',[(-.13,y+.12,z),(-.15,y-.04,z+.04),(0,y-.09,z+.15),(.15,y-.04,z+.04),(.13,y+.12,z)],1,'spine' if k<2 else 'chest',.018)

def smooth(x):x=max(0,min(1,x));return x*x*(3-2*x)

def clips(role,rig):
 durations={'idle':2.4,'windup':1.0,'attack':.4,'recover':1.2,'hit':.3,'death':1.4 if role=='bell' else 1.6}
 P=rig.pose.bones
 for b in P:b.rotation_mode='XYZ'
 for name,duration in durations.items():
  a=bpy.data.actions.new(name);rig.animation_data_create();rig.animation_data.action=a;n=round(duration*30)
  for k in range(n+1):
   f=k/n;wave=math.sin(f*math.tau)
   for b in P:b.rotation_euler=(0,0,0);b.location=(0,0,0)
   def rot(b,x=0,y=0,z=0):
    if b in P:P[b].rotation_euler=(x,y,z)
   if name=='idle':
    rot('chest',.012*wave);rot('head',.008*wave,0,.012*math.sin(f*math.tau+.5))
    for side,sg in [('L',-1),('R',1)]:rot('drape_'+side,.014*math.sin(f*math.tau+sg*.5),0,sg*.009*wave)
    if role=='abyss':rot('jaw',.025+.015*wave);rot('tail',0,0,.025*wave)
   if name in ['windup','attack','recover']:
    # Windup ends held under load. Attack makes contact at .2s (frame6),
    # then decelerates into the recover pose. Native hazards retain ownership.
    load=smooth(f) if name=='windup' else 1-smooth(f/.5) if name=='attack' else 0
    strike=0 if name=='windup' else smooth(f/.5) if name=='attack' else 1-smooth(f)
    if role=='bell':
     rot('chest',-.12*load+.16*strike,0,-.11*load+.07*strike);rot('head',.10*load-.08*strike)
     rot('upper_R',-1.0*load+.25*strike,0,-.20*load);rot('lower_R',-.40*load+.10*strike);rot('hand_R',-.05*load)
     rot('upper_L',-.36*load+.24*strike,0,.18*load);rot('lower_L',-.25*load)
     for side,sg in [('L',-1),('R',1)]:rot('drape_'+side,.10*load-.12*strike,0,sg*.035*load);rot('hem_'+side,-.10*load+.17*strike)
    elif role=='root':
     rot('spine',-.09*load+.10*strike,0,.08*load);rot('chest',-.10*load+.13*strike);rot('head',.08*load-.10*strike)
     for side,sg in [('L',-1),('R',1)]:
      rot('upper_'+side,-.74*load+.32*strike,0,-sg*.20*load);rot('lower_'+side,-.36*load);rot('hand_'+side,.16*load-.25*strike);rot('crown_'+side,.06*load,0,sg*.09*load);rot('crown_tip_'+side,-.07*load+.13*strike);rot('drape_'+side,.07*load-.14*strike)
     for j in range(5):rot('groundroot_'+str(j),.018*load*math.cos(j),.018*load*math.sin(j))
    else:
     rot('spine',-.10*load+.12*strike);rot('chest',-.14*load+.18*strike);rot('neck',.12*load-.1*strike);rot('head',-.06*load+.08*strike);rot('jaw',.55*load+.35*strike)
     for side,sg in [('L',-1),('R',1)]:rot('gill_'+side,0,-sg*.25*load,sg*.08*load);rot('drape_'+side,.07*load-.14*strike);rot('fore_upper_'+side,-.07*load+.07*strike);rot('fore_lower_'+side,.10*load-.1*strike)
   if name=='hit':
    h=math.sin(f*math.pi);rot('chest',-.10*h,0,.04*h);rot('neck',.08*h);rot('head',-.04*h,0,-.07*h)
   if name=='death':
    d=smooth(f);P['root'].location.z=-(.22 if role=='abyss' else .27)*d
    rot('pelvis',.08*d,0,-.10*d);rot('spine',.20*d);rot('chest',.27*d);rot('head',.20*d)
    if role=='abyss':
     rot('jaw',.65*d)
     for side,sg in [('L',-1),('R',1)]:
      rot('fore_upper_'+side,-.27*d,0,-sg*.12*d);rot('fore_lower_'+side,.48*d);rot('hind_upper_'+side,.17*d);rot('hind_lower_'+side,.35*d);rot('gill_'+side,0,-sg*.30*d)
    else:
     for side,sg in [('L',-1),('R',1)]:rot('thigh_'+side,-.28*d);rot('shin_'+side,.53*d);rot('upper_'+side,.35*d,0,sg*.12*d);rot('lower_'+side,.13*d);rot('drape_'+side,-.18*d)
   for b in P:
    b.keyframe_insert(data_path='rotation_euler',frame=k,group=b.name)
    if b.name=='root':b.keyframe_insert(data_path='location',frame=k,group=b.name)
  a.use_fake_user=True
 rig.animation_data.action=None
 for b in P:b.rotation_euler=(0,0,0);b.location=(0,0,0)
 return durations

def main(role):
 reset();mats,atlas=materials(role);s=Sculpt(mats);rig=armature(role,abyss_specs() if role=='abyss' else humanoid_specs(role))
 {'bell':bell_geometry,'root':root_geometry,'abyss':abyss_geometry}[role](s)
 body=s.finish(rig,NAMES[role]+'_AuthoredSkin');durations=clips(role,rig)
 meta={'version':19,'role':role,'name':NAMES[role],'units':'model','front':'positiveZ','clips':durations,'attack_contact_at':.2,'attack_total':.4,'source_fps':30,'native_contact':{'bell':'windupTotal - .04 (+ .035 for line)','root':[1.25,1.24,1.2],'abyss':[1.25,1.24,1.2]}[role],'atlas_encoding':'actual sRGB PNG bytes; ORM and normal Non-Color','no_gameplay_override':True}
 rig['bossProductionV19']=json.dumps(meta,ensure_ascii=False)
 bpy.context.scene.frame_set(0);bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);body.select_set(True);bpy.context.view_layer.objects.active=rig
 target=OUT/(FILES[role]+'.glb')
 bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,export_animation_mode='ACTIONS',export_nla_strips=False,export_force_sampling=True,export_skins=True,export_def_bones=False,export_materials='EXPORT',export_cameras=False,export_lights=False,export_yup=True,export_extras=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/(FILES[role]+'.blend')),compress=True)
 proof={'asset':FILES[role]+'.glb','name':NAMES[role],'role':role,'source':'assets/source/bosses/'+FILES[role]+'.blend','generator':'scripts/author_boss_v19.py','license':'CC0-1.0','original_art':True,'external_assets':[],'author':'Original procedural sculpture and authored keyframes for Les Royaumes de l’Éclipse','geometry':'Continuous lofted skins, tailored folded panels, anatomical limb chains, authored mask and integrated material detail; no imported kitbash','joints':len(rig.data.bones),'vertices':len(body.data.vertices),'polygons':len(body.data.polygons),'clips':durations,'metadata':meta,'atlas':atlas,'glb_bytes':target.stat().st_size,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'limits':['No cloth simulation or high resolution scanned surface','CPU skin/clip verification does not certify art quality','Runtime game-camera and human play review required; no AAA parity claim']}
 (OUT/(FILES[role]+'-PROVENANCE.json')).write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
 print('BOSS_PRODUCTION_V19 '+json.dumps(proof,ensure_ascii=False))

if __name__=='__main__':
 args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
 for role in ([r for r in args if r in FILES] or list(FILES)):main(role)
