"""Tileable map surfaces (albedo + normal), generated from scratch with numpy.
usage: python map_textures.py OUT_DIR [name ...]     albedo is near-neutral: the game tints it per wall."""
import sys,os,numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter,map_coordinates
from PIL import Image,ImageDraw,ImageFont
S=1024
Y,X=np.mgrid[0:S,0:S].astype(np.float32); U,V=(X+.5)/S,(Y+.5)/S
def nz(seed,lo=2,hi=400,beta=1.8,ax=1.,ay=1.):
    """periodic spectral noise, mean 0, std 1"""
    r=np.random.RandomState(seed); f=np.fft.rfft2(r.normal(size=(S,S))); ky=np.fft.fftfreq(S,1/S)[:,None]*ay; kx=np.fft.rfftfreq(S,1/S)[None]*ax
    k=np.hypot(kx,ky); m=np.where((k>=lo)&(k<=hi),np.maximum(k,1e-3)**(-beta/1.),0); o=np.fft.irfft2(f*m,s=(S,S)); o-=o.mean(); return (o/o.std()).astype(np.float32)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def blur(a,s): return gaussian_filter(a,s,mode='wrap')
def warp(a,dx,dy): return map_coordinates(a,[(Y+dy)%S,(X+dx)%S],order=1,mode='grid-wrap')
def cells(seed,n,jit=1.,sx=1.,wx=0,wy=0):
    """periodic Voronoi: F1, F2, id"""
    r=np.random.RandomState(seed); p=r.rand(n,2); q=np.concatenate([p+[i,j] for i in(-1,0,1) for j in(-1,0,1)]); t=cKDTree(q*[sx,1]); d,i=t.query(np.stack([(U+wx/S)*sx,V+wy/S],-1).reshape(-1,2),k=2); return d[:,0].reshape(S,S).astype(np.float32),d[:,1].reshape(S,S).astype(np.float32),(i[:,0]%n).reshape(S,S),r
def cracks(seed,n,w,mask=1.):
    a,b,_,_=cells(seed,n,wx=nz(seed+1,3,60,1.5)*9,wy=nz(seed+2,3,60,1.5)*9); return (1-sm(0,w,b-a))*mask
def drips(seed,dens=.5):
    a=nz(seed,2,200,.9,1.,14.); return np.clip(a-dens,0,3)
class T:
    def __init__(s,c): s.c=np.ones((S,S,3),np.float32)*np.array(c,np.float32); s.h=np.zeros((S,S),np.float32)
    def mix(s,c,m): m=np.clip(m,0,1)[...,None]; s.c=s.c*(1-m)+np.array(c,np.float32)*m
    def mul(s,k): s.c*=np.asarray(k)[...,None] if np.ndim(k)==2 else np.array(k,np.float32)
def rects(t,L,col,rnd,gap=2,bev=3,hue=.03,val=.12,tilt=.0):
    """list of (x0,y0,x1,y1) px laid out periodically; returns mask,id"""
    M=np.zeros((S,S),np.float32); I=np.zeros((S,S),np.int32); D=np.zeros((S,S),np.float32); K=np.ones((S,S,3),np.float32); H=np.zeros((S,S),np.float32)
    wx,wy=nz(901,8,120,1.4)*1.3,nz(902,8,120,1.4)*1.3
    for i,(x0,y0,x1,y1) in enumerate(L):
        for ox in((0,S) if x0<0 else (0,-S) if x1>S else (0,)):
            a,b=int(max(0,x0+ox-4)),int(min(S,x1+ox+4)); c,d=int(max(0,y0-4)),int(min(S,y1+4))
            if b<=a: continue
            xx,yy=X[c:d,a:b]+wx[c:d,a:b],Y[c:d,a:b]+wy[c:d,a:b]; e=np.minimum(np.minimum(xx-x0-ox,x1+ox-xx),np.minimum(yy-y0,y1-yy))-gap; m=sm(0,bev,e); q=m>M[c:d,a:b]
            r=np.random.RandomState(rnd*1000+i); v=1+(r.rand()-.5)*2*val; h=(r.rand(3)-.5)*2*hue; hh=(r.rand()-.5)*2*tilt+((xx-x0-ox)/(x1-x0)-.5)*(r.rand()-.5)*tilt
            M[c:d,a:b][q]=m[q]; I[c:d,a:b][q]=i+1; D[c:d,a:b][q]=e[q]; K[c:d,a:b][q]=v*(1+h); H[c:d,a:b][q]=hh[q]
    return M,I,D,K,H
