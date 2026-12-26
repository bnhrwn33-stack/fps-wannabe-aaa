# maps: realistic surfaces (exec'd by build.py)
import re
G=json.load(open(os.path.join(H,'env.json')))
cut('var texMatCache={};\nfunction matTex(','/* World-size texture scale',rd('env3d.js').replace('/*ENV_GAINS*/{}',json.dumps(G,separators=(',',':')))+'\n')
rep('  var tile=TEX_TILE[kind]||3;\n','  if(kind==="barrel")return [1,1];\n  var tile=TEX_TILE[kind]||3;\n')
cut('      var ao=new THREE.Mesh(new THREE.PlaneGeometry(b.w+0.85,b.d+0.85),','      mapGroup.add(ao);','''      var ao=ckSkirt(b.w,b.d); ao.position.set(b.x,0.03,b.z); ao.renderOrder=1;
''')
# hard outline drawn around crates and containers
cut('    if(b.k==="crate"||b.k==="container"){\n      var edge=','    /* windows on long tall walls */','')
# dust: the worn strips become paved streets, never fighting each other for depth
rep('[[0,0,7,64],[0,-14,64,7]].forEach(function(st){','[[0,0,7,64],[0,-14,64,7]].forEach(function(st,si){')
rep('matTex("asphalt",0xc9ab7c,1,0,st[2]/(TEX_TILE.asphalt),st[3]/(TEX_TILE.asphalt))','matTex("tile",0xc4a67c,1,0,st[2]/TEX_TILE.tile,st[3]/TEX_TILE.tile)')
rep('street.position.set(st[0],0.012,st[1]);','street.position.set(st[0],0.022-si*0.007,st[1]);')
cut('          new THREE.MeshStandardMaterial({map:makeTexture("moss"),color:0x5e8a4a,','          vAlongX?b.x+voff','          ckIvy(),\n')
rep('new THREE.MeshStandardMaterial({color:bcol,roughness:0.9,side:THREE.DoubleSide})','ckBanner(bcol)')
rep('new THREE.MeshStandardMaterial({color:0xf2f0e9,roughness:0.9,side:THREE.DoubleSide})','ckBanner(0xd8d2c4)')
# windows: dark glass with a dim lamp behind some of them
rep('color:lit?0xe8cf9e:0x2c3a46,','color:lit?0x6a5334:0x1a222a,envMap:ckEnv(),envMapIntensity:0.9,')
rep('emissive:lit?0xcc8a3a:0x0a1420,emissiveIntensity:lit?0.7:0.4,roughness:0.65,metalness:0.15','emissive:lit?0xb87430:0x05090d,emissiveIntensity:lit?0.32:0.3,roughness:0.12,metalness:0.35')
# the sky followed the map centre and was cut by the far plane at the map edges: keep it around the camera
rep('new THREE.Mesh(new THREE.SphereGeometry(230,28,14),','new THREE.Mesh(new THREE.SphereGeometry(120,28,14),')
rep('sky.renderOrder=-10; mapGroup.add(sky);','sky.renderOrder=-10; sky.frustumCulled=false; sky.onBeforeRender=function(r,s,c){ this.matrixWorld.copyPosition(c.matrixWorld); }; mapGroup.add(sky);')
# wet puddles mirror the sky
rep('color:0x39566e,transparent:true,opacity:0.72,\n          roughness:0.08,metalness:0.7','color:0x39566e,transparent:true,opacity:0.62,envMap:ckEnv(),envMapIntensity:0.1,\n          roughness:0.06,metalness:0.8')
