/* ---------- weapon geometry: extruded profiles + bevels instead of plain boxes ---------- */
var ckGunGeo={};
function ckUV(g,s){ /* world-scaled box projection so textures never stretch */
  var p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);
  for(var i=0;i<p.count;i++){ var x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));
    if(x>=y&&x>=z){u[i*2]=p.getZ(i)/s;u[i*2+1]=p.getY(i)/s;}else if(y>=z){u[i*2]=p.getX(i)/s;u[i*2+1]=p.getZ(i)/s;}else{u[i*2]=p.getX(i)/s;u[i*2+1]=p.getY(i)/s;} }
  g.setAttribute("uv",new THREE.BufferAttribute(u,2)); return g;
}
/* side profile: pts are [z,y]; extruded across the width w */
function ckProfile(pts,w,bev,hole){
  var key="p"+JSON.stringify([pts,w,bev,hole]); if(ckGunGeo[key])return ckGunGeo[key];
  function path(P,a){ P.forEach(function(q,i){ i?a.lineTo(q[0],q[1]):a.moveTo(q[0],q[1]); }); a.closePath(); return a; }
  var s=path(pts,new THREE.Shape()); if(hole)s.holes.push(path(hole,new THREE.Path()));
  var b=bev==null?0.0035:bev,g=new THREE.ExtrudeGeometry(s,{depth:Math.max(0.001,w-2*b),bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2,curveSegments:6});
  g.translate(0,0,-(w-2*b)/2); g.rotateY(-Math.PI/2); return ckGunGeo[key]=ckUV(g,0.12);
}
function ckRound(w,h,d,b){
  if(b==null)b=0.004;
  var key="r"+[w,h,d,b].map(function(v){return v.toFixed(4);}).join(); if(ckGunGeo[key])return ckGunGeo[key];
  b=Math.min(b,w*0.3,h*0.3,d*0.3); var a=d/2,c=h/2;
  return ckGunGeo[key]=ckProfile([[-a,-c],[a,-c],[a,c],[-a,c]],w,b);
}
function ckLongGun(p,g,parts,M,B,CY,muzzle){
  var len=p.len,recvZ=-len*0.32,frontZ=-len+0.06,gz=recvZ+len*0.2,rb=recvZ+len*0.26,rf=recvZ-len*0.26;
  function P(pts,w,m,b,h,parent){ var q=new THREE.Mesh(ckProfile(pts,w,b,h),m); (parent||g).add(q); return q; }
  var furn=p.wood?M.wood:M.polymer,hz0=frontZ+0.02,hz1=rf+0.01,i,z;
  /* upper + lower receiver */
  P([[rf,0.012],[rb,0.012],[rb+0.012,0.03],[rb+0.004,0.058],[rf+0.012,0.062],[rf,0.05]],0.046,M.gunmetal,0.006);
  var mz=recvZ+len*0.02,wide=p.t==="lmg"?0.056:0.04;
  P([[rf+0.02,0.014],[rb+0.008,0.014],[rb+0.004,-0.012],[gz+0.03,-0.034],[mz+0.05,-0.034],[mz+0.042,-0.066],[mz-0.044,-0.06],[mz-0.05,-0.022],[rf+0.02,-0.012]],wide,M.polymer,0.005);
  /* picatinny rail */
  var r=[[rb,0.06]],n=Math.round((rb-hz0)/0.02); r.push([hz0,0.06]);
  for(i=0;i<n;i++){ z=hz0+i*(rb-hz0)/n; r.push([z,0.076],[z+0.011,0.076],[z+0.011,0.0705],[z+0.0199,0.0705]); }
  r.push([rb,0.0705]); P(r,0.022,M.blued,0);
  /* octagonal handguard with cooling slots */
  var hl=hz1-hz0,key="o"+hl.toFixed(3)+(p.wood?1:0),og=ckGunGeo[key];
  if(!og){ og=new THREE.CylinderGeometry(0.031,0.031,hl,8,1).toNonIndexed(); og.rotateY(Math.PI/8); og.rotateX(Math.PI/2); og.computeVertexNormals(); og=ckGunGeo[key]=ckUV(og,0.12); }
  var hg=new THREE.Mesh(og,furn); hg.position.set(0,0.03,(hz0+hz1)/2); hg.scale.set(0.95,1.05,1); g.add(hg);
  var sl=Math.max(2,Math.floor(hl/0.055));
  if(!p.pump)for(i=0;i<sl;i++){ z=hz0+hl*(i+0.5)/sl; B(0.0595,0.011,0.034,M.blued,0,0.031,z); B(0.012,0.0665,0.034,M.blued,0,0.03,z); }
  B(0.0615,0.004,hl*0.5,M.accent,0,0.046,hz0+hl*0.32);
  /* barrel, gas block, muzzle device */
  var br=p.t==="shotgun"?0.0145:p.t==="lmg"||p.t==="sniper"?0.0125:0.0095,tip=frontZ-len*0.19;
  CY(br,br*1.12,hz0-tip+0.03,M.blued,0,0.032,(hz0+tip)/2+0.015,"z");
  if(p.t!=="shotgun")B(0.022,0.034,0.026,M.gunmetal,0,0.036,hz0-0.02);
  if(p.sup){
    z=frontZ-len*0.16; CY(0.0215,0.0215,0.19,M.blued,0,0.032,z,"z"); CY(0.0225,0.0225,0.014,M.gunmetal,0,0.032,z+0.088,"z"); CY(0.0222,0.0222,0.007,M.accent,0,0.032,z+0.074,"z");
    CY(0.0065,0.0065,0.004,M.bore,0,0.032,z-0.0945,"z"); muzzle.position.set(0,0.032,z-0.11);
  }else{
    var k=p.t==="sniper"?1.5:p.t==="lmg"?1.25:1; CY(0.0155*k,0.0145*k,0.05,M.gunmetal,0,0.032,tip,"z");
    for(i=0;i<3;i++)B(0.032*k,0.009,0.0065,M.bore,0,0.032,tip-0.015+i*0.013);
    CY(0.008*k,0.008*k,0.003,M.bore,0,0.032,tip-0.0255,"z"); muzzle.position.set(0,0.032,tip-0.035);
  }
  /* stock */
  if(p.bull){
    P([[rb-0.02,0.05],[0.21,0.046],[0.235,0.03],[0.24,-0.095],[0.21,-0.1],[0.12,-0.07],[rb+0.02,-0.055],[rb-0.02,-0.03]],0.05,M.polymer,0.009);
    P([[0.236,0.036],[0.25,0.03],[0.252,-0.09],[0.238,-0.098]],0.046,M.rubber,0.004);
  }else if(p.wood||p.t==="sniper"||p.t==="shotgun"){
    var L=p.t==="smg"?0.17:0.245;
    P([[rb-0.005,0.045],[rb+0.05,0.03],[L*0.5,0.052],[L+0.03,0.048],[L+0.035,-0.088],[L+0.01,-0.092],[rb+0.1,-0.045],[rb+0.03,-0.02],[rb-0.005,-0.018]],0.04,furn,0.009);
    P([[L+0.032,0.05],[L+0.048,0.046],[L+0.05,-0.086],[L+0.034,-0.092]],0.041,M.rubber,0.004);
  }else{
    var S=p.t==="smg"?0.15:0.225; CY(0.0145,0.0145,S-rb+0.01,M.gunmetal,0,0.034,(S+rb)/2,"z");
    P([[S-0.11,0.056],[S+0.012,0.054],[S+0.026,0.045],[S+0.03,-0.078],[S+0.012,-0.084],[S-0.02,-0.05],[S-0.085,0.006],[S-0.112,0.016]],0.036,M.polymer,0.006,[[S-0.03,0.0],[S+0.006,0.0],[S+0.006,-0.05]]);
    P([[S+0.027,0.048],[S+0.041,0.042],[S+0.044,-0.074],[S+0.03,-0.082]],0.037,M.rubber,0.004);
  }
  /* pistol grip, trigger guard */
  P([[gz-0.026,-0.03],[gz+0.022,-0.024],[gz+0.032,-0.05],[gz+0.052,-0.128],[gz+0.044,-0.138],[gz+0.004,-0.14],[gz-0.004,-0.13],[gz-0.018,-0.075]],0.034,M.rubber,0.009);
  var ta=gz-0.022,tb=Math.max(gz-0.095,mz+0.045);
  P([[tb-0.004,-0.03],[ta+0.006,-0.03],[ta+0.004,-0.071],[tb+0.012,-0.071],[tb-0.004,-0.056]],0.011,M.polymer,0.001,[[tb,-0.031],[tb,-0.054],[tb+0.014,-0.067],[ta,-0.067],[ta,-0.031]]);
  P([[ta-0.026,-0.03],[ta-0.017,-0.03],[ta-0.02,-0.046],[ta-0.029,-0.06],[ta-0.032,-0.058],[ta-0.026,-0.044]],0.007,M.steel,0.001);
  /* magazine */
  var mag=new THREE.Group(); mag.position.set(0,-0.04,mz); g.add(mag);
  function arc(l,c,d){ var a=[],b=[]; for(var q=0;q<=6;q++){ var t=q/6; a.push([-d/2-c*t*t,-l*t]); b.unshift([d/2-c*t*t*0.86,-l*t-0.012*t]); } return a.concat(b); }
  function ribs(l,c,d,w){ for(var q=1;q<4;q++){ var t=q*0.24,e=new THREE.Mesh(ckRound(w,0.007,d*0.72,0.0015),M.blued); e.position.set(0,-l*t-0.01,-c*t*t); e.rotation.x=c*t*7; mag.add(e); } }
  if(p.drum){
    var dg=new THREE.Mesh(new THREE.CylinderGeometry(0.074,0.074,0.055,28),M.gunmetal); dg.rotation.z=Math.PI/2; dg.position.y=-0.095; mag.add(dg);
    var d2=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.061,28),M.polymer); d2.rotation.z=Math.PI/2; d2.position.y=-0.095; mag.add(d2);
    mag.add(new THREE.Mesh(ckProfile(arc(0.06,0,0.05),0.026),M.gunmetal));
  }else if(p.box){
    P([[-0.055,-0.01],[0.055,-0.01],[0.062,-0.03],[0.06,-0.15],[-0.05,-0.15],[-0.06,-0.03]],0.074,M.polymer,0.008,null,mag);
    P([[-0.04,-0.004],[0.04,-0.004],[0.03,0.02],[-0.03,0.02]],0.05,M.brass,0.002,null,mag);
  }else if(p.t==="shotgun"){ P([[-0.03,0.0],[0.04,0.0],[0.036,-0.008],[-0.028,-0.008]],0.028,M.blued,0.002,null,mag); }
  else{
    var ml=p.t==="sniper"?0.085:p.mag==="curve"?0.18:p.t==="smg"?0.17:0.155,cv=p.mag==="curve"?0.062:p.t==="rifle"?0.022:0.004,md=p.t==="smg"?0.036:p.mag==="curve"?0.05:0.056;
    P(arc(ml,cv,md),0.024,M.gunmetal,0.003,null,mag); if(p.t!=="sniper")ribs(ml,cv,md,0.0265);
    var bp=new THREE.Mesh(ckRound(0.03,0.013,md+0.008,0.003),M.accent); bp.position.set(0,-ml-0.008,-cv*0.95); bp.rotation.x=cv*4.5; mag.add(bp);
  }
  parts.mag=mag; parts.magY=mag.position.y;
  if(p.pump){
    var pump=new THREE.Group(); pump.position.set(0,-0.012,frontZ+len*0.2); g.add(pump);
    pump.add(new THREE.Mesh(ckRound(0.05,0.044,0.18,0.012),M.polymer));
    for(i=0;i<7;i++){ var gr=new THREE.Mesh(ckRound(0.0525,0.034,0.007,0.002),M.rubber); gr.position.z=-0.066+i*0.022; pump.add(gr); }
    parts.pump=pump; parts.pumpZ=pump.position.z; CY(0.0125,0.0125,len*0.42,M.blued,0,-0.004,frontZ+len*0.1,"z");
  }
  if(p.bolt||p.semi){
    var bolt=new THREE.Group(); bolt.position.set(0.024,0.045,recvZ+len*0.14); g.add(bolt);
    var arm=new THREE.Mesh(new THREE.CylinderGeometry(0.0055,0.0045,0.05,10),M.steel); arm.rotation.z=Math.PI/2.4; arm.position.x=0.018; bolt.add(arm);
    var knob=new THREE.Mesh(new THREE.SphereGeometry(0.0105,14,10),M.gunmetal); knob.position.set(0.043,-0.008,0); bolt.add(knob); parts.bolt=bolt; parts.boltZ=bolt.position.z; parts.semiAuto=!!p.semi;
  }
  /* controls: charging handle, ejection port with brass, selector, pins */
  parts.charge=B(0.03,0.009,0.03,M.blued,0,0.057,rb+0.004); parts.chargeZ=rb+0.004; B(0.0475,0.019,0.066,M.bore,0.001,0.04,recvZ+len*0.05); parts.carrier=B(0.0485,0.011,0.044,M.steel,0.001,0.039,recvZ+len*0.045); parts.carrierZ=parts.carrier.position.z;
  B(wide+0.006,0.006,0.02,M.steel,0,-0.004,gz-0.004,0.5); CY(0.004,0.004,wide+0.003,M.steel,0,0.0,gz-0.05,"x"); CY(0.004,0.004,wide+0.003,M.steel,0,0.0,rf+0.05,"x");
  B(wide+0.002,0.006,0.05,M.accent,0,-0.006,mz-0.005);
  /* optics */
  if(p.scope||p.t==="sniper"){
    var oz=recvZ+len*0.02; CY(0.0155,0.0155,0.24,M.blued,0,0.125,oz,"z"); CY(0.028,0.0165,0.075,M.blued,0,0.125,recvZ-len*0.09-0.02,"z").rotation.x=-Math.PI/2; CY(0.0285,0.0285,0.02,M.blued,0,0.125,recvZ-len*0.09-0.062,"z");
    CY(0.0205,0.0165,0.055,M.blued,0,0.125,recvZ+len*0.13+0.012,"z"); CY(0.011,0.011,0.022,M.gunmetal,0,0.147,oz); CY(0.011,0.011,0.022,M.gunmetal,0.022,0.125,oz,"x");
    var ln=new THREE.Mesh(new THREE.CircleGeometry(0.025,24),M.lens); ln.position.set(0,0.125,recvZ-len*0.09-0.0725); ln.rotation.y=Math.PI; g.add(ln);
    [-0.05,0.09].forEach(function(o){ B(0.022,0.04,0.022,M.gunmetal,0,0.092,recvZ+len*o); CY(0.0195,0.0195,0.02,M.gunmetal,0,0.125,recvZ+len*o,"z"); }); parts.adsY=-0.125;
  }else if(p.dot){
    var key2="dot",dg2=ckGunGeo[key2];
    if(!dg2){ var sh=new THREE.Shape(); sh.moveTo(-0.021,-0.022);sh.lineTo(0.021,-0.022);sh.lineTo(0.021,0.012);sh.lineTo(0.012,0.022);sh.lineTo(-0.012,0.022);sh.lineTo(-0.021,0.012);sh.closePath();
      var h2=new THREE.Path(); h2.moveTo(-0.0165,-0.015);h2.lineTo(-0.0165,0.01);h2.lineTo(-0.01,0.0175);h2.lineTo(0.01,0.0175);h2.lineTo(0.0165,0.01);h2.lineTo(0.0165,-0.015);h2.closePath(); sh.holes.push(h2);
      dg2=new THREE.ExtrudeGeometry(sh,{depth:0.05,bevelEnabled:true,bevelThickness:0.0015,bevelSize:0.0015,bevelSegments:1}); dg2.translate(0,0,-0.025); dg2=ckGunGeo[key2]=ckUV(dg2,0.12); }
    var dm=new THREE.Mesh(dg2,M.blued); dm.position.set(0,0.119,recvZ); g.add(dm); B(0.026,0.022,0.045,M.gunmetal,0,0.086,recvZ);
    var gl=new THREE.Mesh(new THREE.PlaneGeometry(0.034,0.034),M.glass); gl.position.set(0,0.12,recvZ-0.012); g.add(gl);
    var rd=new THREE.Mesh(new THREE.CircleGeometry(0.0011,12),M.dot); rd.position.set(0,0.12,recvZ-0.0115); g.add(rd); parts.adsY=-0.12;
  }else{
    B(0.004,0.03,0.005,M.blued,0,0.088,hz0+0.02); [-1,1].forEach(function(s){ B(0.004,0.032,0.014,M.blued,s*0.012,0.09,hz0+0.02); B(0.007,0.024,0.012,M.blued,s*0.0085,0.088,rb-0.02); });
    B(0.024,0.01,0.018,M.blued,0,0.076,rb-0.02); parts.adsY=-0.1;
  }
  if(p.foregrip)P([[frontZ+len*0.22-0.016,0.004],[frontZ+len*0.22+0.016,0.004],[frontZ+len*0.22+0.02,-0.08],[frontZ+len*0.22-0.01,-0.082]],0.026,M.rubber,0.008);
  if(p.bipod)[-1,1].forEach(function(s){ var lg=CY(0.006,0.005,0.2,M.gunmetal,s*0.02,-0.01,frontZ+len*0.1+0.09,"z"); lg.rotation.x=Math.PI/2; B(0.012,0.014,0.03,M.rubber,s*0.02,-0.01,frontZ+len*0.1+0.2); });
  if(p.t==="lmg"){ P([[recvZ-0.05,0.078],[recvZ+0.06,0.078],[recvZ+0.05,0.105],[recvZ-0.04,0.105]],0.014,M.rubber,0.003,[[recvZ-0.032,0.082],[recvZ-0.03,0.097],[recvZ+0.042,0.097],[recvZ+0.046,0.082]]); parts.adsY=-0.122; }
  if(p.light){ CY(0.011,0.011,0.07,M.blued,0.033,0.03,hz0+0.06,"z"); CY(0.0145,0.012,0.02,M.gunmetal,0.033,0.03,hz0+0.02,"z"); }
}
/* third-person / dropped guns never animate: bake each to one mesh per material */
var ckBaked={};
function ckBake(key,g){
  var P=ckBaked[key];
  if(!P){
    g.updateMatrixWorld(true); var by={};
    g.traverse(function(o){ if(!o.isMesh)return; var q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(); q.applyMatrix4(o.matrixWorld);
      var b=by[o.material.uuid]||(by[o.material.uuid]={m:o.material,p:[],n:[],u:[]}); b.p.push(q.attributes.position.array);b.n.push(q.attributes.normal.array);b.u.push(q.attributes.uv.array); });
    function cat(a){ var n=0,o=0; a.forEach(function(x){n+=x.length;}); var r=new Float32Array(n); a.forEach(function(x){r.set(x,o);o+=x.length;}); return r; }
    P=ckBaked[key]=Object.keys(by).map(function(k){ var b=by[k],q=new THREE.BufferGeometry();
      q.setAttribute("position",new THREE.BufferAttribute(cat(b.p),3));q.setAttribute("normal",new THREE.BufferAttribute(cat(b.n),3));q.setAttribute("uv",new THREE.BufferAttribute(cat(b.u),2)); return {g:q,m:b.m}; });
  }
  var out=new THREE.Group(); P.forEach(function(b){ out.add(new THREE.Mesh(b.g,b.m)); });
  out.userData.parts={muzzle:g.userData.parts.muzzle}; out.add(g.userData.parts.muzzle); return out;
}
function buildWeaponModel(id,opts){
  opts=opts||{};
  if(opts.world&&!(id&&id.indexOf("grenade:")===0)){ var f=opts.finish==null?0xff4655:opts.finish; return ckBake(id+"_"+f+"_"+ck_hq(),ckWeaponParts(id,opts)); }
  return ckWeaponParts(id,opts);
}
function ckPistol(p,g,parts,M,B,CY,muzzle){
  var L=p.len,z0=-L+0.03,z1=0.03,h=p.big?0.03:0.026,slide=new THREE.Group(); slide.position.set(0,0.045,-L/2+0.03); g.add(slide);
  function P(pts,w,m,b,hole,parent){ var q=new THREE.Mesh(ckProfile(pts,w,b,hole),m); (parent||g).add(q); return q; }
  function S(w,hh,d,m,x,y,z){ var q=new THREE.Mesh(ckRound(w,hh,d,0.0015),m); q.position.set(x,y,z); slide.add(q); return q; }
  var a=L/2,i;
  P([[-a,-h*0.5],[a,-h*0.5],[a+0.004,-h*0.1],[a-0.002,h*0.5],[-a+0.012,h*0.5],[-a,h*0.25]],0.027,p.big?M.steel:M.gunmetal,0.004,null,slide);
  for(i=0;i<6;i++){ S(0.0285,h*0.72,0.0028,M.blued,0,0,a-0.012-i*0.0062); if(i<4)S(0.0285,h*0.6,0.0028,M.blued,0,0,-a+0.03+i*0.0062); }
  S(0.0285,0.012,0.042,M.bore,0.0005,h*0.3,-0.008); S(0.02,0.0125,0.038,M.steel,0.0045,h*0.29,-0.008);
  S(0.0045,0.009,0.006,M.blued,0,h*0.5+0.004,-a+0.016); [-1,1].forEach(function(s){ S(0.0075,0.009,0.008,M.blued,s*0.0068,h*0.5+0.004,a-0.014); S(0.0022,0.0022,0.001,M.accent,s*0.0068,h*0.5+0.0055,a-0.0096); });
  S(0.0022,0.0022,0.001,M.accent,0,h*0.5+0.0055,-a+0.0195);
  parts.adsY=-(0.045+h*0.5+0.0055); parts.slide=slide; parts.slideZ=slide.position.z;
  /* frame with dust cover, trigger guard, raked grip */
  P([[z0+0.012,0.03],[0.026,0.03],[0.032,0.018],[0.03,0.004],[-0.03,0.002],[-0.045,0.008],[z0+0.012,0.01]],0.025,M.polymer,0.004);
  P([[-0.03,0.012],[0.032,0.014],[0.036,-0.004],[0.03,-0.022],[0.054,-0.112],[0.048,-0.118],[0.002,-0.118],[-0.004,-0.108],[-0.014,-0.05],[-0.018,-0.012]],0.029,p.big?M.wood:M.rubber,0.008);
  P([[-0.082,0.008],[-0.012,0.008],[-0.014,-0.032],[-0.07,-0.032],[-0.084,-0.018]],0.011,M.polymer,0.001,[[-0.077,0.007],[-0.078,-0.016],[-0.067,-0.0275],[-0.019,-0.0275],[-0.018,0.007]]);
  P([[-0.042,0.008],[-0.034,0.008],[-0.036,-0.008],[-0.045,-0.021],[-0.048,-0.019],[-0.042,-0.006]],0.007,M.steel,0.001);
  var pm=new THREE.Group(); g.add(pm); parts.pmag=pm; P([[0.0,-0.12],[0.052,-0.12],[0.054,-0.129],[-0.003,-0.129]],0.03,M.accent,0.003,null,pm);
  P([[0.006,-0.121],[0.046,-0.121],[0.022,-0.022],[-0.016,-0.016]],0.0185,M.gunmetal,0.002,null,pm); P([[-0.013,-0.016],[0.016,-0.02],[0.016,-0.012],[-0.012,-0.0075]],0.0095,M.steel,0.003,null,pm);
  B(0.02,0.002,0.036,M.bore,0,-0.1185,0.026);
  for(i=0;i<3;i++)B(0.026,0.004,0.006,M.blued,0,0.0085,z0+0.03+i*0.013);
  B(0.031,0.005,0.024,M.steel,0,0.02,-0.005); 
  if(p.sup){ CY(0.0165,0.0165,0.15,M.blued,0,0.045,z0-0.075,"z"); CY(0.0168,0.0168,0.006,M.accent,0,0.045,z0-0.012,"z"); CY(0.006,0.006,0.003,M.bore,0,0.045,z0-0.151,"z"); muzzle.position.set(0,0.045,z0-0.165); }
  else{ var e=p.auto?0.045:p.big?0.02:0.006; CY(p.big?0.0095:0.0075,p.big?0.0095:0.0075,0.03+e,M.steel,0,0.045,z0+0.012-e/2,"z"); CY(0.0052,0.0052,0.002,M.bore,0,0.045,z0-0.0035-e,"z"); muzzle.position.set(0,0.045,z0-0.02-e); }
  if(p.auto)P([[0.004,-0.125],[0.05,-0.125],[0.064,-0.19],[0.018,-0.19]],0.022,M.gunmetal,0.003,null,pm);
  if(p.burst)for(i=0;i<3;i++)CY(0.0025,0.0025,0.0285,M.accent,0,0.045,-0.06-i*0.014,"x");
}
/* printed paper silhouette on plywood; same size as the hit boxes */
var ckPaper=null;
function ckTargetTex(){
  if(ckPaper)return ckPaper;
  function sheet(w,h,draw){ var c=ckCanvas(w,h),g=c.getContext("2d"),r=seededRand(w+h); g.fillStyle="#d9d3c4"; g.fillRect(0,0,w,h);
    draw(g);
    for(var i=0;i<900;i++){ g.fillStyle="rgba("+(r()>0.5?"255,250,235":"70,55,35")+","+(r()*0.06).toFixed(3)+")"; g.fillRect(r()*w,r()*h,1+r()*22,1+r()*2); }
    for(i=0;i<7;i++){ var x=w*(0.2+r()*0.6),y=h*(0.15+r()*0.7),q=g.createRadialGradient(x,y,1,x,y,9); q.addColorStop(0,"rgba(8,6,4,.95)");q.addColorStop(0.35,"rgba(8,6,4,.9)");q.addColorStop(0.5,"rgba(225,215,195,.75)");q.addColorStop(1,"rgba(225,215,195,0)"); g.fillStyle=q; g.fillRect(x-9,y-9,18,18); }
    var e=g.createLinearGradient(0,0,0,h); e.addColorStop(0,"rgba(60,45,25,.12)");e.addColorStop(0.5,"rgba(0,0,0,0)");e.addColorStop(1,"rgba(60,45,25,.28)"); g.fillStyle=e; g.fillRect(0,0,w,h);
    return ckTex(c,true,false); }
  ckPaper={body:sheet(368,536,function(g){
    g.fillStyle="#23262a"; g.beginPath(); g.moveTo(146,0); g.lineTo(222,0); g.lineTo(226,34); g.bezierCurveTo(300,52,334,70,340,130); g.lineTo(350,536); g.lineTo(18,536); g.lineTo(28,130); g.bezierCurveTo(34,70,68,52,142,34); g.fill();
    g.strokeStyle="#c9c3b4"; g.lineWidth=2.5; [[34,46],[68,92],[104,140]].forEach(function(q){ g.beginPath(); g.ellipse(184,210,q[0],q[1],0,0,6.29); g.stroke(); });
    g.fillStyle="#c9c3b4"; g.font="700 24px Arial"; g.textAlign="center"; g.fillText("X",184,219); g.fillText("10",184,154); g.fillText("9",184,108); g.fillText("8",184,62); }),
  head:sheet(208,208,function(g){ g.fillStyle="#23262a"; g.beginPath(); g.ellipse(104,104,58,76,0,0,6.29); g.fill(); g.fillRect(66,150,76,58); g.strokeStyle="#c9c3b4"; g.lineWidth=2.5; g.beginPath(); g.ellipse(104,96,26,32,0,0,6.29); g.stroke(); g.fillStyle="#c9c3b4"; g.font="700 20px Arial"; g.textAlign="center"; g.fillText("x3",104,103); })};
  return ckPaper;
}