def font(sz):
    for f in("C:/Windows/Fonts/ARIALNB.TTF","C:/Windows/Fonts/impact.ttf","C:/Windows/Fonts/arialbd.ttf"):
        if os.path.exists(f): return ImageFont.truetype(f,sz)
def text(items):
    im=Image.new("L",(S,S),0); d=ImageDraw.Draw(im)
    for s,x,y,sz in items: d.text((x,y),s,255,font=font(sz),anchor="mm")
    return np.asarray(im,np.float32)/255
def stone_grain(seed): return nz(seed,20,400,.7)*.5+nz(seed+1,60,500,.1)*.5
# ------------------------------------------------------------------ surfaces
def plaster():
    t=T((.86,.83,.77)); big=nz(1,1,8,1.6); mid=nz(2,5,60,1.5); fine=nz(3,40,400,.6); trowel=nz(4,6,160,1.3,1.,3.)
    t.h=mid*1.3+trowel*1.1+fine*.55; t.mul(1+big*.045+mid*.03+fine*.018+trowel*.018)
    edge=nz(5,3,70,1.55); m=sm(2.25,2.35,edge+big*.25)                      # fallen render shows mud brick
    ry=S/22; row=np.floor(Y/ry); bx=((X+(row%2)*46)/93)%1; by=(Y/ry)%1; mort=np.minimum(np.minimum(bx,1-bx)*93,np.minimum(by,1-by)*ry); br=sm(1.5,5,mort)
    base=np.stack([.68+.05*fine,.59+.04*fine,.49+.03*fine],-1)*(.72+.28*br)[...,None]; t.c=t.c*(1-m[...,None])+base*m[...,None]; t.h=t.h*(1-m)+(br*3-9+fine*1.2)*m
    rim=sm(2.13,2.25,edge+big*.25)*(1-m); t.mul(1+rim*.10); ck=cracks(11,16,.004,sm(.2,1.1,nz(14,2,9,1.4))); t.mix((.36,.31,.25),ck*.75); t.h-=ck*4
    t.mul(1-np.clip(drips(15,.9)*.05,0,.16)); return t,1.6
def brick():
    t=T((.62,.58,.52)); fine=stone_grain(21); R=24; C=9; L=[]
    for j in range(R):
        for i in range(-1,C): x=(i+(j%2)*.5+(0 if j%2 else 0))*S/C; L.append((x,j*S/R,x+S/C,(j+1)*S/R)) if x+S/C>0 and x<S and not(i==-1 and j%2==0) else None
    M,I,D,K,H=rects(t,L,0,3,gap=3.2,bev=5,hue=.035,val=.15,tilt=2.2); chip=sm(.9,1.6,nz(23,14,120,1.1))*sm(14,2,D)
    face=np.array([.90,.76,.66],np.float32)*K*(1+fine*.05+nz(24,4,40,1.2)*.05)[...,None]; dark=(np.random.RandomState(4).rand(R*C+R+2)>.86)[I%(R*C)]; face*=(1-.26*dark)[...,None]
    t.mul(1+fine*.06); m=(M*(1-chip*.8))[...,None]; t.c=t.c*(1-m)+face*m; t.h=M*7*(1-chip*.6)+H*M+fine*(.8+.3*M)+nz(25,30,200,.7)*.6*M
    eff=sm(1.0,2.2,nz(26,2,40,1.5)); t.mix((.88,.86,.82),eff*.45); t.mul(1-np.clip(drips(27,1.0)*.05,0,.15)); return t,1.4
