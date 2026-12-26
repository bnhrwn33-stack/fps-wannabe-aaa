import numpy as np,sys
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
X='dl_assets/x/'
SK=dict(rush="young_caucasian_male/young_lightskinned_male_diffuse",ember="young_african_male/young_darkskinned_male_diffuse",seeker="young_caucasian_male2/young_lightskinned_male_diffuse2",veil="young_asian_female/young_lightskinned_female_diffuse3",warden="middleage_african_male/middleage_darkskinned_male_diffuse",surge="young_asian_male/young_lightskinned_male_diffuse3",frost="young_caucasian_female/young_lightskinned_female_diffuse",volt="young_african_male/young_darkskinned_male_diffuse")
BR=dict(rush=1,ember=3,seeker=4,veil=5,warden=2,surge=6,frost=7,volt=1); HA=dict(rush="short02",seeker="short01",surge="short04",volt="short03")
EY=dict(rush="green",ember="brown",seeker="blue",veil="brown",warden="brown",surge="brown",frost="ice",volt="brownlight")
HC=dict(rush=(46,31,20),ember=(18,14,12),seeker=(78,56,36),veil=(18,15,16),warden=(26,22,20),surge=(20,17,16),frost=(150,120,84),volt=(16,13,12))
ST=dict(rush=.78,ember=.45,seeker=.62,veil=0,warden=.8,surge=.38,frost=0,volt=.5)
def g(x,s): return np.exp(-(x/s)**2)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def make(a):
    rs=np.random.RandomState(len(a)*7+ord(a[0])); z=dict(np.load(f'work/head_{a}.npz')); P,U,T=z['skin_p'],z['skin_u'],z['skin_t']
    e=z['eye_p']; xm=e[:,0].mean(); eL=e[e[:,0]>xm].mean(0); eR=e[e[:,0]<=xm].mean(0); C=(eL+eR)/2; x=(eL-eR)/np.linalg.norm(eL-eR); up=np.array([0,0,1.]); up-=x*(up@x); up/=np.linalg.norm(up); f=np.cross(x,up); L=(P-C)@np.stack([x,up,f]).T
    im=Image.open(X+'skins/'+SK[a]+'.png').convert('RGB'); S=2048
    face=np.asarray(im.crop((int(.636*S),int((1-.822)*S),int(.998*S),int((1-.145)*S))).resize((548,1024),Image.LANCZOS)).astype(float)
    pm=np.full((1024,548,3),np.nan); q=np.stack([(U[:,0]-.636)/.362*548,(1-(U[:,1]-.145)/.677)*1024],1); isf=(U[:,0]>.636)&(U[:,1]>.145)&(U[:,1]<.822)
    for t in T[isf[T].all(1)]:
        p=q[t]; x0,y0=np.floor(p.min(0)).astype(int); x1,y1=np.ceil(p.max(0)).astype(int)+1; x0=max(x0-1,0);y0=max(y0-1,0);x1=min(x1+1,548);y1=min(y1+1,1024)
        d=(p[1,1]-p[2,1])*(p[0,0]-p[2,0])+(p[2,0]-p[1,0])*(p[0,1]-p[2,1])
        if abs(d)<1e-9 or x1<=x0 or y1<=y0: continue
        X_,Y_=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5); b0=((p[1,1]-p[2,1])*(X_-p[2,0])+(p[2,0]-p[1,0])*(Y_-p[2,1]))/d; b1=((p[2,1]-p[0,1])*(X_-p[2,0])+(p[0,0]-p[2,0])*(Y_-p[2,1]))/d; b2=1-b0-b1; m=(b0>-.08)&(b1>-.08)&(b2>-.08)
        v=b0[...,None]*L[t[0]]+b1[...,None]*L[t[1]]+b2[...,None]*L[t[2]]; pm[y0:y1,x0:x1][m]=v[m]
    ok=~np.isnan(pm[...,0]); p=np.nan_to_num(pm,nan=9.); ax=np.abs(p[...,0]); py=p[...,1]; pz=p[...,2]
    n1=rs.rand(1024,548); n2=np.asarray(Image.fromarray((rs.rand(256,137)*255).astype('u1')).resize((548,1024),Image.BICUBIC))/255.; n3=np.asarray(Image.fromarray((rs.rand(32,18)*255).astype('u1')).resize((548,1024),Image.BICUBIC))/255.
    hc=np.array(HC[a],float); st=ST[a]
    if st:
        low=-.040+np.clip((ax-.028)/.045,0,1)*.045; m=ss(low+.006,low-.008,py)*ss(-.165,-.120,py)*ss(-.115,-.075,pz)
        m*=1-.96*g(ax,.026)*g(py+.070,.0085)*(pz>-.02); m*=1-.75*g(ax-.036,.011)*g(py+.058,.012)
        w=np.clip(m*st*(.30+.95*n1*(.45+.8*n2))*(.75+.5*n3),0,.92)[...,None]; face=face*(1-w)+hc*w
    if a not in('veil','frost'):
        h=ss(.040,.058,py+.018*g(ax-.055,.02)*0)*1.; back=ss(-.085,-.115,pz)*ss(-.075,-.03,py); side=ss(.0,.02,py)*ss(-.05,-.075,pz); m=np.maximum(np.maximum(h*ss(.02,-.02,pz-.0+0*py)*1.,ss(.062,.075,py)),np.maximum(back,side))
        w=np.clip(m*(.62+.5*n1*n2),0,.93)[...,None]; face=face*(1-w)+hc*w
    # grime and sun, weathering
    w=(.16*ss(.45,.9,n3)*(.6+.6*n2))[...,None]; face=face*(1-w)+np.array([88,70,52.])*w
    face*=(1-.16*g(ax-.031,.017)*g(py-.001,.013)*(pz>-.03))[...,None]
    A=Image.new('RGBA',(1024,1024),(*[int(v) for v in np.median(face[ok],0)],255)); A.paste(Image.fromarray(np.clip(face,0,255).astype('u1')),(0,0))
    A.paste(im.crop((int(.235*S),int((1-.978)*S),int(.516*S),int((1-.870)*S))).resize((472,181),Image.LANCZOS),(552,0))
    def card(path,size,pos,tint=None,solid=False):
        c=Image.open(path).convert('RGBA').resize(size,Image.LANCZOS); v=np.asarray(c).astype(float)
        if tint is not None: l=v[...,:3].mean(2); k=l[v[...,3]>90]; l=l/max(k.mean() if k.size else 128,20); v[...,:3]=np.clip(np.array(tint)*np.clip(l,.35,1.9)[...,None],0,255)
        if solid: bgd=v[...,3:]/255; v[...,:3]=v[...,:3]*bgd+np.array([222,212,205])*(1-bgd); v[...,3]=255
        A.paste(Image.fromarray(v.astype('u1'),'RGBA'),pos)
    card(X+'eyes/materials/%s_eye.png'%EY[a],(160,160),(552,188),None,True); card(X+'eyebrows/eyebrow%03d/eyebrow%03d.png'%(BR[a],BR[a]),(300,300),(716,188),hc*.75+30); card(X+'eyelashes/eyelashes02/eyelashes02.png',(160,160),(552,352),(12,10,9))
    if a in HA: card(X+f'hair/{HA[a]}/{HA[a]}_diffuse.png',(472,472),(552,552),np.array(hc)*1.15)
    A.save(f'work/atlas_{a}.webp',quality=84,exact=True,method=5); return a
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex: print(list(ex.map(make,SK)))
