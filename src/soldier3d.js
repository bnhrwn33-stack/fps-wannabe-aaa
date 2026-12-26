/* ================= AAA character kit =================
   Human bodies, uniforms and gear modelled in Blender (MakeHuman/MPFB CC0 base,
   cloth-simulated uniform) + procedural PBR texture sets. Data is embedded below
   as base64, so the game is still one HTML file.
   buildSoldier()/buildHand() keep the same contract as the old box models. */
var ck_hq=function(){ return effectiveQuality()==="high"; };
/* ---------- PBR texture sets (albedo / normal / roughness), pre-baked ---------- */
var ckSets={};
function ckCanvas(w,h){ var c=document.createElement("canvas"); c.width=w; c.height=h; return c; }
function ckTex(c,srgb,wrap){
  var t=new THREE.CanvasTexture(c);
  if(wrap!==false)t.wrapS=t.wrapT=THREE.RepeatWrapping;
  if(srgb&&THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=ck_hq()?8:2; return t;
}
function ckGetSet(name){
  var s=ckSets[name]||(ckSets[name]={});
  (ck_hq()?["map","normal","rough"]:["map"]).forEach(function(k){
    if(s[k]||!$("ckTex_"+name+"_"+k))return;
    var im=new Image(),t=new THREE.Texture(im); t.wrapS=t.wrapT=THREE.RepeatWrapping;
    if(k==="map"&&THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
    t.anisotropy=ck_hq()?8:2; im.onload=function(){ t.needsUpdate=true; (t.ckAlso||[]).forEach(function(q){q.needsUpdate=true;}); };
    im.src="data:image/webp;base64,"+$("ckTex_"+name+"_"+k).textContent; s[k]=t;
  });
  return s;
}
/* soft studio-sky reflection used by characters + weapons only */
var ckEnvTex=null;
function ckEnv(){
  if(ckEnvTex)return ckEnvTex;
  var c=ckCanvas(256,128),g=c.getContext("2d"),l=g.createLinearGradient(0,0,0,128);
  l.addColorStop(0,"#8fb0cc");l.addColorStop(0.46,"#dfe3e2");l.addColorStop(0.5,"#b9a88c");
  l.addColorStop(0.62,"#6d614e");l.addColorStop(1,"#3a342b");
  g.fillStyle=l;g.fillRect(0,0,256,128);
  [[70,34,26],[190,42,18]].forEach(function(s){
    var r=g.createRadialGradient(s[0],s[1],1,s[0],s[1],s[2]);
    r.addColorStop(0,"rgba(255,252,240,1)");r.addColorStop(0.4,"rgba(255,248,226,.75)");r.addColorStop(1,"rgba(255,248,226,0)");
    g.fillStyle=r;g.fillRect(0,0,256,128);
  });
  ckEnvTex=ckTex(c,true,false); ckEnvTex.mapping=THREE.EquirectangularReflectionMapping;
  return ckEnvTex;
}

/* ---------- embedded Blender meshes ---------- */
var CK=null,ckImgs={},ckGeo={},ckInv=null;
var CK_PACK={rush:"radio",ember:"tank",seeker:"radio",veil:"slim",warden:"med",surge:"med",frost:"slim",volt:"slim"};
var CK_CLOTH={rush:0x7d2b30,ember:0x9a5a2a,seeker:0x33495c,veil:0x3b3050,warden:0x4a5f49,surge:0xa67f2c,frost:0x6f8ba1,volt:0x8a7d32};
function ckLoad(){
  if(CK)return CK;
  var meta=JSON.parse($("ckMeta").textContent),b=atob($("ckBin").textContent.trim()),n=b.length,u=new Uint8Array(n);
  for(var i=0;i<n;i++)u[i]=b.charCodeAt(i);
  $("ckBin").remove(); meta.buf=u.buffer; CK=meta; return CK;
}
function ckPart(p){
  if(p.geo)return p.geo;
  var B=ckLoad().buf,n=p.v,o=p.o,q=new Int16Array(B,o,n*3),pos=new Float32Array(n*3),uv=new Float32Array(n*2),nor=new Float32Array(n*3),col=new Float32Array(n*3),i;
  o+=n*6; var U=new DataView(B,o,n*4); o+=n*4; var N=new Int8Array(B,o,n*3); o+=n*3; var A=new Uint8Array(B,o,n); o+=n;
  var si=new Uint8Array(B,o,n*4); o+=n*4; var sw=new Uint8Array(B,o,n*4); o+=n*4; o=(o+3)&~3; var ix=new Uint16Array(B,o,p.i);
  for(i=0;i<n;i++){
    pos[i*3]=q[i*3]/32767*1.2;pos[i*3+1]=q[i*3+1]/32767*1.2+1;pos[i*3+2]=q[i*3+2]/32767*1.2;
    uv[i*2]=p.uv[0]+U.getUint16(i*4,true)/65535*p.uv[2];uv[i*2+1]=p.uv[1]+U.getUint16(i*4+2,true)/65535*p.uv[3];
    nor[i*3]=N[i*3]/127;nor[i*3+1]=N[i*3+1]/127;nor[i*3+2]=N[i*3+2]/127;
    var a=A[i]/255; a=0.12+0.88*a; col[i*3]=col[i*3+1]=col[i*3+2]=a;
  }
  var g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.BufferAttribute(pos,3));g.setAttribute("normal",new THREE.BufferAttribute(nor,3));
  g.setAttribute("uv",new THREE.BufferAttribute(uv,2));g.setAttribute("color",new THREE.BufferAttribute(col,3));
  g.setAttribute("skinIndex",new THREE.BufferAttribute(si,4));g.setAttribute("skinWeight",new THREE.BufferAttribute(sw,4,true));
  g.setIndex(new THREE.BufferAttribute(ix,1)); g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),1.5);
  return p.geo=g;
}
function ckParts(tag){ return ckLoad().parts.filter(function(p){return p.g===tag;}); }
/* face atlases decode asynchronously; the texture fills in as soon as it is ready */
function ckAtlas(id){
  if(ckImgs[id])return ckImgs[id].tex;
  var el=$("ckFace_"+id),im=new Image(),t=new THREE.Texture(im),r={img:im,tex:t};
  if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=ck_hq()?8:2; ckImgs[id]=r;
  r.ready=new Promise(function(ok){ im.onload=function(){t.needsUpdate=true;ok();}; im.onerror=function(){recordError("face-texture",new Error("Could not decode "+id));ok();}; });
  im.src="data:image/webp;base64,"+el.textContent.trim(); el.remove();
  return t;
}
/* ---------- materials ---------- */
var CK_MAT={vest:["cordura",[0x59616b,0x776750],0.8],web:["cordura",[0x343b44,0x4b4131],0.8],
  scarf:["knit",[0x8d8064,0x8d8064],1],mask:["knit",[0x26282c,0x26282c],0.8],knit:["knit",[0x34414d,0x34414d],1.2],
  shell:["shell",[0x5b6570,0x80705a],0.8],hard:["poly",[0x2b2e33,0x2e2c29],0.7],poly:["poly",[0x1d1f22,0x1d1f22],0.7],rubber:["poly",[0x18191b,0x18191b],0.7],
  boot:["leather",[0x4a443d,0x8a6a48],1],glove:["glove",[0x3f4246,0x6a5a44],0.7],metal:["metal",[0x6d7278,0x6d7278],0.6],fur:["fur",[0xd9cfbd,0xd9cfbd],1.4]};
