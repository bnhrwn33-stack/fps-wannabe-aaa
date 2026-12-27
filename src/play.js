/* ---------- fists and knife ---------- */
function ckMelee(id){ return id==="knife"||id==="fists"; }
var ckSwing={t:9,side:1,hit:false},ckShot=9,ckSpinV=0,ckCylA=0,ckCylT=0,ckLastR=0;
function ckSwingLen(){ return vmWeaponId==="fists"?0.34:0.42; }
function ckStartSwing(){ ckSwing.t=0; ckSwing.side*=-1; }
/* reach out fast, stop at the end for a moment, come back slower */
function ckPunch(u){ return u<0.3?1-Math.pow(1-u/0.3,3):u<0.42?1:u<1?1-(function(q){return q*q*(3-2*q);})((u-0.42)/0.58):0; }
/* knife: [time, x,y,z, pitch,yaw,roll]; a slash from the right, then a backhand from the left */
var CK_SLASH=[[[0,0,0,0,0,0,0],[0.18,0.07,0.09,0.03,0.25,-0.55,-0.5],[0.42,-0.2,0.04,-0.16,0.42,0.42,0.7],[0.58,-0.25,-0.02,-0.1,0.4,0.52,0.8],[1,0,0,0,0,0,0]],
  [[0,0,0,0,0,0,0],[0.2,-0.24,0.05,0,0.42,0.5,0.85],[0.44,-0.03,0.07,-0.22,0.05,-0.2,-0.7],[0.6,0.04,0.02,-0.12,-0.02,-0.5,-0.8],[1,0,0,0,0,0,0]]];
