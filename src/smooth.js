/* ---------- smooth picture: nothing is built in the middle of a fight, and nobody is thrown to another place ---------- */
/* --- every gun is made once, during the loading screen, and kept --- */
var ckVm={},ckVmSuf="",ckWorldGun={},ckWarmed="";
function ckVmKeep(g,t){ for(var k in ckVm)ckEach(ckVm[k].vm,g,t); for(k in ckWorldGun)ckEach(ckWorldGun[k],g,t); }
function buildViewmodel(id){
  var suf="|"+settings.finish+"|"+settings.charm+"|"+ck_hq(),k,c;
  if(viewmodel)camera.remove(viewmodel);
  if(suf!==ckVmSuf){ var old=ckVm; ckVm={}; ckVmSuf=suf; for(k in old)ckTrash(old[k].vm); }
  c=ckVm[id];
  if(!c){
    viewmodel=null; buildViewmodelNew(id); c=ckVm[id]={vm:viewmodel,parts:vmParts,base:vmBase,ads:vmAdsY,st:[]};
    viewmodel.traverse(function(o){ c.st.push([o,o.position.clone(),o.quaternion.clone(),o.scale.clone(),o.visible]); });
  } else {
    c.st.forEach(function(q){ q[0].position.copy(q[1]); q[0].quaternion.copy(q[2]); q[0].scale.copy(q[3]); q[0].visible=q[4]; });
    viewmodel=c.vm; vmParts=c.parts; vmBase=c.base; vmAdsY=c.ads; vmWeaponId=id; camera.add(viewmodel);
  }
  vmReloadT=0; ckRelU=0;
}
function ckGunFor(w,col,skin){
  var k=w+"|"+col+"|"+skin+"|"+ck_hq(),m=ckWorldGun[k];
  if(!m){ m=buildWeaponModel(w,{finish:col,world:true,skin:skin}); m.traverse(function(o){ o.userData={}; if(o.isMesh)o.castShadow=ck_hq(); }); ckWorldGun[k]=m; }
  return m.clone();
}
/* builds a few guns at a time so the loading screen stays alive, then lets the graphics card see each of them once */
function ckWarm(alive,done){
  var ids=Object.keys(WEAPONS),key=settings.finish+settings.charm+ck_hq(),keep=vmWeaponId,i=0; if(ckWarmed===key){ done(null); return; }
  (function step(){
    if(!alive())return; var t=performance.now();
    try{ while(i<ids.length&&performance.now()-t<60){ buildViewmodel(ids[i]); i++; } }catch(e){ i=ids.length; }
    if(i<ids.length){ $("ckLoad").querySelector("b").textContent="Preparing weapons "+Math.round(i/ids.length*100)+"%"; setTimeout(step,0); return; }
    buildViewmodel(keep); ckWarmed=key; var box=new THREE.Group(); ids.forEach(function(id){ var m=ckVm[id]; if(m&&m.vm!==viewmodel)box.add(m.vm); });
    ids.forEach(function(id){ var m=ckGunFor(id,0x888888,"standard"); m.position.set(0,0,-3); box.add(m); }); camera.add(box);
    done(function(draw){ if(draw)try{ ckDrawAll(); }catch(e){} camera.remove(box); while(box.children.length)box.remove(box.children[0]); });
  })();
}
/* --- the eye: between two calculation steps, and gliding over every correction --- */
var ckOff={x:0,y:0,z:0},ckReal=null,ckHist=[],ckSentAt={},ckInN=0,ckSimAcc=0,ckPrevP=null,ckSnapC=0,ckSnapAt=0,ckSnapMs=60;
function ckResetView(){ ckOff.x=ckOff.y=ckOff.z=0; ckHist.length=0; ckPrevP=null; ckReal=null; }
function ckMix(a,b,k){ if(!a||Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+Math.abs(a.z-b.z)>1.2)return {x:b.x,y:b.y,z:b.z}; return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k}; }
/* a real person from another computer is in this match */
function ckGuests(){ if(G.role!=="host"||!H)return false; for(var i=0;i<H.order.length;i++){ var P=H.players[H.order[i]]; if(P&&!P.isHost&&!P.bot)return true; } return false; }
/* what was walked during a long pause is shown as a short glide */
function ckLeap(x,y,z){ if(ckSimDt<0.12)return; var k=1-0.08/ckSimDt,dx=(G.pred.x-x)*k,dy=(G.pred.y-y)*k,dz=(G.pred.z-z)*k; if(Math.hypot(dx,dy,dz)<2.4){ ckOff.x-=dx; ckOff.y-=dy; ckOff.z-=dz; } }
function ckViewIn(dt){
  if(!G.pred)return; ckReal={x:G.pred.x,y:G.pred.y,z:G.pred.z}; var k=Math.exp(-11*Math.min(ckSimDt,0.1)); ckOff.x*=k; ckOff.y*=k; ckOff.z*=k; if(Math.hypot(ckOff.x,ckOff.y,ckOff.z)>2.5)ckOff.x=ckOff.y=ckOff.z=0;
  var v=ckReal; if(G.role==="guest")v=ckMix(ckPrevP,ckReal,clamp(ckSimAcc*60,0,1)); else if(H&&H.players[G.myId]&&!H.players[G.myId].noclip)v=ckMix(H.players[G.myId].ckP,ckReal,clamp(hostAcc*60,0,1));
  G.pred.x=v.x+ckOff.x; G.pred.y=v.y+ckOff.y; G.pred.z=v.z+ckOff.z;
}
function ckViewOut(){ if(ckReal&&G.pred){ G.pred.x=ckReal.x; G.pred.y=ckReal.y; G.pred.z=ckReal.z; } ckReal=null; }
/* guest: same 1/60 steps as the host */
function ckPredict(input,speed,frozen){
  var st=1/60,g=0,x=G.pred.x,y=G.pred.y,z=G.pred.z; ckSimAcc+=ckSimDt;
  while(ckSimAcc>=st&&g<26){ ckPrevP={x:G.pred.x,y:G.pred.y,z:G.pred.z}; simulateMove(G.pred,input,st,MAPS[G.mapId],speed,frozen); ckSimAcc-=st; g++; } if(g>=26)ckSimAcc=0; ckLeap(x,y,z);
  var now=performance.now(); ckHist.push({t:now-ckSimAcc*1000,x:G.pred.x,y:G.pred.y,z:G.pred.z}); while(ckHist.length&&now-ckHist[0].t>2500)ckHist.shift();
}
function ckHistAt(t){ var h=ckHist,i=h.length-1; if(i<0||t<h[0].t-30)return null; while(i>0&&h[i].t>t)i--; var a=h[i],b=h[Math.min(i+1,h.length-1)],k=b.t>a.t?clamp((t-a.t)/(b.t-a.t),0,1):0; return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k}; }
/* the host says where I was when it had my input number N, so it is compared with where I was then, not with where I am now */
function ckReconcile(me){
  if(ckReal)ckViewOut(); var p=G.pred,sent=ckSentAt[me.ackN],h=sent?ckHistAt(sent+me.ackA*1000):null,ex,ey,ez,d,k;
  if(!me.alive){ p.x=me.x; p.y=me.y; p.z=me.z; p.vx=p.vy=p.vz=0; ckResetView(); return; }
  if(!h){ if(!G.predInit||Math.hypot(me.x-p.x,me.z-p.z)>4){ p.x=me.x; p.y=me.y; p.z=me.z; ckResetView(); } return; }
  ex=me.x-h.x; ey=me.y-h.y; ez=me.z-h.z; d=Math.hypot(ex,ey,ez); if(d<0.03)return;
  if(d>3){ p.x=me.x; p.y=me.y; p.z=me.z; p.vx=p.vy=p.vz=0; ckResetView(); return; }
  k=d>0.6?1:0.35; ex*=k; ey*=k; ez*=k;
  if(d<0.6&&overlapsMap(MAPS[G.mapId],p.x+ex,p.y+ey+0.02,p.z+ez,playerHeight(p.crouch)))return;
  p.x+=ex; p.y+=ey; p.z+=ez; if(ckPrevP){ ckPrevP.x+=ex; ckPrevP.y+=ey; ckPrevP.z+=ez; } ckHist.forEach(function(q){ q.x+=ex; q.y+=ey; q.z+=ez; }); ckOff.x-=ex; ckOff.y-=ey; ckOff.z-=ez;
}
/* thirty times a second, and at once when a key changes */
var ckLastIn="";
function ckSendInput(input){
  inputAcc+=ckSimDt; var s=[input.mx,input.mz,input.btn].join(); if(inputAcc<1/30&&!(s!==ckLastIn&&inputAcc>0.012))return;
  inputAcc=0; ckLastIn=s; ckInN++; ckSentAt[ckInN]=performance.now(); delete ckSentAt[ckInN-150];
  netSendToHost({t:"input",n:ckInN,mx:input.mx,mz:input.mz,yaw:input.yaw,pitch:input.pitch,btn:input.btn,ping:G.ping,throwPower:throwPowerNow()});
}
function ckSnapCame(){ var n=performance.now(),d=n-ckSnapAt; ckSnapAt=n; ckSnapC++; if(d>15&&d<400)ckSnapMs=lerp(ckSnapMs,d,0.12); }
/* other players walk evenly from one picture to the next */
function ckMoveRemote(r,p){
  var q=G.role!=="guest"&&H&&H.players[p.id];
  if(q&&!p.ckMe){ var v=ckMix(q.ckP,q,clamp(hostAcc*60,0,1)); r.x=v.x; r.y=v.y; r.z=v.z; return; }
  if(p.ckMe){ r.x=p.x; r.y=p.y; r.z=p.z; return; }
  if(r.sn!==ckSnapC){ r.sn=ckSnapC; r.fx=r.x; r.fy=r.y; r.fz=r.z; r.u=0; } r.u=Math.min(1,(r.u||0)+ckSimDt*1000/(ckSnapMs*1.1));
  r.x=lerp(r.fx,p.x,r.u); r.y=lerp(r.fy,p.y,r.u); r.z=lerp(r.fz,p.z,r.u);
}
/* some browsers now and then report one huge mouse step that never happened */
var ckMA=8,ckMT=0;
function ckMouseOk(e){ var m=Math.abs(e.movementX)+Math.abs(e.movementY),n=performance.now(),gap=n-ckMT; ckMT=n; if(m>260&&m>ckMA*12&&gap<120)return false; ckMA=lerp(ckMA,Math.min(m,200),0.2); return true; }
/* duel: the return after a death is clearly seen as a return, not as a jump */
function ckDeathShade(on){ var e=$("ckShade"); e.style.transition=on?"opacity .1s":"opacity .4s"; e.style.opacity=on?0.8:0; }
/* the loading screen draws everything once (the whole map, soldiers, fire, smoke, bullet holes, casings), so the first shot and the first kill have nothing left to load */
function ckDrawAll(){
  var back=[],cs=null,geo=[],img;
  try{
    if(G.snap)syncRemoteModels(G.snap,0.016);
    if(ckFxS)[ckFxS.hole,ckFxS.soft,ckFxS.add].forEach(function(m){ geo.push([m,m.visible]); m.visible=true; m.geometry.setDrawRange(0,6); });
    if(ckCase||(vmParts&&vmParts.slide)){ var n=effects.length; ckCasing(new THREE.Vector3(),new THREE.Vector3(1,0,0)); if(effects.length>n){ cs=effects.pop().obj; } }
    scene.traverse(function(o){ if(o.isSkinnedMesh&&!o.boundingSphere)o.computeBoundingSphere(); if(o.frustumCulled&&(o.isMesh||o.isSprite)){ back.push(o); o.frustumCulled=false; } });
    renderer.shadowMap.needsUpdate=true; renderer.render(scene,camera);
    var gl=renderer.getContext(); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4)); /* wait until the card has really finished */
  }catch(e){}
  back.forEach(function(o){ o.frustumCulled=true; }); geo.forEach(function(q){ q[0].geometry.setDrawRange(0,0); q[0].visible=q[1]; }); if(cs)scene.remove(cs);
}
