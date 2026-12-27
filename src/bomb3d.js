/* ---------- the core bomb: one in the middle of every map, whoever holds E for 10 seconds first blows it up ---------- */
var CK_BOMB={dust:{x:9,z:0},warehouse:{x:-20.3,z:0},trainyard:{x:-4.5,z:2.3},temple:{x:-12,z:0},harbor:{x:-24,z:-0.8}},CK_HOLD=10,CK_REACH=1.75;
function ckBombAt(id){ return CK_BOMB[id]?[CK_BOMB[id]]:(MAPS[id]&&MAPS[id].orbs||[]).slice(0,1); }
/* --- rules (host) --- */
function ckBombWant(P){ if(H.ruleset!=="val"||!P.onGround)return null; for(var i=0;i<H.orbs.length;i++){ var o=H.orbs[i]; if(!o.taken&&P.y<1&&dist2d(P.x,P.z,o.x,o.z)<CK_REACH)return "orb:"+o.id; } return null; }
function ckBombBack(){ H.orbs.forEach(function(o){ if(o.taken&&o.backAt&&H.time>=o.backAt){ o.taken=false; o.backAt=0; } }); }
function ckBombStart(P){ P.reloadEnd=0; P.spray=0; if(H.time-(P.ckHoldAt||-99)<4)return; P.ckHoldAt=H.time; emit({kind:"coreHold",id:P.id,by:P.name,team:P.team}); }
function ckDetonate(P,o){
  o.taken=true; o.backAt=H.mode==="solo"?H.time+6:isRespawnMode()?H.time+45:0; gainUlt(P,1);
  emit({kind:"coreBoom",x:o.x,z:o.z,id:P.id,by:P.name,team:P.team});
  /* the blast throws him back, never through a wall */
  var ux=P.x-o.x,uz=P.z-o.z,ud=Math.hypot(ux,uz)||1,map=hostMap(); for(var st=0;st<16;st++){ var X=P.x+ux/ud*0.2,Z=P.z+uz/ud*0.2; if(overlapsMap(map,X,P.y+0.05,Z,1.7))break; P.x=X; P.z=Z; }
  if(isPlantMode()){ endRound(P.team,P.name+" detonated the bomb","explosion"); return; }
  var all=H.mode==="ffa"||H.mode==="arms";
  H.order.forEach(function(id){ var q=H.players[id],d; if(!q||q===P||!q.alive||(q.team===P.team&&!all))return; d=dist2d(q.x,q.z,o.x,o.z); if(d<9)damagePlayer(q,P,240*(1-d/9),"ability",false,{x:o.x,z:o.z}); });
  if(H.phase!=="live")return;
  if(H.mode==="tdm"){ H.scores[P.team]+=3; if(H.scores[P.team]>=H.target)endMatch(); }
  else if(H.mode==="ffa"){ P.kills+=3; if(P.kills>=H.target)endMatch(); }
}
/* nobody walks through it; the same on every computer */
function ckBombPush(s,map){ var b=map&&map.ckBombOn; if(!b||s.y>1||s.noclip)return; var dx=s.x-b.x,dz=s.z-b.z,d=Math.hypot(dx,dz); if(d<0.86){ if(d<0.01){dx=1;dz=0;d=1;} s.x=b.x+dx/d*0.86; s.z=b.z+dz/d*0.86; } }
/* --- looks --- */
var ckB=null,ckBTex=null,ckHoldK=0,ckHoldT=0,ckDrain=0,ckShakeT=0,ckBeepAt=0;
function ckBombTex(){
  if(ckBTex)return ckBTex; var r=seededRand(77),i;
  function wear(g,w,h,n){ for(i=0;i<n;i++){ g.strokeStyle="rgba("+(r()>0.45?"205,205,195":"15,15,12")+","+(0.05+r()*0.3).toFixed(2)+")"; g.lineWidth=0.6+r()*1.6; var x=r()*w,y=r()*h; g.beginPath(); g.moveTo(x,y); g.lineTo(x+(r()-0.5)*50,y+(r()-0.5)*24); g.stroke(); } for(i=0;i<n*2;i++){ g.fillStyle="rgba(25,20,12,"+(r()*0.16).toFixed(3)+")"; g.beginPath(); g.arc(r()*w,r()*h,2+r()*16,0,6.3); g.fill(); } }
  var c=ckCanvas(1024,256),g=c.getContext("2d"); g.fillStyle="#4c5140"; g.fillRect(0,0,1024,256);
  for(i=0;i<4;i++){ var x=i*256; g.strokeStyle="rgba(12,13,9,.75)"; g.lineWidth=3; g.strokeRect(x+7,9,242,238); g.fillStyle="#d8d2ba"; g.textAlign="center"; g.font="700 34px 'Arial Narrow',Arial"; g.fillText(["DANGER","CORE-7","DANGER","XK 0417"][i],x+128,66); g.font="700 17px Arial"; g.fillText(["HIGH EXPLOSIVE","HOLD BOTH GRIPS","KEEP CLEAR 30 M","LOT 22 / 1.1 D"][i],x+128,94);
    g.fillStyle="#d9a21c"; g.beginPath(); g.moveTo(x+128,118); g.lineTo(x+184,214); g.lineTo(x+72,214); g.fill(); g.fillStyle="#15150f"; g.font="900 66px Arial"; g.fillText("!",x+128,203); [[20,22],[236,22],[20,234],[236,234]].forEach(function(q){ g.fillStyle="#23251d"; g.beginPath(); g.arc(x+q[0],q[1],6,0,6.3); g.fill(); g.fillStyle="#8b8d80"; g.beginPath(); g.arc(x+q[0]-1,q[1]-1,3.6,0,6.3); g.fill(); }); }
  wear(g,1024,256,170); var body=ckTex(c,true,true);
  c=ckCanvas(1024,64); g=c.getContext("2d"); g.fillStyle="#d79a13"; g.fillRect(0,0,1024,64); g.fillStyle="#14130f"; for(i=-1;i<17;i++){ g.beginPath(); g.moveTo(i*64,64); g.lineTo(i*64+32,64); g.lineTo(i*64+96,0); g.lineTo(i*64+64,0); g.fill(); } wear(g,1024,64,110); var haz=ckTex(c,true,true);
  c=ckCanvas(256,256); g=c.getContext("2d"); g.fillStyle="#4f1a14"; g.fillRect(0,0,256,256); g.fillStyle="#968c72"; g.fillRect(0,96,256,56); g.fillStyle="#201a14"; g.font="900 34px Arial"; g.textAlign="center"; g.fillText("COMP-B",64,136); g.fillText("COMP-B",192,136); wear(g,256,256,130); var can=ckTex(c,true,true);
  return ckBTex={body:body,haz:haz,can:can};
}
function ckBuildBomb(){
  var g=new THREE.Group(),T=ckBombTex(),m=ckGetSet("metal"),i,a,E=ckEnv();
  function M(o){ o=Object.assign({envMap:E,envMapIntensity:0.9},o); if(ck_hq()){ o.normalMap=m.normal; o.roughnessMap=m.rough; o.normalScale=new THREE.Vector2(0.5,0.5); } return new THREE.MeshStandardMaterial(o); }
  var dark=M({color:0x24272b,roughness:0.66,metalness:0.75}),steel=M({color:0x565b61,roughness:0.52,metalness:0.9}),paint=M({map:T.body,roughness:0.75,metalness:0.35}),haz=M({map:T.haz,roughness:0.7,metalness:0.25}),can=M({map:T.can,roughness:0.6,metalness:0.2}),rub=new THREE.MeshStandardMaterial({color:0x15171a,roughness:0.9}),brass=M({color:0xc39a45,roughness:0.35,metalness:0.95}),wire=[0xa02018,0xc9a21a,0x2a4fa0,0x202225].map(function(c){ return new THREE.MeshStandardMaterial({color:c,roughness:0.55}); });
  function add(geo,mat,x,y,z,p){ var q=new THREE.Mesh(geo,mat); q.position.set(x||0,y||0,z||0); q.castShadow=true; q.receiveShadow=true; (p||g).add(q); return q; }
  function cy(r1,r2,h,mat,x,y,z,s,p){ return add(new THREE.CylinderGeometry(r1,r2,h,s||32),mat,x,y,z,p); }
  function bx(w,h,d,mat,x,y,z,p){ return add(ckRound(w,h,d,Math.min(w,h,d)*0.12),mat,x,y,z,p); }
  /* base on four feet */
  cy(0.4,0.46,0.05,dark,0,0.075,0,8); cy(0.405,0.405,0.045,haz,0,0.122,0,40); cy(0.36,0.4,0.03,steel,0,0.158,0,40);
  for(i=0;i<4;i++){ a=i*Math.PI/2+0.785; var f=bx(0.13,0.045,0.24,dark,Math.sin(a)*0.45,0.035,Math.cos(a)*0.45); f.rotation.y=a; cy(0.022,0.022,0.05,steel,Math.sin(a)*0.5,0.07,Math.cos(a)*0.5,6); }
  for(i=0;i<16;i++){ a=i/16*6.283; cy(0.011,0.011,0.016,steel,Math.sin(a)*0.375,0.18,Math.cos(a)*0.375,6); }
  /* painted housing with the charges strapped around it */
  cy(0.235,0.255,0.3,paint,0,0.325,0,48); cy(0.262,0.262,0.022,dark,0,0.19,0,48); cy(0.245,0.245,0.022,dark,0,0.478,0,48);
  for(i=0;i<6;i++){ a=(i+0.5)/6*6.283; var X=Math.sin(a)*0.305,Z=Math.cos(a)*0.305; cy(0.05,0.05,0.24,can,X,0.315,Z,20).rotation.y=a; cy(0.043,0.05,0.016,steel,X,0.443,Z,20); cy(0.05,0.05,0.012,steel,X,0.19,Z,20); cy(0.012,0.012,0.03,brass,X,0.462,Z,10);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.305,0.47],[0.315,0.54],[0.25,0.575],[0.165,0.53]].map(function(q,k){ var b=a+(k>1?0.22:k*0.08); return new THREE.Vector3(Math.sin(b)*q[0],q[1],Math.cos(b)*q[0]); })),14,0.0075,7),wire[i%4]); }
  [0.255,0.375].forEach(function(y){ add(new THREE.TorusGeometry(0.352,0.006,6,48),dark,0,y,0).rotation.x=Math.PI/2; });
  /* glass column with the core inside */
  cy(0.16,0.2,0.05,dark,0,0.515,0,32); cy(0.15,0.15,0.02,brass,0,0.548,0,32); for(i=0;i<4;i++){ a=i*Math.PI/2; cy(0.012,0.012,0.34,steel,Math.sin(a)*0.148,0.72,Math.cos(a)*0.148,12); }
  cy(0.15,0.158,0.045,dark,0,0.912,0,32); cy(0.105,0.14,0.03,steel,0,0.949,0,32); for(i=0;i<8;i++){ a=i/8*6.283; cy(0.008,0.008,0.012,brass,Math.sin(a)*0.13,0.938,Math.cos(a)*0.13,6); } cy(0.151,0.151,0.018,haz,0,0.882,0,32);
  var glass=add(new THREE.CylinderGeometry(0.128,0.128,0.33,32,1,true),ckGlass(),0,0.72,0); glass.castShadow=false;
  var coreM=new THREE.MeshStandardMaterial({color:0x14061f,emissive:0x9b4dff,emissiveIntensity:2.6,roughness:0.3,metalness:0.2}),core=add(new THREE.IcosahedronGeometry(0.07,2),coreM,0,0.72,0); core.castShadow=false;
  var cageM=M({color:0x3a3d44,roughness:0.4,metalness:0.9}),cage=new THREE.Group(); cage.position.y=0.72; g.add(cage); add(new THREE.TorusGeometry(0.092,0.006,8,36),cageM,0,0,0,cage); add(new THREE.TorusGeometry(0.092,0.006,8,36),cageM,0,0,0,cage).rotation.y=Math.PI/2;
  var gl=glowSprite(0x9b4dff,0.62,0.75); gl.position.y=0.72; g.add(gl);
  /* the ring that turns around it */
  var ring=new THREE.Group(); ring.position.y=0.72; g.add(ring); add(new THREE.TorusGeometry(0.235,0.014,10,56),steel,0,0,0,ring).rotation.x=Math.PI/2; var ledM=new THREE.MeshBasicMaterial({color:0xb87aff,toneMapped:false});
  for(i=0;i<8;i++){ a=i/8*6.283; bx(0.034,0.04,0.034,dark,Math.sin(a)*0.235,0,Math.cos(a)*0.235,ring).rotation.y=a; var l=add(new THREE.SphereGeometry(0.0075,8,6),ledM,Math.sin(a)*0.256,0,Math.cos(a)*0.256,ring); l.castShadow=false; }
  /* warning lamp */
  cy(0.05,0.06,0.02,dark,0,0.972,0,20); var lampM=new THREE.MeshStandardMaterial({color:0x5a0c08,emissive:0xff2a14,emissiveIntensity:0.3,roughness:0.25,transparent:true,opacity:0.95}),lamp=add(new THREE.SphereGeometry(0.04,18,10,0,6.3,0,1.57),lampM,0,0.99,0); lamp.scale.y=1.4; lamp.castShadow=false; var lg=glowSprite(0xff3018,0.7,0); lg.position.y=1.03; g.add(lg);
  /* control head: turns to whoever stands there; +z looks at the player */
  var con=new THREE.Group(); g.add(con); cy(0.255,0.255,0.03,dark,0,0.62,0,40,con).scale.set(1,1,1); con.children[0].visible=false;
  bx(0.06,0.05,0.2,steel,0,0.68,0.26,con); var head=new THREE.Group(); head.position.set(0,0.75,0.385); head.rotation.x=-0.62; con.add(head);
  bx(0.25,0.15,0.055,dark,0,0,0,head); bx(0.265,0.022,0.06,haz,0,0.078,0,head); bx(0.42,0.024,0.026,steel,0,-0.05,-0.012,head);
  var cv=ckCanvas(256,128),st=ckTex(cv,true,false),scr=add(new THREE.PlaneGeometry(0.205,0.1),new THREE.MeshBasicMaterial({map:st,toneMapped:false}),0,0.01,0.0288,head); scr.castShadow=false; for(i=0;i<4;i++)cy(0.006,0.006,0.008,brass,(i%2?1:-1)*0.114,(i>1?0.055:-0.06),0.028,6,head).rotation.x=Math.PI/2;
  /* two grips, shaped for the hands of the player */
  var grips=[-1,1].map(function(s){ var q=new THREE.Group(); q.position.set(s*0.215,0.0,0.0); q.rotation.x=0.62; head.add(q); var pr=function(pts,w,mat,b){ var z=new THREE.Mesh(ckProfile(pts,w,b),mat); z.castShadow=true; q.add(z); return z; };
    pr([[-0.03,0.012],[0.032,0.014],[0.036,-0.004],[0.03,-0.022],[0.054,-0.112],[0.048,-0.118],[0.002,-0.118],[-0.004,-0.108],[-0.014,-0.05],[-0.018,-0.012]],0.029,rub,0.008); pr([[-0.05,0.01],[0.036,0.01],[0.036,0.032],[-0.05,0.032]],0.034,steel,0.004); q.userData.tr=pr([[-0.042,0.008],[-0.034,0.008],[-0.036,-0.008],[-0.045,-0.021],[-0.048,-0.019],[-0.042,-0.006]],0.008,brass,0.001); return q; });
  ckMergeMoving(g,[con,ring,cage,core,gl,lamp,lg,glass]);
  g.userData={core:core,coreM:coreM,cage:cage,glow:gl,ring:ring,ledM:ledM,lampM:lampM,lg:lg,con:con,head:head,grips:grips,cv:cv,st:st,txt:"",p:0,yaw:0}; return g;
}
function ckBombScreen(u,p,held){
  var left=CK_HOLD*(1-p),t=held||p>0.005?left.toFixed(1):"10.0",k=t+(held?"h":"")+Math.round(p*40); if(u.txt===k)return; u.txt=k; var g=u.cv.getContext("2d"),hot=p>0.6;
  g.fillStyle="#07090a"; g.fillRect(0,0,256,128); g.fillStyle="rgba(255,255,255,.035)"; for(var y=0;y<128;y+=4)g.fillRect(0,y,256,1);
  var c=held?(hot?"#ff4a2a":"#ffb02a"):"#b98cff"; g.fillStyle=c; g.font="700 15px Arial"; g.textAlign="left"; g.fillText(held?"DETONATING":"ARMED",12,22); g.textAlign="right"; g.fillText("CORE-7",244,22); g.textAlign="center"; g.shadowColor=c; g.shadowBlur=12; g.font="700 66px Consolas,monospace"; g.fillText(t,128,84); g.shadowBlur=0;
  g.strokeStyle=c; g.lineWidth=2; g.strokeRect(12,99,232,17); g.fillRect(15,102,226*p,11); u.st.needsUpdate=true;
}
function ckHolder(snap,o){ var b=null; (snap.players||[]).forEach(function(q){ if(q.alive&&q.channel&&q.channel.kind==="orb:"+o.id&&(!b||(q.channel.progress||0)>(b.channel.progress||0)))b=q; }); return b; }
var ckBCol=[new THREE.Color(0x9b4dff),new THREE.Color(0xff3a12),new THREE.Color()];
function ckSyncBomb(snap,now){
  var o=(snap.orbs||[])[0],map=MAPS[G.mapId],on=o&&!o.taken; map.ckBombOn=on?o:null;
  if(!on){ if(ckB){ scene.remove(ckB); ckB=null; } return; }
  if(ckB&&ckB.parent!==scene)ckB=null;
  if(!ckB){ ckB=ckBuildBomb(); ckB.position.set(o.x,0,o.z); scene.add(ckB); ckB.userData.at=now; ckB.userData.yaw=Math.random()*6; }
  var u=ckB.userData,dt=clamp((now-u.at)/1000,0,0.1),h=ckHolder(snap,o),p=h?h.channel.progress||0:0; u.at=now;
  u.p=h?(p<u.p-0.03?lerp(u.p,p,1-Math.exp(-12*dt)):p):Math.max(0,u.p-dt*1.6); p=u.p;
  var me=G.mySnap,mine=me&&me.channel&&me.channel.kind==="orb:"+o.id,near=null,nd=5; if(mine)near=G.pred; else if(h)near=h; else (snap.players||[]).forEach(function(q){ if(!q.alive)return; var z=q.id===G.myId&&G.pred?G.pred:q,d=dist2d(z.x,z.z,o.x,o.z); if(d<nd){ nd=d; near=z; } });
  if(near){ var a=Math.atan2(near.x-o.x,near.z-o.z)-u.yaw; a=Math.atan2(Math.sin(a),Math.cos(a)); u.yaw+=a*(1-Math.exp(-(h?14:5)*dt)); } u.con.rotation.y=u.yaw;
  var c=ckBCol[2].copy(ckBCol[0]).lerp(ckBCol[1],p*p*(3-2*p)),pul=0.5+0.5*Math.sin(now/1000*(2.2+p*22)); u.coreM.emissive.copy(c); u.coreM.emissiveIntensity=2+pul*(1+p*3.5); u.ledM.color.copy(c).multiplyScalar(0.8+pul*0.7); u.glow.material.color.copy(c); u.glow.material.opacity=0.4+pul*0.2+p*0.35; u.glow.scale.setScalar(0.6+p*0.75+pul*0.06);
  u.core.scale.setScalar(1+pul*0.06+p*0.3); u.cage.rotation.y+=dt*(1+p*9); u.cage.rotation.x+=dt*(0.6+p*6); u.ring.rotation.y-=dt*(0.7+p*13); u.ring.position.y=0.72+Math.sin(now/900)*0.05*(1-p); u.ring.rotation.x=Math.sin(now/700)*0.07+p*0.1*Math.sin(now/60);
  u.lampM.emissiveIntensity=h?0.4+pul*4:0.3; u.lg.material.opacity=h?pul*0.75:0; ckBombScreen(u,p,!!h);
  if(h&&now>ckBeepAt){ ckBeepAt=now+lerp(850,110,p); SFX.beep(p>0.8,mine?0.7:soundVolAt(o.x,o.z,48),mine?0:soundPanAt(o.x,o.z)); }
}
/* the holder in my own view: step in, both hands on the grips */
var ckGripHands=null;
function ckBombView(dt,now){
  var me=G.mySnap,o=G.snap&&(G.snap.orbs||[])[0],on=!!(me&&me.alive&&me.channel&&o&&me.channel.kind==="orb:"+o.id&&ckB&&G.pred);
  if(ckShakeT>0){ ckShakeT=Math.max(0,ckShakeT-dt); var q=ckShakeT*ckShakeT*0.05; camera.rotation.z+=(Math.random()-0.5)*q; camera.rotation.x+=(Math.random()-0.5)*q; }
  ckHoldT=on?ckHoldT+dt:0; ckHoldK=clamp(ckHoldK+(on?dt/0.38:-dt/0.26),0,1); if(!ckB)ckHoldK=0; ckDrain=ckB?ckB.userData.p:0;
  if(on){ vmReloadT=0; G.ads=false; vmEquipT=1; }
  if(on&&ckHoldT<0.4){ var tx=G.pred.x-o.x,tz=G.pred.z-o.z,y=Math.atan2(tx,tz)-G.yaw,k0=1-Math.exp(-11*dt); y=Math.atan2(Math.sin(y),Math.cos(y)); G.yaw+=y*k0; G.pitch=lerp(G.pitch,-0.66,k0); }
  var third=ckThird(),k=ckHoldK*ckHoldK*(3-2*ckHoldK),show=ckHoldK>0&&!third;
  if(show&&G.pred){
    var b=ckB.position,dx=G.pred.x-b.x,dz=G.pred.z-b.z,d=Math.hypot(dx,dz)||1,p=ckB.userData.p; dx/=d; dz/=d;
    camera.position.x=lerp(camera.position.x,b.x+dx*0.86,k); camera.position.z=lerp(camera.position.z,b.z+dz*0.86,k); camera.position.y=lerp(camera.position.y,1.3,k); camera.position.x+=Math.sin(now/37)*0.0012*p*k; camera.position.y+=Math.sin(now/29)*0.0014*p*k;
    if(viewmodel&&k>0.35)viewmodel.visible=false;
    if(!ckGripHands||ckGripHands[0].parent!==ckB.userData.grips[0]){ ckGripHands=ckB.userData.grips.map(function(q,i){ var h=buildHand(0x2c3a4a,0,"r","pistol"); if(!i)h.scale.x=-1; h.frustumCulled=false; q.add(h); return h; }); }
    ckGripHands.forEach(function(h,i){ var e=clamp(ckHoldK*1.25-i*0.25,0,1); e=e*e*(3-2*e); h.visible=true; h.position.set((i?1:-1)*(1-e)*0.1+Math.sin(now/23+i)*0.0011*p,-(1-e)*0.3,(1-e)*0.32); h.rotation.set((1-e)*0.5,0,0); });
  }else if(ckGripHands)ckGripHands.forEach(function(h){ h.visible=false; });
  if(ckB){ var sq=on?Math.max(0,Math.sin(now/1000*3.1))*0.05+0.05:0; ckB.userData.grips.forEach(function(q,i){ q.rotation.z=lerp(q.rotation.z,(i?-1:1)*sq,1-Math.exp(-9*dt)); q.userData.tr.position.z=lerp(q.userData.tr.position.z,on?0.008:0,1-Math.exp(-12*dt)); }); }
}
/* others see him bend over it with both arms out */
function ckBombPose(snap,dt){ (snap.players||[]).forEach(function(p){ var r=G.remote[p.id],on=p.alive&&p.channel&&/^orb:/.test(p.channel.kind); if(!r||!r.soldier)return; r.hold=lerp(r.hold||0,on?1:0,1-Math.exp(-9*dt)); if(r.hold<0.01)return;
  var s=r.soldier,k=r.hold,j=Math.sin(performance.now()/160)*0.03; s.armL.rotation.x=lerp(s.armL.rotation.x,CK_HP[0]+j,k); s.armR.rotation.x=lerp(s.armR.rotation.x,CK_HP[0]-j,k); s.armL.rotation.z=lerp(s.armL.rotation.z,CK_HP[2],k); s.armR.rotation.z=lerp(s.armR.rotation.z,-CK_HP[2],k); if(s.foreL)s.foreL.rotation.x=lerp(s.foreL.rotation.x,CK_HP[1],k); if(s.foreR)s.foreR.rotation.x=lerp(s.foreR.rotation.x,CK_HP[1],k); }); }
