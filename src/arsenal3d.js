/* ---------- skins: the whole gun changes, not just a stripe ---------- */
function ckSkinTex(id){
  var c=ckSkinTex.c||(ckSkinTex.c={}); if(c[id])return c[id];
  var S=512,cv=document.createElement("canvas"),x=cv.getContext("2d"),R=seededRand(id.length*977+id.charCodeAt(0)*31),i,k; cv.width=cv.height=S;
  function blobs(cols,n,r0,r1){ cols.forEach(function(col){ x.fillStyle=col; for(i=0;i<n;i++){ var bx=R()*S,by=R()*S,r=r0+R()*(r1-r0),pts=[]; for(k=0;k<9;k++){ var a=k/9*6.283,q=r*(0.55+R()*0.75); pts.push([Math.cos(a)*q*1.5,Math.sin(a)*q*0.8]); }
    [-S,0,S].forEach(function(ox){[-S,0,S].forEach(function(oy){ if(bx+ox<-90||bx+ox>S+90||by+oy<-90||by+oy>S+90)return; x.beginPath(); for(k=0;k<9;k++){ var p=pts[k],n2=pts[(k+1)%9]; x[k?"quadraticCurveTo":"moveTo"](bx+ox+p[0],by+oy+p[1],bx+ox+(p[0]+n2[0])/2,by+oy+(p[1]+n2[1])/2); } x.closePath(); x.fill(); });}); } }); }
  function base(col){ x.fillStyle=col; x.fillRect(0,0,S,S); }
  if(id==="forest"){ base("#5d6a3f"); blobs(["#39452a","#7f7a4f","#23291c"],26,26,62); }
  else if(id==="arctic"){ base("#dfe5ea"); blobs(["#b4c0cb","#8795a3","#f6f9fb"],24,24,58); }
  else if(id==="desert"){ base("#c3a06a"); x.lineCap="round"; for(i=0;i<34;i++){ var ty=R()*S,tx=R()*S,w=60+R()*150; [-S,0,S].forEach(function(ox){[-S,0,S].forEach(function(oy){ x.strokeStyle=i%3?"#5b3f22":"#8c6836"; x.lineWidth=9+i%4*5; x.beginPath(); x.moveTo(tx+ox,ty+oy); x.bezierCurveTo(tx+ox+w*0.3,ty+oy-26,tx+ox+w*0.6,ty+oy+26,tx+ox+w,ty+oy); x.stroke(); });}); } }
  else if(id==="carbon"){ for(i=0;i<16;i++)for(k=0;k<16;k++){ var g=((i+k)%4<2),a=x.createLinearGradient(i*32,k*32,g?i*32+32:i*32,g?k*32:k*32+32); a.addColorStop(0,"#17191c");a.addColorStop(0.5,g?"#4a4f56":"#34383e");a.addColorStop(1,"#17191c"); x.fillStyle=a; x.fillRect(i*32,k*32,32,32); } }
  else if(id==="hex"){ base("#12161d"); for(i=-1;i<9;i++)for(k=-1;k<10;k++){ var hx=i*64+(k%2?32:0),hy=k*56.9; x.beginPath(); for(var h=0;h<6;h++){ var an=h/6*6.283+0.5236; x[h?"lineTo":"moveTo"](hx+Math.cos(an)*31,hy+Math.sin(an)*31); } x.closePath(); x.fillStyle=["#1b222d","#222c3a","#16323b"][Math.abs(i*3+k*5)%3]; x.fill(); x.strokeStyle="#16e0c8"; x.lineWidth=2.4; x.stroke(); } }
  else if(id==="prism"){ var pg=x.createLinearGradient(0,0,S,S); ["#ff4d8d","#ff9b45","#ffe45c","#49e08b","#36b8ff","#8f63ff","#ff4d8d"].forEach(function(q,n){pg.addColorStop(n/6,q);}); x.fillStyle=pg; x.fillRect(0,0,S,S); x.globalAlpha=0.2; for(i=0;i<40;i++){ x.fillStyle=i%2?"#fff":"#101020"; x.beginPath(); var qx=R()*S,qy=R()*S; x.moveTo(qx,qy);x.lineTo(qx+90*R(),qy+50*R());x.lineTo(qx-40*R(),qy+110*R()); x.fill(); } x.globalAlpha=1; }
  else return null;
  /* fine wear so the paint does not look like plastic */
  x.globalAlpha=0.16; for(i=0;i<520;i++){ x.fillStyle=i%2?"#000":"#fff"; x.fillRect(R()*S,R()*S,1+R()*2,1+R()*2); } x.globalAlpha=1;
  var t=new THREE.CanvasTexture(cv); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; t.repeat.set(1.3,1.3); return c[id]=t;
}
var CK_SKIN={cobalt:[0x2f63b8,0x16233d,0x1b2c4e],solar:[0xe0ac3a,0x2a2520,0xb8862a],void:[0x5a34a0,0x1c1528,0x2f1d55],crimson:[0xa31f2b,0x1d1a1b,0x3a1216],
  forest:["forest",0x2b3122,0x23271e],desert:["desert",0x5a452c,0x3f3224],arctic:["arctic",0xaab4bd,0x6f7b86],carbon:["carbon",0x1a1c1f,0x26292d],hex:["hex",0x14181f,0x1b222d],prism:["prism",0x20222a,0x2c2f3a]};
