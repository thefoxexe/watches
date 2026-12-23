# Logo 10-10 en or sur cadran soleillé. python logo.py <sortie> <noir|vert|bordeaux|bleu|argent> <largeur> <échantillons> <x|large|haut|seul|icone|barre|pied|nu|aiguilles>
import bpy,sys,math,re
from mathutils import Vector
out,look,W,SP,mode=sys.argv[-5],sys.argv[-4],int(sys.argv[-3]),int(sys.argv[-2]),sys.argv[-1]
L={'noir':dict(d=(.004,.0045,.005),m=(1.0,.68,.33),r=.12,g='sun'),'vert':dict(d=(.004,.05,.032),m=(1.0,.68,.33),r=.10,g='sun'),'bordeaux':dict(d=(.11,.006,.014),m=(1.0,.68,.33),r=.10,g='sun'),'bleu':dict(d=(.006,.022,.075),m=(.93,.94,.96),r=.09,g='sun'),'argent':dict(d=(.62,.62,.61),m=(.55,.30,.17),r=.12,g='gui')}[look]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
import os; src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/marque/10-10-noir-chiffres.svg')).read(); W_=re.search(r'd="([^"]+)"',src)[1]
t='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 262 200"><g transform="translate(0 140)">'+f'<path d="{W_}"/>'+'</g></svg>'
open(out+'.svg','w').write(t)
bpy.ops.preferences.addon_enable(module='io_curve_svg') if 'io_curve_svg' not in bpy.context.preferences.addons else None
bpy.ops.import_curve.svg(filepath=out+'.svg')
obs=[o for o in sc.objects if o.type=='CURVE']
def mat(n,c,met,ro,**k):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Metallic'].default_value=met; b.inputs['Roughness'].default_value=ro
    for a,v in k.items(): b.inputs[a].default_value=v
    return m,b
gold,_=mat('metal',L['m'],1,L['r'])
U=90/72*.0254/90*.8 if 0 else None
mn=[min((o.matrix_world@Vector(c))[i] for o in obs for c in o.bound_box) for i in(0,1)]; mx=[max((o.matrix_world@Vector(c))[i] for o in obs for c in o.bound_box) for i in(0,1)]
u=(mx[0]-mn[0])/256; k=6/(mx[0]-mn[0]); cx=(mn[0]+mx[0])/2; cy=(mn[1]+mx[1])/2+38*u; print(len(obs))
E=bpy.data.objects.new('e',None); sc.collection.objects.link(E); E.scale=(k,)*3; E.location=(-cx*k,-cy*k,0)
bpy.context.view_layer.update()
for o in obs:
    o.parent=E; c=o.data; c.dimensions='2D'; c.fill_mode='BOTH'; c.resolution_u=40; s=1/k/ max(o.scale[0],1e-9)
    c.extrude=.035*s; c.bevel_depth=.034*s; c.offset=-.030*s; c.bevel_resolution=0; c.materials.clear(); c.materials.append(gold); o.location.z+=.16/k
# aiguilles et losange tailles en facettes
import bmesh
q=6/256; Y0=(-140+100-0)*0
def facet(pts,ridge,loc,rot,h=.13,z=.12):
    me=bpy.data.meshes.new('f'); bm=bmesh.new(); base=[bm.verts.new((x*q,y*q,0)) for x,y in pts]; low=[bm.verts.new((x*q,y*q,-.07)) for x,y in pts]; r_=[bm.verts.new((x*q,y*q,zz)) for x,y,zz in ridge]
    n=len(pts)
    for a in range(n): bm.faces.new((low[a],low[(a+1)%n],base[(a+1)%n],base[a]))
    bmesh.ops.convex_hull(bm,input=base+r_) ; bm.normal_update(); bm.to_mesh(me); o=bpy.data.objects.new('f',me); sc.collection.objects.link(o); me.materials.append(gold); o.location=(*loc,z); o.rotation_euler=(0,0,math.radians(-rot)); return o