def concrete():
    t=T((.80,.80,.785)); big=nz(31,1,10,1.5); mid=nz(32,6,80,1.2); f=nz(33,60,480,.3); t.mul(1+big*.05+mid*.035+f*.02); t.h=mid*.7+f*.45+big*.5
    a,_,i,r=cells(34,900); rad=(r.rand(900)**3*.0055+.0008)[i]; hole=1-sm(rad*.6,rad,a); t.mul(1-hole*.5); t.h-=hole*4
    for p,ax in((0,X),(S/2,X),(0,Y)):
        d=np.abs((ax-p+S/2)%S-S/2)+nz(35,20,120,1)*.35; t.mul(1-(1-sm(1.6,4,d))*.45); t.h-=(1-sm(1.5,5,d))*7; t.mul(1-(1-sm(4,40,d))*.05)
    for x in(.09,.41,.59,.91):
        for y in(.16,.5,.84):
            d=np.hypot(X-x*S,Y-y*S); t.mul(1-(1-sm(6.5,8.5,d))*.42); t.h-=(1-sm(6,9,d))*9; t.mul(1-np.exp(-((X-x*S)/4)**2)*sm(0,8,Y-y*S)*np.exp(-np.clip(Y-y*S,0,None)/60)*.16)
    ck=cracks(37,9,.0028,sm(.4,1.2,nz(38,2,8,1.4))); t.mul(1-ck*.55); t.h-=ck*4; t.mul(1-np.clip(drips(39,.7)*.06,0,.22)); return t,1.5
def metal():
    t=T((.84,.86,.875)); n=10; x=(U*n)%1; prof=sm(.10,.20,x)-sm(.60,.70,x); t.h=prof*26+nz(41,2,14,1.6)*1.2+nz(42,60,400,.4)*.15
    t.mul(.93+.09*prof+nz(43,2,60,1.3)*.02); sc=np.clip(nz(44,20,400,.5,1.,18.)-1.9,0,1); t.mix((.95,.96,.97),sc*.5)
    for y in(.12,.62):
        for k in range(n):
            d=np.hypot(X-(k+.40)*S/n,Y-y*S); b=1-sm(5,7,d); t.h+=b*5; t.mul(1-(1-sm(7,10,d))*.3+b*.25); t.mix((.52,.36,.25),np.exp(-((X-(k+.40)*S/n)/3.2)**2)*sm(4,12,Y-y*S)*np.exp(-np.clip(Y-y*S,0,None)/55)*.5)
    d=np.abs(Y-.985*S); t.mul(1-(1-sm(2,5,d))*.5); t.h-=(1-sm(2,5,d))*8; ru=sm(1.7,2.3,nz(46,3,120,1.2)+.5*sm(.86,1,V)); t.mix((.50,.32,.21),ru*.8); t.h-=ru*1.2; t.mul(1-np.clip(drips(47,.8)*.05,0,.2)); return t,1.0
def rust():
    t=T((.83,.81,.78)); f=stone_grain(51); m=nz(52,2,140,1.35); r=sm(.75,1.15,m); r2=sm(1.35,1.9,m); t.mul(1+nz(53,2,30,1.4)*.04+f*.015)
    rc=np.stack([.60+.09*f+.05*m,.38+.06*f,.24+.03*f],-1); t.c=t.c*(1-r[...,None])+rc*r[...,None]; t.mix((.30,.20,.15),r2*.7); t.h=-r*2.2+r*f*1.6+f*.12+sm(.62,.75,m)*(1-r)*1.4
    for y in(.0,.62):
        d=np.abs((Y-y*S+S/2)%S-S/2); t.h+=(1-sm(9,12,d))*4; t.mul(1-(1-sm(2,4,np.abs(d-12)))*.35)
        for k in range(16): q=np.hypot(X-(k+.5)*S/16,(Y-y*S+S/2)%S-S/2); b=1-sm(4.5,6.5,q); t.h+=b*6; t.mul(1+b*.08-(1-sm(6,9,q))*.2*(1-b))
    d=np.abs((X+S/2)%S-S/2); t.h-=(1-sm(1.5,4,d))*6; t.mul(1-(1-sm(1.5,4,d))*.45); st=np.clip(drips(57,.6),0,1.6); t.mix((.52,.36,.26),st*.22); return t,1.1