function ckMaterial(key,ctx){
  var hq=ck_hq(),t=ctx.team==="blue"?0:1,o={color:0xffffff,roughness:1,metalness:0,vertexColors:true,envMap:ckEnv(),envMapIntensity:0.45},set,d,ns=0.9;
  if(key==="glow")return new THREE.MeshBasicMaterial({color:ctx.agentCol});
  if(key==="lens"){ o.color=new THREE.Color(ctx.agentCol).multiplyScalar(0.2).addScalar(0.015); o.roughness=0.06;o.metalness=0.95;o.envMapIntensity=1.5; return new THREE.MeshStandardMaterial(o); }
  if(key==="skin"||key==="eye"||key==="card"){
    o.map=ckAtlas(ctx.id); o.envMapIntensity=key==="eye"?1:0.35; o.roughness=key==="eye"?0.08:key==="skin"?0.5:0.7;
    if(key==="card"){ o.alphaTest=0.32; o.side=THREE.DoubleSide; }
    if(key==="skin"&&hq){ set=ckGetSet("skin"); if(!ckSets.skinN){ ckSets.skinN=set.normal.clone(); ckSets.skinN.repeat.set(9,9); if(set.normal.image.complete)ckSets.skinN.needsUpdate=true; else (set.normal.ckAlso=set.normal.ckAlso||[]).push(ckSets.skinN); } o.normalMap=ckSets.skinN; o.normalScale=new THREE.Vector2(0.45,0.45); }
    return new THREE.MeshStandardMaterial(o);
  }
  if(key==="camo"){ set=ckGetSet("camo_"+ctx.team); }
  else if(key==="cloth"){ set=ckGetSet("cordura"); o.color=CK_CLOTH[ctx.id]||0x555555; o.side=THREE.DoubleSide; }
  else if(key==="team"||key==="agent"){ set=ckGetSet("cordura"); o.color=key==="team"?ctx.accent:ctx.agentCol; o.emissive=new THREE.Color(o.color); o.emissiveIntensity=key==="team"?0.25:0.06; ns=0.5; }
  else { d=CK_MAT[key]||CK_MAT.hard; set=ckGetSet(d[0]); o.color=d[1][t]; ns=d[2]; }
  o.map=set.map;
  if(hq){ o.normalMap=set.normal; if(set.rough)o.roughnessMap=set.rough; else o.roughness=0.88; o.normalScale=new THREE.Vector2(ns,ns); } else o.roughness=0.82;
  if(key==="metal")o.metalness=0.85;
  return new THREE.MeshStandardMaterial(o);
}
/* ---------- the soldier: real skeleton, skinned meshes, weapon IK ----------
   armL/foreL sit on the character's right side (-x) and hold the grip. */
