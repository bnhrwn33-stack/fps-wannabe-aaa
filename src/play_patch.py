# speed + rooms (exec'd by build.py after ui.py)
rep('var ckEnvTex=null;\nfunction ckEnv(){',rd('perf3d.js')+rd('net.js')+'var ckEnvTex=null;\nfunction ckEnv(){')
rep('  if(mapGroup){ scene.remove(mapGroup); }\n  mapGroup=new THREE.Group();','  if(mapGroup){ scene.remove(mapGroup); ckDropMap(); }\n  mapGroup=new THREE.Group();')
rep('  scene.add(mapGroup);\n','  ckFinishMap(); scene.add(mapGroup);\n')
rep('  scene.add(sunLight); scene.add(sunLight.target);\n','  scene.add(sunLight); scene.add(sunLight.target);\n  ckLamp=new THREE.PointLight(0xffb84d,0,8); scene.add(ckLamp);\n')
rep('  var light=new THREE.PointLight(0xffb84d,1.7*s,8);\n  light.position.copy(pos); scene.add(light);\n','  ckFlash(0xffb84d,1.7*s,8,pos);\n')
rep('  effects.push({obj:light,until:now+52,kind:"light",born:now,life:52});\n','')
rep('  var light=new THREE.PointLight(0xff9a3a,3.2*s,17*s);\n  light.position.copy(pos); scene.add(light);\n  effects.push({obj:light,until:now+330,kind:"light",born:now,life:330});\n','  ckFlash(0xff9a3a,3.2*s,17*s,pos);\n')
rep('if(effectiveQuality()==="high"){\n          var fl2=','if(false){\n          var fl2=')
rep('  if(!geoCache[key]) geoCache[key]=new THREE.BoxGeometry(w,h,d);','  if(!geoCache[key]){ geoCache[key]=new THREE.BoxGeometry(w,h,d); geoCache[key].ckShared=true; }')
rep('if(o.geometry)o.geometry.dispose();\n        if(o.material&&o.material.map!==softTex)o.material.dispose();','if(o.geometry&&!o.geometry.ckShared)o.geometry.dispose();\n        if(o.material&&o.material.map!==softTex&&!o.material.isMeshStandardMaterial)o.material.dispose();')
rep('  safeSystem("render",function(){ renderer.render(scene,camera); });','  ckPerf(now);\n  safeSystem("render",function(){ renderer.render(scene,camera); });')
rep('  var dt=clamp((now-lastFrame)/1000,0,0.05);\n  lastFrame=now;','  var dt=clamp((now-lastFrame)/1000,0,0.05); ckSimDt=clamp((now-lastFrame)/1000,0,0.4);\n  lastFrame=now;')
rep('var lastFrame=performance.now(), ','var ckSimDt=0,ckHudAt=0,lastFrame=performance.now(), ')
cut('    hostAcc+=dt;\n    var step=1/60, guard=0;','    if(myP&&G.pred){\n      G.pred.id=G.myId;','    ckHostRun(ckSimDt);\n')
rep('''      simulateMove(G.pred,input,dt,MAPS[G.mapId],def.speed||1,
        frozen||(G.snap&&G.snap.phase==="paused")||!!me.channel);''','''      for(var sn=Math.max(1,Math.ceil(ckSimDt/0.034)),si=0;si<sn;si++)simulateMove(G.pred,input,ckSimDt/sn,MAPS[G.mapId],def.speed||1,
        frozen||(G.snap&&G.snap.phase==="paused")||!!me.channel);''')
rep('    inputAcc+=dt;\n','    inputAcc+=ckSimDt;\n')
rep('safeSystem("hud",function(){ updateHUD(); });','if(now-ckHudAt>48){ ckHudAt=now; safeSystem("hud",function(){ updateHUD(); }); }')
cut('  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,q==="high"?1.35:1));\n','  renderer.shadowMap.enabled=q==="high";','  ckRes=1; ckBest.at=0; renderer.setPixelRatio(ckBaseRatio());\n')
# materials that are compiled again only when really needed
rep('  scene.traverse(function(o){ if(o.material) o.material.needsUpdate=true; });\n','  scene.traverse(function(o){ (Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){ if(m)m.needsUpdate=true; }); });\n')
# --- rooms
cut('  var opts={debug:0,config:{iceServers:[','  return id?new Peer(id,opts):new Peer(opts);','  var opts={debug:0,config:{iceServers:CK_ICE}};\n')
cut('  peer.on("connection",function(conn){\n    NET.pending.push(conn);','  peer.on("error",function(err){\n    NET.lastError=String(err&&err.type||err);\n    if(err&&err.type==="unavailable-id"','  peer.on("connection",hostAttach);\n')
rep('  // PeerJS broker\n  NET.broker="connecting…";','  if(NET.relay)NET.relay.close(); ckRelayHost(G.code); ckKeepAlive(); NET.tabGuests=false;\n  // PeerJS broker\n  NET.broker="connecting…";')
rep('if(NET.brokerOpened&&(NET.reconnects=(NET.reconnects||0)+1)<=4)\n      setTimeout(function(){ try{peer.reconnect()}catch(e){} },2500*NET.reconnects);','if(NET.brokerOpened&&NET.peer===peer){ NET.reconnects=(NET.reconnects||0)+1;\n      setTimeout(function(){ if(NET.peer===peer&&!peer.destroyed)try{peer.reconnect()}catch(e){} },Math.min(20000,2000*NET.reconnects)); }')
cut('function guestConnectPeer(code,name){\n  var peer=makePeer(null);','function guestOnHostMessage(msg){','')
rep('      hostOnGuestMessage(d.from,d.msg,"tabs");','      NET.tabGuests=true; hostOnGuestMessage(d.from,d.msg,"tabs");')
rep('  if(NET.peer){ try{NET.peer.destroy()}catch(e){} NET.peer=null; }\n','  if(NET.peer){ try{NET.peer.destroy()}catch(e){} NET.peer=null; }\n  if(NET.relay){ NET.relay.close(); NET.relay=null; } NET.relayUp=false; NET.ckTry=null; NET.base=null; ckSent={};\n')
rep('if(P&&!P.isHost&&nowMs-P.lastSeen>8000) hostRemovePlayer(id,"timed out");','if(P&&!P.isHost){ if(nowMs-(H.ckSeenAt||0)>1500)P.lastSeen=Math.max(P.lastSeen,nowMs-5000); if(nowMs-P.lastSeen>25000)hostRemovePlayer(id,"timed out"); }')
rep('''hostRemovePlayer(id,"timed out"); }
    });
''','''hostRemovePlayer(id,"timed out"); }
    });
    H.ckSeenAt=nowMs;
''')
# --- renderer start, loading, prepared materials
rep('var ckEnvTex=null;\nfunction ckEnv(){',rd('arsenal3d.js')+rd('play.js')+'var ckEnvTex=null;\nfunction ckEnv(){')
rep('  renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:"high-performance"});','  ckProbe(); renderer = new THREE.WebGLRenderer({antialias:!ckFast(), powerPreference:"high-performance"}); renderer.debug.checkShaderErrors=false;')
rep('  ckPerf(now);\n  safeSystem("render",function(){ renderer.render(scene,camera); });','  safeSystem("render",function(){ ckRender(now); });')
rep('showScreen("menu");\nrequestAnimationFrame(frame);','showScreen("menu"); ckOpenInvite(); ckPrepare();\nrequestAnimationFrame(frame);')
rep('  updateCaptureOverlay();\n}\nfunction exitGameToLobby(){','  updateCaptureOverlay(); sendAction({t:"skin",id:settings.finish}); ckLoading(true,"Loading "+MAPS[mapId].name+"…"); ckPrepare(function(){ ckLoading(false); });\n}\nfunction exitGameToLobby(){')
rep('<!-- MENU -->','<div id="ckLoad" class="hidden"><i></i><b>Loading…</b></div>\n<!-- MENU -->')
# --- practice targets
rep('  grp.add(board);\n  grp.userData.board=board;\n  return grp;','  grp.add(board);\n  grp.userData.board=board; ckMergeMoving(grp,[board,lamp]);\n  return grp;')
rep('''      move:(i%3===1),amp:2.6,speed:0.7+ (i%4)*0.22,phase:i*1.3};
  });''','''      move:(i%3===1),amp:2.6,speed:0.7+ (i%4)*0.22,phase:i*1.3};
  });
  ckGroundTargets(H.targets,map);''')