def framed_metal(kind):
    t=T((.85,.86,.865)); n=14; u=np.clip((U-.045)/.91,0,1); x=(u*n)%1; prof=sm(.06,.22,x)-sm(.56,.72,x); inside=sm(.040,.048,np.minimum(np.minimum(U,1-U),np.minimum(V,1-V)*.9)); t.h=prof*30*inside+(1-inside)*30+nz(61,2,12,1.6)*1.5
    t.mul((.86+.14*prof)*inside+(1-inside)*.93); e=np.minimum(np.minimum(U,1-U),np.minimum(V,1-V)); t.mul(1-.45*np.exp(-((e-.052)/.008)**2)); t.mul(1-.4*(1-sm(0,.004,e)))
    for cx in(0,1):
        for cy in(0,1):
            a,b=np.abs(U-cx),np.abs(V-cy); m=((a<.062)&(b<.062)).astype(np.float32); m=blur(m,1.2); t.mix((.60,.61,.62),m*.6); t.h+=m*8; o=1-sm(.75,1,np.hypot((a-.031)/.016,(b-.031)/.011)); t.mul(1-o*.85); t.h-=o*20
    tx=text([("FPS-WAN",512,430,150),("MAX GROSS 30480 KG",512,540,58),("TARE 3900 KG",512,600,44)]); tx*=sm(-1.9,-1.0,nz(63,8,300,.8)); t.mix((.97,.97,.95),tx*.88)
    f=stone_grain(64); m=nz(65,2,140,1.3)+1.1*np.exp(-e/.03)*.55+.5*sm(.85,1,V); r=sm(1.75,2.15,m); rc=np.stack([.54+.09*f,.33+.06*f,.21+.03*f],-1); t.c=t.c*(1-r[...,None])+rc*r[...,None]; t.h-=r*1.5
    t.mix((.50,.34,.24),np.clip(drips(66,1.0),0,1.5)*.2); t.mul(1+nz(67,2,50,1.3)*.03); return t,.9
def container(): return framed_metal("container")
def barrel():
    t=T((.85,.86,.865));
    for y in(.33,.66): d=(V-y)/.022; t.h+=np.exp(-d*d)*34; t.mul(1+.06*np.exp(-d*d)); t.mul(1-.18*np.exp(-((V-y-.045)/.012)**2))
    t.h+=nz(71,2,10,1.6)*2.5; e=np.minimum(V,1-V); t.mul(1-.5*(1-sm(.0,.02,e)))
    tx=text([("FPS-W",256,512,120),("FLAMMABLE",768,500,74),("200 L",768,560,50)])*sm(-1.7,-.9,nz(73,8,300,.8)); t.mix((.97,.96,.93),tx*.85)
    f=stone_grain(74); m=nz(75,2,140,1.3)+.9*np.exp(-e/.05); r=sm(1.6,2.1,m); t.c=t.c*(1-r[...,None])+np.stack([.54+.09*f,.33+.06*f,.21+.03*f],-1)*r[...,None]; t.h-=r*1.4; t.mix((.45,.33,.25),np.clip(drips(76,1.0),0,1.5)*.2); return t,.9
def grainy(seed,vert=False):
    """wood grain running along x (or y)"""
    a=(1.,16.) if not vert else (16.,1.); ax,ay=(a[1],a[0]) if not vert else (a[1],a[0])
    lo=nz(seed,2,120,1.1,ax=10. if not vert else 1.,ay=1. if not vert else 10.); hi=nz(seed+1,30,900,.5,ax=26. if not vert else 1.,ay=1. if not vert else 26.); ring=np.sin(lo*3.2+(V if not vert else U)*2*np.pi*34); return lo,hi,ring
def planks(t,n,seed,vert=False,gap=2.6,val=.16,region=1.,nails=True):
    A,B=(V,U) if not vert else (U,V); r=np.random.RandomState(seed); row=np.floor(A*n).astype(int)%n; lo,hi,ring=grainy(seed+5,vert); sh=(r.rand(n)*S).astype(int)[row]
    def sf(a): return a[Y.astype(int),(X.astype(int)+sh)%S] if not vert else a[(Y.astype(int)+sh)%S,X.astype(int)]
    lo,hi,ring=sf(lo),sf(hi),sf(ring); k=(1+(r.rand(n)-.5)*2*val)[row]; w=(1+(r.rand(n)-.5)*.10)[row]
    col=np.stack([.90*k,.775*k*w,.60*k*w*w],-1)*(1+lo*.055+hi*.06+ring*.045)[...,None]; h=lo*.8+hi*1.0+ring*.5
    for q in range(n*2):                                              # knots
        cx,cy=r.rand(),(r.randint(n)+.25+.5*r.rand())/n; p,o=(U,V) if not vert else (V,U); d=np.hypot(((p-cx+.5)%1-.5)*.55,(o-cy))*S; kn=np.exp(-(d/6.5)**2); rg=np.exp(-(d/20)**2)*np.sin(d*1.1)*.5; col*=(1-.55*kn+rg*.16)[...,None]; h+=rg*1.2-kn*1.5
    d=np.minimum((A*n)%1,1-(A*n)%1)*S/n; g=1-sm(gap*.6,gap*1.9,d+nz(seed+9,10,120,1.)*.6); col*=(1-.80*g)[...,None]; h=h-g*13-(1-sm(0,9,d))*1.6
    if nails:
        for i in range(n):
            for c in(.03,.53):
                for o in(.28,.72):
                    a,b=((c,(i+o)/n) if not vert else ((i+o)/n,c)); q=np.hypot(X-a*S,Y-b*S); m=1-sm(2.8,4.3,q); col=col*(1-m[...,None])+np.array([.36,.33,.31])*m[...,None]; col*=(1-.3*np.exp(-(q/9)**2)*(1-m))[...,None]; h-=m*2
    return col.astype(np.float32),h.astype(np.float32)
