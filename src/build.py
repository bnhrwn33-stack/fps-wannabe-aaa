"""Builds ../index.html from the untouched original game + the files in this folder."""
import json,base64,re,os,sys,hashlib
H=os.path.dirname(os.path.abspath(__file__)); rd=lambda n:open(os.path.join(H,n),encoding='utf-8',newline='').read()
b64=lambda n:base64.b64encode(open(os.path.join(H,n),'rb').read()).decode()
src=rd('original.html'); assert hashlib.sha256(src.encode()).hexdigest().startswith('c8d08485'),'original changed'
s=src.replace('\r\n','\n')
def rep(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:80]); s=s.replace(a,b)
def cut(a,b,new):
    global s
    assert s.count(a)==1,a; i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]
# --- characters
cut('function buildSoldier(team,agentId){','/* ---------- weapon models:',rd('soldier3d.js')+'\n')
cut('function buildHand(sleeveColor,accent){','function buildGrenadeModel(type){','')
rep('var ph2=buildHand(0x24344a,finish);','var ph2=buildHand(0x24344a,finish,"l","pistol");')
rep('var sh=buildHand(0x24344a,finish);','var sh=buildHand(0x24344a,finish,"l");')
rep('gh2.position.set(0.012,-0.155,recvZ+len*0.21); gh2.rotation.x=0.36;','gh2.position.set(0,0.02,recvZ+len*0.2);')
rep('sh.position.set(-0.01,-0.075,supportZ); sh.rotation.x=-0.25; sh.rotation.z=0.35;','supportZ=Math.max(supportZ,-0.5); sh.position.set(0,0,supportZ);')
rep('ph.position.set(0.008,-0.115,0.035); ph.rotation.x=0.32;','')
rep('var ph=buildHand(0x2c3a4a,finish);','var ph=buildHand(0x2c3a4a,finish,"r","pistol");')
rep('var zh=buildHand(0x2c3a4a,finish);','var zh=buildHand(0x2c3a4a,finish,"r","pistol"),zh2=buildHand(0x2c3a4a,finish,"l","pistol"); g.add(zh2);')
rep('''ph2.position.set(-0.035,-0.13,0.055); ph2.rotation.x=0.4; ph2.rotation.z=0.5;
      ph2.scale.set(0.92,0.92,0.92);''','')
rep('zh.position.set(0.005,-0.13,-0.01); zh.rotation.x=0.3;','zh.position.set(0,0.0,0.0);')
rep('kh.position.set(0.005,-0.045,-0.055); kh.rotation.x=0.25;','kh.position.set(0,0.1,0.02);')
rep('gh.position.set(0.01,-0.075,-0.03); gh.rotation.x=-0.5;','gh.position.set(0,0.07,-0.04);')
# --- weapons
cut('    var L=p.len, slideH=p.big?0.052:0.044;','      var ph=buildHand(','''    ckPistol(p,g,parts,{gunmetal:gunmetal,blued:blued,polymer:polymer,rubber:polymer2,wood:wood,steel:steel,accent:accentM,bore:vmMat(0x050607,0.9,0.1)},B,CY,muzzle);
    if(opts.hands){
''')
cut('  /* long guns */\n','  if(opts.hands){\n    var gh2=','''  /* long guns: see ckLongGun */
  var len=p.len, recvZ=-len*0.32, frontZ=-len+0.06;
  ckLongGun(p,g,parts,{gunmetal:gunmetal,blued:blued,polymer:polymer,rubber:polymer2,wood:wood,steel:steel,brass:brass,accent:accentM,lens:lensM,
    bore:vmMat(0x050607,0.9,0.1),glass:ckGlass(),dot:ckDot()},B,CY,muzzle);
''')
rep('function buildWeaponModel(id,opts){\n  opts=opts||{};','''var ckGlassM=null,ckDotM=null;
function ckGlass(){ return ckGlassM||(ckGlassM=new THREE.MeshStandardMaterial({color:0x7fb8c8,transparent:true,opacity:0.14,roughness:0.05,metalness:0.6,envMap:ckEnv(),depthWrite:false,side:THREE.DoubleSide})); }
function ckDot(){ return ckDotM||(ckDotM=new THREE.MeshBasicMaterial({color:0xff2a35,toneMapped:false})); }
function ckWeaponParts(id,opts){''')
rep('''  var gunmetal=vmMat(0x23272f,0.38,0.72), blued=vmMat(0x171b22,0.3,0.8),
      polymer=vmMat(0x2e333c,0.72,0.18), polymer2=vmMat(0x3a4049,0.78,0.12),
      wood=vmMat(0x8a5a30,0.82,0.02), wood2=vmMat(0x74481f,0.85,0.02),
      steel=vmMat(0x9aa4ae,0.28,0.9), brass=vmMat(0xc9a24d,0.35,0.85),
      accentM=vmMat(finish,0.42,0.35), lensM=new''','''  var gunmetal=vmMat(0x5b6068,0.5,0.8), blued=vmMat(0x34383f,0.42,0.85),
      polymer=vmMat(0x35383c,0.8,0.0), polymer2=vmMat(0x222427,0.92,0.0),
      wood=vmMat(0x8a5a30,0.62,0.02), wood2=vmMat(0x74481f,0.7,0.02),
      steel=vmMat(0xa9b0b8,0.32,0.95), brass=vmMat(0xc9a24d,0.35,0.9),
      accentM=vmMat(new THREE.Color(finish).multiplyScalar(0.62).getHex(),0.5,0.55), lensM=new''')
