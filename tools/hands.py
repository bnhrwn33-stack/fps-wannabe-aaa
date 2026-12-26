# First-person two-handed pistol grip: MPFB hands closed by contact onto the real grip shape.
import bpy,sys,time,math,json,bmesh,numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
OUT=sys.argv[-1]; t0=time.time()
def log(*a): print("##",round(time.time()-t0,1),*a,flush=True)
bpy.ops.wm.read_homefile(use_empty=True)
try: bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
except Exception: pass
sc=bpy.context.scene; vl=bpy.context.view_layer
d=TargetService.get_default_macro_info_dict()
d.update(gender=1.0,age=.5,muscle=.72,weight=.5,height=.56,proportions=.7); d['race']=dict(asian=0,caucasian=1.0,african=0)
b=HumanService.create_human(scale=.1,macro_detail_dict=d); rig=HumanService.add_builtin_rig(b,"game_engine")
P=rig.pose.bones; upd=lambda: vl.update()
arm=[m for m in b.modifiers if m.type=='ARMATURE']
g2b=lambda x,y,z: Vector((-x,z,y))          # weapon space (x right, y up, -z forward) -> blender
b2g=lambda p: np.stack([-p[:,0],p[:,2],p[:,1]],1)
vl.objects.active=rig; bpy.ops.object.mode_set(mode='POSE')
for m in arm: m.show_viewport=False
def rotw(name,axis,deg):
    p=P[name]; h=p.head.copy(); R=Matrix.Rotation(math.radians(deg),4,Vector(axis)); p.matrix=Matrix.Translation(h)@R@Matrix.Translation(-h)@p.matrix; upd()
def frame(s):
    w=P["hand_"+s].head; m=P["middle_01_"+s].head; F=(m-w).normalized(); A=P["index_01_"+s].head-P["pinky_01_"+s].head; A=(A-F*A.dot(F)).normalized()
    return Matrix((F,A,F.cross(A))).transposed()
def aim(bone,to):
    p=P[bone]; q=(p.tail-p.head).normalized().rotation_difference(to.normalized()); h=p.head.copy(); p.matrix=Matrix.Translation(h)@q.to_matrix().to_4x4()@Matrix.Translation(-h)@p.matrix; upd()
def orient(s,F,A):
    F=F.normalized(); A=(A-F*A.dot(F)).normalized(); R=Matrix((F,A,F.cross(A))).transposed()@frame(s).transposed()
    p=P["hand_"+s]; h=p.head.copy(); p.matrix=Matrix.Translation(h)@R.to_4x4()@Matrix.Translation(-h)@p.matrix; upd()
# pistol grip + guard + frame, extruded profiles (z,y)
def prism(pts,w):
    n=len(pts); v=[g2b(sx*w/2,y,z) for sx in(-1,1) for z,y in pts]; f=[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]; return v,f
SOLID=[prism([(-.03,.012),(.032,.014),(.036,-.004),(.03,-.022),(.054,-.112),(.048,-.118),(.002,-.118),(-.004,-.108),(-.014,-.05),(-.018,-.012)],.030),
       prism([(-.084,.012),(-.02,.012),(-.02,-.033),(-.07,-.033),(-.084,-.018)],.012), prism([(-.17,.06),(.03,.06),(.03,.004),(-.17,.004)],.028)]
def tree(meshes,shift):
    V=[];F=[]
    for v,f in meshes: k=len(V); V+=[Vector(p)-shift for p in v]; F+=[tuple(i+k for i in q) for q in f]
    return BVHTree.FromPolygons(V,F)
