import bpy,sys,os,time,math,json,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT=sys.argv[-1]; t0=time.time()
def log(*a): print("##",round(time.time()-t0,1),*a,flush=True)
bpy.ops.wm.open_mainfile(filepath=OUT+"/stage2.blend"); O=bpy.data.objects; sc=bpy.context.scene; vl=bpy.context.view_layer; log("open")
J=json.load(open(OUT+"/joints.json"))
BN=["body","headG","armL","foreL","armR","foreR","legL","shinL","legR","shinR"]; BI={b:i for i,b in enumerate(BN)}; BI["head"]=1
def b4(n):
    if n in("head","neck_01"): return 1
    s=n[-2:]; n0=n[:-2]
    if s not in("_l","_r") or n0=="clavicle": return 0
    r=s=="_r"
    if n0=="upperarm": return 2 if r else 4
    if n0=="thigh": return 6 if r else 8
    if n0 in("calf","foot","ball"): return 7 if r else 9
    return 3 if r else 5
RIG=set("pelvis spine_01 spine_02 spine_03 neck_01 head".split())
def isb(n): return n in RIG or (n[-2:] in("_l","_r") and (n[:-2] in("clavicle","upperarm","lowerarm","hand","thigh","calf","foot","ball") or n[:-5] in("index","middle","ring","pinky","thumb") or n[:-2][:-3] in("index","middle","ring","pinky","thumb")))
SOFT={"camo_jacket":.42,"camo_pants":.17,"glove":.42,"boot":.6}
objs=[o for o in O if o.type=='MESH' and o.get("m") and o.name!="Body"]
for o in objs:
    r=SOFT.get(o.name); n=len(o.data.polygons)
    if r is None: r=.26 if n>700 else .4 if n>260 else .75
    if o.get("m") in("fur",): r=.45
    if r<1: m=o.modifiers.new("d",'DECIMATE'); m.ratio=r
vl.update(); dg=bpy.context.evaluated_depsgraph_get(); G={}
UVS={}
occ={}
jobs=[(o,0) for o in objs]+[(o,1) for o in objs if not(o.get("tag") or "").startswith("head")]; lod=0
for o,lv in jobs:
    if lv and not lod:
        lod=1
        for q in objs:
            m=q.modifiers.get("d") or q.modifiers.new("d","DECIMATE"); m.ratio*=.28
        vl.update(); dg=bpy.context.evaluated_depsgraph_get()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); me.set_sharp_from_angle(angle=.75); me.calc_loop_triangles()
    nv=len(me.vertices); nl=len(me.loops); nt=len(me.loop_triangles)
    co=np.empty(nv*3,np.float32); me.vertices.foreach_get("co",co); co=co.reshape(-1,3)
    lv_=np.empty(nl,np.int32); me.loops.foreach_get("vertex_index",lv_)
    ln=np.empty(nl*3,np.float32); me.corner_normals.foreach_get("vector",ln); ln=ln.reshape(-1,3)
    uv=np.empty(nl*2,np.float32); me.uv_layers[0].data.foreach_get("uv",uv); uv=uv.reshape(-1,2)
    tl=np.empty(nt*3,np.int32); me.loop_triangles.foreach_get("loops",tl); mi=np.empty(nt,np.int32); me.loop_triangles.foreach_get("material_index",mi)
    base=o.name.split(".")[0]
    if o.name in("camo_jacket","camo_pants","glove"):
        t=tl.reshape(-1,3); p=co[lv_[t]]; a3=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1).sum(); q=uv[t]; d1=q[:,1]-q[:,0]; d2=q[:,2]-q[:,0]; a2=np.abs(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]).sum(); uv=uv*math.sqrt(a3/a2)/(.42 if o.name!="glove" else .2)
    if o.name in("camo_jacket","camo_pants","glove"):
        vg={g.index:g.name for g in o.vertex_groups}; W=np.zeros((nv,10),np.float32)
        for v in me.vertices:
            for g in v.groups:
                n=vg.get(g.group)
                if n and isb(n): W[v.index,b4(n)]+=g.weight
        W[:,0]+=W[:,1]*(o.name=="camo_jacket"); W[:,1]=0
    elif o.name=="boot": W=np.zeros((nv,10),np.float32); s=co[:,0]>0; W[s,9]=1; W[~s,7]=1
    else: W=np.zeros((nv,10),np.float32); W[:,BI[o.get("bone","body")]]=1
    W/=W.sum(1,keepdims=True)+1e-9
    tag=o.get("tag") or "base"
    if lod: tag="lo_"+tag
    else: occ.setdefault(tag,[]).append((co,lv_[tl].reshape(-1,3)))
    names=[o["m"]] if o.name!="boot" else ["boot","rubber"]
    for k,mn in enumerate(names):
        sel=tl.reshape(-1,3)[mi==k] if len(names)>1 else tl.reshape(-1,3)
        if len(sel): G.setdefault((tag,mn),[]).append((co[lv_],ln,uv,W[lv_],sel))