var ckSkinM={};
function ckSkinMats(id,M){
  var s=CK_SKIN[id]; if(!s)return M; var k=id+ck_hq(),o=ckSkinM[k];
  if(!o){ o=ckSkinM[k]={};
    if(typeof s[0]==="string"){ var body=vmMat(0x5b6068,0.5,0.8).clone(); body.map=ckSkinTex(s[0]); body.color.set(0xffffff); body.metalness=id==="prism"?0.55:0.1; body.roughness=id==="prism"?0.35:0.7; body.envMapIntensity=0.7; if(id==="hex"){ body.emissive.set(0xffffff); body.emissiveMap=body.map; body.emissiveIntensity=0.35; } o.gunmetal=body; }
    else o.gunmetal=vmMat(s[0],id==="solar"?0.24:0.36,0.86);
    o.polymer=typeof s[0]==="string"&&id!=="prism"&&id!=="hex"?o.gunmetal:vmMat(s[1],0.75,0); o.wood=o.polymer; o.blued=vmMat(s[2],0.42,0.8); if(id==="solar")o.steel=vmMat(0xf0c860,0.22,0.95);
  }
  return Object.assign({},M,o);
}
/* ---------- new weapons ---------- */
function ckNewGun(id,p,g,parts,M,B,CY,muzzle){
  function P(pts,w,m,b,h,parent){ var q=new THREE.Mesh(ckProfile(pts,w,b,h),m); (parent||g).add(q); return q; }
  function T(r1,r2,l,m,x,y,z,parent,seg){ var q=new THREE.Mesh(ckUV(new THREE.CylinderGeometry(r1,r2,l,seg||20),0.12),m); q.rotation.x=Math.PI/2; q.position.set(x,y,z); (parent||g).add(q); return q; }
  function R(w,h,d,m,x,y,z,parent){ var q=new THREE.Mesh(ckRound(w,h,d,Math.min(0.0025,w*0.2)),m); q.position.set(x,y,z); (parent||g).add(q); return q; }
  function G(x,y,z){ var q=new THREE.Group(); q.position.set(x,y,z); g.add(q); return q; }
  var i,a;
  if(p.t==="revolver"){
    P([[-0.115,0.0],[-0.115,0.074],[-0.02,0.078],[0.012,0.066],[0.022,0.04],[0.012,0.006],[-0.03,-0.012]],0.026,M.gunmetal,0.004,[[-0.098,0.012],[-0.098,0.064],[-0.034,0.064],[-0.034,0.012]]);
    T(0.0125,0.0125,0.17,M.gunmetal,0,0.056,-0.195); P([[-0.28,0.06],[-0.112,0.06],[-0.112,0.078],[-0.27,0.078],[-0.28,0.072]],0.013,M.gunmetal,0.002); for(i=0;i<6;i++)R(0.0138,0.006,0.012,M.bore,0,0.07,-0.25+i*0.024);
    P([[-0.262,0.03],[-0.112,0.022],[-0.112,0.046],[-0.262,0.046]],0.018,M.gunmetal,0.004); T(0.0042,0.0042,0.09,M.steel,0,0.034,-0.225); T(0.0062,0.0062,0.003,M.bore,0,0.056,-0.281);
    P([[-0.274,0.077],[-0.255,0.077],[-0.257,0.09],[-0.264,0.09]],0.004,M.accent,0.0006); [-1,1].forEach(function(s){R(0.004,0.009,0.01,M.blued,s*0.006,0.083,-0.004);});
    var cy=G(0,0.038,-0.066); T(0.0255,0.0255,0.06,M.blued,0,0,0,cy,30); for(i=0;i<6;i++){ a=i/6*6.283; T(0.0062,0.0062,0.0605,M.bore,Math.sin(a)*0.0165,Math.cos(a)*0.0165,-0.0008,cy,12); T(0.0066,0.0066,0.002,M.brass,Math.sin(a)*0.0165,Math.cos(a)*0.0165,0.0305,cy,12); var fl=R(0.009,0.004,0.036,M.gunmetal,Math.sin(a+0.52)*0.0255,Math.cos(a+0.52)*0.0255,-0.012,cy); fl.rotation.z=-(a+0.52); }
    parts.cyl=cy; parts.cylX=0; parts.cylY=0.038;
    var hm=G(0,0.05,0.008); P([[-0.006,-0.012],[0.006,-0.012],[0.01,0.014],[0.024,0.024],[0.018,0.03],[-0.002,0.024]],0.008,M.steel,0.0015,null,hm); parts.hammer=hm;
    P([[-0.03,0.012],[0.02,0.02],[0.03,0.004],[0.034,-0.02],[0.055,-0.096],[0.048,-0.112],[0.006,-0.114],[-0.002,-0.104],[-0.014,-0.05],[-0.02,-0.012]],0.031,M.wood,0.009); T(0.0045,0.0045,0.033,M.brass,0,-0.045,0.014).rotation.set(0,0,Math.PI/2);
    P([[-0.092,0.012],[-0.02,0.012],[-0.022,-0.028],[-0.078,-0.03],[-0.092,-0.014]],0.01,M.gunmetal,0.001,[[-0.086,0.011],[-0.086,-0.012],[-0.075,-0.025],[-0.028,-0.023],[-0.027,0.011]]); P([[-0.05,0.01],[-0.042,0.01],[-0.045,-0.01],[-0.052,-0.02],[-0.055,-0.018],[-0.05,-0.006]],0.006,M.steel,0.001);
    parts.adsY=-0.09; muzzle.position.set(0,0.056,-0.29); return;
  }
  var gz=-0.02;
  function gripAndGuard(z,m){ P([[z-0.026,-0.03],[z+0.022,-0.024],[z+0.032,-0.05],[z+0.052,-0.128],[z+0.044,-0.138],[z+0.004,-0.14],[z-0.004,-0.13],[z-0.018,-0.075]],0.034,m||M.rubber,0.009);
    P([[z-0.096,-0.028],[z-0.016,-0.028],[z-0.018,-0.071],[z-0.083,-0.071],[z-0.096,-0.056]],0.011,M.polymer,0.001,[[z-0.091,-0.029],[z-0.091,-0.054],[z-0.08,-0.067],[z-0.022,-0.067],[z-0.021,-0.029]]); P([[z-0.05,-0.028],[z-0.041,-0.028],[z-0.044,-0.044],[z-0.053,-0.058],[z-0.056,-0.056],[z-0.05,-0.042]],0.007,M.steel,0.001); }
  function dotSight(z,y){ R(0.026,0.012,0.045,M.blued,0,y,z); P([[z-0.024,y],[z+0.024,y],[z+0.02,y+0.046],[z-0.02,y+0.046]],0.036,M.blued,0.003,[[z-0.03,y+0.01],[z+0.03,y+0.01],[z+0.03,y+0.041],[z-0.03,y+0.041]]);
    [-1,1].forEach(function(s){R(0.0035,0.036,0.046,M.blued,s*0.0165,y+0.024,z);}); var d=new THREE.Mesh(new THREE.CircleGeometry(0.0011,12),ckDot()); d.position.set(0,y+0.026,z-0.02); g.add(d); parts.adsY=-(y+0.026); }
  if(p.t==="dbarrel"){
    var br=G(0,0.012,-0.23); [-1,1].forEach(function(s){ T(0.0135,0.0148,0.44,M.blued,s*0.0142,0.02,-0.21,br,24); T(0.0098,0.0098,0.003,M.bore,s*0.0142,0.02,-0.4305,br); T(0.0118,0.0118,0.004,M.brass,s*0.0142,0.02,0.011,br); });
    P([[-0.42,0.032],[0,0.034],[0,0.04],[-0.42,0.038]],0.01,M.blued,0.001,null,br); var bd=new THREE.Mesh(new THREE.SphereGeometry(0.0036,10,8),M.brass); bd.position.set(0,0.041,-0.415); br.add(bd);
    P([[-0.25,-0.016],[-0.03,-0.022],[-0.012,-0.004],[-0.012,0.01],[-0.25,0.01]],0.05,M.wood,0.009,null,br); parts.breakBar=br;
    P([[-0.235,-0.03],[-0.12,-0.034],[-0.03,-0.024],[-0.02,0.012],[-0.05,0.048],[-0.225,0.05],[-0.232,0.02]],0.046,M.steel,0.007); R(0.047,0.02,0.07,M.accent,0,0.004,-0.15); R(0.012,0.008,0.05,M.steel,0,0.055,-0.09);
    [-1,1].forEach(function(s){ P([[-0.1,0.04],[-0.085,0.04],[-0.062,0.064],[-0.07,0.07],[-0.092,0.054]],0.008,M.blued,0.0015).position.x=s*0.012; });
    P([[-0.04,0.036],[0.03,0.012],[0.2,0.026],[0.235,0.03],[0.24,-0.095],[0.215,-0.1],[0.06,-0.045],[0.03,-0.08],[0.0,-0.082],[-0.02,-0.03]],0.038,M.wood,0.012); P([[0.236,0.032],[0.25,0.028],[0.252,-0.092],[0.24,-0.098]],0.039,M.rubber,0.004);
    P([[-0.15,-0.028],[-0.04,-0.026],[-0.045,-0.066],[-0.13,-0.068],[-0.15,-0.05]],0.011,M.steel,0.001,[[-0.145,-0.029],[-0.145,-0.048],[-0.127,-0.063],[-0.049,-0.061],[-0.046,-0.027]]);
    parts.adsY=-0.0535; muzzle.position.set(0,0.032,-0.68); return;
  }
  if(p.t==="pdw"){
    P([[-0.33,0.0],[-0.33,0.05],[-0.29,0.062],[0.17,0.062],[0.2,0.045],[0.205,-0.06],[0.17,-0.075],[0.09,-0.06],[0.05,-0.02],[-0.03,-0.02],[-0.09,-0.07],[-0.16,-0.075],[-0.2,-0.03],[-0.25,-0.055],[-0.3,-0.04]],0.05,M.polymer,0.011);
    P([[0.2,0.048],[0.214,0.042],[0.218,-0.058],[0.206,-0.066]],0.046,M.rubber,0.004); gripAndGuard(-0.02,M.polymer);
    P([[-0.3,0.055],[0.12,0.055],[0.12,0.078],[-0.3,0.078]],0.03,M.gunmetal,0.004); for(i=0;i<9;i++)R(0.032,0.004,0.008,M.bore,0,0.077,-0.28+i*0.044);
    T(0.0095,0.0095,0.09,M.blued,0,0.03,-0.36); T(0.015,0.014,0.045,M.gunmetal,0,0.03,-0.395); for(i=0;i<3;i++)R(0.031,0.008,0.006,M.bore,0,0.03,-0.408+i*0.012); T(0.0075,0.0075,0.002,M.bore,0,0.03,-0.4185);
    var mg=G(0,0.094,-0.06); P([[-0.2,-0.012],[0.12,-0.012],[0.13,0.0],[0.12,0.012],[-0.2,0.012]],0.038,vmMat(0x54452c,0.35,0.0),0.005,null,mg); for(i=0;i<16;i++)T(0.0042,0.0042,0.03,M.brass,0,0.0045,-0.185+i*0.019,mg,10).rotation.set(0,0,Math.PI/2); parts.mag=mg; parts.magY=0.094; parts.magUp=1;
    parts.carrier=R(0.052,0.012,0.04,M.steel,0,0.035,-0.05); parts.carrierZ=-0.05; R(0.0515,0.004,0.16,M.accent,0,0.012,-0.24); dotSight(-0.18,0.112); muzzle.position.set(0,0.03,-0.43); return;
  }
  if(p.t==="crossbow"){
    P([[-0.42,0.0],[-0.42,0.034],[0.02,0.036],[0.06,0.026],[0.21,0.04],[0.235,0.034],[0.24,-0.086],[0.21,-0.09],[0.1,-0.03],[0.02,-0.026],[-0.1,-0.03],[-0.36,-0.022]],0.04,M.polymer,0.009); P([[0.236,0.036],[0.25,0.03],[0.252,-0.084],[0.24,-0.09]],0.041,M.rubber,0.004); gripAndGuard(-0.02);
    P([[-0.46,0.034],[-0.06,0.036],[-0.06,0.046],[-0.46,0.044]],0.016,M.gunmetal,0.002); [-1,1].forEach(function(s){R(0.005,0.01,0.38,M.gunmetal,s*0.011,0.046,-0.26);});
    R(0.11,0.034,0.05,M.gunmetal,0,0.02,-0.44); var st=G(0,0.052,0);
    parts.limbs=[]; [-1,1].forEach(function(s){ var l=G(s*0.05,0.022,-0.445); var c=new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,0,0),new THREE.Vector3(s*0.12,0,-0.015),new THREE.Vector3(s*0.2,0,0.075)),tb=new THREE.Mesh(ckUV(new THREE.TubeGeometry(c,18,0.0085,8),0.12),M.gunmetal); tb.scale.y=1.9; l.add(tb); T(0.017,0.017,0.016,M.blued,s*0.2,0,0.075,l,22).rotation.x=0; T(0.006,0.006,0.02,M.accent,s*0.2,0,0.075,l,12).rotation.x=0; parts.limbs.push(l); });
    var sm=vmMat(0x111214,0.8,0); parts.strings=[-1,1].map(function(s){ var q=new THREE.Mesh(new THREE.CylinderGeometry(0.0017,0.0017,1,6),sm); g.add(q); q.ckS=s; return q; });
    var bo=G(0,0.054,-0.27); T(0.0038,0.0038,0.34,vmMat(0x24272b,0.5,0.1),0,0,0,bo,10); var tip=new THREE.Mesh(new THREE.ConeGeometry(0.0085,0.034,4),M.steel); tip.rotation.x=-Math.PI/2; tip.position.z=-0.186; bo.add(tip); for(i=0;i<3;i++){ var fv=R(0.0012,0.017,0.045,M.accent,0,0.0085,0.135,bo); a=i*2.094; fv.position.set(Math.sin(a)*0.009,Math.cos(a)*0.009,0.135); fv.rotation.z=-a; } parts.arrow=bo;
    ckString(parts,1); T(0.0155,0.0155,0.16,M.blued,0,0.108,-0.1); T(0.024,0.0165,0.05,M.blued,0,0.108,-0.2).rotation.x=-Math.PI/2; T(0.019,0.0165,0.04,M.blued,0,0.108,-0.01); R(0.018,0.04,0.02,M.gunmetal,0,0.076,-0.06); R(0.018,0.04,0.02,M.gunmetal,0,0.076,-0.14); var le=new THREE.Mesh(new THREE.CircleGeometry(0.021,24),M.lens); le.position.set(0,0.108,-0.2255); le.rotation.y=Math.PI; g.add(le);
    parts.adsY=-0.108; parts.noFlash=1; muzzle.position.set(0,0.054,-0.5); return;
  }
  if(p.t==="minigun"){
    var sp=G(0,0.0,-0.2); for(i=0;i<6;i++){ a=i/6*6.283; T(0.0098,0.0098,0.44,M.blued,Math.sin(a)*0.031,Math.cos(a)*0.031,-0.2,sp,14); T(0.0062,0.0062,0.003,M.bore,Math.sin(a)*0.031,Math.cos(a)*0.031,-0.4205,sp,10); }
    [-0.05,-0.2,-0.38].forEach(function(z,n){ T(0.046,0.046,0.016,n===2?M.accent:M.gunmetal,0,0,z,sp,30); }); T(0.013,0.013,0.4,M.steel,0,0,-0.19,sp); for(i=0;i<6;i++){ a=(i+0.5)/6*6.283; R(0.006,0.006,0.018,M.steel,Math.sin(a)*0.046,Math.cos(a)*0.046,-0.2,sp); } parts.spin=sp;
    T(0.056,0.06,0.17,M.gunmetal,0,0,-0.12,g,32); T(0.05,0.056,0.05,M.polymer,0,0,-0.02,g,32); T(0.061,0.061,0.012,M.blued,0,0,-0.07,g,32); T(0.061,0.061,0.012,M.blued,0,0,-0.17,g,32); T(0.03,0.03,0.08,M.steel,0.05,0.035,-0.1,g,24); T(0.032,0.032,0.01,M.accent,0.05,0.035,-0.06,g,24);
    P([[-0.2,0.05],[0.06,0.05],[0.06,0.066],[0.045,0.098],[-0.185,0.098],[-0.2,0.08]],0.024,M.polymer,0.004,[[-0.17,0.062],[0.035,0.062],[0.03,0.086],[-0.165,0.086]]); gripAndGuard(0.01,M.rubber); R(0.05,0.04,0.09,M.polymer,0,-0.02,0.01);
    var mb=G(-0.08,-0.075,-0.1); P([[-0.075,-0.07],[0.075,-0.07],[0.075,0.05],[-0.075,0.05]],0.085,M.polymer,0.008,null,mb); R(0.088,0.012,0.13,M.accent,0,0.03,0,mb); R(0.088,0.006,0.13,M.blued,0,-0.03,0,mb); parts.mag=mb; parts.magY=-0.075;
    for(i=0;i<8;i++){ a=i/7; var bl=T(0.0048,0.0048,0.034,M.brass,-0.08+a*0.03,-0.02+Math.sin(a*2.4)*0.04,-0.1,g,10); bl.rotation.set(Math.PI/2,0,0); R(0.012,0.004,0.02,M.steel,-0.08+a*0.03,-0.02+Math.sin(a*2.4)*0.04,-0.092); }
    parts.adsY=-0.115; muzzle.position.set(0,0.0,-0.66); return;
  }
}
function ckString(parts,d){ /* d: 1 = drawn back, 0 = released */
  if(!parts.strings)return; var z=-0.37+0.27*d,bend=0.02*(1-d);
  parts.limbs.forEach(function(l,i){ l.rotation.y=(i?1:-1)*bend*3; });
  parts.strings.forEach(function(q){ var ax=q.ckS*(0.25+bend*0.6),az=-0.37-bend*1.4,L=Math.hypot(ax,z-az); q.scale.y=L; q.position.set(ax/2,0.052,(az+z)/2); q.rotation.set(0,0,0); q.quaternion.setFromUnitVectors(ckString.u||(ckString.u=new THREE.Vector3(0,1,0)),new THREE.Vector3(ax,0,az-z).normalize()); });
}
/* ---------- bare hands ---------- */
var ckFistG=null;
function ckFist(mk){
  if(!ckFistG){ var B=atob($("ckFistBin").textContent.trim()),u=new Uint8Array(B.length),i; for(i=0;i<B.length;i++)u[i]=B.charCodeAt(i); ckFistG=ckUnpackHands(u,JSON.parse($("ckFistMeta").textContent)); $("ckFistBin").remove(); }
  var o=new THREE.Group(); ckFistG.forEach(function(p){ o.add(new THREE.Mesh(p.g,mk(p.m))); }); return o;
}
function ckFists(g,parts,mk){
  parts.fists=[1,-1].map(function(s){ var h=new THREE.Group(),f=ckFist(mk); f.scale.set(s*1.62,1.62,1.36); h.add(f); g.add(h); h.ckS=s; return h; }); parts.muzzle.position.set(0,0,-0.4);
}
/* ---------- trees ---------- */
function ckLeafTex(kind){
  var c=ckLeafTex.c||(ckLeafTex.c={}); if(c[kind])return c[kind];
  var W=kind==="palm"?256:512,H=512,cv=document.createElement("canvas"),x=cv.getContext("2d"),R=seededRand(kind==="palm"?71:93),i; cv.width=W; cv.height=H;
  function leaf(px,py,a,l,w,h,s,v){ x.save(); x.translate(px,py); x.rotate(a); var g=x.createLinearGradient(0,-w,0,w); g.addColorStop(0,"hsl("+h+","+s+"%,"+(v+7)+"%)"); g.addColorStop(0.5,"hsl("+h+","+s+"%,"+v+"%)"); g.addColorStop(0.52,"hsl("+h+","+s+"%,"+(v-7)+"%)"); g.addColorStop(1,"hsl("+(h-4)+","+s+"%,"+(v-2)+"%)"); x.fillStyle=g; x.beginPath(); x.moveTo(0,0); x.quadraticCurveTo(l*0.4,-w,l,0); x.quadraticCurveTo(l*0.4,w,0,0); x.fill(); x.strokeStyle="rgba(230,240,180,.35)"; x.lineWidth=1.1; x.beginPath(); x.moveTo(0,0); x.lineTo(l*0.92,0); x.stroke(); x.restore(); }
  if(kind==="palm"){ for(i=0;i<78;i++){ var t=i/78,y=H-8-t*(H-40),L=118*Math.pow(Math.sin(Math.PI*(0.12+t*0.82)),0.6)*(0.9+R()*0.14),h=74+R()*22,dry=t>0.9||R()<0.05; [-1,1].forEach(function(s){ leaf(W/2,y,s>0?-0.55-t*0.45:Math.PI+0.55+t*0.45,L,6.4,dry?46:h,dry?42:40,23+R()*13); }); } x.fillStyle="#9a9253"; x.beginPath(); x.moveTo(W/2-6,H); x.lineTo(W/2+6,H); x.lineTo(W/2+1,30); x.lineTo(W/2-1,30); x.fill(); }
  else { x.strokeStyle="#4a3823"; x.lineWidth=5; for(i=0;i<9;i++){ var a=i/9*6.283; x.beginPath(); x.moveTo(256,256); x.quadraticCurveTo(256+Math.cos(a)*90,256+Math.sin(a)*90,256+Math.cos(a+0.3)*190,256+Math.sin(a+0.3)*190); x.stroke(); } for(i=0;i<430;i++){ var q=R()*6.283,r=Math.sqrt(R())*205; leaf(256+Math.cos(q)*r,256+Math.sin(q)*r,q+(R()-0.5)*1.9,34+R()*20,9+R()*4,82+R()*24,34+R()*14,17+i/430*16+R()*7); } }
  var t2=new THREE.CanvasTexture(cv); t2.colorSpace=THREE.SRGBColorSpace; t2.anisotropy=4; return c[kind]=t2;
}
function ckBarkTex(kind){
  var c=ckBarkTex.c||(ckBarkTex.c={}); if(c[kind])return c[kind];
  var S=256,cv=document.createElement("canvas"),x=cv.getContext("2d"),R=seededRand(kind==="palm"?17:29),i; cv.width=cv.height=S; x.fillStyle=kind==="palm"?"#8a7253":"#5e4a36"; x.fillRect(0,0,S,S);
  if(kind==="palm")for(i=0;i<8;i++){ var y=i*32,g=x.createLinearGradient(0,y,0,y+32); g.addColorStop(0,"rgba(38,26,14,.85)");g.addColorStop(0.25,"rgba(120,96,66,.3)");g.addColorStop(0.85,"rgba(196,170,128,.55)");g.addColorStop(1,"rgba(60,42,24,.9)"); x.fillStyle=g; x.fillRect(0,y,S,32); }
  for(i=0;i<(kind==="palm"?900:1500);i++){ var bx=R()*S,by=R()*S,l=8+R()*(kind==="palm"?16:46); x.strokeStyle=R()<0.55?"rgba(24,16,9,"+(0.2+R()*0.4)+")":"rgba(190,164,126,"+(0.1+R()*0.25)+")"; x.lineWidth=0.7+R()*(kind==="palm"?1.2:2.6); x.beginPath(); x.moveTo(bx,by); x.lineTo(bx+(R()-0.5)*5,by+l); x.stroke(); }
  var t=new THREE.CanvasTexture(cv); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return c[kind]=t;
}
var ckTreeM={};
function ckTreeMat(k){
  if(ckTreeM[k])return ckTreeM[k]; var leaf=k.indexOf("leaf_")===0,n=k.slice(5);
  var m=new THREE.MeshLambertMaterial(leaf?{map:ckLeafTex(n),alphaTest:0.42,side:THREE.DoubleSide,vertexColors:true}:{map:ckBarkTex(n),vertexColors:true}); return ckTreeM[k]=m;
}
function ckMeshOf(b,m){ var g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(b.p,3)); g.setAttribute("normal",new THREE.Float32BufferAttribute(b.n,3)); g.setAttribute("uv",new THREE.Float32BufferAttribute(b.u,2)); g.setAttribute("color",new THREE.Float32BufferAttribute(b.c,3)); g.setIndex(b.i); return new THREE.Mesh(g,m); }
function ckBuf(){ return {p:[],n:[],u:[],c:[],i:[]}; }
function ckTube(b,pts,rad,seg,vrep,R){
  var k=b.p.length/3,up=new THREE.Vector3(0,0,1),acc=0,i,j;
  for(i=0;i<pts.length;i++){ var d=(pts[i+1]||pts[i]).clone().sub(pts[i-1]||pts[i]).normalize(),e=new THREE.Vector3().crossVectors(d,up).normalize(),f=new THREE.Vector3().crossVectors(e,d); if(i)acc+=pts[i].distanceTo(pts[i-1]);
    for(j=0;j<=seg;j++){ var a=j/seg*6.2832,r=rad(i/(pts.length-1),a),nx=e.clone().multiplyScalar(Math.cos(a)).addScaledVector(f,Math.sin(a)); b.p.push(pts[i].x+nx.x*r,pts[i].y+nx.y*r,pts[i].z+nx.z*r); b.n.push(nx.x,nx.y,nx.z); b.u.push(j/seg*2,acc*vrep); var s=0.8+0.2*Math.min(1,pts[i].y); b.c.push(s,s,s); } }
  for(i=0;i<pts.length-1;i++)for(j=0;j<seg;j++){ var q=k+i*(seg+1)+j; b.i.push(q,q+1,q+seg+1,q+1,q+seg+2,q+seg+1); }
}
function ckTree(x,z,s,palm,R,far){
  var g=new THREE.Group(),bark=ckBuf(),leaf=ckBuf(),V=function(a,b,c){return new THREE.Vector3(a,b,c);},i,j,k; g.position.set(x,0,z); g.scale.setScalar(s); g.rotation.y=R()*6.28;
  if(palm){
    var H=3.3+R()*0.7,lean=0.35+R()*0.45,pts=[]; for(i=0;i<=10;i++){ var t=i/10; pts.push(V(lean*t*t,H*t-0.15,0.05*Math.sin(t*5))); }
    ckTube(bark,pts,function(t,a){ return (0.2-0.085*t+0.13*Math.exp(-t*11))*(1+0.05*Math.sin(t*H*24)); },far?7:12,0.85);
    var top=pts[10],n=far?11:19;
    for(i=0;i<n;i++){ var a=i*2.39996,ti=i/n,L=1.75+R()*0.45,up=1.05-ti*1.35+(R()-0.5)*0.2,dx=Math.cos(a),dz=Math.sin(a),sg=far?5:8,base=leaf.p.length/3,tone=0.72+0.4*(1-ti)*(0.8+R()*0.3),px=top.x,py=top.y,pz=top.z,el=up;
      for(j=0;j<=sg;j++){ var u=j/sg,wd=0.36; /* two halves folded like a real frond */
        var sx=-dz,sz=dx; [-1,0,1].forEach(function(q){ leaf.p.push(px+sx*q*wd,py-Math.abs(q)*0.13,pz+sz*q*wd); var nn=V(-dx*Math.sin(el)+sx*q*0.35,Math.cos(el)+0.35,-dz*Math.sin(el)+sz*q*0.35).normalize(); leaf.n.push(nn.x,nn.y,nn.z); leaf.u.push(0.5+q*0.5,u); var c=tone*(q?1:0.85); leaf.c.push(c,c,c*0.9); });
        px+=dx*Math.cos(el)*L/sg; pz+=dz*Math.cos(el)*L/sg; py+=Math.sin(el)*L/sg; el-=(0.16+0.05*j)*(8/sg); }
      for(j=0;j<sg;j++)for(k=0;k<2;k++){ var q=base+j*3+k; leaf.i.push(q,q+1,q+3,q+1,q+4,q+3); } }
    if(!far)for(i=0;i<5;i++){ var co=new THREE.Mesh(new THREE.SphereGeometry(0.085,10,8),mat(0x5a3d22,0.8)); co.position.set(top.x+Math.cos(i*1.26)*0.13,top.y-0.1-R()*0.05,top.z+Math.sin(i*1.26)*0.13); g.add(co); }
  }else{
    var h=2.2+R()*0.5,tr=[V(0,-0.15,0),V(0.03,h*0.3,0.02),V(-0.04,h*0.65,0.05),V(0.05,h,0)],tips=[]; ckTube(bark,tr,function(t,a){ return 0.2-0.09*t+0.12*Math.exp(-t*7)*(1+0.3*Math.sin(a*5)); },far?6:10,0.5);
    var nb=far?4:7; for(i=0;i<nb;i++){ var ba=i/nb*6.283+R()*0.5,st=tr[2].clone().lerp(tr[3],0.2+0.8*R()),e=V(st.x+Math.cos(ba)*(0.7+R()*0.4),st.y+0.6+R()*0.7,st.z+Math.sin(ba)*(0.7+R()*0.4)),m=st.clone().lerp(e,0.5); m.y-=0.08; ckTube(bark,[st,m,e],function(t){return 0.075-0.05*t;},5,0.6); tips.push(e); } tips.push(V(0.05,h+1.0,0));
    var C=V(0,h+0.75,0),cards=far?16:46; for(i=0;i<cards;i++){ var tp=tips[i%tips.length],o=V(R()-0.5,(R()-0.5)*0.8,R()-0.5).multiplyScalar(0.95).add(tp),N=o.clone().sub(C); N.y+=0.35; N.normalize(); var sz2=(far?1.05:0.72)*(0.8+R()*0.5),qn=new THREE.Quaternion().setFromEuler(new THREE.Euler(R()*3.1,R()*6.28,R()*3.1)),X=V(sz2,0,0).applyQuaternion(qn),Y=V(0,sz2,0).applyQuaternion(qn),b0=leaf.p.length/3,to=clamp(0.62+0.38*(o.y-h+0.2),0.5,1.12)*(0.88+R()*0.24);
      [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(q){ leaf.p.push(o.x+X.x*q[0]+Y.x*q[1],o.y+X.y*q[0]+Y.y*q[1],o.z+X.z*q[0]+Y.z*q[1]); leaf.n.push(N.x,N.y,N.z); leaf.u.push(q[0]/2+0.5,q[1]/2+0.5); leaf.c.push(to,to,to*0.94); }); leaf.i.push(b0,b0+1,b0+2,b0,b0+2,b0+3); }
  }
  var a1=ckMeshOf(bark,ckTreeMat("bark_"+(palm?"palm":"oak"))),a2=ckMeshOf(leaf,ckTreeMat("leaf_"+(palm?"palm":"oak"))); a1.castShadow=a2.castShadow=!far; a1.receiveShadow=true; g.add(a1); g.add(a2); return g;
}
function ckBush(x,y,z,s,R){ var leaf=ckBuf(),i; for(i=0;i<14;i++){ var a=R()*6.28,o=new THREE.Vector3(Math.cos(a)*0.32*R(),0.1+R()*0.35,Math.sin(a)*0.32*R()),N=o.clone().normalize(),q=new THREE.Quaternion().setFromEuler(new THREE.Euler(R()*3,R()*6,R()*3)),X=new THREE.Vector3(0.42,0,0).applyQuaternion(q),Y=new THREE.Vector3(0,0.42,0).applyQuaternion(q),b=leaf.p.length/3,t=0.65+o.y; [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(k){ leaf.p.push(o.x+X.x*k[0]+Y.x*k[1],o.y+X.y*k[0]+Y.y*k[1],o.z+X.z*k[0]+Y.z*k[1]); leaf.n.push(N.x,N.y,N.z); leaf.u.push(k[0]/2+0.5,k[1]/2+0.5); leaf.c.push(t,t,t); }); leaf.i.push(b,b+1,b+2,b,b+2,b+3); }
  var m=ckMeshOf(leaf,ckTreeMat("leaf_oak")); m.position.set(x,y,z); m.scale.setScalar(s); m.castShadow=ck_hq(); return m; }