def close(s,T,maxa,rad,fingers):
    pal=PALM[s]; res={}
    for f in fingers:
        r=rad[f]; got=[]
        for k in range(3):
            n=f"{f}_0{k+1}_{s}"; ang=0; ax=frame(s).col[1].copy()
            while ang<maxa[k]:
                rotw(n,ax,4*pal); ang+=4; hit=False
                for j in range(k,3):
                    q=P[f"{f}_0{j+1}_{s}"]
                    for u in(.35,.7,1.):
                        if j>k and k<2 and u<1 : continue
                        pt=q.head.lerp(q.tail,u); dd=T.find_nearest(pt)[3]
                        if dd<r*(1-.12*j): hit=True
                if hit: rotw(n,ax,-4*pal); ang-=4; break
            got.append(ang)
        res[f]=got
    log("close",s,res)
SPEC={ "r":dict(el=(.34,-.52,.80), mcp=(.031,-.040,.004), F=(.30,.10,-.95), A=(-.10,1,-.16)),
       "l":dict(el=(-.52,-.55,.66), mcp=(-.043,-.046,-.028), F=(.05,-.14,-.98), A=(.10,1,.12)) }
PALM={}; SH={}; HANDS=[]
RAD=dict(index=.0105,middle=.0105,ring=.010,pinky=.009)
VG={g.index:g.name for g in b.vertex_groups}
def grab(s):
    for m in arm: m.show_viewport=True
    upd(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(b.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); me.transform(b.matrix_world)
    for m in arm: m.show_viewport=False
    dom=[]
    for v in me.vertices:
        best,w=None,0
        for g in v.groups:
            n=VG[g.group]
            if n in P and g.weight>w: best,w=n,g.weight
        dom.append(best or "")
    W=P["hand_"+s].head.copy(); E=P["lowerarm_"+s].head.copy(); ax=(E-W).normalized()
    ok=[(q[:-2] in("hand",) or q.split("_")[0] in("index","middle","ring","pinky","thumb")) and q.endswith("_"+s) or (q=="lowerarm_"+s and (v.co-W).dot(ax)<.055) for q,v in zip(dom,me.vertices)]
    bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not ok[v.index]],context='VERTS'); bm.to_mesh(me); bm.free()
    return me,W,ax
for s in "rl":
    S=SPEC[s]; F=g2b(*S["F"]).normalized(); A=g2b(*S["A"])
    aim("lowerarm_"+s,g2b(*S["el"])*-1)
    # split the roll between forearm and wrist
    A0=frame(s).col[1].copy(); fax=(P["hand_"+s].head-P["lowerarm_"+s].head).normalized(); a=(A0-fax*A0.dot(fax)).normalized(); c=(A-fax*A.dot(fax)).normalized()
    ang=math.degrees(math.atan2(fax.dot(a.cross(c)),a.dot(c))); rotw("lowerarm_"+s,fax,ang*.7); log("roll",s,round(ang))
    orient(s,F,A); w=frame(s)
    pn=g2b(-1,0,0) if s=="r" else g2b(1,0,0); r=Matrix.Rotation(math.radians(30),3,w.col[1])@w.col[0]; PALM[s]=1 if (r-w.col[0]).dot(pn)>0 else -1
    SH[s]=g2b(*S["mcp"])-P["middle_01_"+s].head
    T=tree(SOLID+HANDS,SH[s])
    if s=="r":
        close(s,T,(84,100,62),RAD,("middle","ring","pinky"))
        ax=frame(s).col[1].copy(); [rotw(f"index_0{k+1}_r",ax,q*PALM[s]) for k,q in enumerate((16,46,26))]
        want=[(-.72,.42,-.55),(-.42,.10,-.90),(-.10,-.04,-1)]
    else:
        close(s,T,(84,100,62),RAD,("index","middle","ring","pinky"))
        want=[(.16,.56,-.80),(.20,.10,-.97),(.10,-.03,-1)]
    for k,v in enumerate(want): aim(f"thumb_0{k+1}_{s}",g2b(*v))
    me,W,ax=grab(s); fr=frame(s); kn=[P[f"{f}_01_{s}"].head.copy() for f in("index","middle","ring","pinky")]
    HANDS.append(([tuple(v.co+SH[s]) for v in me.vertices],[tuple(p.vertices) for p in me.polygons])); S.update(me=me,W=W,ax=ax,fr=fr,kn=kn,pn=pn)
    log("hand",s,len(me.vertices),"wrist",[round(float(x),3) for x in b2g(np.array([W+SH[s]]))[0]])
