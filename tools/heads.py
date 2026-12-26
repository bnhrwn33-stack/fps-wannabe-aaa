import bpy,sys,os,time,math,json,numpy as np
from mathutils import Vector
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from posing import pose
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
OUT=sys.argv[-1]; A=os.path.join(os.path.dirname(OUT),"dl_assets","x"); T=os.path.join(os.path.dirname(OUT),"mpfb_src","data","targets")
JB=json.load(open(OUT+"/joints.json")); t0=time.time()
def lr(n): return ["l-"+n,"r-"+n]
AG={
 "rush":  dict(g=1,age=.52,race=(0,1,0),brow="eyebrow001",hair="short02",t={"head/head-rectangular":.35,"chin/chin-width-incr":.35,"chin/chin-jaw-drop-incr":.2,"nose/nose-hump-incr":.35,"cheek/l-cheek-bones-incr":.4,"cheek/r-cheek-bones-incr":.4}),
 "ember": dict(g=1,age=.56,race=(0,0,1),brow="eyebrow003",hair=None,t={"head/head-square":.4,"chin/chin-width-incr":.4,"nose/nose-base-down":.2}),
 "seeker":dict(g=1,age=.60,race=(0,1,0),brow="eyebrow004",hair="short01",t={"head/head-oval":.5,"nose/nose-greek-incr":.4,"cheek/l-cheek-volume-decr":.6,"cheek/r-cheek-volume-decr":.6,"chin/chin-prominent-incr":.4}),
 "veil":  dict(g=0,age=.50,race=(1,0,0),brow="eyebrow005",hair=None,t={"head/head-diamond":.4}),
 "warden":dict(g=1,age=.68,race=(.1,.2,.7),brow="eyebrow002",hair=None,t={"head/head-square":.6,"chin/chin-width-incr":.6,"chin/chin-prominent-incr":.3,"head/head-fat-incr":.15}),
 "surge": dict(g=1,age=.55,race=(1,0,0),brow="eyebrow006",hair="short04",t={"head/head-rectangular":.4,"cheek/l-cheek-bones-incr":.6,"cheek/r-cheek-bones-incr":.6,"chin/chin-width-incr":.3}),
 "frost": dict(g=0,age=.50,race=(0,1,0),brow="eyebrow007",hair=None,t={"head/head-oval":.4}),
 "volt":  dict(g=1,age=.46,race=(0,.1,.9),brow="eyebrow001",hair="short03",t={"head/head-triangular":.3,"cheek/l-cheek-bones-incr":.5,"cheek/r-cheek-bones-incr":.5}),
}
for aid,c in AG.items():
    bpy.ops.wm.read_homefile(use_empty=True)
    try: bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
    except Exception: pass
    d=TargetService.get_default_macro_info_dict()
    d.update(gender=float(c["g"]),age=c["age"],muscle=.8 if c["g"] else .6,weight=.52,height=.56,proportions=.7); d['race']=dict(zip(("asian","caucasian","african"),c["race"]))
    b=HumanService.create_human(scale=.1,macro_detail_dict=d)
    for t,w in c["t"].items():
        f=os.path.join(T,t+".target.gz")
        if os.path.exists(f): TargetService.load_target(b,f,weight=w)
        else: print("## missing target",t)
    rig=HumanService.add_builtin_rig(b,"game_engine")
    parts={"eye":HumanService.add_mhclo_asset(A+"/eyes/low-poly/low-poly.mhclo",b,asset_type="Eyes",subdiv_levels=0),
           "brow":HumanService.add_mhclo_asset(f"{A}/eyebrows/{c['brow']}/{c['brow']}.mhclo",b,asset_type="Eyebrows",subdiv_levels=0),
           "lash":HumanService.add_mhclo_asset(A+"/eyelashes/eyelashes02/eyelashes02.mhclo",b,asset_type="Eyelashes",subdiv_levels=0)}
    if c["hair"]: parts["hair"]=HumanService.add_mhclo_asset(f"{A}/hair/{c['hair']}/{c['hair']}.mhclo",b,asset_type="Hair",subdiv_levels=0)
    J,G=pose(rig); off=np.array(JB["neck_01"])-np.array(J["neck_01"])
    dg=bpy.context.evaluated_depsgraph_get(); out={}
    def dump(o,name,crop):
        e=o.evaluated_get(dg); me=e.to_mesh(preserve_all_data_layers=True,depsgraph=dg); M=np.array(o.matrix_world)
        n=len(me.vertices); co=np.empty(n*3); me.vertices.foreach_get("co",co); co=co.reshape(-1,3)@M[:3,:3].T+M[:3,3]+off
        no=np.empty(n*3); me.vertices.foreach_get("normal",no); no=no.reshape(-1,3)@M[:3,:3].T; no/=np.linalg.norm(no,axis=1,keepdims=True)+1e-9
        ok=np.ones(n,bool)
        if crop:
            vg={g.index:g.name for g in o.vertex_groups}; Z=JB["neck_01"][2]
            for v in me.vertices:
                best,w="",0
                for g in v.groups:
                    k=vg.get(g.group,"")
                    if k in rig.data.bones and g.weight>w: best,w=k,g.weight
                ok[v.index]= best in("head","neck_01") or (co[v.index][2]>Z-.035 and abs(co[v.index][0]-JB["neck_01"][0])<.11)
        me.calc_loop_triangles(); uvl=me.uv_layers[0].data; tri=[];key={};P=[];N=[];U=[]
        for t in me.loop_triangles:
            if not all(ok[i] for i in t.vertices): continue
            tt=[]
            for vi,li in zip(t.vertices,t.loops):
                u=uvl[li].uv; k=(vi,round(u[0],5),round(u[1],5))
                if k not in key: key[k]=len(P); P.append(co[vi]);N.append(no[vi]);U.append((u[0],u[1]))
                tt.append(key[k])
            tri.append(tt)
        out[name+"_p"]=np.array(P,np.float32);out[name+"_n"]=np.array(N,np.float32);out[name+"_u"]=np.array(U,np.float32);out[name+"_t"]=np.array(tri,np.int32); e.to_mesh_clear()
        return len(P),len(tri)
    s=[("skin",dump(b,"skin",True))]+[(k,dump(o,k,False)) for k,o in parts.items()]
    out["headj"]=np.array(J["head"])+off
    np.savez_compressed(f"{OUT}/head_{aid}.npz",**out)
    print("##",round(time.time()-t0,1),aid,s,"uv",out["skin_u"].min(0),out["skin_u"].max(0),"z",out["skin_p"][:,2].min().round(3),out["skin_p"][:,2].max().round(3),"w",np.ptp(out["skin_p"][out["skin_p"][:,2]>JB["head"][2]+.03][:,0]).round(3),flush=True)