log("meshes",len(objs))
AG="rush ember seeker veil warden surge frost volt".split()
# atlas mapping (1024 px): src rect uv -> dst rect px
def amap(k,u):
    r=dict(face=((.636,.145,.998,.822),(0,0,548,1024)),neck=((.235,.870,.516,.978),(552,0,1024,181)),eye=((0,0,1,1),(552,188,712,348)),brow=((0,0,1,1),(716,188,1016,488)),lash=((0,0,1,1),(552,352,712,512)),hair=((0,0,1,1),(552,552,1024,1024)))[k]
    (a,b,c,d),(x0,y0,x1,y1)=r; return np.stack([(x0+(u[:,0]-a)/(c-a)*(x1-x0))/1024,1-(y0+(1-(u[:,1]-b)/(d-b))*(y1-y0))/1024],1)
nz=J["neck_01"][2]
for a in AG:
    z=dict(np.load(f"{OUT}/head_{a}.npz")); P,N,U,T=z["skin_p"],z["skin_n"],z["skin_u"],z["skin_t"]
    par=np.arange(len(P))
    def f(q):
        while par[q]!=q: par[q]=par[par[q]]; q=par[q]
        return q
    _,w=np.unique(P.round(5),axis=0,return_inverse=True); w=w.ravel(); first={}
    for i,q in enumerate(w):
        if q in first: par[f(i)]=f(first[q])
        else: first[q]=i
    for t in T: x=f(t[0]); par[f(t[1])]=x; par[f(t[2])]=x
    C=np.array([f(i) for i in range(len(P))]); main=C==C[P[:,2].argmax()]
    isface=(U[:,0]>.636)&(U[:,1]>.145)&(U[:,1]<.822); isneck=(U[:,0]>.235)&(U[:,0]<.516)&(U[:,1]>.87); ok=main&(isface|isneck); T=T[ok[T].all(1)]
    uv=np.where(isface[:,None],amap("face",U),amap("neck",U)); W=np.zeros((len(P),10),np.float32); h=np.clip((P[:,2]-(nz+.0))/.075,0,1); W[:,1]=h; W[:,0]=1-h
    G[("head_"+a,"skin")]=[(P,N,uv,W,T)]; occ.setdefault("head_"+a,[]).append((P,T))
    for k in("eye","brow","lash","hair"):
        if k+"_p" in z:
            if k=="hair" and a in("rush","seeker"):
                ey=z["eye_p"][:,2].mean(); z["hair_t"]=z["hair_t"][(z["hair_p"][z["hair_t"]][:,:,2]<ey+.040).all(1)]
            W=np.zeros((len(z[k+"_p"]),10),np.float32); W[:,1]=1; G.setdefault(("head_"+a,"eye" if k=="eye" else "card"),[]).append((z[k+"_p"],z[k+"_n"],amap(k,z[k+"_u"]),W,z[k+"_t"]))
def tree(tags):
    v=[];t=[];n=0
    for g in tags:
        for co,tr in occ.get(g,[]): v.append(co); t.append(tr+n); n+=len(co)
    return BVHTree.FromPolygons(np.concatenate(v).tolist(),np.concatenate(t).tolist())
