/* ---------- shot effects: fire, smoke, sparks, tracers, casings, bullet holes ----------
   every effect is a flat picture from one sheet (4 x 5); all of them are drawn in three calls */
var ckFxS=null,ckFxP=[],ckHoles=[],ckHoleN=0,ckFxT=0,ckFxMap=null,ckShotAt={};
var CK_FXN=360,CK_HOLEN=70;
function ckFxInit(){
  if(ckFxS){ if(ckFxS.add.parent!==scene)[ckFxS.hole,ckFxS.soft,ckFxS.add].forEach(function(m){ scene.add(m); }); return; }
  var tx=new THREE.Texture(),im=new Image(); im.onload=function(){ tx.needsUpdate=true; }; im.src="data:image/webp;base64,"+$("ckFxTex").textContent.trim(); $("ckFxTex").remove();
  tx.image=im; tx.colorSpace=THREE.SRGBColorSpace; tx.generateMipmaps=true; tx.minFilter=THREE.LinearMipmapLinearFilter;
  function mk(n,o,ord){
    var g=new THREE.BufferGeometry(),ix=new Uint16Array(n*6),i; for(i=0;i<n;i++)ix.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6);
    [["position",3],["uv",2],["color",4]].forEach(function(a){ var b=new THREE.BufferAttribute(new Float32Array(n*4*a[1]),a[1]); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(a[0],b); });
    g.setIndex(new THREE.BufferAttribute(ix,1)); g.setDrawRange(0,0); g.ckShared=true;
    var m=new THREE.Mesh(g,new THREE.MeshBasicMaterial(Object.assign({map:tx,vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide},o))); m.frustumCulled=false; m.renderOrder=ord; m.castShadow=m.receiveShadow=false; scene.add(m); return m;
  }
  ckFxS={hole:mk(CK_HOLEN,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4},2),soft:mk(CK_FXN,{},6),add:mk(CK_FXN,{blending:THREE.AdditiveBlending,toneMapped:false,fog:false},8)};
}
/* one picture. add: glows. mode 0 faces the camera, 1 is stretched along dir. stick: follows the barrel of my own weapon */
function ckFx(o){ if(ckFxP.length>=CK_FXN)ckFxP.shift(); o.t=0; o.r=o.r||0; o.a=o.a==null?1:o.a; o.c=o.c||[1,1,1]; ckFxP.push(o); return o; }
function ckRnd(a,b){ return a+Math.random()*(b-a); }
var ckV=[0,1,2,3,4,5,6,7].map(function(){ return new THREE.Vector3(); });
function ckQuad(m,n,p,ax,ay,cell,c,a){ /* centre, half axes */
  var P=m.geometry.attributes.position.array,U=m.geometry.attributes.uv.array,C=m.geometry.attributes.color.array,k=n*12,i,cx=cell%4,cy=cell>>2,e=0.004;
  for(i=0;i<4;i++){ var sx=i===0||i===3?-1:1,sy=i<2?-1:1; P[k+i*3]=p.x+ax.x*sx+ay.x*sy; P[k+i*3+1]=p.y+ax.y*sx+ay.y*sy; P[k+i*3+2]=p.z+ax.z*sx+ay.z*sy;
    U[n*8+i*2]=(cx+(sx>0?1-e:e))/4; U[n*8+i*2+1]=1-(cy+(sy>0?e:1-e))/5; C[n*16+i*4]=c[0]; C[n*16+i*4+1]=c[1]; C[n*16+i*4+2]=c[2]; C[n*16+i*4+3]=a; }
}
function ckFxEnd(m,n){ m.geometry.setDrawRange(0,n*6); m.visible=n>0; if(n)["position","uv","color"].forEach(function(k){ var b=m.geometry.attributes[k]; b.clearUpdateRanges(); b.addUpdateRange(0,n*4*b.itemSize); b.needsUpdate=true; }); }
function ckBarrel(pos,dir){ /* tip and direction of the weapon in my hands */
  if(!viewmodel||!viewmodel.visible||!vmParts.muzzle)return false; vmParts.muzzle.updateWorldMatrix(true,false); pos.setFromMatrixPosition(vmParts.muzzle.matrixWorld); if(dir)dir.set(0,0,-1).transformDirection(vmParts.muzzle.matrixWorld); return true;
}
function ckFxDraw(now){
  if(!ckFxS)return; var dt=clamp((now-ckFxT)/1000,0,0.05); ckFxT=now;
  if(ckFxMap!==mapGroup){ ckFxMap=mapGroup; ckHoles=[]; ckHoleN=0; ckFxP=[]; }
  camera.updateMatrixWorld(); var X=ckV[0].setFromMatrixColumn(camera.matrixWorld,0),Y=ckV[1].setFromMatrixColumn(camera.matrixWorld,1),E=ckV[2].setFromMatrixPosition(camera.matrixWorld),ax=ckV[3],ay=ckV[4],bp=ckV[5],bd=ckV[6],have=null,nS=0,nA=0,i,o;
  for(i=0;i<ckFxP.length;){
    o=ckFxP[i]; var u=o.t/o.life; if(u>=1){ ckFxP.splice(i,1); continue; }
    if(o.stick){ if(have===null)have=ckBarrel(bp,bd); if(have){ o.p.copy(bp).addScaledVector(bd,o.stick); if(o.dir)o.dir.copy(bd); } }
    else if(o.v){ o.v.y-=(o.g||0)*dt; if(o.drag)o.v.multiplyScalar(Math.exp(-o.drag*dt)); o.p.addScaledVector(o.v,dt); if(o.g>1&&o.p.y<0.02){ o.p.y=0.02; o.v.y*=-0.3; o.v.x*=0.6; o.v.z*=0.6; } }
    var s=o.s*(1+(o.grow||0)*(1-Math.pow(1-u,2))),a=o.a*(o.hold?1-Math.pow(u,o.hold):1-u); if(o.fadeIn)a*=Math.min(1,u/o.fadeIn); o.r+=(o.spin||0)*dt;
    if(o.dir){
      var d=o.dir; if(o.streak){ d=ckV[7].copy(o.v).normalize(); }
      ay.subVectors(E,o.p).cross(d); if(ay.lengthSq()<1e-6)ay.copy(Y); ay.normalize(); if(o.r)ay.applyAxisAngle(d,o.r); ax.copy(d).multiplyScalar(o.len*0.5*(o.streak?1:1+(o.grow||0)*u)); ay.multiplyScalar(s*0.5);
      ckV[7].copy(o.p); if(o.base)ckV[7].add(ax); if(o.max!=null){ o.gone=(o.gone||0)+o.speed*dt; if(o.gone>o.max){ o.t=o.life; } }
      ckQuad(o.add?ckFxS.add:ckFxS.soft,o.add?nA++:nS++,ckV[7],ax,ay,o.cell,o.c,a);
    }else{
      var cs=Math.cos(o.r)*s*0.5,sn=Math.sin(o.r)*s*0.5; ax.copy(X).multiplyScalar(cs).addScaledVector(Y,sn); ay.copy(Y).multiplyScalar(cs).addScaledVector(X,-sn); ckQuad(o.add?ckFxS.add:ckFxS.soft,o.add?nA++:nS++,o.p,ax,ay,o.cell,o.c,a);
    }
    o.t+=dt; i++;
  }
  ckFxEnd(ckFxS.soft,nS); ckFxEnd(ckFxS.add,nA);
  for(i=0;i<ckHoles.length;i++){ o=ckHoles[i]; ckQuad(ckFxS.hole,i,o.p,o.ax,o.ay,o.cell,o.c,clamp((o.end-now)/3000,0,1)); } ckFxEnd(ckFxS.hole,ckHoles.length);
}
/* size of the fire, length of the jet, amount of smoke */
function ckFireOf(id){
  var w=WEAPONS[id]||{},p=VM_PARAMS[id]||{};
  if(p.t==="crossbow"||id==="zeus"||ckMelee(id))return null;
  if(w.silenced||p.sup)return {s:0.05,l:0.07,k:1.2,q:1};
  if(p.t==="revolver"||p.big)return {s:0.34,l:0.4,k:1.3}; if(p.t==="pistol")return {s:0.23,l:0.27,k:0.8};
  if(p.t==="dbarrel"||p.t==="shotgun")return {s:0.44,l:0.55,k:1.9}; if(p.t==="sniper")return {s:0.42,l:0.6,k:1.7};
  if(p.t==="smg"||p.t==="pdw")return {s:0.23,l:0.28,k:0.55}; if(p.t==="minigun")return {s:0.34,l:0.42,k:0.4}; return {s:0.31,l:0.4,k:0.8};
}
/* fire at the end of a barrel: the hot gas jet, the burst around it, a glow, sparks, then smoke */
function ckFire(id,pos,dir,mine){
  var f=ckFireOf(id); if(!f)return; var st=mine?0.012:0,k=mine?1:1.25,i,P=function(){ return pos.clone(); },hq=fxQuality()>0.9,rnd=ckRnd(0.8,1.2);
  function stick(z){ return mine?Math.max(0.001,z):0; }
  if(!f.q){
    var a0=Math.random()*3.14; for(i=0;i<2;i++)ckFx({p:P(),add:1,dir:dir.clone(),base:1,stick:stick(st),cell:4+(Math.random()*4|0),s:f.s*ckRnd(0.8,1.05)*k,len:f.l*rnd*k,r:a0+i*1.57,life:0.05,hold:3,a:i?0.75:1});
    ckFx({p:P(),add:1,stick:stick(0.03),cell:Math.random()*4|0,s:f.s*1.15*rnd*k,r:Math.random()*6.3,life:0.045,hold:3,grow:0.25});
    ckFx({p:P(),add:1,stick:stick(0.02),cell:17,s:f.s*2.6*k,life:0.07,a:0.42});
    var n=Math.round((hq?5:2)*f.s*4); for(i=0;i<n;i++)ckFx({p:P(),add:1,dir:dir,streak:1,v:dir.clone().multiplyScalar(ckRnd(5,14)).add(new THREE.Vector3(ckRnd(-2.4,2.4),ckRnd(-1.6,2.6),ckRnd(-2.4,2.4))),g:7,drag:4,cell:19,s:0.007,len:ckRnd(0.03,0.09),life:ckRnd(0.07,0.17),hold:2});
    ckFlash(0xffa04a,2.6*(0.6+f.s*2),7+f.s*6,pos.clone().addScaledVector(dir,0.15));
  }else ckFx({p:P(),add:1,stick:stick(0.01),cell:17,s:f.s*1.4,life:0.04,a:0.5});
  var m=hq?3:2; for(i=0;i<m;i++)ckFx({p:pos.clone().addScaledVector(dir,0.05+i*0.07),cell:8+(Math.random()*4|0),s:(0.09+f.s*0.32)*ckRnd(0.8,1.2),grow:2.4+i*0.5,r:Math.random()*6.3,spin:ckRnd(-0.9,0.9),v:dir.clone().multiplyScalar(1.5+i*1.1).add(new THREE.Vector3(ckRnd(-0.12,0.12),ckRnd(0.12,0.34),ckRnd(-0.12,0.12))),g:-0.35,drag:3.4,life:ckRnd(0.45,0.85),fadeIn:0.12,a:0.34*f.k*(mine?0.8:1),c:[0.8,0.79,0.77]});
}
/* the bullet: a thin hot line that ends where the bullet ends */
function ckTracer(from,dir,vel,id,mine){
  var d=new THREE.Vector3(dir.x,dir.y,dir.z).normalize(),L=raycastMap(MAPS[G.mapId],from,d,120).dist,skip=mine?1.6:0.5,v=Math.min(vel,420),len=Math.min(5.5,L*0.45); if(L<2.2)return; if(id==="crossbow"){ v=Math.min(vel,120); len=0.5; }
  var bolt=id==="crossbow",p=new THREE.Vector3(from.x,from.y,from.z).addScaledVector(d,skip+len/2);
  ckFx({p:p,add:bolt?0:1,dir:d.clone(),streak:1,v:d.clone().multiplyScalar(v),speed:v,max:Math.max(0.1,L-skip-len),cell:bolt?18:16,s:bolt?0.02:0.045,len:len,life:1,a:bolt?1:0.85,c:bolt?[0.2,0.2,0.2]:[1,0.93,0.8],hold:6});
}
/* everything one shot shows; pellets of one shell share one fire */
function ckShotFx(who,id,from,dir,vel,mine){
  ckFxInit(); var now=performance.now(),pos=new THREE.Vector3(from.x,from.y,from.z),d=new THREE.Vector3(dir.x,dir.y,dir.z).normalize(),fp=mine&&!ckThird()&&ckBarrel(pos,null);
  if(fp&&G.ads&&WEAPONS[id].scope)fp=false; var first=!ckShotAt[who]||now-ckShotAt[who]>12; if(first)ckShotAt[who]=now;
  /* the line starts at the barrel and meets the real path of the bullet */
  var hit=raycastMap(MAPS[G.mapId],from,d,120),td=fp?new THREE.Vector3(from.x,from.y,from.z).addScaledVector(d,Math.max(6,hit.dist)).sub(pos).normalize():d; ckTracer(pos,td,vel||600,id,mine);
  if(first&&!(mine&&!fp&&!ckThird()))ckFire(id,pos,fp?td.clone():d,fp);
}
/* what the bullet does to the wall */
var CK_DIRS=[[0,1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,-1,0]];
function ckNormalAt(p){
  if(p.y<0.06)return {n:new THREE.Vector3(0,1,0),box:null,ground:true}; var best=null,bd=0.09,map=MAPS[G.mapId];
  CK_DIRS.forEach(function(q){ var h=raycastMap(map,{x:p.x+q[0]*0.2,y:p.y+q[1]*0.2,z:p.z+q[2]*0.2},{x:-q[0],y:-q[1],z:-q[2]},0.32); if(h.box&&h.dist>0.02&&Math.abs(h.dist-0.2)<bd){ bd=Math.abs(h.dist-0.2); best={n:new THREE.Vector3(q[0],q[1],q[2]),box:h.box,at:h.dist}; } }); return best;
}
function ckHole(p,h,cell,size,c){
  var n=h.n,q=p.clone().addScaledVector(n,(h.at!=null?0.2-h.at:0)+0.006),t=Math.abs(n.y)>0.5?new THREE.Vector3(1,0,0):new THREE.Vector3(-n.z,0,n.x),b=n.clone().cross(t),r=cell===14?0:Math.random()*6.3,s=size/2;
  var ax=t.clone().multiplyScalar(Math.cos(r)*s).addScaledVector(b,Math.sin(r)*s),ay=b.clone().multiplyScalar(Math.cos(r)*s).addScaledVector(t,-Math.sin(r)*s); ckHoles[ckHoleN++%CK_HOLEN]={p:q,ax:ax,ay:ay,cell:cell,c:c||[1,1,1],end:performance.now()+22000};
}
function ckImpact(pos,mat){
  ckFxInit(); var h=ckNormalAt(pos),n=h?h.n:new THREE.Vector3(0,0.4,0),hq=fxQuality()>0.9,i,N,wood=/wood/i.test(mat||"")||mat==="plywood",metal=mat==="metal"||mat==="vent"||mat==="barrier"||mat==="shield",ice=mat==="ice",p=pos.clone().addScaledVector(n,0.03);
  var dust=wood?[0.4,0.24,0.12]:metal?[0.5,0.5,0.52]:ice?[0.9,0.95,1]:h&&h.ground?[0.5,0.38,0.23]:[0.52,0.37,0.22],spread=function(a,b,c){ return n.clone().multiplyScalar(ckRnd(a,b)).add(new THREE.Vector3(ckRnd(-c,c),ckRnd(-c*0.4,c),ckRnd(-c,c))); };
  N=metal?(hq?12:6):wood?1:(hq?4:2); for(i=0;i<N;i++)ckFx({p:p.clone(),add:1,dir:n,streak:1,v:spread(2,metal?8:5,metal?3.6:2),g:11,drag:1.6,cell:19,s:0.009,len:ckRnd(0.04,metal?0.16:0.07),life:ckRnd(0.12,metal?0.42:0.16),hold:2});
  if(metal)ckFx({p:p.clone(),add:1,cell:17,s:0.34,life:0.06,a:0.8});
  N=metal?1:hq?4:2; for(i=0;i<N;i++)ckFx({p:p.clone(),cell:8+(Math.random()*4|0),s:ckRnd(0.1,0.17),grow:ckRnd(2.2,3.6),r:Math.random()*6.3,spin:ckRnd(-1,1),v:spread(i?0.5:2.2,i?1.2:3,0.35),g:0.25,drag:4.5,life:ckRnd(0.45,0.95),fadeIn:0.06,a:metal?0.35:0.8,c:dust});
  if(!metal){ N=hq?8:4; for(i=0;i<N;i++){ var w=wood&&i%2; ckFx({p:p.clone(),dir:w?n:null,streak:w?1:0,cell:18,v:spread(0.8,3.4,1.5),g:10,drag:0.6,s:w?0.011:ckRnd(0.012,0.034),len:0.07,r:Math.random()*6.3,spin:ckRnd(-14,14),life:ckRnd(0.4,0.8),hold:5,c:dust.map(function(q){ return q*0.8; })}); } }
  /* only on things that stay where they are */
  if(h&&(h.ground||(h.box&&h.box.id==null&&h.box.hp==null&&!h.box.door)))ckHole(pos,h,metal?13:wood?14:12,metal?0.13:wood?0.2:ckRnd(0.15,0.2),metal||wood?null:dust.map(function(q){ return q*1.12; }));
}
/* brass casings leave from the real ejection port */
var ckCase=null;
function ckCasing(pos,right){
  var P=vmParts; if(P.cyl||P.breakBar||P.strings)return; if(!ckCase){ ckCase={};
    ckCase.b=new THREE.LatheGeometry([[0,-0.013],[0.0062,-0.013],[0.0062,-0.0112],[0.0051,-0.0105],[0.0058,-0.0095],[0.0058,0.012],[0.0048,0.013],[0.0045,0.006],[0,0.006]].map(function(q){ return new THREE.Vector2(q[0],q[1]); }),12); ckCase.b.ckShared=true; }
  var id=vmWeaponId,t=(VM_PARAMS[id]||{}).t,shell=t==="shotgun",big=t==="rifle"||t==="sniper"||t==="lmg",m=new THREE.Mesh(ckCase.b,shell?vmMat(0x9a2a22,0.55,0.05):vmMat(0xd0a54c,0.28,0.95)); m.scale.set(shell?1.7:1,shell?1.9:big?1.75:1,shell?1.7:1);
  var third=ckThird(),R=ckV[0].setFromMatrixColumn(camera.matrixWorld,0).clone(),U=ckV[1].setFromMatrixColumn(camera.matrixWorld,1).clone(),B=ckV[2].setFromMatrixColumn(camera.matrixWorld,2).clone(),s=settings.leftHand?-1:1;
  if(!third&&viewmodel&&viewmodel.visible){ var e=P.slide?new THREE.Vector3(0.012,0.01,-0.008):new THREE.Vector3(0.03,0.045,-0.08); (P.slide||viewmodel).updateWorldMatrix(true,false); pos=e.applyMatrix4((P.slide||viewmodel).matrixWorld); m.scale.multiplyScalar(0.8); }
  m.position.copy(pos); m.rotation.set(Math.random()*3,Math.random()*3,1.5); scene.add(m); var vel=R.multiplyScalar(s*ckRnd(1.3,1.9)).addScaledVector(U,ckRnd(1.2,1.8)).addScaledVector(B,ckRnd(0.1,0.5));
  effects.push({obj:m,until:performance.now()+1500,kind:"particle",vel:vel,spin:ckRnd(14,26)});
}