mid=[(o.matrix_world.translation) for o in obs][:1]
wy=(-38+0)*q  # centre des chiffres
py=wy+80*q    # axe des aiguilles
def aig(L_,a,z): facet([(0,L_),(-6.5,24),(-2.8,-15),(2.8,-15),(6.5,24)],[(0,L_-3,.012),(0,24,.055),(0,-13,.03)],(0,py),a,z=z)
aig(78,-55,.16); aig(108,60,.26)
facet([(0,18),(-5.5,0),(0,-18),(5.5,0)],[(0,0,.045)],(4*q,wy),90,z=.16)
for rr,h,z in((8.5,.16,.38),(4,.1,.48)):
    bpy.ops.mesh.primitive_cylinder_add(radius=rr*q,depth=h,location=(0,py,z),vertices=96); o=bpy.context.object; o.data.materials.append(gold); mo=o.modifiers.new('b','BEVEL'); mo.width=.03; mo.segments=3
# cadran
bpy.ops.mesh.primitive_plane_add(size=240); d=bpy.context.object; m,b=mat('cadran',L['d'],.75 if look!='argent' else .6,.30); nt=m.node_tree; d.data.materials.append(m)
tc=nt.nodes.new('ShaderNodeTexCoord'); 
def math_(op,a,v=None):
    n=nt.nodes.new('ShaderNodeMath'); n.operation=op; nt.links.new(a,n.inputs[0]); 
    if v is not None:
        if isinstance(v,(int,float)): n.inputs[1].default_value=v
        else: nt.links.new(v,n.inputs[1])
    return n.outputs[0]