rep('tg.move=true;tg.amp=5;tg.speed=1.6;','tg.move=true;tg.amp=5;tg.speed=1.6;ckTargetPath(tg,hostMap());')
rep('tg.move=true;tg.amp=3.4;tg.speed=1.15;','tg.move=true;tg.amp=3.4;tg.speed=1.15;ckTargetPath(tg,hostMap());')
# --- trees
cut('    addCyl(0.14*s,0.24*s,2.6*s,mat(0x6b4a2e,0.95),x,1.3*s,z,8,0,palm?0.16:0);','  for(var tri=0;tri<16;tri++){','    mapGroup.add(ckTree(x,z,s,palm,rnd,Math.abs(x)>half+4||Math.abs(z)>half+4));\n  }\n')
cut('        var bush=new THREE.Mesh(new THREE.SphereGeometry(0.55+rnd()*0.3,9,7),mat(0x4d7a3e,1));','      }else if(map.id==="dust"){','        mapGroup.add(ckBush(acx,b.y+b.h+0.95,acz,1.5,rnd));\n')
# --- weapons
NEW='''  revolver:{name:"Judge .357", slot:"secondary", price:600, valPrice:600, dmg:62, hs:2.7, rate:0.42, auto:false, mag:6, reserve:30, reload:2.3, spread:0.4, kick:1.9, speed:1.0, pellets:1, falloff:0.86, cat:"Pistols", pen:0.7, desc:"Six heavy shots. Swing-out cylinder."},
  wasp:    {name:"Wasp PDW", slot:"primary", price:2350, valPrice:2100, dmg:19, hs:2.6, rate:0.062, auto:true, mag:50, reserve:100, reload:2.4, spread:1.05, kick:0.4, speed:1.02, pellets:1, falloff:0.75, cat:"SMGs", pen:0.6, desc:"50 rounds on top, very fast."},
  dbarrel: {name:"Twin-12 Double Barrel", slot:"primary", price:1300, valPrice:1250, dmg:13, hs:1.7, rate:0.24, auto:false, mag:2, reserve:24, reload:2.2, spread:4.1, kick:2.8, speed:0.99, pellets:11, falloff:0.5, cat:"Shotguns", pen:0.45, desc:"Two huge shots, then break it open."},
  titan:   {name:"Titan-H Battle Rifle", slot:"primary", price:3100, valPrice:3000, dmg:46, hs:3.0, rate:0.135, auto:true, mag:20, reserve:80, reload:2.5, spread:0.6, kick:1.35, speed:0.93, pellets:1, falloff:0.92, cat:"Rifles", pen:0.85, desc:"Slow, heavy, hits very hard."},
  crossbow:{name:"Nightfall Crossbow", slot:"primary", price:2000, valPrice:1900, dmg:96, hs:2.4, rate:0.3, auto:false, mag:1, reserve:18, reload:1.7, spread:0.12, kick:0.9, speed:0.98, pellets:1, falloff:0.97, cat:"Snipers", silenced:true, pen:0.6, desc:"Silent bolt. Lead your target."},
  cyclone: {name:"Cyclone Minigun", slot:"primary", price:5200, valPrice:4600, dmg:18, hs:2.0, rate:0.05, auto:true, mag:150, reserve:150, reload:5.2, spread:1.7, kick:0.35, speed:0.76, pellets:1, falloff:0.8, cat:"LMGs", pen:0.7, desc:"Six spinning barrels. Slow to carry."},
  fists:   {name:"Fists", slot:"knife", price:0, dmg:34, hs:1.5, rate:0.38, auto:false, mag:0, reserve:0, reload:0, spread:0, kick:0.2, speed:1.1, pellets:1, falloff:1, range:2.0, desc:"Press 3 again to switch between knife and fists."},
'''
rep('  zeus:    {name:"Zeus Arc"',NEW+'  zeus:    {name:"Zeus Arc"')
rep('Object.keys(WEAPONS).forEach(function(id){\n  WEAPONS[id].vel=','Object.assign(MUZZLE_VELOCITY,{fists:0,revolver:440,wasp:640,dbarrel:410,titan:800,crossbow:120,cyclone:830});\nObject.assign(EFFECTIVE_RANGE,{fists:2.0,revolver:95,wasp:80,dbarrel:34,titan:160,crossbow:110,cyclone:130});\nObject.keys(WEAPONS).forEach(function(id){\n  WEAPONS[id].vel=')
rep('var WEAPON_ORDER=["zeus","hush",','var WEAPON_ORDER=["zeus","revolver","wasp","dbarrel","titan","crossbow","cyclone","hush",')
rep('var WPN_SIL={\n','var WPN_SIL={\n  fists:{t:"fists"},revolver:{t:"pistol",len:84,big:1},wasp:{t:"smg",len:78,dot:1},dbarrel:{t:"shotgun",len:112},titan:{t:"rifle",len:112,scope:1},crossbow:{t:"crossbow"},cyclone:{t:"minigun"},\n')
rep('  }else if(s.t==="zeus"){\n    g=','''  }else if(s.t==="fists"){
    g=r(40,12,46,28,D,9)+r(46,8,9,14,D,4)+r(57,7,9,14,D,4)+r(68,8,9,14,D,4)+r(30,22,24,11,D,5)+r(86,17,26,18,A,3);
  }else if(s.t==="crossbow"){
    g=r(12,22,92,6)+pg("12,20 34,20 34,30 16,38 10,34")+pg("100,25 88,4 94,3 110,25 94,47 88,46")+r(52,28,7,14)+r(44,13,30,6)+r(60,19,58,2.4,A);
  }else if(s.t==="minigun"){
    g=r(20,14,38,24,D,5)+r(58,16,66,4)+r(58,24,66,4)+r(58,32,66,4)+r(74,13,5,26,A)+r(104,13,5,26,A)+r(26,5,26,5)+r(28,38,16,12);
  }else if(s.t==="zeus"){
    g=''')
rep('var VM_PARAMS={\n','var CK_NEW={revolver:1,dbarrel:1,pdw:1,crossbow:1,minigun:1};\nvar VM_PARAMS={\n  fists:{t:"fists"},revolver:{t:"revolver",len:0.3},wasp:{t:"pdw",len:0.52},dbarrel:{t:"dbarrel",len:0.7},titan:{t:"rifle",len:0.76,mag:"straight",scope:1,heavy:1},crossbow:{t:"crossbow",len:0.6},cyclone:{t:"minigun",len:0.72},\n')
rep('var muzzle=new THREE.Object3D(); g.add(muzzle); parts.muzzle=muzzle;\n','''var muzzle=new THREE.Object3D(); g.add(muzzle); parts.muzzle=muzzle;
  var sk=ckSkinMats(opts.skin,{gunmetal:gunmetal,blued:blued,polymer:polymer,steel:steel,wood:wood}),blade0=CK_SKIN[opts.skin]?sk.gunmetal:steel; gunmetal=sk.gunmetal;blued=sk.blued;polymer=sk.polymer;steel=sk.steel;wood=sk.wood;
''')
rep('[-0.13,0.048]],0.0055,0.0022),steel)','[-0.13,0.048]],0.0055,0.0022),blade0)')
rep('  if(p.t==="zeus"){\n    var zp','  if(p.t==="fists"){ if(opts.hands)ckFists(g,parts,buildHand(0x2c3a4a,finish,"r","fist")); g.userData.parts=parts; return g; }\n  if(p.t==="zeus"){\n    var zp')
rep('  if(p.t==="pistol"){\n    ckPistol(','''  if(CK_NEW[p.t]){
    ckNewGun(id,p,g,parts,{gunmetal:gunmetal,blued:blued,polymer:polymer,rubber:polymer2,wood:wood,steel:steel,brass:brass,accent:accentM,lens:lensM,bore:vmMat(0x050607,0.9,0.1)},B,CY,muzzle);
    if(opts.hands){
      if(p.t==="revolver"){ parts.gripHand=buildHand(0x2c3a4a,finish,"r","pistol"); parts.supportHand=buildHand(0x24344a,finish,"l","pistol"); }
      else { parts.gripHand=buildHand(0x2c3a4a,finish); parts.gripHand.position.set(0,0.02,p.t==="minigun"?0.01:-0.02); parts.supportHand=buildHand(0x24344a,finish,"l"); parts.supportZ=p.t==="pdw"?-0.2:p.t==="dbarrel"?-0.36:p.t==="crossbow"?-0.3:-0.2; parts.supportHand.position.set(0,p.t==="minigun"?-0.045:0,parts.supportZ); }
      g.add(parts.gripHand); g.add(parts.supportHand);
    }
    g.userData.parts=parts; return g;
  }
  if(p.t==="pistol"){
    ckPistol(''')