def neutral(c,k): l=c.mean(-1,keepdims=True); return c*(1-k)+l*k
def wood():
    t=T((1,1,1)); t.c,t.h=planks(t,10,81); t.c=neutral(t.c,.5); t.mix((.66,.64,.60),sm(.6,2.2,nz(83,2,40,1.4))*.45); t.mul(1-np.clip(drips(84,1.)*.04,0,.12)); return t,1.3
def crate_(top):
    t=T((1,1,1)); c0,h0=planks(t,7,91 if not top else 191,vert=False,val=.12,nails=False); cH,hH=planks(t,8,92,val=.10,nails=False,gap=0); cV,hV=planks(t,8,93,vert=True,val=.10,nails=False,gap=0)
    c=c0*.80; h=h0-34; w=.125; sh=np.zeros((S,S),np.float32)
    def lay(m,cc,hh,lv,edge):
        nonlocal c,h
        s=blur(m,9); s=np.roll(s,(5,2),(0,1)); c*= (1-.55*np.clip(s-m,0,1))[...,None]; mm=m[...,None]; b=(1-sm(0,3.5,edge)); c=c*(1-mm)+cc*(1-.35*b)[...,None]*mm; h=h*(1-m)+(hh+lv-b*5)*m
    def box(x0,y0,x1,y1): e=np.minimum(np.minimum(U-x0,x1-U),np.minimum(V-y0,y1-V))*S; return e
    if not top:
        for sg in(1,-1):                                               # diagonal brace, real board with its own grain
            a=np.arctan2(1,sg); p=(U-.5)*np.cos(a)+(V-.5)*np.sin(a); q=-(U-.5)*np.sin(a)+(V-.5)*np.cos(a); e=(.052-np.abs(q))*S; g=map_coordinates(cH.mean(-1),[((q+.31*sg+1)%1)*S,((p+1)%1)*S],order=1,mode='grid-wrap'); gh=map_coordinates(hH,[((q+.31*sg+1)%1)*S,((p+1)%1)*S],order=1,mode='grid-wrap'); lay(sm(0,2,e),np.stack([g*1.18,g*1.0,g*.78],-1),gh,-16 if sg>0 else -8,e)
    else:
        e=box(.44,.0,.56,1.); lay(sm(0,2,e),cV,hV,-14,e)
    for bb,cc,hh in((box(-.1,0,1.1,w),cH,hH),(box(-.1,1-w,1.1,1),cH,hH),(box(0,w+.002,w,1-w-.002),cV*.96,hV),(box(1-w,w+.002,1,1-w-.002),cV*1.03,hV)): lay(sm(0,2,bb),cc,hh,0,bb)
    for a in(.035,.09,.91,.965):
        for q in(.035,.09,.91,.965): d=np.hypot(X-a*S,Y-q*S); m=1-sm(4,5.8,d); c=c*(1-m[...,None])+np.array([.34,.32,.31])*m[...,None]; c*=(1-.35*np.exp(-(d/12)**2)*(1-m))[...,None]; h-=m*2
    if not top:
        e=box(.27,.405,.73,.595); lay(sm(0,2,e),cH*1.08,hH,4,e); st=text([("FPS-W",512,512,150)])*sm(-1.6,-.7,nz(97,10,300,.7)); c=c*(1-(st*.82)[...,None])+np.array([.16,.13,.11])*(st*.82)[...,None]
    t.c=neutral(c,.5); t.h=h; e=np.minimum(np.minimum(U,1-U),np.minimum(V,1-V))*S; wear=sm(12,0,e+nz(98,8,120,1.)*4); t.mix((.90,.86,.79),wear*.30); t.mul(1+nz(99,2,14,1.4)*.045); return t,.75