rep('color:0x2e6b8a,emissive:0x1a5a7a,emissiveIntensity:0.9,roughness:0.12,metalness:0.6});','color:0x3a2a5a,roughness:0.05,metalness:1,envMap:ckEnv(),envMapIntensity:1.6});')
rep('var mesh=new THREE.Mesh(boxGeo(w,h,d),m);\n    mesh.position.set(x,y,z);\n    if(rx)mesh.rotation.x=rx; if(ry)','var mesh=new THREE.Mesh(ckRound(w,h,d),m);\n    mesh.position.set(x,y,z);\n    if(rx)mesh.rotation.x=rx; if(ry)')
rep('new THREE.CylinderGeometry(r1,r2,len,14)','new THREE.CylinderGeometry(r1,r2,len,20)')
rep('''  if(!vmMatCache[k]) vmMatCache[k]=new THREE.MeshStandardMaterial({color:color,
    roughness:rough,metalness:metal});''','''  if(!vmMatCache[k]){
    var o={color:color,roughness:rough,metalness:metal,envMap:ckEnv(),envMapIntensity:metal>0.5?1.0:0.5},st;
    if(ck_hq()){ st=ckGetSet(metal>0.5?"metal":rough<0.72&&color===0x8a5a30?"wood":"poly"); o.normalMap=st.normal; o.roughnessMap=st.rough; o.roughness=Math.min(1,rough*1.35); o.normalScale=new THREE.Vector2(0.4,0.4); }
    vmMatCache[k]=new THREE.MeshStandardMaterial(o);
  }''')