function buildSoldier(team,agentId){
  var D=ckLoad(),j=D.joints,g=new THREE.Group(),accent=TEAM_COLORS[team],id=AGENTS[agentId]?agentId:"warden";
  var ctx={team:team==="blue"?"blue":"orange",id:id,accent:accent,agentCol:agentId&&AGENTS[agentId]?AGENTS[agentId].color:accent};
  var mats={},V=function(a){return new THREE.Vector3(a[0],a[1],a[2]);};
  function M(k){ return mats[k]||(mats[k]=ckMaterial(k,ctx)); }
  function bone(parent,x,y,z){ var q=new THREE.Bone(); q.position.set(x,y,z); parent.add(q); return q; }
  var body=bone(g,0,0,0),sR=V(j.upperarm_r),eR=V(j.lowerarm_r),wR=V(j.hand_r),sL=V(j.upperarm_l),eL=V(j.lowerarm_l),wL=V(j.hand_l),G0=V(j.gun);
  var headG=bone(body,j.neck_01[0],j.neck_01[1],j.neck_01[2]);
  var armL=bone(body,sR.x,sR.y,sR.z),foreL=bone(armL,0,-sR.distanceTo(eR),0);
  var armR=bone(body,sL.x,sL.y,sL.z),foreR=bone(armR,0,-sL.distanceTo(eL),0);
  var legL=bone(g,j.thigh_r[0],j.thigh_r[1],j.thigh_r[2]),shinL=bone(legL,j.calf_r[0]-j.thigh_r[0],j.calf_r[1]-j.thigh_r[1],j.calf_r[2]-j.thigh_r[2]);
  var legR=bone(g,j.thigh_l[0],j.thigh_l[1],j.thigh_l[2]),shinR=bone(legR,j.calf_l[0]-j.thigh_l[0],j.calf_l[1]-j.thigh_l[1],j.calf_l[2]-j.thigh_l[2]);
  var gun=new THREE.Group(); gun.position.copy(G0); body.add(gun);
  /* two-bone IK: both gloves stay on the weapon at any pitch */
  var T=new THREE.Vector3(),n=new THREE.Vector3(),po=new THREE.Vector3(),E=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),MM=new THREE.Matrix4();
  function solve(arm,fore,target,pole,a,b){
    T.copy(target).applyQuaternion(gun.quaternion).add(gun.position);
    n.copy(T).sub(arm.position); var d=clamp(n.length(),0.12,a+b-0.002); n.normalize();
    var ca=clamp((a*a+d*d-b*b)/(2*a*d),-1,1),sa=Math.sqrt(1-ca*ca);
    po.copy(pole).addScaledVector(n,-pole.dot(n)).normalize();
    Y.copy(n).multiplyScalar(ca).addScaledVector(po,sa);
    E.copy(n).multiplyScalar(d).addScaledVector(Y,-a).normalize();
    Z.copy(E).addScaledVector(Y,-E.dot(Y)); if(Z.lengthSq()<1e-7)Z.copy(po).negate(); Z.normalize();
    fore.rotation.set(-Math.acos(clamp(E.dot(Y),-1,1)),0,0);
    Y.negate(); X.crossVectors(Y,Z); arm.quaternion.setFromRotationMatrix(MM.makeBasis(X,Y,Z));
  }
  function poleOf(s,e,w){ var d=w.clone().sub(s).normalize(),p=e.clone().sub(s); return p.addScaledVector(d,-p.dot(d)).normalize(); }
  var gripBase=wR.clone().sub(G0),supBase=wL.clone().sub(G0),grip=gripBase.clone(),support=supBase.clone();
  var pR=poleOf(sR,eR,wR),pL=poleOf(sL,eL,wL),aR=sR.distanceTo(eR),bR=eR.distanceTo(wR),aL=sL.distanceTo(eL),bL=eL.distanceTo(wL);
  function aimArms(){ solve(armL,foreL,grip,pR,aR,bR); solve(armR,foreR,support,pL,aL,bL); }
  /* guard and punch: targets in body space; rest==null keeps the arms where the weapon put them */
  var gT=new THREE.Vector3(),gQ=new THREE.Quaternion(),gP=new THREE.Vector3();
  function guard(rest,a,b){
    gQ.copy(gun.quaternion); gP.copy(gun.position); gun.quaternion.identity(); gun.position.set(0,0,0);
    var y=sR.y,rx=sR.x*0.62,lx=sL.x*0.62;
    if(rest!=null||a>0){ if(rest!=null)gT.set(rx,y+0.03,0.24); else gT.copy(grip).applyQuaternion(gQ).add(gP); gT.lerp(po.set(sR.x*0.1,y+0.1,0.6),a); solve(armL,foreL,gT.clone(),pR,aR,bR); }
    if(rest!=null){ gT.set(lx,y+0.05,0.32).lerp(po.set(sL.x*0.1,y+0.1,0.6),b); solve(armR,foreR,gT.clone(),pL,aL,bL); }
    gun.quaternion.copy(gQ); gun.position.copy(gP);
  }
  aimArms(); g.updateMatrixWorld(true);
  var bones=[body,headG,armL,foreL,armR,foreR,legL,shinL,legR,shinR];
  if(!ckInv)ckInv=bones.map(function(b){return b.matrixWorld.clone().invert();});
  var skel=new THREE.Skeleton(bones,ckInv.map(function(m){return m.clone();})),I=new THREE.Matrix4(),torso=null,head=null;
  var hi=[],lo=[],far=false;
  ["base",CK_PACK[id],"head_"+id,"lo_base","lo_"+CK_PACK[id]].forEach(function(tag){ ckParts(tag).forEach(function(p){
    var m=new THREE.SkinnedMesh(ckPart(p),M(p.m)); m.castShadow=ck_hq()&&p.m!=="eye"&&p.m!=="glow"; m.receiveShadow=ck_hq();
    m.frustumCulled=false; g.add(m); m.bind(skel,I);
    if(tag.indexOf("lo_")===0){ lo.push(m); m.visible=false; } else if(tag.indexOf("head")!==0)hi.push(m);
    if(p.m==="vest"&&!torso)torso=m; if(p.m==="skin")head=m;
  }); });
  /* cheaper body beyond ~12 m (or always, on Low quality) */
  function lod(d){ var f=!ck_hq()||(d*camera.fov/78)>(far?10:12); if(f===far)return; far=f; hi.forEach(function(m){m.visible=!f;}); lo.forEach(function(m){m.visible=f;}); }
  var curGunId=null;
  function setWeapon(w,skin){
    if(w+skin===curGunId) return;
    curGunId=w+skin;
    while(gun.children.length) gun.remove(gun.children[0]);
    if(!w||w.indexOf("grenade:")===0) w="pistol";
    var model=buildWeaponModel(w,{finish:ctx.agentCol,world:true,skin:skin}),p=VM_PARAMS[w]||VM_PARAMS.rifleM;
    model.rotation.y=Math.PI; model.scale.setScalar(0.92);
    model.traverse(function(o){ if(o.isMesh)o.castShadow=ck_hq(); });
    gun.add(model); gun.position.copy(G0); grip.copy(gripBase); support.copy(supBase);
    if(p.len&&p.t!=="pistol"&&p.t!=="revolver"){ var L=p.len*0.92; grip.z+=0.12*(L-0.644); support.z+=clamp((L-0.644)*0.4,-0.1,0.02); }
    else { gun.position.set(G0.x+0.05,G0.y+0.045,G0.z+0.2); grip.z-=0.075; support.set(supBase.x*0.55,supBase.y-0.05,-0.03); }
    aimArms();
  }
  setWeapon("pistol");
  /* teammate ground ring */
  var ring=new THREE.Mesh(new THREE.RingGeometry(0.42,0.5,28),
    new THREE.MeshBasicMaterial({color:accent,transparent:true,opacity:0.65,
      side:THREE.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2; ring.position.y=0.04; ring.visible=false;
  g.add(ring);
  return {group:g,body:body,legL:legL,legR:legR,shinL:shinL,shinR:shinR,armL:armL,armR:armR,foreL:foreL,foreR:foreR,
    head:head,headG:headG,torso:torso,gun:gun,ring:ring,setWeapon:setWeapon,ckGuard:guard,aimArms:aimArms,lod:lod,hipL:legL.position.y,hipR:legR.position.y,skeleton:skel,
    mats:mats,walkPhase:0,team:team,agent:agentId};
}
/* ---------- first-person gloves + sleeves, cut from the same model ---------- */
var ckHandGeo={},ckHandMats={};
/* two-handed pistol grip, modelled on the real grip shape (tools/hands.py); already in weapon space */
var ckPH=null;
function ckUnpackHands(u,meta){
  return meta.map(function(p){
      var n=p.v,o=p.o,b=u.buffer,q=new Int16Array(b,o,n*3),P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),C=new Float32Array(n*3),k;
      o+=n*6; var t=new Uint16Array(b,o,n*2); o+=n*4; var m=new Int8Array(b,o,n*3); o+=n*3; var a=new Uint8Array(b,o,n); o=(o+n+3)&~3;
      for(k=0;k<n*3;k++){ P[k]=q[k]/32767*0.8; N[k]=m[k]/127; }
      for(k=0;k<n;k++){ U[k*2]=p.uv[0]+t[k*2]/65535*p.uv[2]; U[k*2+1]=p.uv[1]+t[k*2+1]/65535*p.uv[3]; C[k*3]=C[k*3+1]=C[k*3+2]=0.16+0.84*a[k]/255; }
      var g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.BufferAttribute(P,3)); g.setAttribute("normal",new THREE.BufferAttribute(N,3));
      g.setAttribute("uv",new THREE.BufferAttribute(U,2)); g.setAttribute("color",new THREE.BufferAttribute(C,3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,o,p.i),1));
      return {s:p.s,m:p.m,g:g};
    });
}
function ckPistolHand(side,mk){
  if(!ckPH){
    var B=atob($("ckHandsBin").textContent.trim()),u=new Uint8Array(B.length),i; for(i=0;i<B.length;i++)u[i]=B.charCodeAt(i); $("ckHandsBin").remove();
    ckPH=ckUnpackHands(u,JSON.parse($("ckHandsMeta").textContent));
  }
  var out=new THREE.Group(); ckPH.forEach(function(p){ if(p.s===side)out.add(new THREE.Mesh(p.g,mk(p.m))); }); return out;
}
function buildHand(sleeveColor,accent,side,style){
  var team=G.mySnap&&G.mySnap.team==="orange"?"orange":"blue",ag=G.mySnap&&AGENTS[G.mySnap.agent]?AGENTS[G.mySnap.agent].color:accent||0xff4655;
  function mk(m){ var k=team+"_"+m+"_"+ag; return ckHandMats[k]||(ckHandMats[k]=ckMaterial(m,{team:team,id:"warden",accent:TEAM_COLORS[team],agentCol:ag})); }
  if(style==="fist")return mk;
  if(style==="pistol")return ckPistolHand(side==="l"?"l":"r",mk);
  side=side==="l"?"l":"r"; var out=new THREE.Group(),bi=side==="r"?3:5,G0=ckLoad().joints.gun;
  if(!ckHandGeo[side]){
    ckHandGeo[side]=[];
    ckParts("base").forEach(function(p){
      if(p.i>120000)return;
      var g=ckPart(p),si=g.attributes.skinIndex.array,sw=g.attributes.skinWeight.array,ix=g.index.array,map={},P=[],N=[],U=[],C=[],I=[],k;
      function wt(v){ var s=0; for(var q=0;q<4;q++)if(si[v*4+q]===bi)s+=sw[v*4+q]; return s; }
      for(var i=0;i<ix.length;i+=3){
        if(wt(ix[i])<200||wt(ix[i+1])<200||wt(ix[i+2])<200)continue;
        for(k=0;k<3;k++){ var v=ix[i+k];
          if(map[v]==null){ map[v]=P.length/3; var a=g.attributes.position.array,b=g.attributes.normal.array,c=g.attributes.color.array[v*3];
            P.push(-(a[v*3]-G0[0])/0.92,(a[v*3+1]-G0[1])/0.92,-(a[v*3+2]-G0[2])/0.92+(side==="r"?0.084:0.38));
            N.push(-b[v*3],b[v*3+1],-b[v*3+2]); U.push(g.attributes.uv.array[v*2],g.attributes.uv.array[v*2+1]); c=Math.min(1,c*1.15+0.1); C.push(c,c,c); }
          I.push(map[v]); }
      }
      if(!I.length)return;
      var q2=new THREE.BufferGeometry(); q2.setAttribute("position",new THREE.Float32BufferAttribute(P,3));q2.setAttribute("normal",new THREE.Float32BufferAttribute(N,3));
      q2.setAttribute("uv",new THREE.Float32BufferAttribute(U,2));q2.setAttribute("color",new THREE.Float32BufferAttribute(C,3));q2.setIndex(I);
      ckHandGeo[side].push({m:p.m,g:q2});
    });
    /* wrist cuff under the glove, and the sleeve carried on past the elbow so no cut edge shows */
    var J=ckLoad().joints,oz=side==="r"?0.084:0.38,mp=function(q){ return new THREE.Vector3(-(q[0]-G0[0])/0.92,(q[1]-G0[1])/0.92,-(q[2]-G0[2])/0.92+oz); };
    var hd=mp(J["hand_"+side]),el=mp(J["lowerarm_"+side]),dir=el.clone().sub(hd).normalize();
    var limb=function(a,b,r1,r2,m){ var L=a.distanceTo(b),g=new THREE.CylinderGeometry(r2,r1,L,18,4,true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize())); var c=a.clone().add(b).multiplyScalar(0.5); g.translate(c.x,c.y,c.z);
      var n=g.attributes.position.count,k=new Float32Array(n*3).fill(0.6),u=g.attributes.uv; for(var i=0;i<n;i++)u.setXY(i,u.getX(i)*0.8,u.getY(i)*L/0.42); g.setAttribute("color",new THREE.BufferAttribute(k,3)); ckHandGeo[side].push({m:m,g:g}); };
    limb(hd.clone().addScaledVector(dir,-0.005),hd.clone().addScaledVector(dir,0.11),0.03,0.036,"mask");
    limb(el.clone().addScaledVector(dir,-0.07),el.clone().addScaledVector(dir,0.42),0.05,0.075,"camo");
  }
  ckHandGeo[side].forEach(function(p){ out.add(new THREE.Mesh(p.g,mk(p.m))); });
  return out;
}