function ckKeys(K,u){ for(var i=1;i<K.length-1&&u>K[i][0];i++); var a=K[i-1],b=K[i],q=clamp((u-a[0])/(b[0]-a[0]),0,1); q=q*q*(3-2*q); return a.slice(1).map(function(v,n){ return lerp(v,b[n+1],q); }); }
/* moving parts of every weapon; runs after the normal weapon sway */
function ckAnimate(dt,now){
  var P=vmParts,u; ckSwing.t+=dt; ckShot+=dt;
  if(P.fists){
    u=ckSwing.t/ckSwingLen(); var e=u<1?ckPunch(u):0,wind=u<0.12?Math.sin(u/0.12*Math.PI)*0.03:0,b=Math.sin(now/620)*0.006;
    P.fists.forEach(function(h,i){ var on=h.ckS===ckSwing.side,s=h.ckS,k=on?e:0,r=on?0:e;
      h.position.set(lerp(s*0.155,s*0.03,k),lerp(-0.01,0.14,k)+b*(i?1:-1)-r*0.025,lerp(i?0.03:0.07,-0.2,k)+(on?wind:0)+r*0.04);
      h.rotation.set(lerp(0.62,0.2,k),lerp(s*0.42,s*0.3,k),lerp(s*-0.35,s*-0.85,k)); });
    viewmodel.rotation.z+=e*0.05*ckSwing.side; camera.rotation.z+=e*0.012*ckSwing.side; return;
  }
  if(vmWeaponId==="knife"){
    var md=viewmodel.children[0]; u=ckSwing.t/ckSwingLen(); if(md){ var k=ckKeys(CK_SLASH[ckSwing.side>0?0:1],Math.min(1,u)); md.position.set(k[0],k[1],k[2]); md.rotation.set(k[3],k[4],k[5]); if(u<1)camera.rotation.z+=ckSwing.side*0.012*Math.sin(u*Math.PI); }
    return;
  }
  var me=G.mySnap,empty=me&&WEAPONS[me.weapon]&&me.weapon===vmWeaponId&&me.ammo<=0,t=ckShot;
  ckRelEnd+=dt; if(vmReloadT>0)ckRelEnd=0; if(vmReloadT<=0&&ckRelEnd<0.5)empty=false;
  if(P.pmag){ if(vmReloadT>0){ ckRelU=1-vmReloadT; P.slide.position.z=P.slideZ+ckPistolReload(P,ckRelU,ckRelEmpty)*0.042; }
    else if(ckLastR>0||ckRelU>0){ ckRelU=0; ckPistolReload(P,0,false); } }
  if(P.slide&&!(P.pmag&&vmReloadT>0)){ /* back in 35 ms, short stop, spring returns; stays open on an empty magazine */
    var bk=t<0.035?t/0.035:t<0.055?1:t<0.15?1-Math.pow((t-0.055)/0.095,1.6):0; if(empty&&t>0.03)bk=vmReloadT>0&&vmReloadT<0.16?vmReloadT/0.16:0.86; if(vmReloadT>0&&vmReloadT<0.16&&!empty)bk=Math.max(bk,vmReloadT/0.16);
    if(t<dt*1.01)bk=1; P.slide.position.z=P.slideZ+bk*0.042; }
  if(P.slide||P.hammer){ var fl=t<0.05?t/0.05:Math.exp(-(t-0.05)*15)*Math.cos((t-0.05)*24); if(t<0.6)viewmodel.rotation.x+=(P.hammer?0.24:0.13)*fl; }
  if(P.carrier){ var c=t<0.022?1:t<0.075?1-(t-0.022)/0.053:0; if(vmReloadT>0&&vmReloadT<0.2)c=Math.max(c,Math.sin(vmReloadT/0.2*Math.PI)); P.carrier.position.z=P.carrierZ+c*0.034; if(P.charge)P.charge.position.z=P.chargeZ+(vmReloadT>0&&vmReloadT<0.2?Math.sin(vmReloadT/0.2*Math.PI)*0.06:0); }
  if(P.magUp&&P.mag){ var mq=clamp(P.magY-P.mag.position.y,0,0.17)/0.17; P.mag.position.y=P.magY+mq*0.13; P.mag.position.z=-0.06+mq*0.1; P.mag.rotation.x=-mq*0.4; }
  if(P.cyl){ if(ckLastR<=0&&vmReloadT>0)ckCylT=Math.round(ckCylT); ckCylA=lerp(ckCylA,ckCylT,1-Math.exp(-24*dt)); var op=vmReloadT>0?Math.sin(clamp(vmReloadT*1.15,0,1)*Math.PI):0,o2=clamp(op*1.8,0,1); P.cyl.rotation.z=-ckCylA*1.0472-(vmReloadT>0?(1-vmReloadT)*7*o2:0); P.cyl.position.x=-0.05*o2; P.cyl.position.y=P.cylY-0.018*o2; P.hammer.rotation.x=t<0.04?0:t<0.3?Math.sin((t-0.04)/0.26*Math.PI)*0.75:0; viewmodel.rotation.z-=0.5*o2; }
  if(P.cyl&&P.supportHand)ckRelHand(P.supportHand,ckKeys(CK_RH_CYL,vmReloadT>0?1-vmReloadT:0));
  if(P.breakBar){ var bo=vmReloadT>0?clamp(Math.sin(vmReloadT*Math.PI)*1.7,0,1):0; P.breakBar.rotation.x=-bo*0.62; viewmodel.rotation.z+=bo*0.12; }
  if(P.strings){ var dr=empty&&vmReloadT<=0?0:vmReloadT>0?clamp((1-vmReloadT)*1.7-0.2,0,1):1; if(t<0.03)dr=0; ckString(P,dr); P.arrow.visible=dr>0.98; }
  if(P.spin){ var fire=t<0.14; ckSpinV=lerp(ckSpinV,fire?34:0,1-Math.exp(-(fire?9:2.2)*dt)); P.spin.rotation.z+=ckSpinV*dt; if(fire){ viewmodel.position.x+=(Math.random()-0.5)*0.004; viewmodel.position.y+=(Math.random()-0.5)*0.004; } }
  if(P.bolt&&!P.semiAuto&&vmPumpT>0&&vmReloadT<=0){ var bc=Math.sin(clamp((1-vmPumpT)*1.15-0.12,0,1)*Math.PI); P.bolt.position.z=P.boltZ+bc*0.075; P.bolt.rotation.z=Math.min(1,bc*2)*0.8; viewmodel.rotation.z-=bc*0.07; }
  if(P.flash&&P.noFlash)P.flash.visible=false; ckLastR=vmReloadT;
}
/* ---------- pistol reload with both hands ----------
   everything follows u: 0 = start, 1 = done, so it always takes exactly the time of the weapon.
   hand: [u, x,y,z, turn x,y,z] added to the two-handed grip; mag: [u, how far below its place along the grip] */
