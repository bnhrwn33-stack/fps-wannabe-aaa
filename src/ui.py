# Menu redesign: everything on one screen, no scrolling, the chosen fighter in 3D next to it. (runs inside build.py)
CSS=rd('ui.css')
i=s.index('</style>'); s=s[:i]+CSS+s[i:]
i=s.index('  <div class="menuWrap">'); j=s.index('<!-- LOBBY -->'); s=s[:i]+rd('menu.html')+s[j:]
rep('"8 agents, abilities','"8 agents, abilities',0)
rep('function agentPortrait(id){\n','''var ckShotUrl={};
function agentPortrait(id){
  var shot=$("ckShot_"+id);
  if(shot){
    if(!ckShotUrl[id]){ var b=atob(shot.textContent),u=new Uint8Array(b.length); for(var q=0;q<b.length;q++)u[q]=b.charCodeAt(q); ckShotUrl[id]=URL.createObjectURL(new Blob([u],{type:"image/webp"})); }
    var cc="#"+("000000"+AGENTS[id].color.toString(16)).slice(-6);
    return '<svg viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="130" fill="#141c26"/>'+
      '<polygon points="60,130 130,0 200,0 200,130" fill="'+cc+'" opacity="0.2"/><image href="'+ckShotUrl[id]+'" width="200" height="130"/></svg>';
  }
''')
# one showcased fighter instead of two hidden ones
i=s.index('    var s1=buildSoldier("blue","rush")'); j=s.index('    mapGroup.add(dropGun);\n',i)+len('    mapGroup.add(dropGun);\n')
s=s[:i]+'    setMenuAgent($("soloAgent")&&$("soloAgent").value||"rush",mapGroup);\n'+s[j:]
rep('/* ---------- wiring ---------- */\n','''/* ---------- menu showcase ---------- */
var MENU_GUN={rush:"rifleM",ember:"kestrel",seeker:"scout",veil:"smg",warden:"shotgun",surge:"rifle47",frost:"sniper",volt:"kestrel"};
var menuCache={},menuTurn=0,menuDrag=null;
function setMenuAgent(id,parent){
  if(!AGENTS[id])id="rush"; parent=parent||mapGroup; if(!parent)return;
  menuSoldiers.forEach(function(m){ if(m.group.parent)m.group.parent.remove(m.group); });
  var m=menuCache[id]; if(!m){ m=menuCache[id]=buildSoldier("blue",id); m.setWeapon(MENU_GUN[id]||"rifleM"); }
  m.group.position.set(-1.7,0,3.4); parent.add(m.group); menuSoldiers=[m];
}
/* ---------- wiring ---------- */
function setMenuTab(t){
  document.querySelectorAll("#menuTabs button").forEach(function(b){ var on=b.getAttribute("data-tab")===t; b.classList.toggle("sel",on); b.setAttribute("aria-selected",on?"true":"false"); });
  $("tabSolo").classList.toggle("hidden",t!=="solo"); $("tabFriends").classList.toggle("hidden",t!=="friends");
}
function syncMenuPickers(){
  var a=$("soloAgent").value,m=$("soloMap").value,ag=AGENTS[a];
  document.querySelectorAll("#menuMaps button").forEach(function(b){ var on=b.getAttribute("data-map")===m; b.classList.toggle("sel",on); b.setAttribute("aria-pressed",on); });
  document.querySelectorAll("#menuAgents button").forEach(function(b){ var on=b.getAttribute("data-agent")===a; b.classList.toggle("sel",on); b.setAttribute("aria-pressed",on); });
  $("menuAgentName").textContent=ag.name; $("menuAgentName").style.color="#"+("000000"+ag.color.toString(16)).slice(-6);
  $("menuAgentRole").textContent=ag.role; $("menuAgentBlurb").textContent=ag.blurb;
}
function wireMenu(){
  document.querySelectorAll("#menuTabs button").forEach(function(b){ b.onclick=function(){ setMenuTab(b.getAttribute("data-tab")); }; });
  $("menuMaps").innerHTML=[].map.call($("soloMap").options,function(o){ return '<button type="button" data-map="'+o.value+'"><img alt="" src="'+mapThumb(o.value)+'"><span>'+esc(MAPS[o.value].name||o.text)+"</span></button>"; }).join("");
  $("menuAgents").innerHTML=AGENT_IDS.map(function(id){ return '<button type="button" data-agent="'+id+'" title="'+AGENTS[id].name+'">'+agentPortrait(id)+"<span>"+AGENTS[id].name+"</span></button>"; }).join("");
  document.querySelectorAll("#menuMaps button").forEach(function(b){ b.onclick=function(){ $("soloMap").value=b.getAttribute("data-map"); syncMenuPickers(); }; });
  document.querySelectorAll("#menuAgents button").forEach(function(b){ b.onclick=function(){ $("soloAgent").value=b.getAttribute("data-agent"); syncMenuPickers(); setMenuAgent($("soloAgent").value); }; });
  $("menu").addEventListener("pointerdown",function(e){ if(e.target.closest("button,input,select,.menuPanel,.menuTop"))return; menuDrag=e.clientX; });
  window.addEventListener("pointermove",function(e){ if(menuDrag==null)return; menuTurn+=(e.clientX-menuDrag)*0.01; menuDrag=e.clientX; });
  window.addEventListener("pointerup",function(){ menuDrag=null; });
  syncMenuPickers();
}
''')
rep('''  $("soloBtn").onclick=function(){ startSolo(); };
''','''  wireMenu();
  $("soloBtn").onclick=function(){ startSolo(); };
''')
rep('howBtn:["help","How to Play"]','howBtn:["help","How to play"]'); rep('soloBtn:["play","Solo Practice"]','soloBtn:["play","Play now"]'); rep('createBtn:["users","Create Room"]','createBtn:["users","Create a room"]')
# camera: fighter stands in the free area right of the panel
i=s.index('      var mt=menuOrbit*0.05;'); j=s.index('    }else{\n      var r=(currentMap?',i)
s=s[:i]+'''      var wide=window.innerWidth>900, asp=camera.aspect, side=wide?0.29:0;
      var dist=wide?4.6:5.2, halfW=Math.tan(17*Math.PI/180)*dist*asp, sway=Math.sin(menuOrbit*0.22)*0.06;
      camera.position.set(-1.7-halfW*2*side*0.62+sway,1.38,3.4+dist);
      camera.lookAt(-1.7-halfW*2*side*0.62+sway*0.4,wide?0.92:1.1,3.4);
      menuSoldiers.forEach(function(soldier){
        var ph=menuOrbit*1.15;
        soldier.group.rotation.y=0.12+menuTurn;
        soldier.body.position.y=Math.sin(ph)*0.004;
        soldier.gun.rotation.x=0.22+Math.sin(ph*0.6)*0.02; soldier.aimArms();
        soldier.headG.rotation.y=Math.sin(ph*0.38)*0.12;
      });
'''+s[j:]
rep('if(Math.abs(camera.fov-58)>0.1){camera.fov=lerp(camera.fov,58,0.08);camera.updateProjectionMatrix();}','var mf=G.screen==="menu"&&currentMap&&currentMap.id==="dust"?34:58; if(Math.abs(camera.fov-mf)>0.1){camera.fov=mf;camera.updateProjectionMatrix();}')

# lobby: rarely used options are folded away, Ready / Start always visible
rep('    <div class="hostCtl" id="hostCtl">','    <details class="adv"><summary>More match options</summary>\n    <div class="hostCtl" id="hostCtl">')
rep('    <canvas id="mapPreview"','    </details>\n    <canvas id="mapPreview"')
rep('    <div class="row" style="margin-top:14px">\n      <button class="btn" id="readyBtn"','    <div class="row lobbyGo">\n      <button class="btn" id="readyBtn"')
