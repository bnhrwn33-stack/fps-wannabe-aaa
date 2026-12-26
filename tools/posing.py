import bpy,math
from mathutils import Vector,Matrix
def pose(rig,log=lambda *a:None):
    vl=bpy.context.view_layer
    vl.objects.active=rig; bpy.ops.object.mode_set(mode='POSE'); P=rig.pose.bones
    upd=lambda: vl.update()
    def rotw(name,axis,deg):
        """rotate pose bone about a world axis through its head"""
        p=P[name]; h=p.head.copy(); R=Matrix.Rotation(math.radians(deg),4,Vector(axis))
        p.matrix=Matrix.Translation(h)@R@Matrix.Translation(-h)@p.matrix; upd()
    Z=(0,0,1);X=(1,0,0);Y=(0,1,0)
    # bladed torso, head stays on target
    for s in("spine_01","spine_02","spine_03"): rotw(s,Z,-7); rotw(s,X,2.0)
    rotw("neck_01",Z,10); rotw("head",Z,10); rotw("head",X,-1); rotw("head",Y,-5); rotw("neck_01",X,3)
    rotw("clavicle_l",Z,-10)
    # legs : staggered athletic stance
    rotw("thigh_l",X,-15); rotw("calf_l",X,24); rotw("foot_l",X,-9)
    rotw("thigh_r",X,6); rotw("calf_r",X,16); rotw("foot_r",X,-14); rotw("thigh_r",Z,-14)
    def aim(bone,frm,to):
        p=P[bone]; q=(frm.normalized()).rotation_difference(to.normalized()); h=p.head.copy()
        p.matrix=Matrix.Translation(h)@q.to_matrix().to_4x4()@Matrix.Translation(-h)@p.matrix; upd()
    def ik(side,wrist,pole):
        u,l,h=P["upperarm_"+side],P["lowerarm_"+side],P["hand_"+side]
        S=u.head.copy();a=(l.head-u.head).length;c=(h.head-l.head).length
        n=wrist-S;D=min(n.length,a+c-.003);n.normalize();ca=max(-1,min(1,(a*a+D*D-c*c)/(2*a*D)));sa=math.sqrt(1-ca*ca)
        po=(pole-n*pole.dot(n)).normalized();E=S+(n*ca+po*sa)*a
        log("ik",side,"reach",round((wrist-S).length,3),"of",round(a+c,3))
        aim("upperarm_"+side,l.head-u.head,E-S); aim("lowerarm_"+side,h.head-l.head,S+n*D-E)
    G=Vector((-.095,-.235,1.445))            # weapon origin
    wr=G+Vector((-.022,-.02,-.095)); wl=G+Vector((.045,-.27,-.075))
    ik("r",wr,Vector((-.75,.15,-1))); ik("l",wl,Vector((.55,.0,-1)))
    def frame(side):
        w=P["hand_"+side].head; m=P["middle_01_"+side].head; i=P["index_01_"+side].head; p=P["pinky_01_"+side].head
        F=(m-w).normalized(); A=(i-p); A=(A-F*A.dot(F)).normalized(); return Matrix((F,A,F.cross(A))).transposed()
    def orient(side,F,A):
        F=Vector(F).normalized();A=Vector(A);A=(A-F*A.dot(F)).normalized()
        R=Matrix((F,A,F.cross(A))).transposed()@frame(side).transposed()
        p=P["hand_"+side];h=p.head.copy();p.matrix=Matrix.Translation(h)@R.to_4x4()@Matrix.Translation(-h)@p.matrix;upd()
    # F = wrist->knuckles, A = pinky->index
    orient("r",(.12,-1,-.10),(-.1,-.1,1)); orient("l",(-.42,-.85,.12),(-.75,-.6,.2)) if False else orient("l",(-.30,-1,.16),(.95,-.30,.45))
    def curl(side,ang,thumb):
        for f in("index","middle","ring","pinky"):
            for k in range(3):
                n=f"{f}_0{k+1}_{side}"; w=frame(side); ax=w.col[1]
                # curl toward the palm: test both signs once
                p=P[n];fl=ang[f][k]; pal=PALM[side]
                rotw(n,ax,fl*pal)
        for k,(ax,a) in enumerate(thumb):
            w=frame(side); v=w@Vector(ax); rotw(f"thumb_0{k+1}_{side}",v,a)
    # sign so fingers bend toward the thumb side of the palm
    PALM={}
    for s in"lr":
        w=frame(s); th=P["thumb_03_"+s].tail-P["hand_"+s].head; n=w.col[2]; side=1 if th.dot(n)>0 else -1
        F=w.col[0];A=w.col[1]; r=Matrix.Rotation(math.radians(30),3,A)@F
        PALM[s]=1 if (r-F).dot(n*side)>0 else -1; log("palm",s,[round(x,2) for x in n*side])
    g1=dict(index=(18,35,20),middle=(62,68,40),ring=(66,70,42),pinky=(68,70,42))
    g2=dict(index=(40,48,28),middle=(44,50,30),ring=(48,50,30),pinky=(50,50,30))
    curl("r",g1,[((0,1,0),18*PALM["r"]),((0,1,0),14*PALM["r"]),((0,1,0),18*PALM["r"])])
    curl("l",g2,[((0,1,0),10*PALM["l"]),((0,1,0),8*PALM["l"]),((0,1,0),10*PALM["l"])])
    bpy.ops.object.mode_set(mode='OBJECT')
    J={n:list(P[n].head) for n in("upperarm_l","lowerarm_l","hand_l","upperarm_r","lowerarm_r","hand_r","thigh_l","calf_l","foot_l","thigh_r","calf_r","foot_r","neck_01","head","pelvis")}
    
    return J,G