bpy.ops.object.mode_set(mode='OBJECT')
parts=[]
def add(side,mat,me,shift):
    me.update(); me.calc_loop_triangles(); co=np.array([v.co+shift for v in me.vertices]); vi=np.array([l.vertex_index for l in me.loops]); nn=np.array([v.normal for v in me.vertices]); uv=np.array([u.uv for u in me.uv_layers[0].data]); tl=np.array([t.loops for t in me.loop_triangles])
    p=co[vi[tl]]; q=uv[tl]; a3=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1).sum(); a,c=q[:,1]-q[:,0],q[:,2]-q[:,0]; a2=np.abs(a[:,0]*c[:,1]-a[:,1]*c[:,0]).sum()
    if mat!="camo": uv=uv*math.sqrt(a3/a2)/.16
    parts.append(dict(s=side,m=mat,P=co[vi],N=nn[vi],U=uv,T=tl))
def obj(me,mods):
    o=bpy.data.objects.new("x",me); sc.collection.objects.link(o)
    for t,k in mods:
        m=o.modifiers.new(t,t)
        for a,v in k.items(): setattr(m,a,v)
    upd(); dg=bpy.context.evaluated_depsgraph_get(); r=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); bpy.data.objects.remove(o); return r
def piece(me,sel,off):
    q=me.copy(); bm=bmesh.new(); bm.from_mesh(q); bm.normal_update(); keep={f for f in bm.faces if sel(f.calc_center_median(),f.normal)}
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if f not in keep],context='FACES')
    bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if v.is_boundary],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True); bm.normal_update()
    new=[(v,v.co+v.normal*(-.0012 if v.is_boundary else off(v.co))) for v in bm.verts]
    for v,c in new: v.co=c
    bm.to_mesh(q); bm.free(); return q
rs=np.random.RandomState(5)
for s in "rl":
    S=SPEC[s]; W,ax,fr,kn,pn=S["W"],S["ax"],S["fr"],S["kn"],S["pn"]; Fv=fr.col[0].copy(); Av=fr.col[1].copy(); back=fr.col[2].copy(); back=back if back.dot(pn)<0 else -back
    me=obj(S["me"],[("SMOOTH",dict(iterations=3,factor=.5)),("SUBSURF",dict(levels=1))]); me.update()
    ns=[v.normal.copy() for v in me.vertices]
    for v,n in zip(me.vertices,ns):
        t=(v.co-W).dot(ax); v.co+=n*(.0024+.010*max(0,min(1,(t-.012)/.03)))
    me.update(); add(s,"glove",me,SH[s]); L=(kn[1]-W).dot(Fv)
    def ridge(c): return .0022+.0042*max(math.exp(-((c-k).length/.0125)**2) for k in [q+back*.011 for q in kn])
    add(s,"hard",piece(me,lambda c,n:n.dot(back)>.30 and L-.017<(c-W).dot(Fv)<L+.017 and -.045<(c-kn[1]).dot(Av)<.034,ridge),SH[s])
    add(s,"web",piece(me,lambda c,n:-.006<(c-W).dot(ax)<.020 and (c-W).length<.06,lambda c:.0024),SH[s])
    # sleeve: folded cloth tube running out of view
    nu,nv=64,96; Lg=.52; e1=ax.cross(Vector((0,0,1))).normalized(); e2=ax.cross(e1); v=[];uvs=[];fc=[]; ph=rs.rand(8)*6.28
    for j in range(nv+1):
        t=j/nv; l=t*Lg
        for i in range(nu+1):
            a=i/nu*2*math.pi; r=.0405+.030*min(1,l/.30)
            fold=0
            for k,(m,fq,am) in enumerate(((1,58,.0030),(2,86,.0022),(-1,41,.0034),(-2,120,.0014),(3,71,.0016))): fold+=am*(1-abs(math.sin(.5*(m*2*a+fq*l+ph[k]+1.3*math.sin(a+ph[k]+l*17)))))**2.0*2.2
            env=min(1,max(0,(l-.022)/.03))*(.55+.45*math.sin(l*21+ph[6])**2); r+=fold*env-(.0016 if .018<l<.0215 else 0)
            if j==0: r-=.006
            c=W+ax*(.026+l)+(e1*math.cos(a)+e2*math.sin(a))*r; v.append(c); uvs.append((i/nu*.72,l/.42))
    for j in range(nv):
        for i in range(nu): p=j*(nu+1)+i; fc.append((p,p+1,p+nu+2,p+nu+1))
    m=bpy.data.meshes.new("sl"); m.from_pydata(v,[],fc); u=m.uv_layers.new()
    for l in m.loops: u.data[l.index].uv=uvs[l.vertex_index]
    m.update()
    if (m.polygons[nu*40].normal).dot(m.polygons[nu*40].center-(W+ax*(.026+40/nv*Lg)))<0: m.flip_normals(); m.update()
    add(s,"camo",m,SH[s]); pt=parts[-1]; k=np.round(pt["P"]*1e5).astype(np.int64); _,iv=np.unique(k,axis=0,return_inverse=True); iv=iv.ravel(); acc=np.zeros((iv.max()+1,3)); np.add.at(acc,iv,pt["N"]); acc/=np.linalg.norm(acc,axis=1,keepdims=True)+1e-9; pt["N"]=acc[iv]
