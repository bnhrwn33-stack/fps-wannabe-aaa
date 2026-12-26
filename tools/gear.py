# Stage 2: tactical gear fitted to the simulated body, per-agent headgear, AO bake, export
import bpy,sys,os,time,math,json,bmesh,numpy as np
from mathutils import Vector,Matrix,noise
from mathutils.bvhtree import BVHTree
OUT=sys.argv[-1]; t0=time.time()
def log(*a): print("##",round(time.time()-t0,1),*a,flush=True)
bpy.ops.wm.open_mainfile(filepath=OUT+"/stage1.blend")
sc=bpy.context.scene; vl=bpy.context.view_layer; J={k:Vector(v) for k,v in json.load(open(OUT+"/joints.json")).items()}
O=bpy.data.objects; body,jacket,pants,glove,boot=[O[n] for n in("Body","camo_jacket","camo_pants","glove","boot")]
MATS={}
def mat(k):
    if k not in MATS: MATS[k]=bpy.data.materials.new(k)
    return MATS[k]
def link(name,me,m,bone=None):
    o=O.new(name,me); sc.collection.objects.link(o); me.materials.clear(); me.materials.append(mat(m)); o["m"]=m
    if bone: o["bone"]=bone
    for p in me.polygons: p.use_smooth=True; p.material_index=0
    return o
def active(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); vl.objects.active=o
def apply_all(o):
    active(o)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
def mod(o,t,**k):
    m=o.modifiers.new(t,t)
    for a,v in k.items(): setattr(m,a,v)
class Frame:
    def __init__(s,o,x,up,f=None):
        s.o=Vector(o); s.u=Vector(up).normalized(); x=Vector(x); s.x=(x-s.u*x.dot(s.u)).normalized(); s.f=s.x.cross(s.u).normalized() if f is None else Vector(f)
    def w(s,x,y,z): return s.o+s.x*x+s.u*y+s.f*z
def bvh(objs):
    vs=[];ps=[]
    for o in objs:
        n=len(vs); vs+=[o.matrix_world@v.co for v in o.data.vertices]; ps+=[[n+i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(vs,ps)
def uvbox(me,fr,tile=.3):
    uv=me.uv_layers.new(name="U") if not me.uv_layers else me.uv_layers[0]
    for p in me.polygons:
        n=p.normal; a=(abs(n.dot(fr.x)),abs(n.dot(fr.u)),abs(n.dot(fr.f))); k=a.index(max(a))
        for li in p.loop_indices:
            q=me.vertices[me.loops[li].vertex_index].co-fr.o; X,Y,Z=q.dot(fr.x),q.dot(fr.u),q.dot(fr.f)
            uv.data[li].uv=((Z,Y) if k==0 else (X,Z) if k==1 else (X,Y)); uv.data[li].uv/=tile
def grid_box(w,h,d,r,seg=1,nx=1,ny=1):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts: v.co=Vector((v.co.x*w,v.co.y*h,v.co.z*d))
    if nx>1: bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if abs((e.verts[0].co-e.verts[1].co).x)>w*.5],cuts=nx-1,use_grid_fill=True)
    if ny>1: bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if abs((e.verts[0].co-e.verts[1].co).y)>h*.5],cuts=ny-1,use_grid_fill=True)
    if r>0:
        ed=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle()>.5]
        bmesh.ops.bevel(bm,geom=ed,offset=min(r,.48*min(w,h,d)),segments=seg+1,profile=.5,affect='EDGES',clamp_overlap=True)
    return bm
def box(m,fr,x,y,z,w,h,d,r=.004,rot=(0,0,0),bone="body",bend=0,seg=1):
    bm=grid_box(w,h,d,r,seg,6 if bend else 1); R=Matrix.Rotation(rot[1],3,'Y')@Matrix.Rotation(rot[0],3,'X')@Matrix.Rotation(rot[2],3,'Z')
    for v in bm.verts:
        c=v.co.copy(); c.z-=bend*c.x*c.x; c=R@c; v.co=fr.w(x+c.x,y+c.y,z+c.z)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(m); bm.to_mesh(me); bm.free(); uvbox(me,fr); return link(m,me,m,bone)
def hit(tree,fr,x,y,side=1,far=.6):
    p=fr.w(x,y,side*far); h=tree.ray_cast(p,-fr.f*side)
    return None if h[0] is None else (h[0]-fr.o).dot(fr.f)*side
def field(tree,fr,x,y,side,rad=.03):
    v=[hit(tree,fr,x+a*rad,y+b*rad,side) for a in(-1,0,1) for b in(-1,0,1)]; v=[q for q in v if q is not None]
    return sum(v)/len(v) if v else None
def stick(m,tree,fr,x,y,w,h,d,side=1,r=.004,lift=0,conform=1,rad=.03,bone="body",seg=1,nx=None,ny=None):
    """soft panel that follows the surface underneath it"""
    bm=grid_box(w,h,d,r,seg,nx or max(2,int(w/.03)),ny or max(2,int(h/.04)))
    c0=field(tree,fr,x,y,side,rad) or 0; cache={}
    for v in bm.verts:
        c=v.co; k=(round(c.x,3),round(c.y,3))
        if k not in cache:
            q=field(tree,fr,x+c.x*side,y+c.y,side,rad); q=c0 if q is None else max(q,c0-.05); cache[k]=c0+(q-c0)*conform
        z=cache[k]+c.z+d/2+lift; v.co=fr.w(x+c.x*side,y+c.y,z*side)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(m); bm.to_mesh(me); bm.free(); uvbox(me,fr); return link(m,me,m,bone)