s=s.replace('/* ---------- weapon models: viewmodel',rd('guns3d.js')+'\n/* ---------- weapon models: viewmodel',1)
rep('    s.group.position.set(r.x,r.y,r.z);\n','    s.group.position.set(r.x,r.y,r.z); s.lod(camera.position.distanceTo(s.group.position));\n')
i=s.index('  var c=document.createElement("canvas"); c.width=256; c.height=384;'); j=s.index('  var sideM=vmMat(0x39434e,0.6,0.4);',i); s=s[:i]+'  var tex=ckTargetTex().body,htex=ckTargetTex().head;\n'+s[j:]
i=s.index('  var hc=document.createElement("canvas"); hc.width=hc.height=160;'); j=s.index('  var head=new THREE.Mesh(boxGeo(0.52,0.52,0.07),',i); s=s[:i]+s[j:]
rep('var sideM=vmMat(0x39434e,0.6,0.4);','var sideM=vmMat(0x8a5a30,0.62,0.02);')
rep('new THREE.MeshStandardMaterial({map:tex,roughness:0.75})','new THREE.MeshStandardMaterial({map:tex,roughness:0.95})'); rep('new THREE.MeshStandardMaterial({map:htex,roughness:0.75})','new THREE.MeshStandardMaterial({map:htex,roughness:0.95})')
cut('    var blade=B(0.008,0.045,0.3,steel,0,0.035,-0.3);','    parts.blade=blade;','''    var blade=new THREE.Mesh(ckProfile([[-0.13,0.012],[-0.3,0.012],[-0.35,0.018],[-0.375,0.036],[-0.33,0.046],[-0.13,0.048]],0.0055,0.0022),steel); g.add(blade);
    var fuller=new THREE.Mesh(ckProfile([[-0.15,0.031],[-0.31,0.031],[-0.32,0.034],[-0.31,0.037],[-0.15,0.037]],0.0065,0.0005),blued); g.add(fuller);
    for(var kt=0;kt<7;kt++)B(0.0068,0.005,0.005,blued,0,0.0475,-0.15-kt*0.011);
    B(0.018,0.062,0.011,blued,0,0.028,-0.126);
    var hilt=new THREE.Mesh(ckProfile([[-0.12,0.046],[-0.04,0.05],[0.0,0.044],[0.008,0.028],[0.004,0.008],[-0.03,0.012],[-0.075,0.006],[-0.12,0.012]],0.024,0.007),polymer2); g.add(hilt);
    for(var ki=0;ki<5;ki++)B(0.0255,0.026,0.004,blued,0,0.029,-0.104+ki*0.018);
    B(0.0245,0.005,0.03,accentM,0,0.0485,-0.05); B(0.012,0.024,0.01,steel,0,0.027,0.012);
''')
i=s.index('    B(0.055,0.085,0.21,polymer,0,0.02,-0.1);'); j=s.index('    [-0.026,0.026].forEach(function(off){',i)
s=s[:i]+'''    var zp=function(pts,w,m,b,hole){ g.add(new THREE.Mesh(ckProfile(pts,w,b,hole),m)); };
    zp([[-0.2,0.075],[-0.02,0.078],[0.03,0.06],[0.036,0.036],[0.02,0.012],[-0.2,0.018]],0.044,vmMat(0xc9a51f,0.6,0),0.008);
    zp([[-0.035,0.02],[0.028,0.024],[0.03,-0.02],[0.05,-0.115],[0.0,-0.118],[-0.012,-0.05]],0.032,polymer2,0.008);
    zp([[-0.1,0.02],[-0.02,0.02],[-0.022,-0.028],[-0.088,-0.028],[-0.1,-0.012]],0.012,polymer,0.001,[[-0.094,0.019],[-0.094,-0.01],[-0.084,-0.023],[-0.028,-0.023],[-0.027,0.019]]);
    B(0.05,0.062,0.055,polymer,0,0.046,-0.215); B(0.046,0.02,0.09,polymer2,0,0.047,-0.09); B(0.012,0.008,0.07,blued,0,0.082,-0.1);
'''+s[j:]
rep('he:0x3f6030','he:0x3c4430'); rep('for(var ri=0;ri<4;ri++){\n      var rib','for(var ri=0;ri<1;ri++){\n      var rib'); rep('rib.position.y=-0.036+ri*0.024','rib.position.y=0.004')
rep('new THREE.TorusGeometry(0.05,0.006,7,20),vmMat(0x2e4a24,0.55,0.3)','new THREE.TorusGeometry(0.0515,0.0022,7,40),vmMat(0xc9a51f,0.6,0.1)')
rep('new THREE.SphereGeometry(0.052,15,12)','new THREE.SphereGeometry(0.052,32,24)')
rep('gb(0.012,0.11,0.03,vmMat(0x9aa4ae,0.35,0.75),0.045,0.045,0,0.14);','(function(){ var sp=new THREE.Mesh(ckProfile([[0.0,0.092],[0.03,0.094],[0.052,0.07],[0.06,0.0],[0.056,-0.03],[0.0535,-0.03],[0.0565,0.0],[0.049,0.068],[0.029,0.0905],[0.0,0.0885]],0.016,0.0006),vmMat(0x5b6068,0.5,0.8)); sp.rotation.y=Math.PI/2; g.add(sp); })();')
rep('new THREE.TorusGeometry(0.026,0.005,7,18)','new THREE.TorusGeometry(0.017,0.0018,8,28)')
rep('pin.position.set(-0.045,0.085,0)','pin.position.set(-0.03,0.078,0)')
rep('(adsT?vmAdsY:vmBase.y)','(adsT?(vmParts.adsY?vmParts.adsY*0.82*(68/settings.vmFov)*clamp(camera.aspect/1.3,0.54,1):vmAdsY):vmBase.y)')
# --- animation: bent knees + weapon IK
rep('''      s.armL.rotation.x=-0.78-p.pitch*0.72;
      s.armR.rotation.x=-0.62-p.pitch*0.72;''','''      var stride=p.alive&&!airborne?moveAmt:0;
      s.shinL.rotation.x=lerp(s.shinL.rotation.x,airborne?0.75:Math.max(0,Math.sin(s.walkPhase+0.9+Math.PI*0.5))*0.95*stride,0.4);
      s.shinR.rotation.x=lerp(s.shinR.rotation.x,airborne?0.45:Math.max(0,Math.sin(s.walkPhase+0.9-Math.PI*0.5))*0.95*stride,0.4);
      s.aimArms();
      /* real kneel (same 1.36 m height as the crouch hit box) instead of squashing the model */
      var kn=s.kneel=lerp(s.kneel||0,p.crouch&&p.alive&&!airborne?1:0,0.3);
      if(kn>0.004){
        var cs=Math.sin(s.walkPhase*1.4)*0.5*moveAmt, fr=clamp(1-Math.abs(cs)*0.7+Math.min(0,cs)*0.6,0,1), bk=1-fr;
        s.legR.rotation.x=lerp(s.legR.rotation.x,-1.24*fr+0.05*bk,kn); s.shinR.rotation.x=lerp(s.shinR.rotation.x,1.24,kn);
        s.legL.rotation.x=lerp(s.legL.rotation.x,0.05*fr-1.0*bk,kn); s.shinL.rotation.x=lerp(s.shinL.rotation.x,1.1,kn);
        s.body.position.y-=0.43*kn; s.body.rotation.x*=1-kn*0.6;
      }
      s.legL.position.y=s.hipL-0.43*kn; s.legR.position.y=s.hipR-0.43*kn;''')