rep('return ckBake(id+"_"+f+"_"+ck_hq(),','return ckBake(id+"_"+f+"_"+(opts.skin||"")+ck_hq(),')
rep('buildWeaponModel(weaponId,{hands:true,finish:finish.color})','buildWeaponModel(weaponId,{hands:true,finish:finish.color,skin:finish.id})')
rep('  viewmodel.add(model);\n  vmParts=model.userData.parts||{};','  viewmodel.add(model);\n  vmParts=model.userData.parts||{}; var vq=vmParts; if(ckVmOld)ckVmOld.forEach(function(q){(q.userData.ckBaked||[]).forEach(function(b){b.dispose();});});\n  ckVmOld=[vq.slide,vq.mag,vq.bolt,vq.pump,vq.cyl,vq.hammer,vq.breakBar,vq.spin,vq.arrow].filter(Boolean); if(!vq.fists)ckMergeMoving(model,ckVmOld.concat([vq.carrier,vq.charge,vq.blade,vq.arc,vq.muzzle,vq.gripHand,vq.supportHand],vq.limbs||[],vq.strings||[])); ckVmOld.push(model); ckShot=9;')
rep('function buildViewmodel(weaponId){','var ckVmOld=null;\nfunction buildViewmodel(weaponId){')
rep('  if(weaponId==="knife"){ vmBase=','  if(weaponId==="fists"){ vmBase={x:0,y:-0.21,z:-0.42}; vmAdsY=-0.21; }\n  else if(weaponId==="knife"){ vmBase=')
rep('  else if(p&&p.t==="pistol"){ vmBase=','  else if(p&&p.t==="minigun"){ vmBase={x:0.2,y:-0.27,z:-0.46}; vmAdsY=vmParts.adsY; }\n  else if(p&&(p.t==="pistol"||p.t==="revolver")){ vmBase=')
rep('buildWeaponModel(weaponId,{finish:finish?finish.color:0x8a8d90,world:true})','buildWeaponModel(weaponId,{finish:finish?finish.color:0x8a8d90,world:true,skin:settings.finish})')
rep('else if(w==="cannon")','else if(w==="fists"){ playNoise(0.1,1500,0.2*vol,"bandpass",o); }\n    else if(w==="dbarrel"){ playNoise(0.4,620,1*vol,null,o); playTone(62,0.34,0.7*vol,"triangle",34,o); }\n    else if(w==="crossbow"){ playNoise(0.06,2600,0.3*vol,"bandpass",o); playTone(210,0.09,0.35*vol,"triangle",90,o); }\n    else if(w==="cyclone"||w==="wasp"){ playNoise(0.07,1700,0.42*vol,null,o); }\n    else if(w==="titan"){ playNoise(0.2,1100,0.85*vol,null,o); playTone(88,0.17,0.5*vol,"triangle",42,o); }\n    else if(w==="cannon"||w==="revolver")')
# --- melee everywhere
s=re.sub(r'\b(w\.id|weaponId|me\.weapon|me2\.weapon|ev\.weapon|vmWeaponId)==="knife"',r'ckMelee(\1)',s); s=re.sub(r'\b(w\.id|weaponId|me\.weapon|me2\.weapon|ev\.weapon|vmWeaponId)!=="knife"',r'!ckMelee(\1)',s)
rep('else if(ckMelee(weaponId)){ vmBase=','else if(weaponId==="knife"){ vmBase='); rep('  if(ckMelee(vmWeaponId)){\n    var md=','  if(vmWeaponId==="knife"){\n    var md=')
rep('    if(ckMelee(weaponId)){\n      var toVictim','    if(weaponId==="knife"){\n      var toVictim')
s=s.replace('function ckSwingLen(){ return vmWeaponId==="fists"','function ckSwingLen(){ return vmWeaponId==="fists"')
rep('      var khit=resolveBulletSegment(P,w.id,def,eye,dir,def.range,1,[],eye);\n      anyHit=khit;','      var khit=resolveBulletSegment(P,w.id,def,eye,ckMeleeDir(P,eye,dirFromYawPitch(P.input.yaw,P.input.pitch),def.range),def.range,1,[],eye);\n      anyHit=!!(khit&&(khit.hit||khit.consumed));')
rep('  if(ckMelee(w.id)&&!anyHit) emit({kind:"shot",shooter:P.id,weapon:"knife",from:eye,to:eye,hit:false});','  if(ckMelee(w.id)) emit({kind:"melee",shooter:P.id,weapon:w.id,x:eye.x,y:eye.y,z:eye.z,hit:anyHit});')
rep('function hostFire(P){','''/* a swing reaches whoever stands in front, not only the exact centre dot */
function ckMeleeDir(P,eye,d,range){
  var best=d,bd=range; function test(x,y0,y1,z){ var dx=x-eye.x,dz=z-eye.z,h=Math.hypot(dx,dz)||0.01,ty=clamp(eye.y+d.y/Math.max(0.2,Math.hypot(d.x,d.z))*h,y0,y1),dy=ty-eye.y,L=Math.hypot(h,dy); if(L-0.35>bd)return; if((dx*d.x+dy*d.y+dz*d.z)/L<(h<0.9?0.6:0.86))return; bd=L-0.35; best={x:dx/L,y:dy/L,z:dz/L}; }
  H.order.forEach(function(id){ var q=H.players[id]; if(q&&q!==P&&q.alive&&(q.team!==P.team||H.mode==="ffa"||H.mode==="arms"))test(q.x,q.y+0.35,q.y+(q.crouch?1.1:1.6),q.z); });
  (H.targets||[]).forEach(function(t){ if(t.up&&H.mode==="solo")test(t.x,t.y+0.3,t.y+1.65,t.z); }); return best;
}
function hostFire(P){''')
rep('  if(P.cur===slot) return;\n','  if(P.cur===slot){ if(slot==="knife"&&H.mode!=="arms"){ P.ckM=P.weapons.knife.id==="fists"?"knife":"fists"; P.weapons.knife={id:P.ckM,ammo:0,reserve:0}; P.equipAt=H.time; emit({kind:"equip",to:P.id,weapon:P.ckM}); } return; }\n')
rep('    P.weapons={primary:null,secondary:{id:"pistol",ammo:12,reserve:48},knife:{id:"knife",','    P.weapons={primary:null,secondary:{id:"pistol",ammo:12,reserve:48},knife:{id:P.ckM||"knife",')
rep('    cur:P.cur,weapon:w?w.id:"knife",','    cur:P.cur,melee:P.weapons.knife?P.weapons.knife.id:"knife",skin:P.skin||"",weapon:w?w.id:"knife",')
rep('    case "reload": if(P.alive) startReload(P); break;','    case "skin": P.skin=String(msg.id||"").slice(0,12); break;\n    case "reload": if(P.alive) startReload(P); break;')
rep('    case "input": case "buy": case "switch":','    case "skin": case "input": case "buy": case "switch":')
rep('["3","knife","knife"]','["3",me.melee||"knife","knife"]')
rep('    case "shot": {\n      var mine=','    case "melee": ckOnMelee(ev); break;\n    case "shot": {\n      var mine=')
rep('  G.lastShotLocal=now;\n','  G.lastShotLocal=now;\n  if(ckMelee(me.weapon)){ ckStartSwing(); SFX.shot(me.weapon,1); return; }\n')
rep('vmFlashT=1; vmPumpT=1;','vmFlashT=1; vmPumpT=1; ckMyShot();',2)
rep('      if(d2){ vmKick=','      if(d2&&G.role!=="guest"){ vmKick=')
rep('    if(vmParts.slide)vmParts.slide.position.z=vmParts.slideZ+vmKick*0.045;\n','')
rep('      vmParts.blade.rotation.y=inspectCurve*2.4;\n','      vmParts.blade.rotation.y=inspectCurve*2.4;\n    ckAnimate(dt,now);\n')
rep('    var adsT=G.ads?1:0;','    var adsT=G.ads&&!ckMelee(vmWeaponId)?1:0;')
rep('(G.ads?62:78+speedFov)','(G.ads&&!ckMelee(vmWeaponId)?62:78+speedFov)')
# --- cameras
rep('    camera.rotation.z=lerp(camera.rotation.z,leanTarget,1-Math.exp(-10*dt));\n','    camera.rotation.z=lerp(camera.rotation.z,leanTarget,1-Math.exp(-10*dt));\n    ckTP=ckCamera(dt);\n')
rep('var ckSimDt=0,','var ckTP=false,ckSimDt=0,')
rep('viewmodel.visible=!!(me2&&me2.alive&&!spectating&&!scoped);','viewmodel.visible=!!(me2&&me2.alive&&!spectating&&!scoped&&!(ckTP&&ckThird()));')
rep('    if(p.id===G.myId) return;\n    seen[p.id]=1;','    if(p.id===G.myId){ p=ckSelf(p); if(!p)return; }\n    seen[p.id]=1;')
rep('    var k=1-Math.exp(-14*dt);\n    r.x=','    var k=p.ckMe?1:1-Math.exp(-14*dt);\n    r.x=')
rep('    if(r.weapon!==p.weapon){ r.weapon=p.weapon; if(s.setWeapon)s.setWeapon(p.weapon); }','    if(r.weapon!==p.weapon+p.skin){ r.weapon=p.weapon+p.skin; if(s.setWeapon)s.setWeapon(p.weapon,p.skin); }')
rep('      s.aimArms();\n      /* real kneel','      s.aimArms(); ckSwingPose(s,p,dt);\n      /* real kneel')
rep('    r.plate.visible=show;','    r.plate.visible=show&&!p.ckMe; if(p.ckMe&&s.ring)s.ring.visible=false;')
rep('if(p.alive&&p.speed>3.4&&G.pred){','if(p.alive&&p.speed>3.4&&G.pred&&!p.ckMe){')
rep('var DEFAULT_BINDS={','var DEFAULT_BINDS={camera:"KeyP",'); rep('var BIND_LABELS={','var BIND_LABELS={camera:"Change camera",')
rep('  else if(e.code===B.drop) sendAction({t:"drop"});','  else if(e.code===B.camera) ckNextView();\n  else if(e.code===B.drop) sendAction({t:"drop"});')
# --- skins screen + interface
cut('var FINISHES=[','var SPRAYS=[','''var FINISHES=[{id:"standard",name:"Standard",xp:0,color:0xff4655},{id:"cobalt",name:"Cobalt",xp:0,color:0x2ea6ff},{id:"solar",name:"Solar Gold",xp:0,color:0xffc94d},
  {id:"void",name:"Void Violet",xp:0,color:0x9b5cff},{id:"crimson",name:"Crimson",xp:0,color:0xffb0a0},{id:"prism",name:"Prism",xp:0,color:0x3ddc84},{id:"forest",name:"Forest Camo",xp:0,color:0x9aa35a},
  {id:"desert",name:"Desert Tiger",xp:0,color:0xe0a050},{id:"arctic",name:"Arctic",xp:0,color:0x7cc7ff},{id:"carbon",name:"Carbon",xp:0,color:0xff4655},{id:"hex",name:"Neon Hex",xp:0,color:0x16e0c8}];
''')
rep('$("tabFriends").classList.toggle("hidden",t!=="friends");','$("tabFriends").classList.toggle("hidden",t!=="friends"); $("tabSkins").classList.toggle("hidden",t!=="skins"); ckSkinsTab(t==="skins");')
rep('m.setWeapon(MENU_GUN[id]||"rifleM"); }','} m.setWeapon(MENU_GUN[id]||"rifleM",settings.finish);')
rep('if(!G.buyOpen||!buyPreview.renderer||!buyPreview.model)return;\n  var wrap=$("buyPreviewCanvas");','if(!(G.buyOpen||ckSkinsOpen&&G.screen==="menu")||!buyPreview.renderer||!buyPreview.model)return;\n  var wrap=$(G.buyOpen?"buyPreviewCanvas":"skinCanvas"); if(buyPreview.renderer.domElement.parentNode!==wrap)wrap.appendChild(buyPreview.renderer.domElement);')
rep('      settings.finish=this.value; saveSettings();\n','      ckSetSkin(this.value);\n')
rep('      if(key==="finish"&&G.mySnap) buildViewmodel(G.mySnap.weapon);','      if(key==="finish") ckSetSkin(settings.finish);')
rep('"<br><span style=\'color:var(--dim)\'>B buy · R reload · Tab stats</span>"','""')
rep('<div id="soloStats"','<div id="keyHelp"><div><b>B</b>Weapons</div><div><b>P</b>Camera view</div><div><b>3</b>Knife, again for fists</div><div><b>4</b>Grenades</div><div><b>Tab</b>Score</div></div>\n  <div id="soloStats"')
rep('  $("soloStats").classList.toggle("hidden",mode!=="solo");','  $("soloStats").classList.toggle("hidden",mode!=="solo"); $("keyHelp").classList.toggle("hidden",mode!=="solo");')
rep('<button class="btn small" id="copyCodeBtn">','<button class="btn primary small hidden" id="inviteBtn">Copy invite link</button>\n      <button class="btn small" id="copyCodeBtn">')
rep('  $("lobbyCode").textContent=G.code||"------";\n  renderLobby();','  $("lobbyCode").textContent=G.code||"------"; ckSetInvite();\n  renderLobby();')
rep('"Broker: "+NET.broker+" · same-device tabs also work with this code"','(NET.brokerOpened||NET.relayUp?"Room is open. Friends can join from any computer.":"Opening the room…")')
rep('"Connected via "+(G.transport==="tabs"?"same-device tabs":"PeerJS broker")','"Connected"+(G.transport==="tabs"?" (same computer)":NET.link==="relay"?" through a relay server":" directly to the host")',2)
rep('$("pingBox").textContent=','$("pingBox").textContent=(G.fps&&G.screen==="game"?G.fps+" FPS · ":"")+(',1)
rep('G.role==="host"?("hosting · "+snap.players.length+" players"):"solo";','G.role==="host"?("hosting · "+snap.players.length+" players"):"solo");')
rep('  wireMenu();\n','  wireMenu(); "timer phaseLbl hpNum weaponName ammoNum pingBox buyTimer scoreBlue scoreOrange".split(" ").forEach(function(i){ ckQuiet($(i)); });\n')
# the original rebuilt every door/panel (with new textures) in every single frame: its saved signature never matched
rep('      panelMeshes[b.id]=panelMesh(b);scene.add(panelMeshes[b.id]);','      var pn=panelMeshes[b.id]=panelMesh(b); pn.userData.sig=sig; ckMergeMoving(pn,[pn.userData.leaf,pn.userData.sash]); scene.add(pn);')
# the original sent its network ping under the same name as the map marker, so it was never answered
rep('    case "ping": netSendToGuest(gid,{t:"pong",ts:msg.ts}); break;','    case "rtt": netSendToGuest(gid,{t:"pong",ts:msg.ts}); break;')
rep('netSendToHost({t:"ping",ts:performance.now()});','netSendToHost({t:"rtt",ts:performance.now()});')
# weapon preview: every weapon centred and filling the box
rep('    buyPreview.model.scale.setScalar(previewScale);\n','    var pm=buyPreview.model; pm.rotation.y=0; pm.updateMatrixWorld(true); var pb=new THREE.Box3().setFromObject(pm),pc=pb.getCenter(new THREE.Vector3()),ps=pb.getSize(new THREE.Vector3()); pm.position.copy(pc).multiplyScalar(-1); buyPreview.model=new THREE.Group(); buyPreview.model.add(pm); buyPreview.model.scale.setScalar(1.12/Math.max(ps.x,ps.y,ps.z)); buyPreview.model.rotation.y=-0.65;\n')
# --- free graphics memory
rep('  scene = new THREE.Scene();','  scene = new THREE.Scene(); var rm=scene.remove; scene.remove=function(){ for(var i=0;i<arguments.length;i++)ckTrash(arguments[i]); return rm.apply(scene,arguments); };')
rep('ckLoading(true,"Loading "','ckSweep(true); ckLoading(true,"Loading "')
rep('var ckVmOld=null;\nfunction buildViewmodel(weaponId){','var ckVmOld=null;\nfunction buildViewmodel(weaponId){\n  if(viewmodel)viewmodel.children.forEach(ckTrash);')
# --- peek left / right in every mode
rep('*lean*0.34','*lean*CK_PEEK',2); rep('*q.lean*0.34','*q.lean*CK_PEEK',2)
rep('var tBody=rayAABB(origin,dir,q.x-0.36,q.y,q.z-0.36,q.x+0.36,headBase,q.z+0.36);','var bx=q.x+leanX*0.5,bz=q.z+leanZ*0.5,tBody=rayAABB(origin,dir,bx-0.36,q.y,bz-0.36,bx+0.36,headBase,bz+0.36);')
rep("""    var leanTarget=H.ruleset==="siege"&&P.onGround&&!P.channel?
      ((P.input.btn&BTN.leanR)?1:0)-((P.input.btn&BTN.leanL)?1:0):0;""","""    var leanTarget=P.channel||P.droneMode?0:ckPeekTo(hostMap(),P,P.input.yaw,P.input.btn);""")