def ring(m,tree,fr,y,hh,th,n=48,lift=.001,sm=4,bone="body",wr=0,rows=1,cz=0,flare=None,maxr=.3):
    """strap / band swept round a limb. fr.u = limb axis"""
    prof=[]; H=[-hh+2*hh*i/rows for i in range(rows+1)]
    def rad(yy):
        R=[]
        for i in range(n):
            a=2*math.pi*i/n; dr=fr.x*math.sin(a)+fr.f*math.cos(a); c=fr.w(0,y+yy,cz); h=tree.ray_cast(c+dr*maxr,-dr,maxr)
            R.append((h[0]-c).length if h[0] is not None else None)
        g=[q for q in R if q]; av=sorted(g)[len(g)//2] if g else .05; R=[min(q,av*(1.5 if maxr>.2 else 1.13)) if q else av for q in R]
        for _ in range(sm): R=[max(R[i],(R[i-1]+R[i]+R[(i+1)%n])/3) for i in range(n)]
        return R
    rows_r=[rad(q) for q in H]; bm=bmesh.new(); loops=[]
    b=min(th*.35,hh*.4)
    sect=[(0,0,0)]+[(0,th-b,0)]+[(k,th,(b if k==0 else -b if k==rows else 0)) for k in range(rows+1)]+[(rows,th-b,0),(rows,0,0)]
    for (k,t,dy) in sect:
        L=[]
        for i in range(n):
            a=2*math.pi*i/n; dr=fr.x*math.sin(a)+fr.f*math.cos(a); e=0
            if wr and t>0: e=wr*noise.noise(Vector((math.sin(a)*2.2,math.cos(a)*2.2,H[k]*55+y*7)))+wr*.6*math.sin(H[k]*150+math.sin(a*2+y*30)*2.2)
            fl=flare(H[k]/hh) if flare else 0
            L.append(bm.verts.new(fr.w(0,y+H[k]+dy,cz)+dr*(rows_r[k][i]+lift+t+e+fl)))
        loops.append(L)
    for A,B in zip(loops,loops[1:]):
        for i in range(n): bm.faces.new((A[i],A[(i+1)%n],B[(i+1)%n],B[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(m); bm.to_mesh(me); bm.free()
    uv=me.uv_layers.new(name="U")
    for p in me.polygons:
        ii=[me.loops[l].vertex_index for l in p.loop_indices]; wrap=max(i%n for i in ii)-min(i%n for i in ii)>1
        for l in p.loop_indices:
            i=me.loops[l].vertex_index; u=i%n+(n if wrap and i%n==0 else 0); row=i//n
            uv.data[l].uv=(u/n*max(1,round(sum(rows_r[0])/n*6.28/.3)),(H[sect[row][0]]+sect[row][1])/.3)
    return link(m,me,m,bone)
def tube(m,pts,r,bone="body",res=4,flat=1,cyc=False,tilt=None):
    cu=bpy.data.curves.new(m,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=res; cu.use_fill_caps=True; cu.resolution_u=6
    s=cu.splines.new('NURBS'); s.points.add(len(pts)-1); s.order_u=min(4,len(pts)); s.use_endpoint_u=not cyc; s.use_cyclic_u=cyc
    for p,q in zip(s.points,pts): p.co=(*q,1)
    o=O.new("t",cu); sc.collection.objects.link(o); vl.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); O.remove(o)
    me.name=m; uvbox(me,Frame((0,0,0),(1,0,0),(0,0,1)),.2); return link(m,me,m,bone)
def cyl(m,p,ax,r1,r2,h,bone="body",n=20,b=.003):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r1,radius2=r2,depth=h)
    ed=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle()>.8]; bmesh.ops.bevel(bm,geom=ed,offset=min(b,h*.3),segments=2,profile=.5,affect='EDGES')
    q=Vector((0,0,1)).rotation_difference(Vector(ax)).to_matrix()
    for v in bm.verts: v.co=Vector(p)+q@v.co
    me=bpy.data.meshes.new(m); bm.to_mesh(me); bm.free(); uvbox(me,Frame(p,(1,0,0) if abs(Vector(ax).normalized().x)<.9 else (0,1,0),ax),.2); return link(m,me,m,bone)
# ================= body gear =================
sh=J["upperarm_l"]-J["upperarm_r"]; sh.z=0; c=(J["upperarm_l"]+J["upperarm_r"])/2; pv=J["pelvis"]
T=Frame((c.x*.6+pv.x*.4,c.y*.6+pv.y*.4,0),sh,(0,0,1)); H=Frame((pv.x,pv.y,0),(1,-.12,0),(0,0,1))
VGn={g.index:g.name for g in jacket.vertex_groups}
def share(o,v,names):
    g={VGn.get(q.group):q.weight for q in v.groups} if o is jacket else {}
    return sum(w for k,w in g.items() if k in names)
arm=lambda v:share(jacket,v,("upperarm_l","upperarm_r","lowerarm_l","lowerarm_r","hand_l","hand_r"))
# torso-only copy of the jacket, smoothed: clean surface to fit armour on
bm=bmesh.new(); bm.from_mesh(jacket.data); bm.verts.ensure_lookup_table()
kill=[v for v in bm.verts if arm(jacket.data.vertices[v.index])>.45]; bmesh.ops.delete(bm,geom=kill,context='VERTS')
me=bpy.data.meshes.new("torso"); bm.to_mesh(me); bm.free(); torso=link("torso",me,"vest"); mod(torso,'SMOOTH',iterations=30,factor=.6); apply_all(torso); TT=bvh([torso]); torso.hide_render=True
# carrier shell : cummerbund + front/back bags
ring("vest",TT,T,1.165,.085,.014,n=64,lift=.004,sm=14,rows=3)
stick("vest",TT,T,0,1.262,.285,.335,.030,1,.012,.004,rad=.05,seg=2,nx=10,ny=10)
stick("vest",TT,T,0,1.262,.295,.35,.030,-1,.012,.004,rad=.05,seg=2,nx=10,ny=10)
VB=bvh([o for o in O if o.get("m")=="vest" and o.name!="torso"]+[torso])
for s in(-1,1):
    pts=[]
    for a in range(9):
        t=a/8; z=.13*math.cos(t*math.pi); y=1.405+.0*t
        top=TT.ray_cast(T.w(s*.098,1.8,z),-T.u); yy=(top[0]-T.o).dot(T.u)+.010 if top[0] else 1.42
        pts.append((s*.098,yy,z))
    w=.026
    bm=bmesh.new(); rows=[]
    pts=[(pts[0][0],1.375,(hit(VB,T,s*.098,1.375,1) or .13)+.006)]+pts[1:-1]+[(pts[-1][0],1.375,-(hit(VB,T,s*.098,1.375,-1) or .13)-.006)]
    for i,(x,y,z) in enumerate(pts):
        a=Vector(pts[max(0,i-1)]);b2=Vector(pts[min(len(pts)-1,i+1)]); t=(b2-a).normalized(); n=t.cross(Vector((1,0,0))); n=n if n.y>0 or abs(z)>.1 else -n
        if n.dot(Vector((0,y-1.25,z)))<0: n=-n
        rows.append([bm.verts.new(T.w(*(Vector((x,y,z))+Vector((q,0,0))+n*h))) for q,h in((-w,0),(-w,.008),(-w+.004,.012),(w-.004,.012),(w,.008),(w,0))])
    for A,B in zip(rows,rows[1:]):
        for i in range(6): bm.faces.new((A[i],A[(i+1)%6],B[(i+1)%6],B[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new("vest"); bm.to_mesh(me); bm.free(); uvbox(me,T); o=link("vest",me,"vest","body"); mod(o,'SUBSURF',levels=1); apply_all(o)
    stick("hard",VB,T,s*.098,1.392,.036,.024,.010,1,.003,.012,0)
# webbing rows
for i in range(4): stick("web",VB,T,0,1.375-i*.034,.262,.017,.0035,1,.001,.0005,nx=10,ny=1)
for i in range(7): stick("web",VB,T,0,1.395-i*.04,.27,.017,.0035,-1,.001,.0005,nx=10,ny=1)
def pouch(x,y,w,h,d,side=1,flap=True,m="vest",mag=False):
    if mag:
        stick("hard",VB,T,x,y+.048,w*.76,h*.95,d*.55,side,.004,.006,.15); 
    stick(m,VB,T,x,y,w,h,d,side,.008,0,.3,seg=2)
    if flap: stick(m,VB,T,x,y+h*.27,w*1.03,h*.42,.006,side,.0025,d-.001,.2)
    stick("web",VB,T,x,y+h*.05,.019,h*.72,.003,side,.001,d+.004 if flap else d,.2)
for x in(-.088,0,.088): pouch(x,1.135,.078,.125,.034,1,False,"vest",True)
pouch(-.045,1.302,.135,.066,.024,1,True)
stick("team",VB,T,-.045,1.318,.085,.034,.003,1,.001,.031,.2); stick("agent",VB,T,.075,1.330,.05,.05,.003,1,.001,.004,.4)
for i in range(3): stick("web",VB,T,0,1.19-i*.034,.262,.012,.003,1,.001,.0005,nx=10,ny=1)
# side: radio + utility
S=Frame(T.o,-T.f,(0,0,1)); # looking at the left flank
for sg,(fr) in((1,Frame(T.w(0,0,0),-T.f,(0,0,1))),(-1,Frame(T.w(0,0,0),T.f,(0,0,1)))):
    bx=.03*sg
    stick("vest",VB,fr,bx,1.165,.10,.135,.042,1,.01,0,.4,seg=2); stick("web",VB,fr,bx,1.18,.02,.09,.003,1,.001,.043,.4); stick("vest",VB,fr,bx,1.215,.104,.045,.006,1,.003,.040,.4)
rf=Frame(T.w(0,0,0),(T.x*.65-T.f*.76),(0,0,1))
stick("vest",VB,rf,-.0,1.262,.06,.085,.036,1,.008,0,.3,seg=2); stick("hard",VB,rf,0,1.305,.05,.10,.026,1,.005,.005,.1); q=rf.w(.012,1.35,(field(VB,rf,0,1.3,1) or .17)+.018)
tube("hard",[q,q+Vector((0,0,.06)),q+Vector((.004,.01,.13)),q+Vector((.01,.03,.21))],.0036)
# dangler + admin cable
q0=rf.w(-.012,1.35,(field(VB,rf,0,1.3,1) or .17)+.018); e=T.w(.098,1.43,(hit(VB,T,.098,1.40,1) or .12)+.02)
tube("hard",[q0,q0+Vector((0,-.02,.035)),e+Vector((.02,-.015,-.02)),e,T.w(.09,1.50,.03),T.w(.075,1.545,-.01)],.0028,res=2)
box("hard",T,.098,1.415,(hit(VB,T,.098,1.40,1) or .12)+.024,.03,.045,.016,.005)
# belt
WB=bvh([jacket,pants]); ring("web",WB,H,.985,.022,.006,n=64,lift=.003,sm=10); BB=bvh([o for o in O if o.get("m")=="web"]+[jacket,pants])
stick("hard",BB,H,0,.985,.055,.042,.012,1,.004,.001,.2)
for x,w,h,d,sd in((-.105,.075,.10,.045,1),(.115,.07,.085,.04,1),(-.02,.15,.10,.05,-1),(.12,.07,.12,.04,-1)):
    stick("vest",BB,H,x,.955,w,h,d,sd,.011,.001,.35,seg=2); stick("vest",BB,H,x,.985,w*1.04,h*.42,.006,sd,.0025,d-.001,.3); stick("web",BB,H,x,.965,.018,h*.7,.003,sd,.001,d+.004,.3)
# ---- legs
def limb(a,b,front): return Frame(a,Vector(front).cross(-(b-a)) if False else (-(b-a)).cross(Vector(front)),-(b-a))
def lf(a,b): # x to the character's left, front ~ -y
    u=(a-b).normalized(); f=Vector((0,-1,0)); f=(f-u*f.dot(u)).normalized(); return Frame(a,u.cross(f),u,f)
PB=bvh([pants])
for s,sd in(("l",1),("r",-1)):
    th=lf(J["thigh_"+s],J["calf_"+s]); L=(J["thigh_"+s]-J["calf_"+s]).length; cf=lf(J["calf_"+s],J["foot_"+s]); LB="legR" if s=="l" else "legL"; SB="shinR" if s=="l" else "shinL"
    side=Frame(th.o,-th.f*sd,th.u,th.x*sd)
    stick("camo",PB,side,.0,-.245,.125,.16,.016,1,.007,0,.6,bone=LB,seg=2); stick("camo",PB,side,0,-.185,.132,.05,.006,1,.0025,.014,.6,bone=LB)
    if s=="r":
        for y in(-.15,-.215): ring("web",PB,th,y,.011,.0035,n=40,lift=.0015,sm=6,bone=LB,maxr=.125)
        stick("hard",PB,side,.0,-.165,.085,.16,.010,1,.004,.006,.2,bone=LB); stick("hard",PB,side,.0,-.165,.062,.165,.034,1,.009,.014,.1,bone=LB,seg=2)
        z=(field(PB,side,0,-.13,1) or .09)+.031; box("poly",side,-.004,-.055,z,.034,.05,.026,.004,bone=LB); box("poly",side,.022,-.035,z,.042,.075,.028,.007,(0,0,.32),LB)
    stick("vest",PB,cf,0,.005,.135,.20,.014,1,.010,.001,.9,rad=.02,bone=SB,seg=2,nx=8,ny=8); KB=bvh([o for o in O if o.get("bone")==SB]+[pants])
    stick("hard",KB,cf,0,.012,.10,.135,.013,1,.009,.0,.8,rad=.02,bone=SB,seg=2,nx=8,ny=8); stick("hard",KB,cf,0,.012,.062,.09,.006,1,.005,.012,.8,rad=.02,bone=SB,nx=5,ny=5)
    for y in(.062,-.062): ring("web",PB,cf,y,.011,.0035,n=36,lift=.002,sm=6,bone=SB,maxr=.115)
# ---- arms
JBt=bvh([jacket])
for s,sd in(("l",1),("r",-1)):
    a,b2=J["upperarm_"+s],J["lowerarm_"+s]; u=(a-b2).normalized(); out=(T.x*sd+Vector((0,0,.25))); out=(out-u*out.dot(u)).normalized(); ar=Frame(a,u.cross(out),u,out); AB="armR" if s=="l" else "armL"
    ring("team",JBt,ar,-.150,.019,.0025,n=40,lift=.002,sm=5,bone=AB,maxr=.11)
    stick("agent",JBt,ar,0,-.085,.055,.05,.0025,1,.001,.002,1,rad=.012,bone=AB,nx=6,ny=5)
    c1=J["hand_"+s]; uf=(b2-c1).normalized(); bk=-(out*0+u*1.0); bk=(bk-uf*bk.dot(uf)).normalized(); fo=Frame(b2,uf.cross(bk),uf,bk); FB="foreR" if s=="l" else "foreL"
    stick("vest",JBt,fo,0,-.035,.085,.125,.012,1,.008,.001,.9,rad=.015,bone=FB,seg=2,nx=6,ny=6); stick("hard",JBt,fo,0,-.03,.06,.085,.010,1,.007,.013,.8,rad=.015,bone=FB,seg=2,nx=5,ny=5)
    GB=bvh([jacket,glove]); L=(b2-c1).length; ring("glove",GB,fo,-L*.93,.014,.004,n=30,lift=.002,sm=6,bone=FB,maxr=.12); ring("web",GB,fo,-L*.93,.007,.0065,n=30,lift=.002,sm=6,bone=FB,maxr=.12)
    if s=="l":
        up=Vector((0,0,1)); up=(up-uf*up.dot(uf)).normalized(); wf=Frame(b2,uf.cross(up),uf,up); ring("rubber",JBt,wf,-L*.76,.011,.0035,n=30,lift=.001,sm=6,bone=FB,maxr=.12); stick("hard",JBt,wf,0,-L*.76,.04,.042,.012,1,.004,.004,0,bone=FB); stick("lens",JBt,wf,0,-L*.76,.029,.031,.002,1,.0006,.016,0,bone=FB)
# ---- boots: sole split
me=boot.data
for v in me.vertices:
    z=v.co.z
    if z<.034: # square off welt
        v.co+=Vector((v.normal.x,v.normal.y,0))*.0045; v.co.z=max(0,z) if z>.012 else 0 if min(1,1) and z<.006 else z
mod(boot,'DECIMATE',ratio=.42); apply_all(boot); me=boot.data; me.materials.clear(); me.materials.append(mat("boot")); me.materials.append(mat("rubber"))
for p in me.polygons: p.use_smooth=True; p.material_index=1 if p.center.z<.032 else 0
uvbox(me,Frame((0,0,0),(1,0,0),(0,0,1))); BT=bvh([boot])
for s in"lr":
    a,b2=J["foot_"+s],J["calf_"+s]; dirf=Vector((0,-1,0)) if s=="l" else Vector((-.24,-.97,0)); SB="shinR" if s=="l" else "shinL"
    for i in range(7):
        t=i/6; u=Vector((0,0,1))*(1-t)+(-dirf)*t*1.1; u.normalize(); f=(dirf*(1-t)+Vector((0,0,1))*t*1.1).normalized(); org=a+Vector((0,0,.10-.085*t))+dirf*(.075*t)
        stick("web",BT,Frame(org,u.cross(f),u,f),0,0,.050-.006*t,.006,.004,1,.0015,0,1,rad=.004,bone=SB,nx=5,ny=1)
    ring("vest",BT,lf(b2,a),-(b2-a).length+.115,.012,.006,n=30,lift=.001,sm=6,bone=SB,maxr=.115)
for o,m in((jacket,"camo"),(pants,"camo"),(glove,"glove")):
    o.data.materials.clear(); o.data.materials.append(mat(m)); o["m"]=m
    for p in o.data.polygons: p.use_smooth=True; p.material_index=0
boot["m"]="boot"
log("body gear",sum(len(o.data.vertices) for o in O if o.type=='MESH' and o.get("m")))
bpy.data.objects.remove(torso)
# backpacks (one per style, exported separately)
def tagged(tag,fn):
    before=set(O); fn(); 
    for o in set(O)-before: o["tag"]=tag
VB2=bvh([o for o in O if o.type=='MESH' and o.get("m") in("vest","web") and o.get("bone")=="body"]+[jacket])
def pk_slim():
    stick("vest",VB2,T,0,1.265,.21,.31,.055,-1,.02,.0,.35,rad=.05,seg=3); stick("vest",VB2,T,0,1.20,.16,.12,.03,-1,.011,.054,.2,rad=.05,seg=2)
    for x in(-.07,.07): stick("web",VB2,T,x,1.265,.018,.312,.003,-1,.001,.056,.2,rad=.05)
    stick("agent",VB2,T,0,1.36,.07,.045,.003,-1,.001,.057,.2,rad=.05)
def pk_radio():
    pk_slim(); stick("hard",VB2,T,-.085,1.40,.085,.19,.05,-1,.008,.03,.0); z=-(field(VB2,T,-.085,1.4,-1) or .15)-.055
    tube("hard",[T.w(-.11,1.49,z),T.w(-.113,1.6,z-.004),T.w(-.12,1.75,z-.02),T.w(-.135,1.88,z-.05)],.0032)
def pk_med():
    pk_slim(); stick("vest",VB2,T,0,1.13,.24,.12,.085,-1,.022,0,.3,rad=.05,seg=3)
    stick("team",VB2,T,0,1.20,.052,.016,.003,-1,.001,.085,0); stick("team",VB2,T,0,1.20,.016,.052,.003,-1,.001,.0855,0)
def pk_tank():
    z=-(field(VB2,T,0,1.28,-1) or .15)-.05
    for s in(-1,1):
        cyl("shell",T.w(s*.062,1.28,z),(0,0,1),.052,.052,.27,b=.022,n=28); cyl("agent",T.w(s*.062,1.33,z),(0,0,1),.0533,.0533,.022,n=28,b=.001); cyl("metal",T.w(s*.062,1.43,z),(0,0,1),.013,.011,.04)
    box("web",T,0,1.22,z,.235,.026,.112,.006); box("web",T,0,1.34,z,.235,.026,.112,.006); tube("rubber",[T.w(-.062,1.45,z),T.w(0,1.49,z),T.w(.062,1.45,z)],.007)
tagged("slim",pk_slim);tagged("radio",pk_radio);tagged("med",pk_med);tagged("tank",pk_tank)
# ================= heads =================
AG=dict(rush="cap",ember="hood",seeker="beanie",veil="ghost",warden="helmet",surge="bandana",frost="parka",volt="visor")
def shell(m,P,Tr,keep,off,sm,thick,name,fr,wr=0):
    k=np.array([keep(*p) for p in P]); bm=bmesh.new(); mp={}
    for t in Tr:
        if k[t].all():
            vs=[]
            for i in t:
                key=tuple(P[i].round(5))
                if key not in mp: mp[key]=bm.verts.new(fr.w(*P[i]))
                vs.append(mp[key])
            if len(set(vs))==3:
                try: bm.faces.new(vs)
                except ValueError: pass
    comps=[]; seen=set()
    for v in bm.verts:
        if v in seen: continue
        st=[v];c=[]; seen.add(v)
        while st:
            a=st.pop(); c.append(a)
            for e in a.link_edges:
                b2=e.other_vert(a)
                if b2 not in seen: seen.add(b2); st.append(b2)
        comps.append(c)
    big=max(comps,key=len); bmesh.ops.delete(bm,geom=[v for c in comps if c is not big for v in c],context='VERTS')
    for _ in range(sm): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=.6,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if v.is_boundary],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.normal_update()
    for v in bm.verts: v.co+=v.normal*(off+wr*noise.noise(v.co*38))
    me=bpy.data.meshes.new(m); bm.to_mesh(me); bm.free(); o=link(m,me,m,"head"); mod(o,'SOLIDIFY',thickness=thick,offset=1); apply_all(o); uvbox(o.data,fr,.2); return o
def dome(m,fr,c,rx,ry,rz,lim,thick,back=False,wr=0,fn=None,nu=44,nv=18,tile=.3):
    bm=bmesh.new(); R=[]
    for j in range(nv+1):
        L=[]
        for i in range(nu):
            a=2*math.pi*i/nu; ph=max(.02,j/nv*lim(a)); p=Vector((rx*math.sin(ph)*math.sin(a),ry*math.cos(ph),rz*math.sin(ph)*math.cos(a)))
            if fn: p=fn(p,a,ph)
            if wr: p*=1+wr*noise.noise(p*16)+wr*.5*math.sin(p.z*70+p.x*25)
            L.append(bm.verts.new(fr.w(*(Vector(c)+p))))
        R.append(L)
    bm.faces.new(R[0])
    for A,B in zip(R,R[1:]):
        for i in range(nu): bm.faces.new((A[i],A[(i+1)%nu],B[(i+1)%nu],B[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(m); bm.to_mesh(me); bm.free(); o=link(m,me,m,"head"); mod(o,'SOLIDIFY',thickness=thick,offset=-1); apply_all(o); uvbox(o.data,fr,tile); return o
def do_head(aid,kind):
    z=np.load(f"{OUT}/head_{aid}.npz"); P=z["skin_p"].astype(float); Tr=z["skin_t"]; e=z["eye_p"]; xm=e[:,0].mean(); eL=Vector(e[e[:,0]>xm].mean(0)); eR=Vector(e[e[:,0]<=xm].mean(0)); C=(eL+eR)/2
    x=(eL-eR).normalized(); hj=Vector(z["headj"]); up=Vector((0,0,1)); fr=Frame(C,x,up-x*up.dot(x)); fr=Frame(C-fr.f*.085,x,fr.u)  # origin inside skull at eye height
    A=np.array([fr.x,fr.u,fr.f]); L=(P-np.array(fr.o))@A.T; sk=(L[:,1]>.0)&(np.abs(L[:,0])<.12)
    W=np.abs(L[sk][:,0]).max(); top=L[:,1].max(); fz=L[(np.abs(L[:,0])<.02)&(L[:,1]>.03)][:,2].max(); bz=L[sk][:,2].min(); mid=(fz+bz)/2; hz=(fz-bz)/2
    skull=np.abs(L[(L[:,1]>.055)][:,0]).max(); ear=np.abs(L[(L[:,1]>-.05)&(L[:,1]<.01)][:,0]).max(); log(aid,"halfW",round(skull,3),"ear",round(ear,3),"top",round(top,3),"front",round(fz,3),"back",round(bz,3))
    bmh=bpy.data.meshes.new("sk"); bmh.from_pydata([tuple(p) for p in P],[],[tuple(t) for t in Tr.tolist()]); sko=O.new("skin_tmp",bmh); sc.collection.objects.link(sko); HB=bvh([sko]); sko["tmp"]=1
    nb=J["neck_01"]; nk=Frame((nb.x,nb.y,0),(1,0,0),(0,0,1)); JK=bvh([jacket,sko])
    cx=(0,.02,mid)
    line=lambda x,y,z,f,b:(y>f if z>mid else y>f+(b-f)*min(1,(mid-z)/.06))
    def headset():
        ew=ear-.004
        for s in(-1,1):
            p=fr.w(s*(ew+.008),-.022,-.012+mid*.3); cyl("hard",p,fr.x*s,.036,.031,.032,"head",24,.008); cyl("rubber",fr.w(s*(ew-.008),-.022,-.012+mid*.3),fr.x*s,.040,.040,.018,"head",24,.007)
            tube("hard",[fr.w(s*(ew+.012),.01,-.012+mid*.3),fr.w(s*(skull+.022),.05,-.01+mid*.3),fr.w(s*(skull+.012),.085,-.008+mid*.3)],.004,"head",3)
        rr=[]
        for i in range(9):
            a=-1.25+2.5*i/8; rr.append(fr.w(math.sin(a)*(skull+.022),.035+(top-.035+.022)*math.cos(a),-.008+mid*.3))
        tube("hard",rr,.0065,"head",3)
        tube("hard",[fr.w(ew+.02,-.035,0),fr.w(ew+.006,-.06,.05),fr.w(.045,-.072,fz-.004),fr.w(.022,-.070,fz+.012)],.0026,"head",3); box("rubber",fr,.02,-.070,fz+.012,.02,.013,.014,.005,bone="head")
    def goggles(y,z,tilt,w=.158,h=.064,m="lens",bend=5.2):
        ca,sa=math.cos(tilt),math.sin(tilt)
        box("rubber",fr,0,y,z,w,h,.034,.012,(tilt,0,0),"head",bend,2); box(m,fr,0,y+sa*-.0+.001,z+.010,w*.87,h*.72,.022,.008,(tilt,0,0),"head",bend,2)
    def strap(y,hh,tree,lift=.002): ring("web",tree,Frame(fr.w(0,0,0),fr.x,fr.u,fr.f),y,hh,.0028,n=48,lift=lift,sm=10,bone="head",cz=mid)
    def neckwrap(m,y0,hh,wr,th,rows=7): ring(m,JK,nk,y0,hh,th,n=52,lift=.004,sm=12,bone="body",wr=wr,rows=rows,maxr=.16,flare=lambda t:.006*(1-t*t))
    nz=nb.z
    if kind in("cap","beanie","bandana"):
        f0=.048 if kind!="bandana" else .040
        if kind!="bandana":
            m="cloth" if kind=="cap" else "knit"; o=shell(m,L,Tr,lambda x,y,z:line(x,y,z,f0,-.012 if kind=="cap" else -.03),.007 if kind=="cap" else .008,8,.003,m,fr,.0015); HS=bvh([o,sko])
            if kind=="cap":
                strap(f0+.006,.007,HS,.0)
                bm=bmesh.new(); rows=[]
                for j in range(6):
                    t=j/5; row=[]
                    for i in range(15):
                        a=-1.02+2.04*i/14; h=HS.ray_cast(fr.w(math.sin(a)*.3,f0+.008,mid+math.cos(a)*.3),-(fr.x*math.sin(a)+fr.f*math.cos(a))); q=h[0] if h[0] else fr.w(math.sin(a)*skull,f0,fz)
                        l=Vector(((q-fr.o).dot(fr.x),0,(q-fr.o).dot(fr.f))); ln=.075*t*math.cos(a*.86)**.6 if abs(a)<1.5 else 0
                        row.append(bm.verts.new(fr.w(l.x*(1-.05*t),f0+.006-.016*t-.95*l.x*l.x*(.6+t)*1.2,l.z+ln-.004)))
                    rows.append(row)
                for A2,B2 in zip(rows,rows[1:]):
                    for i in range(14): bm.faces.new((A2[i],A2[i+1],B2[i+1],B2[i]))
                bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new("cloth"); bm.to_mesh(me); bm.free(); o=link("cloth",me,"cloth","head"); mod(o,'SOLIDIFY',thickness=.0035); mod(o,'SUBSURF',levels=1); apply_all(o); uvbox(o.data,fr,.2)
                stick("team",HS,fr,0,f0+.034,.05,.03,.0025,1,.001,.001,1,rad=.01,bone="head")
            else: ring("knit",HS,Frame(fr.w(0,0,0),fr.x,fr.u-fr.f*-.18,None),f0+.012,.017,.005,n=52,lift=.0,sm=8,bone="head",cz=mid,rows=3)
        else:
            HS=HB; ring("cloth",HB,Frame(fr.w(0,0,0),fr.x,fr.u+fr.f*.12),.058,.022,.003,n=56,lift=.007,sm=10,bone="head",cz=mid,rows=5,wr=.0014)
            q=fr.w(0,.03,bz-.012); box("cloth",fr,0,.03,bz-.014,.03,.028,.022,.009,bone="head",seg=2)
            tube("cloth",[q,q-fr.f*.02-fr.u*.04+fr.x*.01,q-fr.f*.012-fr.u*.10+fr.x*.018],.007,"head",2); tube("cloth",[q,q-fr.f*.022-fr.u*.03-fr.x*.012,q-fr.f*.02-fr.u*.08-fr.x*.026],.0065,"head",2)
        if kind=="beanie": goggles(f0+.032,fz+.010,-.30); 
        headset(); neckwrap("scarf" if kind=="bandana" else "mask",nz+.022,.036,.0035,.006)
    if kind in("hood","ghost","parka","helmet"):
        if kind!="helmet":
            slot=(lambda x,y,z:not(z>.04 and -.022<y<.026 and abs(x)<.062)) if kind=="ghost" else (lambda x,y,z:not(z>.02 and y>-.022))
            shell("mask",L,Tr,lambda x,y,z:slot(x,y,z) and y>-.16,.0028,2,.0015,"mask",fr)
            f2=Frame(fr.w(0,.018,mid-.012),fr.x,fr.u*.30-fr.f*.95,None); f2.f=f2.x.cross(f2.u).normalized()
            rx,ry,rz=skull+.030,hz+.030,(top+.095)/2+.018
            dome("cloth",Frame(fr.w(0,-.004,mid+.004),fr.x,f2.u),(0,0,0),rx,ry,rz,lambda a:1.93+.10*math.cos(a),.004,wr=.028,nu=52,nv=22,fn=lambda p,a,ph:p)
            Lp=[]
            for i in range(24):
                a=2*math.pi*i/24; ph=1.93+.10*math.cos(a); p=Vector((rx*math.sin(ph)*math.sin(a),ry*math.cos(ph),rz*math.sin(ph)*math.cos(a))); ff=Frame(fr.w(0,-.004,mid+.004),fr.x,f2.u); Lp.append(ff.w(*p))
            o=tube("fur" if kind=="parka" else "cloth",Lp,.021 if kind=="parka" else .0062,"head",5 if kind=="parka" else 3,cyc=True)
            if kind=="parka":
                mod(o,'SUBSURF',levels=1); apply_all(o)
                for v in o.data.vertices: v.co+=v.normal*(.007*noise.noise(v.co*160)+.004*noise.noise(v.co*340))
            neckwrap("cloth",nz+.012,.050,.006,.010,9)
            if kind=="hood": goggles(.052,fz+.020,-.28)
            if kind=="parka": goggles(.004,fz+.006,-.02,.162,.07)
            if kind=="ghost":
                box("hard",fr,0,-.060,fz+.010,.086,.060,.022,.009,(.12,0,0),"head",9,2)
                for s in(-1,1): cyl("hard",fr.w(s*.036,-.070,fz+.014),fr.f*.8+fr.x*s*.6-fr.u*.25,.019,.021,.024,"head"); cyl("agent",fr.w(s*.0435,-.073,fz+.024),fr.f*.8+fr.x*s*.6-fr.u*.25,.012,.012,.006,"head")
        else:
            lim=lambda a:1.62+.30*(1-abs(math.cos(a)))-.10*max(0,math.cos(a))+.22*max(0,-math.cos(a))
            c0=(0,.028,mid-.002); RX,RY,RZ=skull+.027,top-.028+.026,hz+.028
            o=dome("shell",fr,c0,RX,RY,RZ,lim,.009,nu=56,nv=22); HS=bvh([o,sko]); rim=[fr.w(*(Vector(c0)+Vector((RX*math.sin(lim(a))*math.sin(a),RY*math.cos(lim(a)),RZ*math.sin(lim(a))*math.cos(a))))) for a in [2*math.pi*i/40 for i in range(40)]]
            tube("rubber",rim,.0038,"head",2,cyc=True)
            for s in(-1,1):
                sf=Frame(fr.o,-fr.f*s,fr.u,fr.x*s); stick("hard",HS,sf,-s*mid,.055,.13,.022,.008,1,.003,.0005,.9,rad=.008,bone="head",nx=8,ny=2); stick("hard",HS,sf,-s*mid,.055,.115,.009,.005,1,.0015,.008,.9,rad=.008,bone="head",nx=8,ny=1)
                tube("web",[fr.w(s*(skull+.012),.0,mid+.02),fr.w(s*(ear-.012),-.06,.03),fr.w(s*.045,-.105,fz-.035),fr.w(0,-.121,fz-.022)],.0045,"head",2)
                tube("web",[fr.w(s*(skull+.012),.0,mid-.05),fr.w(s*(ear-.008),-.05,-.01),fr.w(s*(ear-.014),-.068,.028)],.004,"head",2)
            stick("hard",HS,fr,0,.098,.046,.044,.010,1,.004,.001,.6,rad=.01,bone="head"); stick("hard",HS,fr,0,.10,.026,.026,.012,1,.004,.010,.2,rad=.01,bone="head")
            stick("agent",HS,fr,0,.075,.055,.035,.0025,-1,.001,.001,1,rad=.008,bone="head")
            tf=Frame(fr.w(0,0,mid),fr.x,-fr.f,fr.u); stick("team",HS,tf,0,0,.05,.05,.0025,1,.001,.001,1,rad=.01,bone="head")
            stick("vest",HS,fr,0,.04,.09,.05,.018,-1,.007,.001,.8,rad=.01,bone="head",seg=2)
            goggles(.004,fz+.006,-.02,.156,.06); strap(.012,.010,HS,.001); headset(); neckwrap("mask",nz+.022,.036,.0035,.006)
    if kind=="visor":
        box("rubber",fr,0,.004,fz+.006,.162,.048,.026,.010,(0,0,0),"head",6,2); box("lens",fr,0,.005,fz+.012,.154,.034,.022,.008,(0,0,0),"head",6,2); box("glow",fr,0,-.0155,fz+.0235,.11,.003,.004,.001,bone="head",bend=6)
        strap(.006,.010,HB,.004); headset(); neckwrap("scarf",nz+.022,.038,.004,.007)
    O.remove(sko)
for a,k in AG.items(): tagged("head_"+a,lambda:do_head(a,k))
bpy.ops.wm.save_as_mainfile(filepath=OUT+"/stage2.blend"); log("saved",len(O))