rep('var crouchScale=p.crouch?0.76:1;','var crouchScale=1; if(climbing||p.mantle){ s.kneel=0; s.legL.position.y=s.hipL; s.legR.position.y=s.hipR; }')
rep('''      s.armL.rotation.z=lerp(s.armL.rotation.z,0.3,0.3);
      if(s.foreL)s.foreL.rotation.x=lerp(s.foreL.rotation.x,-1.15,0.3);
''','')
rep('''    if(climbing){
''','''    if(climbing||parkour){ s.armL.rotation.y=lerp(s.armL.rotation.y,0,0.5); s.armR.rotation.y=lerp(s.armR.rotation.y,0,0.5);
      if(s.foreR)s.foreR.rotation.x=lerp(s.foreR.rotation.x,-0.4,0.5);
      s.shinL.rotation.x=lerp(s.shinL.rotation.x,0.7,0.3); s.shinR.rotation.x=lerp(s.shinR.rotation.x,0.7,0.3); }
    if(climbing){
''')
exec(rd('env_patch.py'))
exec(rd('ui.py')) if os.path.exists(os.path.join(H,'ui.py')) else None
exec(rd('play_patch.py'))
# --- embedded data
data='<script type="application/json" id="ckMeta">'+rd('ck.json')+'</script>\n<script type="text/plain" id="ckBin">'+b64('ck.bin')+'</script>\n'
data+='<script type="application/json" id="ckHandsMeta">'+rd('hands.json')+'</script>\n<script type="text/plain" id="ckHandsBin">'+b64('hands.bin')+'</script>\n'
data+='<script type="application/json" id="ckFistMeta">'+rd('fists.json')+'</script>\n<script type="text/plain" id="ckFistBin">'+b64('fists.bin')+'</script>\n'
data+='<script type="text/plain" id="ckFxTex">'+b64('fx.webp')+'</script>\n'
for a in 'rush ember seeker veil warden surge frost volt'.split(): data+='<script type="text/plain" id="ckFace_%s">%s</script>\n'%(a,b64('atlas_%s.webp'%a))
for f in sorted(os.listdir(os.path.join(H,'tex'))):
    n,k,_=f.split('.') if f.count('.')==2 else ('','','')
    if n: data+='<script type="text/plain" id="ckTex_%s_%s">%s</script>\n'%(n,k,b64('tex/'+f))
    elif f.startswith('shot_'): data+='<script type="text/plain" id="ckShot_%s">%s</script>\n'%(f[5:-5],b64('tex/'+f))
i=s.index('<script>\n"use strict";'); s=s[:i]+data+s[i:]
open(os.path.join(H,'..','index.html'),'w',encoding='utf-8',newline='\n').write(s); print('index.html',round(len(s)/1e6,1),'MB')
