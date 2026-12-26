/* ---------- realistic map surfaces: albedo + normal sets from tools/map_textures.py ----------
   [brightness gain, normal strength, roughness variation] - the gain keeps each map's own colours */
var CK_ENV=/*ENV_GAINS*/{};
var CK_ENV_NS={plaster:0.9,brick:1,concrete:0.85,metal:0.8,rust:0.9,container:0.9,barrel:0.9,wood:0.9,crate:1,crateTop:1,sand:0.9,stone:1,moss:1,tile:0.9,asphalt:0.9,gravel:1,grass:0.9,windows:0.6};
var CK_ENV_GROUND={sand:1,asphalt:1,gravel:1,grass:1};
var ckNoiseT=null;
function ckNoiseTex(){
  if(ckNoiseT)return ckNoiseT;
  var S=256,c=ckCanvas(S,S),g=c.getContext("2d"),im=g.createImageData(S,S),D=im.data,r=seededRand(4242),i,x,y,ch;
  for(ch=0;ch<3;ch++){
    var A=new Float32Array(S*S),amp=0.5;
    for(var per=4;per<=64;per*=2){
      var L=new Float32Array(per*per); for(i=0;i<L.length;i++)L[i]=r();
      for(y=0;y<S;y++)for(x=0;x<S;x++){
        var fx=x*per/S,fy=y*per/S,xi=Math.floor(fx),yi=Math.floor(fy),u=fx-xi,v=fy-yi,x1=(xi+1)%per,y1=(yi+1)%per; u=u*u*(3-2*u); v=v*v*(3-2*v);
        A[y*S+x]+=amp*((L[yi*per+xi]*(1-u)+L[yi*per+x1]*u)*(1-v)+(L[y1*per+xi]*(1-u)+L[y1*per+x1]*u)*v);
      }
      amp*=0.55;
    }
    var lo=9,hi=-9; for(i=0;i<A.length;i++){ if(A[i]<lo)lo=A[i]; if(A[i]>hi)hi=A[i]; }
    for(i=0;i<A.length;i++)D[i*4+ch]=(A[i]-lo)/(hi-lo)*255;
  }
  for(i=3;i<D.length;i+=4)D[i]=255;
  g.putImageData(im,0,0); ckNoiseT=ckTex(c,false); return ckNoiseT;
}
/* large-scale colour drift, dust line near the ground and roughness from the albedo: hides tiling on long walls */
function ckEnvShader(m,ground){
  m.onBeforeCompile=function(sh){
    sh.uniforms.ckN={value:ckNoiseTex()};
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 ckP;varying vec3 ckW;")
      .replace("#include <project_vertex>","#include <project_vertex>\nckP=(modelMatrix*vec4(transformed,1.0)).xyz;ckW=mat3(modelMatrix)*objectNormal;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 ckP;varying vec3 ckW;uniform sampler2D ckN;")
      .replace("#include <map_fragment>",[
        "float ckUp=step(0.6,abs(ckW.y)); vec2 ckC=mix(vec2(ckP.x+ckP.z,ckP.y),ckP.xz,ckUp);",
        ground?"vec3 ckA=texture2D(ckN,ckC*0.045).rgb, ckB=ckA.brg;":"vec3 ckA=texture2D(ckN,ckC*0.031).rgb, ckB=texture2D(ckN,ckC*0.17+0.37).rgb;",
        "#include <map_fragment>",
        ground?"{ vec3 far=texture2D(map,vMapUv*0.37+0.21).rgb; diffuseColor.rgb*=mix(vec3(1.0),far/max(sampledDiffuseColor.rgb,vec3(0.05)),smoothstep(0.38,0.62,ckB.g)*0.75); }":"",
        "diffuseColor.rgb*=1.0+(ckA.r-0.5)*0.42+(ckB.g-0.5)*0.22;",
        "diffuseColor.rgb*=mix(vec3(1.045,1.0,0.94),vec3(0.965,1.0,1.045),ckA.g);",
        "float ckG=(1.0-ckUp)*smoothstep(0.0,1.0,1.0-ckP.y/(0.22+0.95*ckB.b)); diffuseColor.rgb*=1.0-0.42*ckG;"].join("\n"))
      .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(0.5-sampledDiffuseColor.g)*0.22+(ckA.b-0.5)*0.12,0.12,1.0);");
  };
  m.customProgramCacheKey=function(){ return "ckEnv"+(ground?1:0); };
}
function ckClone(t,rx,ry){
  var q=t.clone(),im=t.image; q.repeat.set(rx,ry);
  if(im&&im.complete&&im.naturalWidth)q.needsUpdate=true; else (t.ckAlso=t.ckAlso||[]).push(q);
  return q;
}
var texMatCache={};
function matTex(kind,color,rough,metal,rx,ry){
  rx=Math.max(0.05,Math.round((rx||1)*20)/20);
  ry=Math.max(0.05,Math.round((ry||1)*20)/20);
  rough=rough==null?0.88:rough; metal=metal==null?0.04:metal;
  var hq=ck_hq(),key=kind+"_"+color+"_"+rough+"_"+metal+"_"+rx+"x"+ry+(hq?"h":"l"),gain=CK_ENV[kind];
  if(!texMatCache[key]){
    var m;
    if(gain){
      var set=ckGetSet("env_"+kind),o={map:ckClone(set.map,rx,ry),color:new THREE.Color(color).multiplyScalar(gain),roughness:rough,metalness:metal};
      if(hq&&set.normal&&kind!=="grass"){ var ns=CK_ENV_NS[kind]||0.9; o.normalMap=ckClone(set.normal,rx,ry); o.normalScale=new THREE.Vector2(ns,ns); }
      if(hq&&metal>0.2){ o.envMap=ckEnv(); o.envMapIntensity=0.55; }
      m=new THREE.MeshStandardMaterial(o); if(hq)ckEnvShader(m,!!CK_ENV_GROUND[kind]);
    }else{
      var t=makeTexture(kind).clone(); t.needsUpdate=true; t.repeat.set(rx,ry);
      m=new THREE.MeshStandardMaterial({map:t,color:color,roughness:rough,metalness:metal});
    }
    m.userData={texKind:kind,texColor:color,texRough:rough,texMetal:metal};
    texMatCache[key]=m;
  }
  return texMatCache[key];
}
/* decode the sets while the menu is idle so a new map never appears untextured */
setTimeout(function(){ var k=Object.keys(CK_ENV); (function next(){ if(!k.length)return; try{ ckGetSet("env_"+k.shift()); }catch(e){ recordError("map-texture",e); } setTimeout(next,60); })(); },900);
/* soft contact shadow around the foot of a box */
var ckSkirtM=null;
function ckSkirt(w,d){
  var e=0.62,a=w/2-0.02,b=d/2-0.02,P=[],C=[],I=[],i;
  [[-a,-b],[a,-b],[a,b],[-a,b]].forEach(function(q){ P.push(q[0],0,q[1]); C.push(0,0,0,0.62); });
  [[-a,-b-e],[a,-b-e],[a+e,-b],[a+e,b],[a,b+e],[-a,b+e],[-a-e,b],[-a-e,-b]].forEach(function(q){ P.push(q[0],0,q[1]); C.push(0,0,0,0); });
  I.push(0,5,4,0,1,5, 1,6,5, 1,7,6,1,2,7, 2,8,7, 2,9,8,2,3,9, 3,10,9, 3,11,10,3,0,11, 0,4,11);
  var g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(P,3)); g.setAttribute("color",new THREE.Float32BufferAttribute(C,4)); g.setIndex(I);
  if(!ckSkirtM)ckSkirtM=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide});
  return new THREE.Mesh(g,ckSkirtM);
}
/* hanging ivy with real leaf outlines (temple walls) */
var ckIvyM=null;
function ckIvy(){
  if(ckIvyM)return ckIvyM;
  var W=256,H=512,c=ckCanvas(W,H),g=c.getContext("2d"),r=seededRand(77),i,k; g.clearRect(0,0,W,H);
  function leaf(x,y,s,a,l){ g.save(); g.translate(x,y); g.rotate(a); g.fillStyle="rgb("+Math.round(62*l)+","+Math.round(98*l)+","+Math.round(42*l)+")"; g.beginPath(); g.moveTo(0,-s); g.bezierCurveTo(s*0.9,-s*0.7,s*0.8,s*0.4,0,s*1.1); g.bezierCurveTo(-s*0.8,s*0.4,-s*0.9,-s*0.7,0,-s); g.fill(); g.strokeStyle="rgba(150,175,105,.35)"; g.lineWidth=0.8; g.beginPath(); g.moveTo(0,-s*0.8); g.lineTo(0,s*0.9); g.stroke(); g.restore(); }
  for(k=0;k<15;k++){
    var x=14+r()*(W-28),len=H*(0.35+r()*0.62)*(1-Math.abs(x/W-0.5)*0.7),y=0;
    g.strokeStyle="#3a3320"; g.lineWidth=1.6; g.beginPath(); g.moveTo(x,0);
    var P=[]; while(y<len){ y+=7; x+=(r()-0.5)*7; g.lineTo(x,y); P.push([x,y]); } g.stroke();
    P.forEach(function(p,n){ var m=n/P.length<0.4?3:2; for(i=0;i<m;i++)leaf(clamp(p[0]+(r()-0.5)*26,8,W-8),p[1]+(r()-0.5)*8,(4+r()*5.5)*(1.1-0.4*n/P.length),(r()-0.5)*1.9,0.55+r()*0.75); });
  }
  var t=ckTex(c,true,false);
  return ckIvyM=new THREE.MeshStandardMaterial({map:t,alphaTest:0.45,roughness:0.85,side:THREE.DoubleSide});
}
/* woven cloth for hanging banners */
function ckBanner(col){
  var o={color:new THREE.Color(col).multiplyScalar(0.78),roughness:0.95,side:THREE.DoubleSide},s=ckGetSet("cordura"); o.map=ckClone(s.map,2.4,5); if(ck_hq()&&s.normal)o.normalMap=ckClone(s.normal,2.4,5);
  return new THREE.MeshStandardMaterial(o);
}