def crate(): return crate_(False)
def crateTop(): return crate_(True)
def pebbles(t,seed,n,rmin,rmax,cols,hk,cover=1.):
    a,b,i,r=cells(seed,n,wx=nz(seed+1,8,120,1.)*2,wy=nz(seed+2,8,120,1.)*2); R=(rmin+(rmax-rmin)*r.rand(n)**2.2)*(r.rand(n)<cover); d=a*S; q=R[i]; m=1-sm(.72,1.,d/np.maximum(q,.01)); dome=np.sqrt(np.clip(1-(d/np.maximum(q,.01))**2,0,1)); c=np.array(cols)[r.randint(len(cols),size=n)]*(1+(r.rand(n,1)-.5)*.28)
    s=np.roll(blur(m,2.5),(2,2),(0,1)); t.mul(1-.35*np.clip(s-m,0,1)); mm=(m*(q>.4))[...,None]; t.c=t.c*(1-mm)+(c[i]*(.82+.22*dome)[...,None])*mm; t.h=np.maximum(t.h,t.h*(1-m)+dome*q*hk*m)
def sand():
    t=T((.90,.84,.73)); big=nz(101,1,8,1.6); rp=nz(102,8,46,1.6,1.,2.6); f=nz(103,80,500,.1); m=nz(104,6,70,1.2); t.h=rp*2.0+m*1.5+f*.75; t.mul(1+big*.04+rp*.025+m*.03+f*.055)
    t.mix((.74,.66,.55),sm(.5,1.8,nz(105,2,30,1.4))*.35); pebbles(t,106,2600,.8,3.6,[(.80,.74,.64),(.62,.57,.50),(.90,.86,.78),(.55,.49,.43)],1.3,.75); pebbles(t,109,130,3,8.5,[(.74,.68,.59),(.60,.55,.49)],1.1,.7); return t,1.5
def ashlar(seed,rows,cols):
    r=np.random.RandomState(seed); L=[]; y=0.; hs=r.rand(rows)*.5+.75; hs/=hs.sum()
    for j in range(rows):
        ws=r.rand(cols)*.8+.6; ws/=ws.sum(); x=-r.rand()*ws[0]
        for w in ws: L.append((x*S,y*S,(x+w)*S,(y+hs[j])*S)); x+=w
        y+=hs[j]
    return L
def stone_(moss):
    t=T((.50,.485,.44)); f=stone_grain(111); M,I,D,K,H=rects(t,ashlar(112,6,4),0,7,gap=3.5,bev=12,hue=.009,val=.11,tilt=4); mid=nz(113,5,90,1.15); pit=sm(1.2,2.2,nz(114,24,220,.8)); chip=sm(.7,1.5,nz(115,8,90,1.2))*sm(26,3,D)
    face=np.array([.86,.845,.79],np.float32)*K*(1+f*.055+mid*.065-pit*.22)[...,None]; m=(M*(1-chip*.7))[...,None]; t.mul(1+f*.1); t.c=t.c*(1-m)+face*m; t.h=M*13*(1-chip*.55)+H*M+mid*2.2*M+f*1.3-pit*2.6*M
    ck=cracks(117,8,.003,sm(.5,1.3,nz(118,2,8,1.4))); t.mul(1-ck*.5); t.h-=ck*4; li=sm(1.25,1.7,nz(119,6,120,1.05)); t.mix((.80,.82,.68),li*.40)
    if moss:
        g=nz(121,2,90,1.3)+1.15*sm(9,-1,D)+.35*np.cos((V-.95)*2*np.pi); a=sm(.55,1.15,g); tuft=nz(122,60,400,.3); c=np.stack([.40+.07*tuft,.52+.09*tuft,.25+.04*tuft],-1)*(.85+.12*nz(123,4,40,1.2))[...,None]; t.c=t.c*(1-a[...,None]*.93)+c*a[...,None]*.93; t.h+=a*(4+tuft*2.2)
    t.mul(1-np.clip(drips(124,.9)*.06,0,.2)); return t,1.3
