/* ---------- speed: one mesh per surface instead of thousands of small ones ---------- */
var ckVcMats={},ckGpu="";
/* built-in laptop graphics: same textures and shadows, lighter light calculation */
function ckFast(){ return qualityMode==="auto"&&/intel|mali|adreno|radeon\(tm\) (vega|graphics)|swiftshader/i.test(ckGpu)&&!/arc/i.test(ckGpu); }
function ckProbe(){ try{ var c=document.createElement("canvas").getContext("webgl"),d=c.getExtension("WEBGL_debug_renderer_info"); ckGpu=d?String(c.getParameter(d.UNMASKED_RENDERER_WEBGL)):""; var l=c.getExtension("WEBGL_lose_context"); if(l)l.loseContext(); }catch(e){} }
function ckVcMat(m){
  /* returns [shared material, colour carried by the vertices, uv repeat] */
  var u=m.userData||{},hq=ck_hq(),k,q,fast=ckFast();
  if(m.isMeshStandardMaterial&&u.texKind&&!m.transparent&&!m.alphaTest&&m.map){
    k=fast?"t_"+u.texKind+"_"+m.side+hq:"t_"+u.texKind+"_"+m.roughness+"_"+m.metalness+"_"+m.side+hq;
    if(!(q=ckVcMats[k])){
      var b=matTex(u.texKind,0xffffff,m.roughness,m.metalness,1,1); q=ckVcMats[k]=fast?new THREE.MeshLambertMaterial({map:b.map,normalMap:b.normalMap}):b.clone(); if(b.normalMap)q.normalScale.copy(b.normalScale); q.vertexColors=true; q.color.set(1,1,1); q.side=m.side;
      if(hq&&CK_ENV[u.texKind])ckEnvShader(q,!!CK_ENV_GROUND[u.texKind]);
    }
    return [q,m.color,m.map.repeat];
  }
  if(m.isMeshStandardMaterial&&!m.map&&!m.normalMap&&!m.envMap&&!m.transparent&&!m.vertexColors&&m.emissive.getHex()===0){
    k=fast?"c_"+m.side:"c_"+m.roughness.toFixed(1)+"_"+m.metalness.toFixed(1)+"_"+m.side+"_"+m.flatShading; q=ckVcMats[k];
    if(!q){ q=ckVcMats[k]=fast?new THREE.MeshLambertMaterial({side:m.side}):m.clone(); q.vertexColors=true; q.color.set(1,1,1); }
    return [q,m.color,null];
  }
  return [m,null,null];
}
function ckMergeStatic(root,skip){
  var by={},gone=[],v=new THREE.Vector3(),n=new THREE.Vector3(),N3=new THREE.Matrix3(),c=new THREE.Vector3(),CELL=ckFast()?90:40,inv=new THREE.Matrix4(),mw=new THREE.Matrix4();
  root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
  (function walk(o){
    if(skip.indexOf(o)>=0||!o.visible)return;
    o.children.forEach(walk);
    if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||Object.prototype.hasOwnProperty.call(o,"onBeforeRender"))return;
    var g=o.geometry,ms=Array.isArray(o.material)?o.material:[o.material];
    if(!g.attributes.position||!g.attributes.normal&&ms[0]!==ckSkirtM||ms.some(function(m){return m.transparent&&m!==ckSkirtM;}))return;
    mw.multiplyMatrices(inv,o.matrixWorld); if(!g.boundingSphere)g.computeBoundingSphere(); c.copy(g.boundingSphere.center).applyMatrix4(mw);
    var P=g.attributes.position,Nn=g.attributes.normal,U=g.attributes.uv,Cc=g.attributes.color,ix=g.index,total=ix?ix.count:P.count,flip=o.matrixWorld.determinant()<0;
    N3.getNormalMatrix(mw);
    (ms.length>1&&g.groups.length?g.groups:[{start:0,count:total,materialIndex:0}]).forEach(function(gr){
      var r=ckVcMat(ms[gr.materialIndex]||ms[0]),cn=Cc&&r[0].vertexColors&&!r[1]?Cc.itemSize:r[1]?3:0;
      var key=[r[0].uuid,Math.round(c.x/CELL),Math.round(c.z/CELL),o.castShadow,o.receiveShadow,o.renderOrder,cn,!!U,!!Nn].join();
      var b=by[key]||(by[key]={m:r[0],o:o,cn:cn,p:[],n:[],u:[],c:[],i:[]}),map={},end=Math.min(total,gr.start+gr.count);
      for(var t=gr.start;t<end;t+=3)for(var k=0;k<3;k++){
        var a=t+(flip?2-k:k),id=ix?ix.getX(a):a;
        if(map[id]==null){
          map[id]=b.p.length/3; v.fromBufferAttribute(P,id).applyMatrix4(mw); b.p.push(v.x,v.y,v.z);
          if(Nn){ n.fromBufferAttribute(Nn,id).applyMatrix3(N3).normalize(); b.n.push(n.x,n.y,n.z); }
          if(U)b.u.push(U.getX(id)*(r[2]?r[2].x:1),U.getY(id)*(r[2]?r[2].y:1));
          if(r[1])b.c.push(r[1].r,r[1].g,r[1].b); else if(cn)for(var q=0;q<cn;q++)b.c.push(Cc.array[id*cn+q]);
        }
        b.i.push(map[id]);
      }
    });
    gone.push(o);
  })(root);
  gone.forEach(function(o){ o.parent.remove(o); });
  root.userData.ckBaked=Object.keys(by).map(function(k){
    var b=by[k],g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(b.p,3));
    if(b.n.length)g.setAttribute("normal",new THREE.Float32BufferAttribute(b.n,3)); if(b.u.length)g.setAttribute("uv",new THREE.Float32BufferAttribute(b.u,2));
    if(b.cn)g.setAttribute("color",new THREE.Float32BufferAttribute(b.c,b.cn)); g.setIndex(b.i);
    var m=new THREE.Mesh(g,b.m); m.castShadow=b.o.castShadow; m.receiveShadow=b.o.receiveShadow; m.renderOrder=b.o.renderOrder; root.add(m); return g;
  });
}
function ckFinishMap(){
  menuSoldiers.forEach(function(s){ s.group.ckKeep=1; });
  ckMergeStatic(mapGroup,brazierFlames.concat(menuSoldiers.map(function(s){return s.group;}),mapParticles?[mapParticles]:[]));
  ckShadowIn=0;
}
function ckDropMap(){ if(mapGroup&&mapGroup.userData.ckBaked)mapGroup.userData.ckBaked.forEach(function(g){g.dispose();}); }
/* one flash light that always exists: adding a light per shot made the GPU rebuild every material */
var ckLamp=null;
function ckFlash(color,power,dist,pos){
  if(!ckLamp)return; if(power<ckLamp.intensity)return;
  ckLamp.color.set(color); ckLamp.intensity=power; ckLamp.distance=dist; ckLamp.position.copy(pos);
}
/* keeps the frame rate up by trading a little sharpness on weak graphics chips */
var ckShadowIn=0,ckRes=1,ckT=[],ckPrev=0,ckBest={at:0,ms:0,from:1},ckGood=0,ckHold=0;
function ckBaseRatio(){ return Math.min(window.devicePixelRatio||1,effectiveQuality()==="high"?1.35:1); }
function ckPerf(now){
  if(ckLamp&&ckLamp.intensity>0){ ckLamp.intensity*=0.72; if(ckLamp.intensity<0.04)ckLamp.intensity=0; }
  if(renderer.shadowMap.enabled){ renderer.shadowMap.autoUpdate=false; if(--ckShadowIn<0){ renderer.shadowMap.needsUpdate=true; ckShadowIn=ckFast()?3:1; } }
  var ms=now-ckPrev; ckPrev=now; if(ms>400||G.screen!=="game"){ ckT.length=0; return; }
  ckT.push(ms); if(ckT.length<40)return;
  var s=ckT.slice().sort(function(a,b){return a-b;}),med=s[20]; ckT.length=0; G.fps=Math.round(1000/med);
  if(ckHold>0){ ckHold--; return; }
  var old=ckRes;
  if(ckBest.at&&med>ckBest.ms*0.94){ ckRes=ckBest.from; ckHold=12; }      /* sharpness was not the problem */
  else if(med>21&&ckRes>0.6)ckRes=Math.max(0.6,ckRes*0.84);
  else if(med<17.6&&ckRes<1&&++ckGood>6){ ckGood=0; ckRes=Math.min(1,ckRes*1.12); ckHold=2; }
  ckBest=ckRes<old?{at:1,ms:med,from:old}:{at:0,ms:0,from:1};
  if(ckRes!==old)renderer.setPixelRatio(ckBaseRatio()*ckRes);
}
/* screen texts are only touched when they really change */
function ckQuiet(el){
  if(!el||el.ckQ)return; el.ckQ=1;
  [["textContent",Node.prototype],["innerHTML",Element.prototype]].forEach(function(p){
    var d=Object.getOwnPropertyDescriptor(p[1],p[0]);
    Object.defineProperty(el,p[0],{configurable:true,get:function(){return d.get.call(el);},set:function(v){ v=String(v); if(el.ckV===v)return; el.ckV=v; d.set.call(el,v); }});
  });
}
/* fewer pieces inside things that move: each moving part becomes one mesh per material */
function ckMergeMoving(root,parts){
  parts=parts.filter(Boolean); parts.concat([root]).forEach(function(q){ var pa=q.parent,skip=parts.filter(function(x){return x!==q;}); if(pa&&q!==root)pa.remove(q); if(q.children.length)ckMergeStatic(q,skip); if(pa&&q!==root)pa.add(q); });
}
/* materials are prepared in the background so the page and the first seconds of a match do not freeze */
var ckReady=true,ckReadyN=0;
function ckPrepare(done){
  var n=++ckReadyN; ckReady=false; function end(){ if(n!==ckReadyN||ckReady)return; ckReady=true; ckPrev=performance.now(); if(done)done(); }
  setTimeout(function(){ try{ renderer.compileAsync(scene,camera).then(end,end); }catch(e){ end(); } },30); setTimeout(end,15000);
}
function ckRender(now){ if(!ckReady)return; ckPerf(now); renderer.render(scene,camera); }
function ckLoading(on,text){ var e=$("ckLoad"); e.classList.toggle("hidden",!on); if(text)e.querySelector("b").textContent=text; }
/* things taken off the stage leave their shapes and pictures on the graphics card; collect them and clear them out */
var ckTrashG=new Set(),ckTrashT=new Set();
function ckEach(o,g,t){ o.traverse(function(x){ if(x.geometry)g.add(x.geometry); if(x.material)[].concat(x.material).forEach(function(m){ ["map","normalMap","roughnessMap","emissiveMap","alphaMap"].forEach(function(k){ if(m[k])t.add(m[k]); }); }); }); }
function ckTrash(o){ if(!o||!o.traverse)return; ckEach(o,ckTrashG,ckTrashT); if(ckTrashG.size>500)ckSweep(false); }
function ckSweep(all){
  var g=new Set(),t=new Set(); ckEach(scene,g,t); if(!camera.parent)ckEach(camera,g,t);
  ckTrashG.forEach(function(x){ if(!g.has(x))x.dispose(); }); ckTrashG.clear();
  if(all){ ckTrashT.forEach(function(x){ if(!t.has(x))x.dispose(); }); ckTrashT.clear(); }
}