var CK_HP=[-0.95,-0.5,0];
/* fire ball, black smoke, sparks and pieces */
function ckBlast(pos,s){
  ckFxInit(); var hq=fxQuality()>0.9,i,n,P=function(r,h){ return pos.clone().add(new THREE.Vector3(ckRnd(-r,r)*s,ckRnd(0,h||r)*s,ckRnd(-r,r)*s)); },V=function(a,b,up){ var t=Math.random()*6.3,v=ckRnd(a,b)*s; return new THREE.Vector3(Math.cos(t)*v,ckRnd(0.1,1)*(up||v),Math.sin(t)*v); };
  ckFx({p:pos.clone(),add:1,cell:17,s:6*s,life:0.14,a:0.6,c:[1,0.95,0.85]});
  n=hq?11:6; for(i=0;i<n;i++)ckFx({p:P(0.5),add:1,cell:Math.random()*4|0,s:ckRnd(1.3,2.4)*s,grow:ckRnd(0.8,1.5),r:Math.random()*6.3,spin:ckRnd(-1.4,1.4),v:V(0.6,2.6,2.6*s),drag:2.6,g:-1.2,life:ckRnd(0.35,0.95),hold:1.8,c:[0.62,0.55,0.5]});
  n=hq?12:6; for(i=0;i<n;i++)ckFx({p:P(0.7,0.9),cell:8+(Math.random()*4|0),s:ckRnd(1.5,2.6)*s,grow:ckRnd(1.2,2.3),r:Math.random()*6.3,spin:ckRnd(-0.5,0.5),v:V(0.4,2,2.8*s),drag:1.7,g:-0.7,life:ckRnd(1.2,2.8),fadeIn:0.2,a:0.92,hold:2.2,c:i%3?[0.045,0.042,0.04]:[0.2,0.15,0.1]});
  n=hq?34:14; for(i=0;i<n;i++)ckFx({p:P(0.2),add:1,dir:new THREE.Vector3(0,1,0),streak:1,v:V(4,13,9*Math.sqrt(s)),g:10,drag:0.7,cell:19,s:0.03*s,len:ckRnd(0.2,0.55)*s,life:ckRnd(0.35,1),hold:2});
  n=hq?22:10; for(i=0;i<n;i++)ckFx({p:P(0.3),cell:18,v:V(3,9,8*Math.sqrt(s)),g:11,drag:0.4,s:ckRnd(0.05,0.16)*s,r:Math.random()*6.3,spin:ckRnd(-14,14),life:ckRnd(0.8,1.6),hold:5,c:[0.1,0.09,0.08]});
  n=hq?10:6; for(i=0;i<n;i++){ var t=i/n*6.3; ckFx({p:pos.clone().setY(Math.max(0.2,pos.y-0.5*s)),cell:8+(i%4),s:0.9*s,grow:2.2,r:t,v:new THREE.Vector3(Math.cos(t)*7*s,0.2,Math.sin(t)*7*s),drag:3.2,life:0.9,fadeIn:0.05,a:0.5,c:[0.42,0.32,0.2]}); }
  ckFlash(0xff9440,9*s,15*s,pos.clone().setY(pos.y+0.6)); var d=G.pred?Math.hypot(G.pred.x-pos.x,G.pred.z-pos.z):99; ckShakeT=Math.max(ckShakeT,clamp((1.5-d/(16*s))*Math.min(1,s),0,1.4));
}
