# Stage 1: realistic body in a firing stance + cloth-simulated uniform, gloves, boots
import bpy,sys,time,math,json,bmesh
from mathutils import Vector,Matrix,Quaternion
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
OUT=sys.argv[-1]; t0=time.time()
def log(*a): print("##",round(time.time()-t0,1),*a,flush=True)
bpy.ops.wm.read_homefile(use_empty=True)
try: bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
except Exception: pass
sc=bpy.context.scene; vl=bpy.context.view_layer
d=TargetService.get_default_macro_info_dict()
d.update(gender=1.0,age=.55,muscle=.8,weight=.52,height=.56,proportions=.7); d['race']=dict(asian=0,caucasian=1.0,african=0)
b=HumanService.create_human(scale=.1,macro_detail_dict=d); rig=HumanService.add_builtin_rig(b,"game_engine")
import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from posing import pose
J,G=pose(rig,log); P=rig.pose.bones
# bake the posed body
dg=bpy.context.evaluated_depsgraph_get(); em=bpy.data.meshes.new_from_object(b.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg)
body=bpy.data.objects.new("Body",em); sc.collection.objects.link(body); body.matrix_world=b.matrix_world
bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); vl.objects.active=body; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
low=min(v.co.z for v in body.data.vertices); 
for v in body.data.vertices: v.co.z-=low
for k in J: J[k][2]-=low
J["gun"]=[G.x,G.y,G.z-low]; log("low",round(low,3),{k:[round(x,3) for x in v] for k,v in J.items()})
b.hide_render=rig.hide_render=True; b.hide_viewport=rig.hide_viewport=True
VG={g.index:g.name for g in body.vertex_groups}
def dom(v):
    best,w=None,0
    for g in v.groups:
        n=VG[g.group]
        if (n in P) and g.weight>w: best,w=n,g.weight
    return best
D=[dom(v) for v in body.data.vertices]
def region(name,test):
    me=body.data.copy(); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o)
    for g in body.vertex_groups: o.vertex_groups.new(name=g.name)
    bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    keep={v.index for v in bm.verts if test(D[v.index],v.co)}
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if not all(v.index in keep for v in f.verts)],context='FACES')
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); bm.to_mesh(me); bm.free(); return o
def active(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); vl.objects.active=o
def apply_all(o):
    active(o)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
def mod(o,t,**k):
    m=o.modifiers.new(t,t)
    for a,v in k.items(): setattr(m,a,v)
    return m
tors=("pelvis","spine_01","spine_02","spine_03","clavicle_l","clavicle_r"); zw=J["pelvis"][2]
def fore_t(v,s): E=Vector(J["lowerarm_"+s]);W=Vector(J["hand_"+s]); return (v-E).dot(W-E)/(W-E).length_squared
jacket=region("camo_jacket",lambda n,c:(n in tors and c.z>zw-.06) or (n in("neck_01",) and c.z<J["neck_01"][2]+.035) or (n or"").startswith("upperarm") or ((n or"").startswith("lowerarm") and fore_t(c,n[-1])<.93))
pants=region("camo_pants",lambda n,c:(n in("pelvis","spine_01") and c.z<zw+.10) or (n or"").startswith("thigh") or ((n or"").startswith("calf") and c.z>.16))
gl=region("glove",lambda n,c:any((n or"").startswith(k) for k in("hand","index","middle","ring","pinky","thumb")) or ((n or"").startswith("lowerarm") and fore_t(c,n[-1])>.80))
ft=region("boot",lambda n,c:any((n or"").startswith(k) for k in("foot","ball")) or ((n or"").startswith("calf") and c.z<.235))
# ---- cloth garments
for v in body.data.vertices: pass
body.modifiers.new("col",'COLLISION'); body.collision.thickness_outer=.004; body.collision.cloth_friction=8
def garment(o,off,pin,grow,frames,smooth,lv=1):
    mod(o,'SMOOTH',iterations=smooth,factor=.5); apply_all(o)
    mod(o,'SUBSURF',levels=lv); apply_all(o)
    me=o.data; me.update(); ns=[v.normal.copy() for v in me.vertices]
    for v,n in zip(me.vertices,ns): v.co+=n*off(v.co)
    pg=o.vertex_groups.new(name="PIN")
    for v in me.vertices:
        w=pin(v.co)
        if w>0: pg.add([v.index],w,'REPLACE')
    m=o.modifiers.new("cloth",'CLOTH'); s=m.settings; s.quality=4; s.mass=.25; s.tension_stiffness=18; s.compression_stiffness=9; s.shear_stiffness=6; s.bending_stiffness=.35
    s.tension_damping=6; s.vertex_group_mass="PIN"; s.shrink_min=-grow; s.air_damping=2; m.collision_settings.distance_min=.004; m.collision_settings.collision_quality=2; m.collision_settings.use_self_collision=False; m.collision_settings.self_distance_min=.003
    m.point_cache.frame_start=1; m.point_cache.frame_end=frames
    for f in range(1,frames+1): sc.frame_set(f)
    apply_all(o); mod(o,'CORRECTIVE_SMOOTH' if False else 'SMOOTH',iterations=2,factor=.35); mod(o,'SOLIDIFY',thickness=.004,offset=1,use_rim_only=True) if False else None; apply_all(o); sc.frame_set(1); log(o.name,len(o.data.vertices))
def jp(c):
    w=0
    for s in"lr":
        t=fore_t(c,s); E=Vector(J["lowerarm_"+s]);W=Vector(J["hand_"+s])
        if t>.84 and (c-(E+(W-E)*t)).length<.08: w=1
    if c.z<zw+.0: w=1
    if c.z>J["neck_01"][2]-.005 and abs(c.x)<.10: w=1
    if 1.12<c.z<1.36 and (Vector((c.x,c.y))).length<.24 and abs(c.x)<.17: w=max(w,.25)
    return w
garment(jacket,lambda c:.011,jp,.07,26,6)
garment(pants,lambda c:.013+.008*max(0,min(1,(.75-c.z)/.3)),lambda c:1 if c.z>zw+.03 or c.z<.185 else 0,.15,30,6,2)
# ---- gloves
mod(gl,'SUBSURF',levels=1); apply_all(gl); gl.data.update()
ns=[v.normal.copy() for v in gl.data.vertices]
for v,n in zip(gl.data.vertices,ns):
    t=max(fore_t(v.co,s) for s in"lr" if (v.co-Vector(J["hand_"+s])).length<.12) if any((v.co-Vector(J["hand_"+s])).length<.12 for s in"lr") else 1
    v.co+=n*(.0022+(.009 if t<.9 else 0))
# ---- boots: fuse toes, thicken, flat sole
mod(ft,'SOLIDIFY',thickness=.012,offset=1); apply_all(ft)
mod(ft,'REMESH',mode='VOXEL',voxel_size=.0062); mod(ft,'SMOOTH',iterations=14,factor=.6); apply_all(ft); ft.data.update()
ns=[v.normal.copy() for v in ft.data.vertices]
for v,n in zip(ft.data.vertices,ns): v.co+=n*.006
log("boot verts",len(ft.data.vertices))
json.dump(J,open(OUT+"/joints.json","w"))
bpy.ops.wm.save_as_mainfile(filepath=OUT+"/stage1.blend"); log("saved")