var CK_RH=[[0,0,0,0,0,0,0],[0.08,-0.02,-0.015,0.01,0,0,0.1],[0.2,-0.09,-0.24,0.08,0.3,0,0.25],[0.32,-0.08,-0.34,0.1,0.3,0,0.2],[0.47,-0.012,-0.2,0.05,0.12,0.05,0.08],[0.56,0.0,-0.082,0.02,0.05,0,0.03],[0.6,0.0,-0.075,0.018,0.05,0,0.03]],
  CK_RH_TAP=[[0.72,-0.03,-0.05,0.02,0,0,0.12],[0.88,0,0,0,0,0,0],[1,0,0,0,0,0,0]],
  CK_RH_RACK=[[0.69,-0.09,0.03,-0.01,0,-0.7,-0.3],[0.745,-0.012,0.098,0.0,0,-0.95,-0.45],[0.8,-0.012,0.098,0.042,0,-0.95,-0.45],[0.84,-0.05,0.09,0.07,0,-0.8,-0.4],[0.95,0,0,0,0,0,0],[1,0,0,0,0,0,0]],
  /* revolver: open the cylinder, fetch rounds, load, close */
  CK_RH_CYL=[[0,0,0,0,0,0,0],[0.14,-0.05,0.03,-0.03,0,0,0.1],[0.32,-0.08,-0.24,0.05,0.2,0,0.2],[0.5,-0.075,0.03,0.0,0,-0.15,0.05],[0.6,-0.06,0.035,-0.035,0,-0.15,0],[0.68,-0.07,0.03,0.0,0,-0.15,0.05],[0.76,-0.06,0.035,-0.035,0,-0.15,0],[0.88,-0.03,0.03,-0.02,0,0,0],[1,0,0,0,0,0,0]],
  /* the whole gun: [u, x,y,z, turn x,y,z] */
  CK_RG=[[0,0,0,0,0,0,0],[0.12,-0.07,0.09,0,0.3,0.14,-0.34],[0.47,-0.075,0.1,0,0.34,0.16,-0.38],[0.555,-0.075,0.1,0,0.34,0.16,-0.38],[0.585,-0.075,0.118,0,0.38,0.16,-0.36],[0.69,-0.06,0.03,-0.06,0.14,0.16,-0.1],[0.8,-0.06,0.025,-0.045,0.12,0.16,-0.08],[0.83,-0.06,0.025,-0.075,0.06,0.16,-0.08],[1,0,0,0,0,0,0]];