def stone(): return stone_(False)
def moss(): return stone_(True)
def tile():
    t=T((.55,.52,.47)); n=6; L=[(i*S/n,j*S/n,(i+1)*S/n,(j+1)*S/n) for j in range(n) for i in range(n)]; f=stone_grain(131); M,I,D,K,H=rects(t,L,0,9,gap=2.6,bev=4.5,hue=.018,val=.07,tilt=1.6); v=nz(132,3,120,1.25,1.,1.8); chip=sm(1.3,1.9,nz(133,8,110,1.1))*sm(20,2,D)
    face=np.array([.90,.865,.79],np.float32)*K*(1+v*.035+f*.02)[...,None]; m=(M*(1-chip*.75))[...,None]; t.mul(1+f*.08); t.c=t.c*(1-m)+face*m; t.h=M*6*(1-chip*.7)+H*M+v*.35+f*.4*(1.4-M); ck=cracks(135,14,.0026,sm(.7,1.4,nz(136,2,7,1.4))); t.mul(1-ck*.5); t.h-=ck*3
    t.mix((.70,.62,.50),sm(.7,2.,nz(137,2,30,1.4))*.35); return t,1.4
def asphalt():
    t=T((.74,.74,.745)); big=nz(141,1,9,1.5); f=nz(142,120,512,-.2); t.mul(1+big*.055+f*.05+nz(143,6,60,1.2)*.03); t.h=f*.7+nz(144,4,40,1.4)*.9; pebbles(t,145,9000,.6,2.7,[(.86,.85,.83),(.60,.60,.61),(.74,.72,.69),(.50,.50,.52)],.9,.8)
    ck=np.maximum(cracks(147,7,.0034,sm(.1,.9,nz(148,2,8,1.4))),cracks(150,60,.0045,sm(1.2,1.9,nz(151,2,8,1.4)))); t.mul(1-ck*.62); t.h-=ck*5
    t.mix((.46,.45,.45),sm(1.5,2.3,nz(153,2,16,1.7))*.45); return t,1.3
def gravel():
    t=T((.46,.44,.41)); f=stone_grain(161); t.mul(1+f*.12); t.h=f*1.2
    pal=[(.80,.78,.74),(.66,.63,.59),(.90,.88,.83),(.72,.65,.57),(.55,.54,.53)]
    for s,n,a,b in((162,5200,2.5,6.5),(165,2300,5,11),(168,1000,8,16.5)): pebbles(t,s,n,a,b,pal,1.0,.92)
    t.mul(1+f*.045+nz(171,1,8,1.5)*.04); t.h+=f*.5; return t,1.05
def grass():
    r=np.random.RandomState(181); soil=nz(182,3,120,1.2); dens=nz(183,2,14,1.4); im=Image.new("RGB",(S,S)); a=np.stack([.50+.05*soil,.43+.045*soil,.30+.03*soil],-1); im=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)); hi=Image.new("L",(S,S),40); d=ImageDraw.Draw(im); e=ImageDraw.Draw(hi); N=30000; q=np.arange(N)/N
    for i in range(N):
        x,y=r.rand(2)*S; b=dens[int(y),int(x)]
        if b<-.9 and r.rand()<.8: continue
        k=.42+.62*q[i]*(.75+.5*r.rand()); dry=r.rand()<.13; c=(.88,.82,.50) if dry else (.60+.16*r.rand(),.80+.08*r.rand(),.38+.08*r.rand()); L=7+r.rand()*19; an=r.rand()*6.283; x1,y1=x+np.cos(an)*L,y+np.sin(an)*L; xm,ym=(x+x1)/2+(r.rand()-.5)*5,(y+y1)/2+(r.rand()-.5)*5; col=tuple(int(min(1,v*k)*255) for v in c); w=1 if r.rand()<.45 else 2
        for ox in((0,S,-S) if min(x,x1)<9 or max(x,x1)>S-9 else (0,)):
            for oy in((0,S,-S) if min(y,y1)<9 or max(y,y1)>S-9 else (0,)): p=[(x+ox,y+oy),(xm+ox,ym+oy),(x1+ox,y1+oy)]; d.line(p,col,w); e.line(p,int(60+190*q[i]),w)
    t=T((1,1,1)); t.c=np.asarray(im,np.float32)/255; t.h=np.asarray(hi,np.float32)/255*7+soil*1.2; t.mul(1+nz(187,1,8,1.5)*.05); t.c=neutral(t.c,.38)*1.12; return t,1.0