sx=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'],sx.inputs[0])
b.inputs['Coat Weight'].default_value=.12; b.inputs['Coat Roughness'].default_value=.35
if L['g']=='sun':
    ang=math_('ARCTAN2',sx.outputs[1],sx.outputs[0]); cmb=nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(ang,cmb.inputs[0])
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=170; n.inputs['Detail'].default_value=3; nt.links.new(cmb.outputs[0],n.inputs['Vector'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.16; bp.inputs['Distance'].default_value=.02; nt.links.new(n.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    b.inputs['Anisotropic'].default_value=.85; tg=nt.nodes.new('ShaderNodeTangent'); tg.direction_type='RADIAL'; tg.axis='Z'; nt.links.new(tg.outputs[0],b.inputs['Tangent'])
else: # guilloche clous de Paris
    a=math_('MULTIPLY',math_('ADD',sx.outputs[0],sx.outputs[1]),4.500); c=math_('MULTIPLY',math_('SUBTRACT',sx.outputs[0],sx.outputs[1]),4.500)
    h=math_('ADD',math_('PINGPONG',a,.5),math_('PINGPONG',c,.5)); bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=.055; nt.links.new(h,bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
def area(x,y,z,sx_,sy,e,col=(1,1,1)):
    l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size=sx_; l.size_y=sy; l.energy=e; l.color=col; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(Vector((0,0,0))-Vector((x,y,z))).to_track_quat('-Z','Y').to_euler()
area(-3,7.200,17,9,4.600,330,(1,.97,.92)); area(5,4,17,1.200,7,60,(1,.97,.92)); area(-4.500,13,11,5,5,420,(1,.96,.9)); area(5,13,11,3,4,90,(1,.96,.9)); area(-6,-3.500,17,4,4,170,(1,.95,.88)); area(5.500,-4,17,3,4,75,(1,.95,.88)); area(0,-6,17,2,2,60,(1,.95,.9)); area(8,1,6,1,7,240,(1,.95,.88)); area(-8,-4,4,1,5,120,(.86,.92,1)); area(0,-8,5,9,.8,170)
CM=bpy.data.collections.new('metal'); CD=bpy.data.collections.new('cadran'); CD.objects.link(d)
for o in sc.objects:
    if o.type in('CURVE','MESH') and o is not d: CM.objects.link(o)
for o in [o for o in sc.objects if o.type=='LIGHT']: o.light_linking.receiver_collection=CM
def dial(*a):
    before=set(sc.objects); area(*a)
    for o in set(sc.objects)-before: o.light_linking.receiver_collection=CD
dial(-26,46,60,16,16,(22000 if mode=="haut" else 32000)); dial(34,-40,46,12,12,15000); dial(48,20,44,9,9,9000)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.02,.022,1)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.lens=85; co.location=(0,-6.500,21); co.rotation_euler=(Vector((0,0,0))-co.location).to_track_quat('-Z','Y').to_euler(); cam.dof.use_dof=False
sc.render.engine='CYCLES'; sc.cycles.samples=SP; sc.cycles.use_denoising=True; sc.render.resolution_x=W; sc.render.resolution_y=int(W*.7143); sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.render.image_settings.file_format='JPEG'; sc.render.image_settings.quality=94; sc.render.filepath=out; 
R=sc.render
if mode=='large': R.resolution_x,R.resolution_y=W,int(W*.6); cam.lens=66
if mode=='haut': R.resolution_x,R.resolution_y=W,int(W*1.95); cam.sensor_fit='HORIZONTAL'; cam.lens=88
if mode=='seul': d.visible_camera=False; R.film_transparent=True; R.image_settings.file_format='PNG'; R.image_settings.color_mode='RGBA'; cam.lens=100; sc.view_settings.exposure=.7; w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.085,.06,1)
def cache(f):
    for o in sc.objects:
        if o.type in('CURVE','MESH') and o is not d and f(o): o.hide_render=True
def droit(h,larg,T):
    R.resolution_y=h; cam.type='ORTHO'; cam.ortho_scale=larg; co.location=Vector(T)+Vector((0,-6.5,21)); co.rotation_euler=(Vector(T)-co.location).to_track_quat('-Z','Y').to_euler()
def soleil(e):
    for o in [o for o in sc.objects if o.type=='LIGHT' and o.light_linking.receiver_collection==CD]: bpy.data.objects.remove(o)
    for x,y,k in((-.5,1,1),(.55,-1,.55),(.9,.5,.3),(-1,-.25,.35)):
        l=bpy.data.lights.new('s','SUN'); l.energy=e*k; l.angle=math.radians(38); l.color=(1,.95,.92); o=bpy.data.objects.new('s',l); sc.collection.objects.link(o); o.rotation_euler=Vector((-x,-y,-1.1)).to_track_quat('-Z','Y').to_euler(); o.light_linking.receiver_collection=CD
    n=set(sc.objects); area(0,6.5,17,18,4.6,620,(1,.96,.9))
    for o in set(sc.objects)-n: o.light_linking.receiver_collection=CM
if mode in('barre','pied'): soleil(1.700)
if mode=='barre': cache(lambda o:o.type=='MESH' and abs(o.location.y-py)<.01); droit(int(W*.04),W/int(W*.04)*4.3,(0,wy,0));
if mode=='pied': droit(int(W*.32),18.5,(0,wy+.75,0))
if mode=='aiguilles':
    cache(lambda o:o.type=='CURVE' or abs(o.location.y-py)>.01); d.visible_camera=False; R.film_transparent=True; R.image_settings.file_format='PNG'; R.image_settings.color_mode='RGBA'; soleil(1); droit(int(W*.7),4.4,(.3,py+.55,0))
if mode=='nu': cache(lambda o:True); R.resolution_y=W
if mode=='icone':
    for o in obs: o.hide_render=True
    for o in sc.objects:
        if o.name.startswith('f') and abs(o.location.y-wy)<.01: o.hide_render=True
    R.resolution_y=W; cam.lens=205; T=Vector((.35,py+.55,0)); co.location=T+Vector((0,-6.5,21)); co.rotation_euler=(T-co.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.render.render(write_still=True)