log("built",[(p["s"],p["m"],len(p["T"])) for p in parts])
allv=[(p["P"].tolist(),[tuple(t) for t in p["T"].tolist()]) for p in parts]+SOLID; BT=tree(allv,Vector((0,0,0)))
D=rs.normal(size=(20,3)); D/=np.linalg.norm(D,axis=1,keepdims=True); blob=bytearray(); meta=[]
for p in parts:
    key=np.concatenate([(p["P"]*20000).round(),(p["U"]*4000).round()],1).astype(np.int64); used=np.unique(p["T"]); _,fi,inv=np.unique(key[used],axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); mp=np.full(len(key),-1); mp[used]=inv; src=used[fi]
    X,N,U,T=p["P"][src],p["N"][src],p["U"][src],mp[p["T"]]; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
    A=np.empty(len(X))
    for i,(x,n) in enumerate(zip(X,N)):
        o=Vector(x+n*.0016); q=c=0.
        for dd in D:
            k=float(n@dd); dd=dd if k>0 else -dd; k=abs(k)
            if k<.12: continue
            c+=k; h=BT.ray_cast(o,Vector(dd),.07)[3]
            if h is not None: q+=k*(1-h/.07)**.6
        A[i]=1-q/c
    X=b2g(X); N=b2g(N); U=U-np.floor(U.min(0)); lo=U.min(0); sp=np.ptp(U,axis=0)
    while len(blob)%4: blob.append(0)
    assert len(X)<65536; meta.append(dict(s=p["s"],m=p["m"],v=len(X),i=int(T.size),o=len(blob),uv=[round(float(q),5) for q in(*lo,*sp)]))
    blob+=(np.clip(X/.8,-1,1)*32767).round().astype("<i2").tobytes()+((U-lo)/sp*65535).round().astype("<u2").tobytes()+(N*127).round().astype("i1").tobytes()+np.clip(A*255,0,255).astype("u1").tobytes()
    while len(blob)%4: blob.append(0)
    blob+=T.astype("<u2").tobytes()
open(OUT+"/hands.bin","wb").write(blob); json.dump(meta,open(OUT+"/hands.json","w"),separators=(",",":")); log("done",len(blob),[(m["s"],m["m"],m["v"]) for m in meta])