def windows():
    t,_=plaster(); t.mul(.97); r=np.random.RandomState(191)
    for j in range(4):
        for i in range(5):
            x0,y0=(i+.24)/5,(j+.20)/4; x1,y1=x0+.104,y0+.150; e=np.minimum(np.minimum(U-x0,x1-U),np.minimum(V-y0,y1-V))*S; m=sm(0,2,e); fr=sm(-9,-7,e)*(1-m); t.mix((.78,.76,.72),fr); sky=np.clip((V-y0)/(y1-y0),0,1); lit=r.rand()<.16; g=np.stack([.20+.16*(1-sky),.26+.18*(1-sky),.33+.20*(1-sky)],-1) if not lit else np.stack([.95-.1*sky,.76-.12*sky,.45-.1*sky],-1); t.c=t.c*(1-m[...,None])+g*m[...,None]
            bar=np.maximum(1-sm(2,4,np.abs(X-(x0+x1)/2*S)),1-sm(2,4,np.abs(Y-(y0*.6+y1*.4)*S)))*m; t.mix((.62,.60,.57),bar); s2=np.exp(-((X-(x0+x1)/2*S)/62)**4)*sm(0,4,Y-(y1*S+10))*np.exp(-np.clip(Y-y1*S,0,None)/36); t.mul(1-s2*.22); t.h+=fr*8-m*12
    return t,.9
def glove():
    n=88; a=np.floor(U*n)+np.floor(V*n); fx,fy=(U*n)%1,(V*n)%1; w=np.where(a%2,np.sin(fx*np.pi),np.sin(fy*np.pi)); t=T((.80,.80,.80)); v=nz(201,3,40,1.4); f=nz(202,60,480,.2); t.mul(.90+.14*w+v*.03+f*.035); t.h=w*1.5+f*.5+nz(203,3,14,1.5)*1.6; return t,.8
ALL="plaster brick concrete metal rust container barrel wood crate crateTop sand stone moss tile asphalt gravel grass windows glove".split()
BIG=set("plaster sand concrete asphalt".split())
def one(a):
    name,out=a; t,ns=globals()[name](); h=t.h; ao=np.clip(1-.055*np.clip(blur(h,7)-h,0,None)-.02*np.clip(blur(h,26)-h,0,None),.45,1.06); t.c*=ao[...,None]
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5; k=.55*ns; n=np.stack([-dx*k,dy*k,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
    c=np.clip(t.c,0,1); lin=float((c**2.2).mean()); im=Image.fromarray((c*255).round().astype(np.uint8)); nm=Image.fromarray(((n*.5+.5)*255).round().astype(np.uint8)); sz=256 if name=="glove" else 1024 if name in BIG or name.startswith("crate") or name=="container" else 768
    im.resize((sz,sz),Image.LANCZOS).save(f"{out}/{name}.map.webp",quality=78 if name!="glove" else 85,method=6); ns_=512 if name!="glove" else 256; nm.resize((ns_,ns_),Image.LANCZOS).save(f"{out}/{name}.normal.webp",quality=80,method=6)
    im.resize((256,256)).save(f"{out}/_p_{name}.png"); return name,round(lin,3),os.path.getsize(f"{out}/{name}.map.webp")//1024,os.path.getsize(f"{out}/{name}.normal.webp")//1024
if __name__=="__main__":
    out=sys.argv[1]; os.makedirs(out,exist_ok=True); names=sys.argv[2:] or ALL; tot=0
    with ProcessPoolExecutor(3,max_tasks_per_child=1) as ex:
        for r in ex.map(one,[(n,out) for n in names]): print(*r,flush=True); tot+=r[2]+r[3]
    print("KB",tot); W=Image.new("RGB",(256*5,256*4))
    for i,n in enumerate(ALL):
        p=f"{out}/_p_{n}.png"
        if os.path.exists(p): W.paste(Image.open(p),(i%5*256,i//5*256))
    W.save(f"{out}/_sheet.png")
