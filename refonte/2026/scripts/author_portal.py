"""Original sculpted name-door. Blender source and GLB; metre-scale, no add-ons.
Run with blender -b --python refonte/2026/scripts/author_portal.py.
Materials are replaced with the world's shared stone/bronze at runtime.
"""
from pathlib import Path
import bpy,math,json,hashlib
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];VERSION=(ROOT/'VERSION').read_text().strip()
if (ROOT/'PUBLICATION.json').exists() and json.loads((ROOT/'PUBLICATION.json').read_text()).get('version')==VERSION:raise RuntimeError('Published version is frozen')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
mats={}
for name,color,metal,rough in [('basalt',(.055,.058,.068,1),.16,.65),('aged-bronze',(.38,.25,.115,1),.78,.42),('pale-stone',(.56,.51,.42,1),.04,.86),('name-light',(.7,.39,.10,1),.2,.35)]:
 m=bpy.data.materials.new(name);m.diffuse_color=color;m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=color;p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if name=='name-light':p.inputs['Emission Color'].default_value=(1,.5,.15,1);p.inputs['Emission Strength'].default_value=1.5
 mats[name]=m
static=[]
def finish(obj,name,mat='basalt',dynamic=False):
 obj.name=name;obj.data.materials.append(mats[mat]);
 if not dynamic:static.append(obj)
 return obj
def cube(name,location,size,mat='basalt',bevel=.035,dynamic=False):
 x,y,z=location;bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y));o=bpy.context.object;o.dimensions=(size[0],size[2],size[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:
  m=o.modifiers.new('Stone edge wear','BEVEL');m.width=bevel;m.segments=2;bpy.ops.object.modifier_apply(modifier=m.name);o.modifiers.new('Weighted surface normals','WEIGHTED_NORMAL')
 return finish(o,name,mat,dynamic)
def tube(name,points,radius=.025,mat='aged-bronze'):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=1;c.bevel_depth=radius;c.bevel_resolution=2;s=c.splines.new('POLY');s.points.add(len(points)-1)
 for p,(x,y,z) in zip(s.points,points):p.co=(x,-z,y,1)
 o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False);return finish(o,name,mat)
def arc(name,r,cy,start,end,depth=0,thick=.065,mat='aged-bronze',cx=0):
 return tube(name,[(cx+math.sin(a)*r,cy+math.cos(a)*r,depth) for a in [start+(end-start)*i/72 for i in range(73)]],thick,mat)
def tapered(name,cx,bottom,top,width,depth,z=0):
 verts=[]
 for y,w,d in [(bottom,width,depth),(top,width*.62,depth*.7)]:
  for x,zz in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]:verts.append((cx+x,-(z+zz),y))
 f=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)];mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],f);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);return finish(o,name)
# The physical footprint is a central 1.7 x .7 slab and two .66 x .88 jambs.
for side in [-1,1]:
 x=side*1.22
 cube('foundation-shoe',(x,.13,0),(.84,.26,1.05),'pale-stone',.05)
 tapered('tapered-jamb',x,.26,4.35,.66,.88)
 cube('jamb-foot',(x,.43,.01),(.72,.18,.94),'aged-bronze',.025)
 for i in range(7):
  # Inset channels, not a row of floating cubes.
  tube('engraved-stroke',[(x+side*.11,.8+i*.43,.46),(x+side*.11,1.02+i*.43,.46),(x-side*.11,1.1+i*.43,.46)],.011,'aged-bronze')
 cube('jamb-cap',(x,3.98,0),(.79,.18,1.02),'pale-stone',.03)
 # Crown blades descend like folded cloth above a human-scale threshold.
 for j in range(3):
  tube('folded-crown',[(x+side*.11*j,3.7,.12),(x+side*(.35+.10*j),4.8+.16*j,.05),(side*(.8+.11*j),5.9+.20*j,-.14),(side*(.15+.04*j),6.7+.17*j,-.08)],.045,'aged-bronze')
cube('lintel',(0,3.5,0),(2.65,.42,.88),'basalt',.06)
cube('lintel-inlay',(0,3.32,.46),(2.23,.035,.02),'aged-bronze',0)
for r,thick,dep,mat in [(1.48,.10,-.04,'basalt'),(1.63,.036,.02,'aged-bronze'),(1.86,.13,-.10,'basalt'),(2.07,.04,-.03,'aged-bronze')]:
 arc('broken-eclipse-crown',r,4.15,-2.16,2.16,dep,thick,mat)
for i in range(25):
 a=-2.13+i*4.26/24;r=1.76
 tube('crown-engraving',[(math.sin(a)*r,4.15+math.cos(a)*r,.06),(math.sin(a)*(r+.20),4.15+math.cos(a)*(r+.20),.06)],.012)
# The moveable leaves contain carved seams and a distinct central name filament.
leaves=[]
for side in [-1,1]:
 leaf=cube('leaf-left' if side<0 else 'leaf-right',(side*.423,1.5,0),(.846,3,.68),'basalt',.025,True);parts=[leaf]
 for j in range(6):
  x=side*(.07+j*.12);p=tube('leaf-channel',[(x,.18,.355),(x,.9+j*.16,.355),(side*.37,2.72-j*.06,.355)],.010,'aged-bronze');static.remove(p);parts.append(p)
 bpy.ops.object.select_all(action='DESELECT')
 for i,h in enumerate([.31,.53,.42,.64]):
  x=-.30+i*.20
  if x*side<=0:continue
  p=tube('lise-sigil',[(x,2.12,.38),(x,2.12+h,.38),(x+.10,2.12+h*.6,.38)],.013,'name-light');static.remove(p);parts.append(p)
 for p in parts:p.select_set(True)
 bpy.context.view_layer.objects.active=leaf;bpy.ops.object.join()
 leaves.append(leaf)
# Oblique layered bronze strips and thin drapes support the original silhouette.
for side in [-1,1]:
 for j in range(5):
  start=side*(1.9+j*.13)
  tube('hanging-name',[(start,5.1-j*.12,-.15),(side*(1.8+j*.14),3.7-j*.25,.02),(side*(1.65+j*.17),2.6-j*.31,-.03)],.022,'aged-bronze')
# Merge static pieces, retaining material slots. This is one shared static asset,
# with exactly two separately moveable door panels; no per-glyph draw calls.
bpy.ops.object.select_all(action='DESELECT')
for o in static:o.select_set(True)
bpy.context.view_layer.objects.active=static[0];bpy.ops.object.join();static[0].name='sculpted-door-frame'
bpy.ops.object.select_all(action='SELECT')
for o in bpy.context.selected_objects:
 if o.type=='MESH':
  for p in o.data.polygons:p.use_smooth=True
source=ROOT/'source/environment';out=ROOT/'assets/environment';source.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(source/'porte-des-noms.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'porte-des-noms.glb'),export_format='GLB',use_selection=False,export_animations=False,export_extras=True,export_yup=True)
data={'version':VERSION,'title':'La Porte qui oublie','author':'Les Royaumes de l’Éclipse project','license':'CC0-1.0','source':'source/environment/porte-des-noms.blend + scripts/author_portal.py','provenance':'Original metre-scale mesh, carving paths and materials; no external model or image.','physicalFootprint':{'door':[1.7,3,.7],'jambCenters':[-1.22,1.22],'jambSize':[.66,4.35,.88]},'sha256':hashlib.sha256((out/'porte-des-noms.glb').read_bytes()).hexdigest()}
(out/'porte-des-noms.PROVENANCE.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
print('AUTHORED',out/'porte-des-noms.glb')