var CK_AX={y:-0.966,z:0.258},CK_HC=null,ckRelEmpty=false,ckRelEnd=9,ckRelU=0;
function ckRelHand(h,k){ if(!CK_HC)CK_HC=new THREE.Vector3(-0.01,-0.055,0.02); h.rotation.set(k[3],k[4],k[5]); var c=CK_HC.clone().applyEuler(h.rotation); h.position.set(CK_HC.x+k[0]-c.x,CK_HC.y+k[1]-c.y,CK_HC.z+k[2]-c.z); }
function ckPistolReload(P,u,empty){
  var md=P.relRoot,k=ckKeys(CK_RG,u); md.position.set(k[0],k[1],k[2]); md.rotation.set(k[3],k[4],k[5]);
  k=ckKeys(CK_RH.concat(empty?CK_RH_RACK:CK_RH_TAP),u); ckRelHand(P.supportHand,k);
  var m=P.pmag,d; m.rotation.set(0,0,0);
  if(u<0.1){ d=0; m.position.set(0,0,0); }
  else if(u<0.32){ var f=(u-0.1)/0.22; d=0.62*f*f+0.1*f; m.position.set(0,CK_AX.y*d,CK_AX.z*Math.min(d,0.12)); m.rotation.x=Math.max(0,d-0.12)*1.6; }
  else if(u<0.565){ /* held by the hand, pushed in along the grip */
    var q=clamp((u-0.47)/0.085,0,1),e=ckKeys(CK_RH,0.555),c=ckKeys(CK_RH,u); m.position.set(c[0]-e[0],c[1]-e[1],c[2]-e[2]); m.position.lerp(new THREE.Vector3(0,CK_AX.y*0.118*(1-q),CK_AX.z*0.118*(1-q)),clamp((u-0.42)/0.05,0,1)); }
  else m.position.set(0,0,0);
  m.visible=!(u>0.27&&u<0.33);
  return empty?(u<0.745?0.86:u<0.8?lerp(0.86,1.05,(u-0.745)/0.055):u<0.822?1.05*(1-(u-0.8)/0.022):0):0;
}
function ckReloadSound(id){
  var def=WEAPONS[id],T=def.reload*1000,me=G.mySnap,n=G.ckRel=(G.ckRel||0)+1; ckRelEmpty=!!(me&&me.weapon===id&&me.ammo<=0); ckRelU=0;
  if(!vmParts.pmag){ SFX.reload(); return; }
  function at(u,f){ setTimeout(function(){ if(G.ckRel===n&&vmReloadT>0&&vmWeaponId===id)f(); },u*T); }
  at(0.09,function(){ playNoise(0.05,2600,0.32,"bandpass"); playTone(900,0.03,0.05,"square"); });
  at(0.555,function(){ playNoise(0.07,1500,0.5,"bandpass"); playTone(240,0.05,0.16,"triangle"); });
  if(ckRelEmpty){ at(0.75,function(){ playNoise(0.06,2300,0.35,"bandpass"); }); at(0.805,function(){ playNoise(0.06,3100,0.5,"bandpass"); playTone(420,0.04,0.12,"triangle"); }); }
}
/* ---------- levi_drop: every gun, free, everywhere ---------- */
function ckAll(P){ return !!P&&!P.bot&&/^levi_drop( \(\d+\))?$/i.test(P.name||""); }
function ckAllList(){ return ["pistol"].concat(WEAPON_ORDER); }
function ckArsenal(P,dir){
  if(!ckAll(P)||!P.alive||H.mode==="arms")return; var L0=ckAllList(),w=P.weapons[P.cur],i=L0.indexOf(w&&w.id),id;
  if(i<0)i=L0.indexOf(P.ckGun); i=i<0?(dir>0?0:L0.length-1):(i+(dir>0?1:-1)+L0.length)%L0.length; id=P.ckGun=L0[i];
  var d=WEAPONS[id],sl=d.slot; P.weapons[sl]={id:id,ammo:d.mag,reserve:d.reserve}; P.reloadEnd=0; P.cur=sl==="primary"?"secondary":"primary"; if(!P.weapons[P.cur])P.cur="knife"; switchSlot(P,sl);
  emit({kind:"arsenal",to:P.id,text:(i+1)+" / "+L0.length+"  "+d.name});
}
function ckKeepFull(P){ if(!ckAll(P))return; P.money=Math.max(P.money,16000); ["primary","secondary"].forEach(function(s){ var w=P.weapons[s]; if(w&&WEAPONS[w.id])w.reserve=WEAPONS[w.id].reserve; }); }
/* a shot of mine was really fired (or predicted) */
function ckMyShot(){ ckShot=0; ckCylT++; }
/* ---------- peeking around walls ---------- */
var CK_PEEK=0.55,ckLean=0,touchPeek=0;
/* -1 left, 1 right; less when a wall is in the way, so nobody ever looks or shoots through it */
function ckPeekTo(map,p,yaw,btn){
  var s=((btn&BTN.leanR)?1:0)-((btn&BTN.leanL)?1:0); if(!s||!p.onGround||p.climbing||p.mantleT>0)return 0;
  var h=raycastMap(map,{x:p.x,y:p.y+playerHeight(p.crouch)-0.18,z:p.z},{x:Math.cos(yaw)*s,y:0,z:-Math.sin(yaw)*s},CK_PEEK+0.25);
  var k=h.box?clamp((h.dist-0.22)/CK_PEEK,0,1):1,y=p.y+playerHeight(p.crouch)-0.26;
  while(k>0&&overlapsMap(map,p.x+Math.cos(yaw)*s*k*CK_PEEK,y,p.z-Math.sin(yaw)*s*k*CK_PEEK,0.16,0.13))k=Math.max(0,k-0.12); /* wall corners */
  return s*k;
}
function ckPeekMe(btn,dt){ var me=G.mySnap,to=me&&me.alive&&!me.channel&&!me.droneMode&&G.pred?ckPeekTo(MAPS[G.mapId],G.pred,G.yaw,btn):0; ckLean=lerp(ckLean,to,1-Math.exp(-10*dt)); if(Math.abs(ckLean)<0.003)ckLean=0; }
/* other players see the whole body tilt */
function ckPeekPose(s,r,p,dt){
  r.lean=lerp(r.lean||0,p.alive?p.lean||0:0,p.ckMe?1:1-Math.exp(-14*dt)); var a=r.lean*Math.asin(CK_PEEK/(playerHeight(p.crouch)-0.15))*0.95; s.group.rotation.z=a; s.legL.rotation.z=s.legR.rotation.z=-a*0.55;
}
/* ---------- camera views ---------- */
var CK_VIEWS=[["First person",0,0,0],["Behind, right shoulder",0.62,0.22,2.1],["Behind, left shoulder",-0.62,0.22,2.1],["Far view",0.35,0.75,4.3]],ckAimD=20,ckCamK=0;
function ckView(){ return clamp(settings.camView|0,0,CK_VIEWS.length-1); }
function ckThird(){ var me=G.mySnap; return ckView()>0&&!G.ads&&me&&me.alive&&!me.droneMode&&!G.camViewId&&G.pred; }
function ckNextView(){ settings.camView=(ckView()+1)%CK_VIEWS.length; saveSettings(); if($("camSel"))$("camSel").value=settings.camView; toast("Camera: "+CK_VIEWS[ckView()][0]); }
function ckCamera(dt){
  if(!ckThird())return false; var v=CK_VIEWS[ckView()],p=G.pred,eye={x:p.x+Math.cos(G.yaw)*ckLean*CK_PEEK,y:p.y+playerHeight(p.crouch)-0.12,z:p.z-Math.sin(G.yaw)*ckLean*CK_PEEK},d=dirFromYawPitch(G.yaw,G.pitch),map=MAPS[G.mapId];
  /* where a bullet from the eye would land: the camera looks exactly there, so the crosshair never lies */
  var far=raycastMap(map,eye,d,120).dist; (G.snap.targets||[]).forEach(function(t){ if(!t.up)return; var h=rayAABB(eye,d,t.x-0.45,t.y,t.z-0.3,t.x+0.45,t.y+1.8,t.z+0.3); if(h>=0&&h<far)far=h; });
  (G.snap.players||[]).forEach(function(q){ if(q.id===G.myId||!q.alive)return; var h=rayAABB(eye,d,q.x-0.4,q.y,q.z-0.4,q.x+0.4,q.y+1.85,q.z+0.4); if(h>=0&&h<far)far=h; });
  far=clamp(far,2.5,80); ckAimD=1/lerp(1/ckAimD,1/far,1-Math.exp(-18*dt));
  var rx=Math.cos(G.yaw),rz=-Math.sin(G.yaw),side=function(o,s,l){ var r={x:rx*s,y:0,z:rz*s},h=raycastMap(map,o,r,l+0.22); return h.box?Math.max(0,h.dist-0.22):l; };
  var sx=side(eye,Math.sign(v[1])||1,Math.abs(v[1]))*(Math.sign(v[1])||1),o={x:eye.x+rx*sx,y:eye.y+v[2],z:eye.z+rz*sx},b={x:-d.x,y:-d.y,z:-d.z},h=raycastMap(map,o,b,v[3]+0.25),L=h.box?Math.max(0.25,h.dist-0.25):v[3]; ckCamK=L<ckCamK?L:lerp(ckCamK,L,1-Math.exp(-8*dt));
  camera.position.set(o.x+b.x*ckCamK,Math.max(p.y+0.25,o.y+b.y*ckCamK),o.z+b.z*ckCamK);
  var tx=eye.x+d.x*ckAimD-camera.position.x,ty=eye.y+d.y*ckAimD-camera.position.y,tz=eye.z+d.z*ckAimD-camera.position.z;
  camera.rotation.order="YXZ"; camera.rotation.set(Math.atan2(ty,Math.hypot(tx,tz)),Math.atan2(-tx,-tz),0); return true;
}
function ckSelf(p){ if(!ckThird()||ckCamK<0.7)return null; return Object.assign({},p,{x:G.pred.x,y:G.pred.y,z:G.pred.z,yaw:G.yaw,pitch:G.pitch,crouch:G.pred.crouch,speed:G.pred.speed2d,lean:ckLean,ckMe:true}); }
/* third-person arm moves for knife and fists */
function ckSwingPose(s,p,dt){
  var m=ckMelee(p.weapon),f=p.weapon==="fists"; s.ckSw=(s.ckSw==null?9:s.ckSw)+dt; if(s.gun)s.gun.visible=!f; if(!m||!p.alive||p.climbing||p.mantle)return;
  var u=s.ckSw/0.4,e=u<1?ckPunch(u):0,sd=s.ckSide||1;
  if(f){ s.ckGuard(0.0,sd>0?e:0,sd<0?e:0); } else if(e>0){ s.ckGuard(null,e,0); s.gun.rotation.y=-0.9*e; } else s.gun.rotation.y=0;
  s.body.rotation.y=(f?0.18:0.1)*e*sd;
}
function ckOnMelee(ev){
  var mine=ev.shooter===G.myId; if(mine&&G.role==="guest"&&!ev.hit)return;
  if(!mine||G.role!=="guest"){ if(mine)ckStartSwing(); var r=G.remote[ev.shooter]; if(r){ r.soldier.ckSw=0; r.soldier.ckSide=-(r.soldier.ckSide||1); } if(!mine||!ev.hit)SFX.shot(ev.weapon,mine?1:soundVolAt(ev.x,ev.z,14),mine?0:soundPanAt(ev.x,ev.z)); }
  if(ev.hit){ playNoise(0.09,ev.weapon==="fists"?420:900,0.6*(mine?1:soundVolAt(ev.x,ev.z,18)),null,{pan:mine?0:soundPanAt(ev.x,ev.z)}); playTone(ev.weapon==="fists"?95:140,0.12,0.5*(mine?1:soundVolAt(ev.x,ev.z,18)),"triangle",45,{pan:0}); }
}
/* ---------- practice targets always stand on something ---------- */
function ckFloorAt(map,x,z,maxY){ /* height of a flat, free 0.9 x 0.6 m spot at or below maxY; null when it is not free */
  var y=0,ok=true,hs=[]; [[-0.45,-0.3],[0.45,-0.3],[-0.45,0.3],[0.45,0.3],[0,0]].forEach(function(o){ var h=0; map.boxes.forEach(function(b){ if(Math.abs(x+o[0]-b.x)<b.w/2&&Math.abs(z+o[1]-b.z)<b.d/2&&(b.y||0)+b.h<=maxY+0.4)h=Math.max(h,(b.y||0)+b.h); }); hs.push(h); });
  y=hs[4]; hs.forEach(function(h){ if(Math.abs(h-y)>0.02)ok=false; });
  map.boxes.forEach(function(b){ if(Math.abs(x-b.x)<b.w/2+0.5&&Math.abs(z-b.z)<b.d/2+0.4&&(b.y||0)<y+1.85&&(b.y||0)+b.h>y+0.02)ok=false; }); return ok?y:null;
}
function ckGroundTargets(list,map){
  list.forEach(function(t){ var bx=t.baseX,bz=t.z,f=null,r,a; for(r=0;r<=5&&f==null;r+=0.4)for(a=0;a<(r?12:1)&&f==null;a++){ var x=bx+Math.cos(a/12*6.283)*r,z=bz+Math.sin(a/12*6.283)*r,q=ckFloorAt(map,x,z,t.y); if(q!=null&&Math.abs(x)<map.size/2-1&&Math.abs(z)<map.size/2-1){ f=q; t.baseX=t.x=x; t.z=z; t.y=q; } } if(f==null)t.y=0; ckTargetPath(t,map); });
}
function ckReach(map,x,z,y,want){ var a=0; for(var s=0.25;s<=want;s+=0.25){ var l=ckFloorAt(map,x-s,z,y),r=ckFloorAt(map,x+s,z,y); if(l==null||r==null||Math.abs(l-y)>0.03||Math.abs(r-y)>0.03)break; a=s; } return a; }
/* a moving target needs open floor; when its own place is too tight it goes to the nearest place that has room */
function ckTargetPath(t,map){
  if(!t.move)return; var want=t.amp,a=ckReach(map,t.baseX,t.z,t.y,want),lim=map.size/2-3; if(want<1.5)want=2.6;
  if(a<1.75)for(var r=1;r<=14&&a<1.75;r++)for(var k=0;k<14;k++){ var x=t.baseX+Math.cos(k/14*6.283)*r,z=t.z+Math.sin(k/14*6.283)*r,y,b;
    if(Math.abs(x)>lim-want||Math.abs(z)>lim||(H&&H.targets||[]).some(function(o){return o!==t&&Math.abs(o.z-z)<1.2&&Math.abs(o.baseX-x)<5;}))continue;
    y=ckFloorAt(map,x,z,Math.max(t.y,0.6)); if(y==null)continue; b=ckReach(map,x,z,y,want); if(b>=1.75){ a=b; t.baseX=t.x=x; t.z=z; t.y=y; break; } }
  t.amp=a; if(a<0.7)t.move=false;
}
/* ---------- skins screen ---------- */
var ckSkinsOpen=false,ckSkinGun="rifleM",CK_SWATCH={standard:"linear-gradient(135deg,#6a7078,#34383f)",cobalt:"linear-gradient(135deg,#4a86e8,#16233d)",solar:"linear-gradient(135deg,#ffe08a,#a87419)",void:"linear-gradient(135deg,#8a5be0,#1c1528)",crimson:"linear-gradient(135deg,#d6303f,#1d1a1b)"};
function ckRenderSkins(){
  $("skinGuns").innerHTML=["rifleM","pistol","revolver","smg","shotgun","sniper","crossbow","knife"].map(function(w){ return '<button type="button" data-g="'+w+'" class="'+(w===ckSkinGun?"sel":"")+'" title="'+esc(WEAPONS[w].name)+'" aria-label="'+esc(WEAPONS[w].name)+'">'+weaponSVG(w)+"</button>"; }).join("");
  $("skinGrid").innerHTML=FINISHES.map(function(f){ var bg=CK_SWATCH[f.id]||"url("+ckSkinTex(f.id).image.toDataURL("image/jpeg",0.8)+") center/90px"; return '<button type="button" data-s="'+f.id+'" class="'+(f.id===settings.finish?"sel":"")+'" aria-pressed="'+(f.id===settings.finish)+'"><i style="background:'+bg+'"></i><span>'+esc(f.name)+"</span></button>"; }).join("");
  $("skinGuns").querySelectorAll("button").forEach(function(b){ b.onclick=function(){ ckSkinGun=b.getAttribute("data-g"); ckRenderSkins(); }; });
  $("skinGrid").querySelectorAll("button").forEach(function(b){ b.onclick=function(){ ckSetSkin(b.getAttribute("data-s")); ckRenderSkins(); }; });
  setBuyPreview(ckSkinGun);
}
function ckSetSkin(id){ settings.finish=id; saveSettings(); if($("finishSel"))$("finishSel").value=id; if($("buyFinishSel"))$("buyFinishSel").value=id; if(G.screen==="game"){ sendAction({t:"skin",id:id}); if(G.mySnap)buildViewmodel(vmWeaponId); } menuSoldiers.forEach(function(s){ if(s.setWeapon)s.setWeapon("rifleM",id); }); }
function ckSkinsTab(on){ ckSkinsOpen=on; if(on)ckRenderSkins(); }
function ckSetInvite(){ var l=ckInviteLink(); $("inviteBtn").classList.toggle("hidden",!l); $("inviteBtn").onclick=function(){ var ok=function(){toast("Invite link copied. Send it to your friends.");},no=function(){ window.prompt("Copy this link:",l); }; if(navigator.clipboard)navigator.clipboard.writeText(l).then(ok,no); else no(); }; }
