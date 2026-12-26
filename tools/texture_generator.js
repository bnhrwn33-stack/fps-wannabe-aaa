/* Generated the PBR texture sets in src/tex (run inside the game page). */
/* ---------- tileable noise ---------- */
var ckLat={};
function ckLattice(per,seed){
  var k=per+"_"+seed; if(ckLat[k])return ckLat[k];
  var r=seededRand(seed*7919+per*131+17),a=new Float32Array(per*per);
  for(var i=0;i<a.length;i++)a[i]=r();
  return ckLat[k]=a;
}
function ckNoise(u,v,per,seed){
  var L=ckLattice(per,seed),x=u*per,y=v*per,xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi;
  xi=((xi%per)+per)%per; yi=((yi%per)+per)%per;
  var x1=(xi+1)%per,y1=(yi+1)%per;
  fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy);
  var a=L[yi*per+xi],b=L[yi*per+x1],c=L[y1*per+xi],d=L[y1*per+x1];
  return (a+(b-a)*fx)+((c+(d-c)*fx)-(a+(b-a)*fx))*fy;
}
function ckFbm(u,v,per,oct,seed){
  var s=0,a=0.5,t=0;
  for(var i=0;i<oct;i++){ s+=a*ckNoise(u,v,per,seed+i); t+=a; a*=0.5; per*=2; }
  return s/t;
}
function ckHex(h){ return [(h>>16)&255,(h>>8)&255,h&255]; }
/* ---------- texture sets: fn(u,v,out) -> out=[r,g,b,height,rough] ---------- */
var ckSets={};
function ckCanvas(w,h){ var c=document.createElement("canvas"); c.width=w; c.height=h; return c; }
function ckTex(c,srgb,wrap){
  var t=new THREE.CanvasTexture(c);
  if(wrap!==false)t.wrapS=t.wrapT=THREE.RepeatWrapping;
  if(srgb&&THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=ck_hq()?8:2; return t;
}
function ckSet(name,size,strength,fn){
  if(ckSets[name])return ckSets[name];
  var hq=ck_hq(); if(!hq)size=Math.max(128,size>>1);
  var n=size*size,H=new Float32Array(n),o=[0,0,0,0,0];
  var cc=ckCanvas(size,size),g=cc.getContext("2d"),im=g.createImageData(size,size),D=im.data;
  var rc=ckCanvas(size,size),rg=rc.getContext("2d"),ri=rg.createImageData(size,size),R=ri.data;
  for(var y=0,i=0;y<size;y++)for(var x=0;x<size;x++,i++){
    fn(x/size,y/size,o); var j=i*4;
    D[j]=o[0];D[j+1]=o[1];D[j+2]=o[2];D[j+3]=255; H[i]=o[3];
    var r=clamp(o[4],0,1)*255; R[j]=R[j+1]=R[j+2]=r; R[j+3]=255;
  }
  g.putImageData(im,0,0); rg.putImageData(ri,0,0);
  var set={map:ckTex(cc,true),rough:null,normal:null};
  if(hq){
    var nc=ckCanvas(size,size),ng=nc.getContext("2d"),ni=ng.createImageData(size,size),N=ni.data;
    for(y=0,i=0;y<size;y++)for(x=0;x<size;x++,i++){
      var l=H[y*size+(x+size-1)%size],rr=H[y*size+(x+1)%size],
          up=H[((y+size-1)%size)*size+x],dn=H[((y+1)%size)*size+x];
      var nx=(l-rr)*strength,ny=(dn-up)*strength,q=1/Math.sqrt(nx*nx+ny*ny+1); j=i*4;
      N[j]=(nx*q*0.5+0.5)*255;N[j+1]=(ny*q*0.5+0.5)*255;N[j+2]=(q*0.5+0.5)*255;N[j+3]=255;
    }
    ng.putImageData(ni,0,0); set.normal=ckTex(nc,false); set.rough=ckTex(rc,false);
  }
  return ckSets[name]=set;
}
var CK_CAMO={
  blue:[0x46586e,0x2f3d50,0x64788e,0x1f2a38,0x8593a1],
  orange:[0x94744f,0x66492f,0xb3946a,0x40301f,0x7b7148]
};
function ckGetSet(name){
  if(ckSets[name])return ckSets[name];
  var T=Math.PI*2;
  if(name.indexOf("camo_")===0){
    var pal=CK_CAMO[name.slice(5)].map(ckHex),sd=name==="camo_blue"?11:41;
    return ckSet(name,512,2.4,function(u,v,o){
      var wx=(ckNoise(u,v,6,sd+1)-0.5)*0.16,wy=(ckNoise(u,v,6,sd+2)-0.5)*0.1;
      var a=ckFbm(u+wx,v*1+wy,4,3,sd+3),b=ckFbm(u+wy,v+wx,5,3,sd+8),c=ckFbm(u+wx,v+wx,9,2,sd+14);
      var p=pal[0]; if(a>0.56)p=pal[1]; if(b>0.6)p=pal[2]; if(c>0.66)p=pal[3]; if(c<0.27)p=pal[4];
      var weave=(Math.sin(u*T*128)*0.5+0.5)*(Math.sin(v*T*128)*0.5+0.5);
      var rip=((u*32)%1<0.12||(v*32)%1<0.12)?1:0;
      var wear=ckFbm(u,v,16,2,sd+20),fold=Math.abs(ckFbm(u,v,5,3,sd+25)-0.5)*2;
      var k=0.84+wear*0.26-weave*0.07+rip*0.05-(1-Math.min(1,fold*5))*0.09;
      o[0]=p[0]*k;o[1]=p[1]*k;o[2]=p[2]*k;
      o[3]=weave*0.22+rip*0.3+Math.min(1,fold*3)*1.1; o[4]=0.86+wear*0.14;
    });
  }
  if(name==="cordura") return ckSet(name,512,2.2,function(u,v,o){
    var a=Math.floor(u*96)+Math.floor(v*96),over=a%2,fx=(u*96)%1,fy=(v*96)%1;
    var w=over?Math.sin(fx*Math.PI):Math.sin(fy*Math.PI);
    var n=ckFbm(u,v,10,4,60),d=ckFbm(u,v,3,3,66),k=150+w*46+n*46-Math.max(0,d-0.55)*160;
    o[0]=k;o[1]=k*0.985;o[2]=k*0.95;o[3]=w*0.75+n*0.5;o[4]=0.78+n*0.22;
  });
  if(name==="knit") return ckSet(name,256,3,function(u,v,o){
    var r=Math.abs(Math.sin(u*T*20)),s=Math.sin(v*T*40+Math.sin(u*T*20)*2)*0.5+0.5,n=ckFbm(u,v,8,3,75);
    var k=128+r*70+s*24+n*34; o[0]=o[1]=o[2]=Math.min(255,k); o[3]=r*1.1+s*0.5; o[4]=0.95;
  });
  if(name==="shell") return ckSet(name,512,1.5,function(u,v,o){
    var f=ckNoise(u,v,190,80),n=ckFbm(u,v,5,4,82),s=ckNoise(u*1,v*1,64,90)*ckNoise(u,v,7,91);
    var chip=s>0.66?1:0,k=170+f*34+n*44; if(chip)k+=36;
    o[0]=k;o[1]=k;o[2]=k*0.985;o[3]=f*0.6-chip*0.8;o[4]=0.56+n*0.26+(chip?0.12:0);
  });
  if(name==="leather") return ckSet(name,512,2.6,function(u,v,o){
    var a=ckFbm(u,v,40,2,101),b=Math.abs(ckFbm(u,v,14,3,104)-0.5)*2,n=ckFbm(u,v,4,3,108);
    var cr=1-Math.min(1,b*6),k=164+a*50+n*48-cr*44;
    o[0]=k;o[1]=k*0.98;o[2]=k*0.95;o[3]=a*0.6-cr*0.8;o[4]=0.5+n*0.28+cr*0.2;
  });
  if(name==="skin") return ckSet(name,256,1.1,function(u,v,o){
    var p=ckNoise(u,v,80,121),q=ckFbm(u,v,24,2,124); o[0]=o[1]=o[2]=226+q*28;
    o[3]=p*0.6+q*0.8; o[4]=0.5+q*0.16;
  });
  if(name==="hair") return ckSet(name,256,3,function(u,v,o){
    var s=ckNoise(u,v*0.06,96,131),b=ckNoise(u,v*0.12,24,135),k=110+s*100+b*46;
    o[0]=o[1]=o[2]=k; o[3]=s*1.2+b*0.6; o[4]=0.55+s*0.25;
  });
  if(name==="fur") return ckSet(name,256,4,function(u,v,o){
    var s=ckFbm(u,v,48,2,141),b=ckFbm(u,v,8,2,144),k=130+s*90+b*44;
    o[0]=k;o[1]=k*0.98;o[2]=k*0.94;o[3]=s*1.8+b;o[4]=1;
  });
  if(name==="metal") return ckSet(name,256,0.9,function(u,v,o){
    var s=ckNoise(u,v*0.08,128,151),n=ckFbm(u,v,4,4,153),w=ckFbm(u,v,14,3,158);
    var wear=w>0.62?(w-0.62)*220:0,k=186+n*40+s*16+wear;
    o[0]=k;o[1]=k;o[2]=k;o[3]=s*0.35+n*0.2;o[4]=0.62+n*0.42-(wear?0.16:0);
  });
  if(name==="poly") return ckSet(name,256,1.5,function(u,v,o){
    var f=ckNoise(u,v,110,161),n=ckFbm(u,v,5,3,163),k=196+f*24+n*34;
    o[0]=o[1]=o[2]=k;o[3]=f;o[4]=0.8+n*0.2;
  });
  /* wood */
  return ckSet("wood",256,1.6,function(u,v,o){
    var w=ckFbm(u,v,4,3,171),g=Math.sin((v*9+w*3.4)*T)*0.5+0.5,f=ckNoise(u*0.2,v,128,175);
    var k=150+g*54+f*40; o[0]=k;o[1]=k*0.94;o[2]=k*0.86;o[3]=g*0.4+f*0.4;o[4]=0.62+f*0.3;
  });
}