rep("""  }else if(G.keys[bindCode("use")]||touchUse) btn|=BTN.use;""","""  }else{
    if(G.keys[bindCode("use")]||touchUse) btn|=BTN.use;
    if(G.keys[bindCode("peekL")])btn|=BTN.leanL;
    if(G.keys[bindCode("peekR")])btn|=BTN.leanR;
  }
  if(touchPeek)btn|=touchPeek<0?BTN.leanL:BTN.leanR;""")
rep('    var leanAmt=me2&&me2.lean?me2.lean:0;','    ckPeekMe(input.btn,dt); var leanAmt=ckLean;')
rep('leanAmt*0.34','leanAmt*CK_PEEK',2)
rep('-(me2&&me2.lean?me2.lean*0.16:0)+','-ckLean*0.16+')
rep('    r.deathT=lerp(r.deathT,p.alive?0:1,1-Math.exp(-6.5*dt));','    ckPeekPose(s,r,p,dt); r.deathT=lerp(r.deathT,p.alive?0:1,1-Math.exp(-6.5*dt));')
rep('var DEFAULT_BINDS={camera:"KeyP",','var DEFAULT_BINDS={camera:"KeyP",peekL:"KeyJ",peekR:"KeyK",')
rep('var BIND_LABELS={camera:"Change camera",','var BIND_LABELS={peekL:"Peek left (hold)",peekR:"Peek right (hold)",camera:"Change camera",')
rep('leanL:"Siege lean left",leanR:"Siege lean right"','leanL:"Siege peek left (hold)",leanR:"Siege peek right (hold)"')
rep('<div><b>P</b>Camera view</div>','<div><b id="kPeekL">J</b><b id="kPeekR">K</b>Peek left / right</div><div><b>P</b>Camera view</div>')
rep('$("keyHelp").classList.toggle("hidden",mode!=="solo");','$("keyHelp").classList.toggle("hidden",mode!=="solo"); ["L","R"].forEach(function(k){ $("kPeek"+k).textContent=bindCode((G.ruleset==="siege"?"lean":"peek")+k).replace(/^(Key|Digit)/,""); });')
rep('<span><span class="kbd">B</span></span><span>Buy menu (buy zone / buy phase)</span>','<span><span class="kbd">J</span> / <span class="kbd">K</span> hold</span><span>Peek left / right around a wall (Siege Rules: Q / E). Change the keys in Settings</span>\n      <span><span class="kbd">B</span></span><span>Buy menu (buy zone / buy phase)</span>')
rep('  <button class="tbtn" id="tAbil"','  <button class="tbtn" id="tPeekL" aria-label="Peek left" style="right:200px;top:66px;width:52px;height:52px">&#9664;</button>\n  <button class="tbtn" id="tPeekR" aria-label="Peek right" style="right:140px;top:66px;width:52px;height:52px">&#9654;</button>\n  <button class="tbtn" id="tAbil"')
rep('  bindBtn("tAim",function(){touchAim=!touchAim});','  bindBtn("tAim",function(){touchAim=!touchAim});\n  bindBtn("tPeekL",function(){touchPeek=-1},function(){touchPeek=0}); bindBtn("tPeekR",function(){touchPeek=1},function(){touchPeek=0});')
# --- pistol reload with hands; every reload lasts exactly as long as the weapon says
rep('vq.spin,vq.arrow].filter(Boolean);','vq.spin,vq.arrow,vq.pmag].filter(Boolean); vq.relRoot=model; vmReloadT=0; ckRelU=0;')
rep('    vmReloadT=Math.max(0,vmReloadT-dt*0.55);','    vmReloadT=Math.max(0,vmReloadT-dt/ckRelLen);')
rep('    case "reload": SFX.reload(); vmReloadT=1; break;','    case "reload": vmReloadT=1; ckRelLen=ev.len||WEAPONS[ev.weapon].reload; ckReloadSound(ev.weapon); break;\n    case "arsenal": toast(ev.text); break;')
rep('  emit({kind:"reload",to:P.id,weapon:w.id});','  emit({kind:"reload",to:P.id,weapon:w.id,len:P.reloadEnd-H.time});')
rep('var viewmodel=null, vmParts={},','var ckRelLen=1.8,viewmodel=null, vmParts={},')
rep('-Math.sin(vmReloadT*Math.PI)*0.13-vmEquipT','-(vmParts.pmag?0:Math.sin(vmReloadT*Math.PI)*0.13)-vmEquipT')
rep('viewmodel.rotation.x=vmKick*0.15+Math.sin(vmReloadT*Math.PI)*0.62','viewmodel.rotation.x=vmKick*0.15+(vmParts.pmag?0:Math.sin(vmReloadT*Math.PI)*0.62)')
# --- levi_drop has every gun
rep('    var P=H.players[id]; if(!P) return;\n    if(P.reloadEnd&&','    var P=H.players[id]; if(!P) return; ckKeepFull(P);\n    if(P.reloadEnd&&')
rep('function canBuy(P){\n','function canBuy(P){\n  if(ckAll(P)&&H.mode!=="arms"&&H.phase!=="matchEnd") return {ok:true};\n')
rep('case "requestDrop": case "useTap":','case "requestDrop": case "arsenal": case "useTap":')
rep('    case "skin": P.skin=','    case "arsenal": ckArsenal(P,msg.dir); break;\n    case "skin": P.skin=')
rep('peekL:"KeyJ",peekR:"KeyK",','peekL:"KeyJ",peekR:"KeyK",gunNext:"Period",gunPrev:"Comma",')
rep('var BIND_LABELS={','var BIND_LABELS={gunNext:"Next gun (levi_drop)",gunPrev:"Previous gun (levi_drop)",')
rep('  else if(e.code===B.camera) ckNextView();','  else if(e.code===B.camera) ckNextView();\n  else if((e.code===B.gunNext||e.code===B.gunPrev)&&/^levi_drop( \\(|$)/i.test((G.mySnap&&G.mySnap.name)||settings.name)) sendAction({t:"arsenal",dir:e.code===B.gunNext?1:-1});')
# --- realistic fire, smoke, tracers, casings and bullet holes
i0=s.index('function buildMuzzleFlash(){'); i1=s.index('\n}\n',i0)+3; s=s[:i0]+'function buildMuzzleFlash(){ return new THREE.Group(); }\n'+s[i1:]
rep('var effects=[]; // {obj','/*FX*/\nvar effects=[]; // {obj'); s=s.replace('/*FX*/',rd('fx3d.js'),1)
rep('function spawnImpact(pos,color,material){\n','function spawnImpact(pos,color,material){\n  if(color==null&&material!=="glass"){ ckImpact(pos,material); return; }\n')
rep('function spawnShell(pos,right,up){\n','function spawnShell(pos,right,up){ ckCasing(pos,right); }\nfunction spawnShellOld(pos,right,up){\n')
rep('''        spawnMovingTracer(new THREE.Vector3(ev.from.x,ev.from.y,ev.from.z),
          ev.dir,ev.vel||600);
        spawnMuzzle(new THREE.Vector3(ev.from.x,ev.from.y,ev.from.z));''','        ckShotFx(ev.shooter,ev.weapon,ev.from,ev.dir,ev.vel,mine);')