rs=np.random.RandomState(3); D=rs.normal(size=(10,3)); D/=np.linalg.norm(D,axis=1,keepdims=True)
def ao(tr,P,N,far=.16):
    _,fi,inv=np.unique((P*2500).round().astype(np.int32),axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
    p=P[fi]; n=np.zeros_like(p); np.add.at(n,inv,N); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    K=n@D.T; Sg=np.sign(K); K=np.abs(K); org=(p+n*.0025).tolist(); rc=tr.ray_cast; out=np.empty(len(p)); dirs=[(Vector(d),Vector(-d)) for d in D]; Kl=K.tolist(); Sl=Sg.tolist()
    for i,o in enumerate(org):
        o=Vector(o); s=c=0.; k_=Kl[i]; g_=Sl[i]
        for j,(dp,dn) in enumerate(dirs):
            k=k_[j]
            if k<.15: continue
            c+=k; h=rc(o,dp if g_[j]>0 else dn,far)[3]
            if h is not None: s+=k*(1-h/far)**.7
        out[i]=1-s/c if c else 1
    return out[inv]
trees={}
def treef(tag):
    tag=tag.replace("lo_","")
    key=tag if tag.startswith("head") else "body" if tag=="base" else tag
    if key not in trees: trees[key]=tree(["base",tag] if key!="body" else ["base","slim","head_warden"])
    return trees[key]
blob=bytearray(); meta={"bones":BN,"joints":{k:[round(v[0],5),round(v[2],5),round(-v[1],5)] for k,v in J.items()},"parts":[]}; tv=tt=0; cnt={}
for (tag,m),L in G.items():
    P=[];N=[];U=[];W=[];T=[];n=0
    for p,nn,u,w,t in L: 
        P.append(p);N.append(nn);U.append(u);W.append(w);T.append(t+n);n+=len(p)
    P,N,U,W,T=[np.concatenate(q) for q in(P,N,U,W,T)]; used=np.unique(T)
    U=U-np.floor(U.min(0)) if m not in("skin","eye","card") else U
    key=np.concatenate([(P*20000).round(),(N*40).round(),(U*4000).round()],1).astype(np.int32); sub=key[used]
    _,fi,inv=np.unique(sub,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); mp=np.full(len(P),-1); mp[used]=inv; src=used[fi]; P,N,U,W=P[src],N[src],U[src],W[src]; T=mp[T]
    T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
    log(tag,m,len(P)) if len(P)>6000 else 0
    A=ao(treef(tag),P,N) if m not in("eye","glow") else np.ones(len(P))
    nv=len(P); assert nv<65536,(tag,m,nv)
    Q=np.stack([P[:,0],P[:,2]-1,-P[:,1]],1); NN=np.stack([N[:,0],N[:,2],-N[:,1]],1); lo=U.min(0); sp=np.maximum(np.ptp(U,axis=0),1e-6)
    ix=np.argsort(-W,axis=1)[:,:4]; ww=np.take_along_axis(W,ix,1); ww/=ww.sum(1,keepdims=True); wb=(ww*255).round().astype(np.int32); wb[:,0]+=255-wb.sum(1)
    while len(blob)%4: blob.append(0)
    part=dict(g=tag,m=m,v=nv,i=int(T.size),o=len(blob),uv=[float(x) for x in(*lo,*sp)])
    blob+=(Q/1.2*32767).round().astype("<i2").tobytes(); blob+=((U-lo)/sp*65535).round().astype("<u2").tobytes(); blob+=(NN*127).round().astype("i1").tobytes()+np.clip(A*255,0,255).astype("u1").tobytes()
    blob+=ix.astype("u1").tobytes()+wb.astype("u1").tobytes()
    while len(blob)%4: blob.append(0)
    blob+=T.astype("<u2").tobytes(); meta["parts"].append(part); cnt[tag]=cnt.get(tag,0)+len(T); tv+=nv
log("verts",tv,"tris",cnt,"bytes",len(blob))
open(OUT+"/ck.bin","wb").write(blob); json.dump(meta,open(OUT+"/ck.json","w"),separators=(",",":"))