i0=s.index('    spawnMovingTracer(new THREE.Vector3(eye.x+Math.cos(G.yaw)*0.22'); i1=s.index('eye.z+dir.z*0.6));',i0)+len('eye.z+dir.z*0.6));')
s=s[:i0]+'    ckShotFx(G.myId,me.weapon,{x:eye.x+Math.cos(G.yaw)*0.22,y:eye.y-0.14,z:eye.z-Math.sin(G.yaw)*0.22},dir,def.vel,true);'+s[i1:]
rep('if(!ckReady)return; ckPerf(now); renderer.render(','if(!ckReady)return; ckPerf(now); ckFxDraw(now); renderer.render(')
rep('var n=++ckReadyN; ckReady=false;','ckFxInit(); var n=++ckReadyN; ckReady=false;')
# --- the purple orb is now a bomb: hold E for ten seconds before the other players do
s=s.replace('/* ---------- effects: tracers, impacts',rd('bomb3d.js')+'\n/* ---------- effects: tracers, impacts',1)
i0=s.index('  /* ult orbs: core + rings + glow */'); i1=s.index('  /* doors: framed, hinge-correct',i0); s=s[:i0]+'  ckSyncBomb(snap,now);\n'+s[i1:]
rep('(ruleset==="val"?(map.orbs||[]):[]).map(','(ruleset==="val"?ckBombAt(mapId):[]).map(')
i0=s.index('      else if(H.ruleset==="val"&&H.mode!=="solo"&&P.agent&&'); i1=s.index('      } else if(H.mode==="solo"&&H.drill==="defuse"',i0); s=s[:i0]+'      else if(H.mode==="solo"&&H.drill==="defuse"'+s[i1+len('      } else if(H.mode==="solo"&&H.drill==="defuse"'):]
rep('    if(!useHeld||!want){\n','    if(!want) want=ckBombWant(P);\n    if(!useHeld||!want){\n')
rep('  if(H.phase!=="live"&&H.mode!=="solo") return;\n  H.order.forEach(function(id){\n    var P=H.players[id]; if(!P||!P.alive) return;\n    var useHeld','  if(H.phase!=="live"&&H.mode!=="solo") return;\n  ckBombBack();\n  H.order.forEach(function(id){\n    var P=H.players[id]; if(!P||!P.alive) return;\n    var useHeld')
rep('(want==="defuse"?defuseTime(P):1.2);','(want==="defuse"?defuseTime(P):CK_HOLD);')
rep('      if(want==="plant") emit(','      if(want.indexOf("orb:")===0) ckBombStart(P);\n      if(want==="plant") emit(')
i0=s.index('        if(orb&&!orb.taken&&P.agent&&P.ultPoints<'); i1=s.index('\n      }\n    }\n  });\n}',i0); s=s[:i0]+'        if(orb&&!orb.taken) ckDetonate(P,orb);'+s[i1:]
rep('function simulateMove(s,input,dt,map,speedMul,frozen){','function simulateMove(s,input,dt,map,speedMul,frozen){ var q=simulateMove0(s,input,dt,map,speedMul,frozen); ckBombPush(s,map); return q; }\nfunction simulateMove0(s,input,dt,map,speedMul,frozen){')
rep('    case "orbTaken":','''    case "coreHold": if(ev.id===G.myId)break; { var foe=me&&(ev.team!==me.team||G.mode==="ffa"||G.mode==="arms"); toast((foe?"STOP "+ev.by+"! ":ev.by+": ")+"detonating the bomb"); showSubtitle("["+ev.by+" is detonating the bomb]"); } break;
    case "coreBoom": { var cp=new THREE.Vector3(ev.x,0.8,ev.z); ckBlast(cp,1.7); SFX.boom(Math.max(0.45,soundVolAt(ev.x,ev.z,90))); ckHole(new THREE.Vector3(ev.x,0.02,ev.z),{n:new THREE.Vector3(0,1,0)},11,3.4,[0.02,0.018,0.015]); if(!modeDef(G.mode).plant)centerBanner(ev.id===G.myId?"BOMB DETONATED":ev.by+" DETONATED THE BOMB",G.mode==="tdm"||G.mode==="ffa"?"+3 points":"",2200,ev.id===G.myId||(me&&ev.team===me.team&&G.mode==="tdm")?"win":"loss"); break; }
    case "orbTaken":''')
rep('''  if(snap.ruleset==="val"&&G.pred&&me.ultPoints<me.ultCost&&(snap.orbs||[]).some(function(o){
    return !o.taken&&dist2d(G.pred.x,G.pred.z,o.x,o.z)<2;})) return true;''','''  if(G.pred&&(snap.orbs||[]).some(function(o){ return !o.taken&&dist2d(G.pred.x,G.pred.z,o.x,o.z)<CK_REACH+0.1;})) return true;''')
rep('''  var orbNear=snap.ruleset==="val"&&G.pred&&(snap.orbs||[]).some(function(o){
    return !o.taken&&dist2d(G.pred.x,G.pred.z,o.x,o.z)<2;});''','''  var orbNear=me.alive&&!me.channel&&(snap.phase==="live"||G.mode==="solo")&&G.pred&&(snap.orbs||[]).some(function(o){
    return !o.taken&&dist2d(G.pred.x,G.pred.z,o.x,o.z)<CK_REACH;});''')
rep('''    setHTML(promptEl,icon("orb")+"<span>"+
      (me.ultPoints>=me.ultCost?"Ult full — orb stays":
       "Hold "+(isTouch?"USE":keyLabel(bindCode("use")))+" — Claim orb (+1 ult)")+"</span>");''','''    setHTML(promptEl,icon("bomb")+"<span>Hold "+(isTouch?"USE":keyLabel(bindCode("use")))+" for 10 seconds — Detonate the bomb</span>");''')
rep('me.channel.kind==="defuse"?"Defusing":"Claiming orb";','me.channel.kind==="defuse"?"Defusing":"Detonating · "+(CK_HOLD*(1-(me.channel.progress||0))).toFixed(1)+" s";')
rep('  } else cw.classList.add("hidden");\n  var vb=','  } else if(me.alive&&ckDrain>0.01&&ckHoldK>0){ $("channelLbl").textContent="Cancelled"; $("channelFill").style.width=Math.round(ckDrain*100)+"%"; }\n  else cw.classList.add("hidden");\n  var vb=')
rep('g.fillStyle="rgba(155,92,255,0.35)";','g.fillStyle=ckDrain>0?"rgba(255,70,40,0.55)":"rgba(155,92,255,0.35)";')
rep('  safeSystem("viewmodel",function(){\n','  safeSystem("bomb-view",function(){ ckBombView(dt,now); if(G.snap)ckBombPose(G.snap,dt); });\n  safeSystem("viewmodel",function(){\n')
rep('viewmodel.visible=!!(me2&&me2.alive&&','viewmodel.visible=!!(ckHoldK<0.35&&me2&&me2.alive&&')
rep('function spawnExplosion(pos,scale){\n','function spawnExplosion(pos,scale){ ckBlast(pos,(scale||1)*0.85); }\nfunction spawnExplosionOld(pos,scale){\n')
rep('<span>Orbs (Valorant)</span>','<span>Bomb in the middle (Agents)</span>')
i0=s.index('<span>Hold <span class="kbd">E</span> on a purple orb'); i1=s.index('</span></div>',i0) if '</span></div>' in s[i0:i0+260] else s.index('Siege Rules.</span>',i0)+len('Siege Rules.')
s=s[:i0]+'<span>Hold <span class="kbd">E</span> for 10 seconds without stopping to blow it up before the others do. You cannot shoot while holding; let go to cancel, and the timer goes back to the start. It wins the round, or gives 3 points in deathmatch'+s[i1:]
rep('    cw.classList.remove("hidden");\n    $("channelLbl")','    cw.classList.remove("hidden"); cw.classList.toggle("ckHold",/^orb:/.test(me.channel.kind));\n    $("channelLbl")')
rep('#channelBar{height:11px;','#channelWrap.ckHold{bottom:auto;top:15%}\n#channelBar{height:11px;')
# --- duel 1 v 1 with a gun ladder, and bots
i=s.index('</style>'); s=s[:i]+rd('duel.css')+s[i:]
rep('/* ---------- wiring ---------- */\n',rd('duel.js')+'/* ---------- wiring ---------- */\n')
rep('        <button type="button" role="tab" data-tab="friends" aria-selected="false">With friends</button>\n','        <button type="button" role="tab" data-tab="friends" aria-selected="false">With friends</button>\n        <button type="button" role="tab" data-tab="duel" aria-selected="false">Duel 1v1</button>\n')
rep('      <div id="tabSkins" class="hidden">','''      <div id="tabDuel" class="hidden">
        <p class="menuHelp">Two players. Every kill gives you a better gun, and every death takes one gun back. No rounds: you return at once.</p>
        <label class="f">Kills to win (even number, up to 100)</label>
        <div class="ckKills"></div>
        <button class="btn primary menuPlay" id="ckDuelCreate">Open a duel room</button>
        <div class="menuOr"><span>no one around? enter a bot's room</span></div>
        <div class="botRooms" id="ckBotRooms"></div>
      </div>
      <div id="tabSkins" class="hidden">''')
rep('$("tabSkins").classList.toggle("hidden",t!=="skins");','$("tabSkins").classList.toggle("hidden",t!=="skins"); $("tabDuel").classList.toggle("hidden",t!=="duel"); if(t==="duel")ckKillsUI();')
rep('  $("soloBtn").onclick=function(){ startSolo(); };','  ckDuelMenu();\n  $("soloBtn").onclick=function(){ startSolo(); };')
rep('  arms:{name:"Arms Race",respawn:true,arms:true},','  arms:{name:"Arms Race",respawn:true,arms:true},\n  duel:{name:"Duel 1v1",respawn:true,duel:true},')
rep('        <option value="arms">Arms Race / Gun Game</option></select></div>','        <option value="arms">Arms Race / Gun Game</option>\n        <option value="duel">Duel 1v1</option></select></div>')
rep('    <div class="presetRow" id="presetRow">\n','    <div class="presetRow" id="presetRow">\n      <button class="btn small" data-preset="duel">Duel 1v1</button>\n')
rep('''    <label class="f">Map</label>
    <div class="mapCards"''','''    <div class="ckDuelBox hidden" id="ckDuelBox"><label class="f">Kills to win (even number, up to 100)</label><div class="ckKills"></div><div id="ckDuelSeat"></div></div>
    <label class="f">Map</label>
    <div class="mapCards"''')
rep('      if(preset==="comp"){','      if(preset==="duel")L.mode="duel";\n      else if(preset==="comp"){')
rep('["arms","Arms Race"]].forEach','["arms","Arms Race"],["duel","Duel 1v1"]].forEach')
rep('function renderLobbyInner(){\n  if(!L) return;\n','function renderLobbyInner(){\n  if(!L) return;\n  ckDuelNorm(); ckDuelLobby();\n')
rep('  if(G.role==="host"&&L) netBroadcast({t:"lobby"','  ckDuelNorm();\n  if(G.role==="host"&&L) netBroadcast({t:"lobby"')
rep('  var opts=mode==="tdm"||mode==="ffa"?[15,25,40]:','  var opts=mode==="duel"?[ckEven(L&&L.target)]:mode==="tdm"||mode==="ffa"?[15,25,40]:')
rep('    mode==="ffa"?"Kills to win":','    mode==="ffa"||mode==="duel"?"Kills to win":')
rep('  L.target=modeDef(L.mode).target;','  L.target=modeDef(L.mode).target||(L.mode==="duel"?ckEven(settings.duelKills||20):isPlantModeFor(L.mode)?(L.mode==="comp"?13:L.mode==="rush"?4:6):25);')
rep('      host:p.host,agent:p.agent||null,','      host:p.host,bot:p.bot||0,agent:p.agent||null,')
rep('function hostStartFromLobby(){\n  if(G.role!=="host") return;\n  applyLobbyVotes();\n','function hostStartFromLobby(){\n  if(G.role!=="host") return;\n  applyLobbyVotes(); ckDuelNorm(); L.ckSeat=null;\n  if(L.mode==="duel"){ var dw=ckDuelReady(); if(dw){ setLobbyStatus(dw,true); return; } }\n')
rep('  if(G.role!=="host"||!H) return;\n  // resync players','  if(G.role!=="host"||!H) return;\n  if(L.mode==="duel"&&ckActive().length<2){ hostBackToLobby(); return; }\n  // resync players')
rep('  L.players.forEach(function(p){p.ready=p.host;});','  L.players.forEach(function(p){p.ready=p.host||!!p.bot;});')
rep('  if(L.players.length>=12) return','  var dw=ckDuelFull(); if(dw) return {ok:false,why:dw};\n  if(L.mode==="duel") ckDropBots();\n  if(L.players.length>=12) return')
rep('    H.players[id]=P; H.order.push(id);\n    systemChat(','    H.players[id]=P; H.order.push(id); ckDuelJoined(id);\n    systemChat(')
rep('  if(H&&H.players[id]){\n    delete H.players[id];\n    H.order=H.order.filter(function(x){return x!==id});','  if(H&&H.players[id]){\n    var gone=H.players[id]; delete H.players[id];\n    H.order=H.order.filter(function(x){return x!==id}); ckDuelLeft(p,gone);')
rep('  return {id:id,name:name,team:team,isHost:!!isHost,ready:false,','  var lp=L&&L.players.filter(function(q){return q.id===id;})[0];\n  return {id:id,name:name,team:team,bot:lp&&lp.bot||0,isHost:!!isHost,ready:false,')
rep('if(P&&!P.isHost){ if(nowMs-','if(P&&!P.isHost&&!P.bot){ if(nowMs-')
# rules
rep('  else if(mode==="tdm"||mode==="ffa"||mode==="arms"){','''  else if(mode==="duel"){ H.phase="live"; H.phaseT=0; H.friendlyFire=false; ckNav(MAPS[mapId]);
    H.order.forEach(function(id){var P=H.players[id]; if(P&&!P.spectator){ P.ai=null; ckDuelGive(P); }});
    emit({kind:"banner",title:"Duel 1v1",sub:"First to "+target+" kills. A kill gives you a better gun, a death takes one back"}); }
  else if(mode==="tdm"||mode==="ffa"||mode==="arms"){''')
rep('  if(H.phase==="warmup"){\n    H.phaseT-=dt;','  if(H.mode==="duel"){ if(H.phase==="live")H.phaseT+=dt; return; }\n  if(H.phase==="warmup"){\n    H.phaseT-=dt;')
rep('    if(H.mode==="tdm") H.scores[attacker.team]++;','    if(H.mode==="tdm") H.scores[attacker.team]++;\n    if(H.mode==="duel") ckDuelKill(victim,attacker);')
rep('  if(victim.weapons.primary){\n    H.drops.push','  if(H.mode==="duel") victim.weapons.primary=null;\n  if(victim.weapons.primary){\n    H.drops.push')
rep('victim.respawnAt=H.time+(H.mode==="arms"?1.5:3);','victim.respawnAt=H.time+(H.mode==="duel"?0.35:H.mode==="arms"?1.5:3);')
rep('  if(H.mode==="tdm"&&(H.scores.blue>=','  if((H.mode==="tdm"||H.mode==="duel")&&(H.scores.blue>=')
rep('        if(H.mode==="arms") giveArmsWeapon(P);\n        P.spawnProtectUntil=H.time+2;','        if(H.mode==="arms") giveArmsWeapon(P);\n        P.spawnProtectUntil=H.time+2;\n        if(H.mode==="duel"){ ckDuelSpawn(P); ckDuelGive(P); P.spawnProtectUntil=H.time+1.2; }')
rep('  safeSystem("host-phase",function(){ hostPhaseTick(dt); });','  safeSystem("host-phase",function(){ hostPhaseTick(dt); });\n  safeSystem("bots",function(){ ckBotTick(dt); });')
rep('    if(canShoot&&fireHeld) hostFire(P);','    ckDuelTick(P);\n    if(canShoot&&fireHeld) hostFire(P);')
rep('  if(H.mode==="arms") return {ok:false,why:"Arms Race: weapons come from the ladder"};','  if(H.mode==="arms") return {ok:false,why:"Arms Race: weapons come from the ladder"};\n  if(H.mode==="duel") return {ok:false,why:"Duel: a better gun comes from a kill"};')
rep('if(ckAll(P)&&H.mode!=="arms"&&','if(ckAll(P)&&H.mode!=="arms"&&H.mode!=="duel"&&')
rep('if(!ckAll(P)||!P.alive||H.mode==="arms")return;','if(!ckAll(P)||!P.alive||H.mode==="arms"||H.mode==="duel")return;')
rep('function dropCurrent(P){\n','function dropCurrent(P){\n  if(H.mode==="duel") return;\n')
# screen
rep('  else if(G.mode==="arms") note="Arms Race: no buying — climb the ladder.";','  else if(G.mode==="arms") note="Arms Race: no buying — climb the ladder.";\n  else if(G.mode==="duel") note="Duel: no buying. A kill gives you a better gun.";')
rep('      G.mode==="arms"?"ARMS RACE — CLIMB THE LADDER":','      G.mode==="arms"?"ARMS RACE — CLIMB THE LADDER":\n      G.mode==="duel"?"DUEL · FIRST TO "+snap.target:')
rep('  $("scoreBlue").textContent=snap.scores.blue;','  ckDuelHud(snap,me);\n  $("scoreBlue").textContent=snap.scores.blue;')
rep('(G.mode==="tdm"?"Team Deathmatch":','(G.mode==="duel"?"Duel, first to "+G.snap.target:G.mode==="tdm"?"Team Deathmatch":')
rep('    <div class="sc blue" id="scoreBlue">0</div>','    <div class="sc blue" id="scoreBlue">0</div>',1)
rep('    case "respawn":\n','    case "duelRank": ckOnRank(ev); break;\n    case "respawn":\n')
rep('    r.x=lerp(r.x,p.x,k); r.y=lerp(r.y,p.y,k);','    if(Math.abs(r.x-p.x)+Math.abs(r.z-p.z)>6){ r.x=p.x; r.y=r.lastY=p.y; r.z=p.z; r.yaw=p.yaw; r.deathT=0; }\n    r.x=lerp(r.x,p.x,k); r.y=lerp(r.y,p.y,k);')
i=s.index('<div id="hud"'); i=s.index('>',i)+1; s=s[:i]+'\n  <div id="ckDuelHud" class="hidden" aria-live="off"></div>'+s[i:]
rep('return !p.spectator}).length+" / 5";','return !p.spectator}).length+(L.mode==="duel"?" / 1":" / 5");')
rep('Empty — waiting for real players…','Empty, waiting for a player…')
# --- smooth picture
rep('function buildViewmodel(weaponId){\n  if(viewmodel)viewmodel.children.forEach(ckTrash);\n',rd('smooth.js')+'function buildViewmodelNew(weaponId){\n')
rep('vmParts=model.userData.parts||{}; var vq=vmParts; if(ckVmOld)ckVmOld.forEach(function(q){(q.userData.ckBaked||[]).forEach(function(b){b.dispose();});});','vmParts=model.userData.parts||{}; var vq=vmParts;')
rep('if(!camera.parent)ckEach(camera,g,t);','if(!camera.parent)ckEach(camera,g,t); ckVmKeep(g,t);')
rep('    var model=buildWeaponModel(w,{finish:ctx.agentCol,world:true,skin:skin}),p=','    var model=ckGunFor(w,ctx.agentCol,skin),p=')
rep('    model.traverse(function(o){ if(o.isMesh)o.castShadow=ck_hq(); });\n    gun.add(model);','    gun.add(model);')
rep('  setTimeout(function(){ try{ renderer.compileAsync(scene,camera).then(end,end); }catch(e){ end(); } },30); setTimeout(end,15000);','''  var alive=function(){ return n===ckReadyN&&!ckReady; };
  function go(clean){ var fin=function(){ if(clean)clean(alive()); else if(done&&alive())ckDrawAll(); clean=null; end(); }; try{ renderer.compileAsync(scene,camera).then(fin,fin); }catch(e){ fin(); } if(clean)setTimeout(function(){ if(clean){ clean(false); clean=null; } },19500); }
  setTimeout(function(){ if(done)ckWarm(alive,go); else go(null); },30); setTimeout(end,done?20000:15000);''')
# input numbers
rep('''    inputAcc+=ckSimDt;
    if(inputAcc>=1/30){
      inputAcc=0;
      netSendToHost({t:"input",mx:input.mx,mz:input.mz,yaw:input.yaw,pitch:input.pitch,btn:input.btn,ping:G.ping,throwPower:throwPowerNow()});
    }
''','    ckViewOut(); ckSendInput(input);\n')
rep('''      for(var sn=Math.max(1,Math.ceil(ckSimDt/0.034)),si=0;si<sn;si++)simulateMove(G.pred,input,ckSimDt/sn,MAPS[G.mapId],def.speed||1,
        frozen||''','''      ckPredict(input,def.speed||1,
        frozen||''')
rep('      if(msg.ping!=null) P.ping=msg.ping;','      if(msg.ping!=null) P.ping=msg.ping;\n      if(msg.n){ P.ckN=msg.n; P.ckNT=H.time; }')
rep('  return {id:P.id,name:P.name,team:P.team,x:+P.x.toFixed(2),y:+P.y.toFixed(2),z:+P.z.toFixed(2),','  return {id:P.id,name:P.name,team:P.team,ackN:P.ckN||0,ackA:P.ckN?+(H.time-P.ckNT).toFixed(3):0,x:+P.x.toFixed(3),y:+P.y.toFixed(3),z:+P.z.toFixed(3),')
i0=s.index('    else if(!me.alive||d>1.4){ G.pred.x=me.x;'); i1=s.index('G.pred.y+=dy*0.5; }',i0)+len('G.pred.y+=dy*0.5; }'); s=s[:i0]+'    else ckReconcile(me);'+s[i1:]
rep('  G.mapId=snap.mapId; G.mode=snap.mode;\n  var me=null;','  ckSnapCame(); G.mapId=snap.mapId; G.mode=snap.mode;\n  var me=null;')
rep('if(me&&G.pred&&!G.predInit){ G.pred.x=me.x;','if(me&&G.pred&&!G.predInit){ ckResetView(); G.pred.x=me.x;')
# host: what a long pause skipped is a glide
rep('      G.pred.x=myP.x;G.pred.y=myP.y;G.pred.z=myP.z;\n','      var ox=G.pred.x,oy=G.pred.y,oz=G.pred.z; G.pred.x=myP.x;G.pred.y=myP.y;G.pred.z=myP.z; if(ckGuests())ckLeap(ox,oy,oz);\n')
rep('  /* world entity sync */\n  if(G.snap){','  ckViewIn(dt);\n  /* world entity sync */\n  if(G.snap){')
rep('  safeSystem("render",function(){ ckRender(now); });','  ckViewOut();\n  safeSystem("render",function(){ ckRender(now); });')
rep('    r.x=lerp(r.x,p.x,k); r.y=lerp(r.y,p.y,k); r.z=lerp(r.z,p.z,k);','    ckMoveRemote(r,p);')
# mouse
rep('  if(G.locked){\n    if(G.wheel)','  if(G.locked){\n    if(!ckMouseOk(e))return;\n    if(G.wheel)')
# death and return
rep('        G.deadInfo={killer:ev.killer,weapon:ev.weapon,head:ev.head};','        G.deadInfo={killer:ev.killer,weapon:ev.weapon,head:ev.head};\n        if(G.mode==="duel"){ ckDeathShade(true); centerBanner(ev.killer?"Killed by "+ev.killer:"You died","You are back in a new place",1300,"lose"); }')
rep('      G.yaw=ev.yaw; G.pitch=0; G.deadInfo=null; G.predInit=false;','      G.yaw=ev.yaw; G.pitch=0; G.deadInfo=null; G.predInit=false; ckResetView(); ckDeathShade(false);')
rep('  <div id="ckDuelHud"','  <div id="ckShade" aria-hidden="true" style="position:absolute;inset:0;background:#05080c;opacity:0;pointer-events:none"></div>\n  <div id="ckDuelHud"')
rep('  $("killfeed").innerHTML=""; $("chatLog").innerHTML="";','  $("killfeed").innerHTML=""; $("chatLog").innerHTML=""; ckResetView(); ckDeathShade(false);')
# a fallen soldier sinks into the ground; making him see-through forced the graphics card to prepare new materials in the middle of the fight
rep('''    if(fade<1||r.faded){
      r.faded=fade<1;
      for(var mk in s.mats){ s.mats[mk].transparent=fade<1; s.mats[mk].opacity=fade; }
    }''','''    if(fade<1)s.group.position.y-=(1-fade)*0.6;''')
# after a round everybody can keep walking, and the wait before the next round is shorter
rep('H.phase==="matchEnd"||H.phase==="roundEnd"||H.phase==="paused"||!!P.channel);','H.phase==="matchEnd"||H.phase==="paused"||!!P.channel);')
rep('H.phase="roundEnd"; H.phaseT=6;','H.phase="roundEnd"; H.phaseT=4;')
rep('  if(H.mode==="rush") H.phaseT=12;\n','  if(H.mode==="rush") H.phaseT=12;\n  if(!first&&H.phase==="buy")H.phaseT=Math.min(H.phaseT,10);\n')
