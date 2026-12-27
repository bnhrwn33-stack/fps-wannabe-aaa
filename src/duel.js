/* ---------- Duel 1 v 1: every kill gives the killer a better gun and takes one step from the other; no rounds, instant return ---------- */
var CK_DUEL=["pistol","hush","triad","revolver","cannon","viper","ratchet","shotgun","smg","dbarrel","kestrel","wasp","auto12","militia","scout","crossbow","rattler","rifle47","rifleM","titan","auger","marksman","bulwark","sniper","cyclone"];
var CK_BOTS=[{lv:1,name:"Bot Rookie",tag:"Easy",map:"dust",err:3.6,react:0.72,turn:5,head:0.05,rec:0.2,strafe:0.35,burst:[0.18,0.5]},
  {lv:2,name:"Bot Raven",tag:"Normal",map:"temple",err:1.9,react:0.42,turn:8,head:0.16,rec:0.55,strafe:0.75,burst:[0.3,0.32]},
  {lv:3,name:"Bot Reaper",tag:"Hard",map:"warehouse",err:0.7,react:0.2,turn:13,head:0.34,rec:0.85,strafe:1,burst:[0.42,0.2]}];
/* kills to win: always an even number from 2 to 100 */
function ckEven(n){ n=Math.round(+n); if(!isFinite(n)||n<2)n=2; return Math.min(100,n+n%2); }
function ckBotDef(lv){ return CK_BOTS[clamp((lv|0)-1,0,2)]; }
function ckFoeOf(P){ for(var i=0;i<H.order.length;i++){ var q=H.players[H.order[i]]; if(q&&q!==P&&!q.spectator&&q.team!==P.team)return q; } return null; }
function ckActive(){ return L?L.players.filter(function(p){return !p.spectator;}):[]; }
/* --- rules (host) --- */
function ckDuelGive(P){
  var id=CK_DUEL[clamp(P.armsLevel,0,CK_DUEL.length-1)],d=WEAPONS[id],w={id:id,ammo:d.mag,reserve:d.reserve};
  P.weapons.primary=null; P.weapons[d.slot]=w; if(d.slot==="primary")P.weapons.secondary={id:"pistol",ammo:12,reserve:48};
  P.cur=d.slot; P.reloadEnd=0; P.spray=0; P._burstLeft=0; P.equipAt=H.time; emit({kind:"equip",to:P.id,weapon:id});
}
function ckDuelKill(victim,killer){
  H.scores[killer.team]++;
  if(victim.armsLevel>0){ victim.armsLevel--; emit({kind:"duelRank",to:victim.id,up:false,weapon:CK_DUEL[victim.armsLevel]}); }
  if(killer.armsLevel<CK_DUEL.length-1){ killer.armsLevel++; if(killer.alive)ckDuelGive(killer); emit({kind:"duelRank",to:killer.id,up:true,weapon:CK_DUEL[killer.armsLevel]}); }
}
/* back at once, far from the other player and out of sight */
function ckDuelSpawn(P){
  var foe=ckFoeOf(P),map=hostMap(),N=ckNav(map),best=null,bs=-1e9; if(!foe||!N.list.length)return;
  for(var i=0;i<26;i++){ var c=N.list[Math.random()*N.list.length|0],p=N.at(c),d=dist2d(p.x,p.z,foe.x,foe.z),s=-Math.abs(d-26)+Math.random()*4;
    if(d<13)s-=60; if(!N.roomy(c))s-=25; if(!lineOfSightBlocked(map,{x:foe.x,y:foe.y+1.6,z:foe.z},{x:p.x,y:1.4,z:p.z}))s-=30; if(s>bs){ bs=s; best=p; } }
  P.x=best.x; P.z=best.z; P.y=0; var yaw=Math.atan2(P.x,P.z); P.yaw=P.input.yaw=yaw; P.input.pitch=P.pitch=0;
}
function ckDuelTick(P){ if(H.mode!=="duel")return; var w=P.weapons[P.cur]; if(w&&WEAPONS[w.id].mag)w.reserve=Math.max(w.reserve,WEAPONS[w.id].reserve,WEAPONS[w.id].mag); if(P.input.btn&BTN.fire)P.spawnProtectUntil=0; }
/* --- seats: two players; a bot always makes room for a real one --- */
function ckAddBot(lv,seat){
  if(G.role!=="host"||!L)return null; var B=ckBotDef(lv),blue=ckActive().filter(function(p){return p.team==="blue";}).length,team=seat?seat.team:blue?"orange":"blue";
  var p={id:"bot:"+uid(),name:uniqueName(B.name),team:team,ready:true,host:false,agent:freeAgentFor(team),spectator:false,peerId:null,title:B.tag,card:"rookie",bot:B.lv}; L.players.push(p);
  if(L.state==="game"&&H){ var P=newPlayer(p.id,p.name,team,false); P.title=p.title; P.armsLevel=seat?seat.level:0; H.players[p.id]=P; H.order.push(p.id); resetLoadout(P,false); placeAtSpawn(P); P.alive=false; P.hp=0; P.respawnAt=H.time+1.5; }
  return p;
}
function ckDropBots(){ if(!L)return; L.players.filter(function(p){return p.bot;}).forEach(function(p){ hostRemovePlayer(p.id,"makes room"); }); }
function ckDuelFull(){ return L.mode==="duel"&&ckActive().filter(function(p){return !p.bot;}).length>=2?"This duel already has two players":null; }
/* a real player walked in during the match: same player back after a short disconnect keeps his place, anyone else starts a new duel */
function ckDuelJoined(id){
  if(L.mode!=="duel"||L.state!=="game"||!H||H.mode!=="duel"||H.phase==="matchEnd")return; var st=L.ckSeat,P=H.players[id]; L.ckSeat=null;
  if(st&&st.id===id){ P.armsLevel=st.level; P.kills=st.kills; P.deaths=st.deaths; P.respawnAt=H.time+0.5; return; }
  hostStartMatch(H.mapId,H.mode,H.target); H.order.forEach(function(q){ emit({kind:"respawn",to:q,yaw:H.players[q].yaw}); });
}
function ckDuelLeft(p,P){
  if(!p||p.bot||!L||L.mode!=="duel"||L.state!=="game"||!H||H.mode!=="duel"||H.phase!=="live"||!P||P.spectator)return;
  L.ckSeat={id:p.id,team:p.team,level:P.armsLevel,kills:P.kills,deaths:P.deaths}; var b=ckAddBot(2,L.ckSeat);
  emit({kind:"banner",title:p.name+" left",sub:b.name+" plays on instead"});
}
/* --- the room --- */
function ckDuelNorm(){
  if(!L||G.role!=="host")return; var on=L.mode==="duel";
  if(on&&L.ckWas!=="duel"){ L.ckRules=L.ruleset; L.target=ckEven(settings.duelKills||20); }
  if(!on&&L.ckWas==="duel"){ L.ruleset=L.ckRules||"val"; L.ckWas=L.mode; ckDropBots(); }
  if(on){ L.ruleset="cs"; L.target=ckEven(L.target); } L.ckWas=L.mode;
}
function ckDuelReady(){ /* null when the duel can start */
  var a=ckActive(); if(a.length<2)return "A duel needs two players. Invite a friend, or add a bot below.";
  if(a.length>2)return "A duel is for two players. The others need to take a spectator slot."; if(a[0].team===a[1].team)a[1].team=a[0].team==="blue"?"orange":"blue"; return null;
}
function ckSetKills(n){ n=ckEven(n); settings.duelKills=n; saveSettings(); if(L&&G.role==="host"&&L.mode==="duel"&&L.state==="lobby"){ L.target=n; broadcastLobby(); } ckKillsUI(); }
function ckKillsUI(){
  var inLobby=L&&L.mode==="duel"&&G.screen==="lobby",n=ckEven(inLobby?L.target:settings.duelKills||20),lock=inLobby&&G.role!=="host";
  document.querySelectorAll(".ckKills").forEach(function(el){
    if(!el.firstChild){
      el.innerHTML='<div class="kRow"><button type="button" class="btn small" data-d="-2" aria-label="Two fewer kills">&minus;</button><input type="number" min="2" max="100" step="2" inputmode="numeric" aria-label="Kills to win"><button type="button" class="btn small" data-d="2" aria-label="Two more kills">+</button><input type="range" min="2" max="100" step="2" aria-label="Kills to win"></div><div class="kQuick">'+[10,20,30,50,100].map(function(v){return '<button type="button" data-v="'+v+'">'+v+"</button>";}).join("")+"</div>";
      var box=el.querySelector("[type=number]"),rng=el.querySelector("[type=range]");
      el.querySelectorAll("[data-d]").forEach(function(b){ b.onclick=function(){ ckSetKills(+box.value+(+b.getAttribute("data-d"))); }; });
      el.querySelectorAll("[data-v]").forEach(function(b){ b.onclick=function(){ ckSetKills(b.getAttribute("data-v")); }; });
      box.onchange=function(){ ckSetKills(box.value); }; rng.oninput=function(){ ckSetKills(rng.value); };
    }
    el.querySelectorAll("input,button").forEach(function(i){ i.disabled=!!lock; if(i.tagName==="INPUT"&&(i.type==="range"||document.activeElement!==i||+i.value!==n))i.value=n; else if(i.hasAttribute("data-v"))i.classList.toggle("sel",+i.getAttribute("data-v")===n); });
  });
}
function ckDuelLobby(){
  var on=L.mode==="duel",host=G.role==="host"; $("lobby").classList.toggle("ckDuel",on); $("ckDuelBox").classList.toggle("hidden",!on); if(!on)return; ckKillsUI();
  var bot=L.players.filter(function(p){return p.bot;})[0],n=ckActive().length,h="";
  if(bot)h='<span>Playing against <b>'+esc(bot.name)+"</b> ("+esc(bot.title)+"). A friend who joins takes its place.</span>"; else if(n<2)h="<span>Waiting for a second player. No one around? Add a bot:</span>"; else h="<span>Two players are in. Ready to start.</span>";
  if(host&&(bot||n<2))h+='<div class="kQuick">'+CK_BOTS.map(function(b){return '<button type="button" data-bot="'+b.lv+'" class="'+(bot&&bot.bot===b.lv?"sel":"")+'">'+b.tag+"</button>";}).join("")+(bot?'<button type="button" data-bot="0">Remove bot</button>':"")+"</div>";
  $("ckDuelSeat").innerHTML=h; $("ckDuelSeat").querySelectorAll("[data-bot]").forEach(function(b){ b.onclick=function(){ var lv=+b.getAttribute("data-bot"); SFX.uiClick(); ckDropBots(); if(lv)ckAddBot(lv); broadcastLobby(); renderLobby(); }; });
}
function ckDuelRoom(lv){
  createRoom(); L.mode="duel"; ckDuelNorm(); if(lv){ L.map=ckBotDef(lv).map; ckAddBot(lv); hostStartFromLobby(); requestLock(); return; } broadcastLobby(); renderLobby(); setLobbyStatus("Duel room is open. Send your friend the invite link, or add a bot.");
}
function ckDuelMenu(){
  $("ckDuelCreate").onclick=function(){ ckDuelRoom(0); };
  $("ckBotRooms").innerHTML=CK_BOTS.map(function(b){ return '<button type="button" data-lv="'+b.lv+'"><img alt="" src="'+mapThumb(b.map)+'"><span class="bn">'+b.name+'</span><span class="bt">'+b.tag+" · "+esc(MAPS[b.map].name)+"</span></button>"; }).join("");
  $("ckBotRooms").querySelectorAll("button").forEach(function(b){ b.onclick=function(){ ckDuelRoom(+b.getAttribute("data-lv")); }; }); ckKillsUI();
}
/* --- on screen --- */
var ckRankT=0,ckRankTxt="",ckRankUp=true;
function ckOnRank(ev){ ckRankT=performance.now()+1900; ckRankUp=ev.up; ckRankTxt=(ev.up?"New gun: ":"One gun back: ")+WEAPONS[ev.weapon].name; if(ev.up){ playTone(520,0.09,0.16,"triangle"); setTimeout(function(){ playTone(780,0.14,0.16,"triangle"); },90); } else playTone(300,0.22,0.16,"triangle",170); }
function ckDuelHud(snap,me){
  var el=$("ckDuelHud"),on=snap.mode==="duel"; el.classList.toggle("hidden",!on); $("hud").classList.toggle("ckDuel",on); if(!on)return;
  var foe=snap.players.filter(function(p){return p.id!==me.id&&!p.spectator&&p.team!==me.team;})[0],top=CK_DUEL.length,lv=me.armsLevel||0,gun=function(p){ return WEAPONS[CK_DUEL[clamp(p.armsLevel||0,0,top-1)]].name; };
  setHTML(el,'<div class="dr"><b>'+esc(gun(me))+"</b> "+(lv+1)+"/"+top+(lv<top-1?' <i>next: '+esc(WEAPONS[CK_DUEL[lv+1]].name)+"</i>":" <i>best gun</i>")+"</div>"+(foe?'<div class="dr foe">'+esc(foe.name)+": <b>"+esc(gun(foe))+"</b> "+((foe.armsLevel||0)+1)+"/"+top+"</div>":"")+(performance.now()<ckRankT?'<div class="rk '+(ckRankUp?"up":"down")+'">'+esc(ckRankTxt)+"</div>":""));
}
/* ---------- where one can walk (host only) ---------- */
function ckNav(map){
  if(map.ckNav)return map.ckNav; var S=0.5,R=map.size/2,n=Math.ceil(R*2/S),ok=new Uint8Array(n*n),bx=staticColliders(map),i,j,k;
  bx.forEach(function(b){ if((b.y||0)>=1.8||(b.y||0)+b.h<=0.42)return; var r=0.42,x0=Math.max(0,Math.ceil((b.x-b.w/2-r+R)/S-0.5)),x1=Math.min(n-1,Math.floor((b.x+b.w/2+r+R)/S-0.5)),z0=Math.max(0,Math.ceil((b.z-b.d/2-r+R)/S-0.5)),z1=Math.min(n-1,Math.floor((b.z+b.d/2+r+R)/S-0.5)); for(i=x0;i<=x1;i++)for(j=z0;j<=z1;j++)ok[i*n+j]=1; });
  for(i=0;i<n;i++)for(j=0;j<n;j++)ok[i*n+j]=ok[i*n+j]||i<2||j<2||i>n-3||j>n-3?0:1;
  var N={n:n,list:[],D:new Int16Array(n*n),q:new Int32Array(n*n),
    at:function(c){ return {x:((c/n|0)+0.5)*S-R,z:(c%n+0.5)*S-R}; },
    cell:function(x,z){ var a=clamp(Math.floor((x+R)/S),1,n-2),b=clamp(Math.floor((z+R)/S),1,n-2),best=-1,bd=1e9; if(ok[a*n+b])return a*n+b; for(var r=1;r<14&&best<0;r++)for(var i=-r;i<=r;i++)for(var j=-r;j<=r;j++){ if(Math.max(Math.abs(i),Math.abs(j))!==r)continue; var u=a+i,v=b+j; if(u<0||v<0||u>=n||v>=n||!ok[u*n+v])continue; var d=i*i+j*j; if(d<bd){ bd=d; best=u*n+v; } } return best; },
    free:function(x,z){ var a=Math.floor((x+R)/S),b=Math.floor((z+R)/S); return a>=0&&b>=0&&a<n&&b<n&&!!ok[a*n+b]; },
    line:function(a,b){ var d=dist2d(a.x,a.z,b.x,b.z),m=Math.ceil(d/0.2); for(var i=1;i<=m;i++)if(!N.free(a.x+(b.x-a.x)*i/m,a.z+(b.z-a.z)*i/m))return false; return true; },
    roomy:function(c){ return ok[c+2]&&ok[c-2]&&ok[c+2*n]&&ok[c-2*n]; },
    fill:function(c){ var D=N.D,q=N.q,h=0,t=0,d; D.fill(-1); if(c<0)return 0; D[c]=0; q[t++]=c; while(h<t){ c=q[h++]; d=D[c]+1; if(ok[c+1]&&D[c+1]<0){D[c+1]=d;q[t++]=c+1;} if(ok[c-1]&&D[c-1]<0){D[c-1]=d;q[t++]=c-1;} if(ok[c+n]&&D[c+n]<0){D[c+n]=d;q[t++]=c+n;} if(ok[c-n]&&D[c-n]<0){D[c-n]=d;q[t++]=c-n;} } return t; },
    /* the farthest point of the way that can be reached in a straight line */
    next:function(from,to){ var c=N.cell(from.x,from.z),D=N.D,best=null,p,s; N.fill(N.cell(to.x,to.z)); if(c<0||D[c]<0)return null; best=N.at(c); for(s=0;s<44&&D[c]>0;s++){ var o=[c+1,c-1,c+n,c-n],k0=(s&1)?0:2,f=-1; for(k=0;k<4;k++){ var e=o[(k+k0)%4]; if(D[e]>=0&&D[e]<D[c]){ f=e; break; } } if(f<0)break; c=f; p=N.at(c); if(N.line(from,p)||s<1)best=p; else if(s>6)break; } return best; }
  };
  /* only places that are really connected to the start */
  var sp=map.spawns.blue[0]; N.fill(N.cell(sp[0],sp[1])); for(i=0;i<n*n;i++){ if(N.D[i]>=0)N.list.push(i); else ok[i]=0; }
  return map.ckNav=N;
}
/* ---------- the bot plays with the same buttons as a person ---------- */
function ckAng(a){ while(a>Math.PI)a-=Math.PI*2; while(a<-Math.PI)a+=Math.PI*2; return a; }
function ckGauss(){ return (Math.random()+Math.random()+Math.random()-1.5)*1.15; }
function ckBotTick(dt){ H.order.forEach(function(id){ var P=H.players[id]; if(P&&P.bot&&!P.spectator)ckBotThink(P,dt); }); }
function ckBotThink(P,dt){
  var B=ckBotDef(P.bot),A=P.ai||(P.ai={scan:0,path:0,strafe:1,strafeT:0,ex:0,ey:0,tx:0,ty:0,errT:0,stuck:0}),now=H.time,map=hostMap(),I=P.input={mx:0,mz:0,yaw:P.input.yaw,pitch:P.input.pitch,btn:0},E=null,bd=1e9;
  P.lastSeen=performance.now(); if(!P.alive||H.phase!=="live"){ A.vis=false; A.goal=null; A.mem=null; A.stuck=0; return; }
  H.order.forEach(function(id){ var q=H.players[id]; if(!q||q===P||!q.alive||q.spectator||q.team===P.team)return; var d=dist2d(q.x,q.z,P.x,P.z); if(d<bd){ bd=d; E=q; } });
  var eye=eyePos(P),def=curWeaponDef(P),w=curWeapon(P),far=E?Math.max(0.5,bd):0;
  /* eyes and ears, ten times a second */
  A.scan-=dt; if(A.scan<=0){ A.scan=0.1; var was=A.vis; A.vis=false;
    if(E){ var off=Math.abs(ckAng(Math.atan2(P.x-E.x,P.z-E.z)-I.yaw)),shot=now-E.lastShotAt<0.4&&bd<45,hit=P.lastDamager&&now-P.lastDamager.t<0.6,h=playerHeight(E.crouch);
      A.head=!lineOfSightBlocked(map,eye,{x:E.x,y:E.y+h-0.2,z:E.z}); A.body=!lineOfSightBlocked(map,eye,{x:E.x,y:E.y+h*0.6,z:E.z});
      A.vis=(A.head||A.body)&&(was||off<1.15||shot||hit||bd<3.5);
      if(A.vis){ if(!was&&now-(A.seenAt||-9)>0.8){ A.react=now+B.react*(0.75+Math.random()*0.6); A.since=now; A.errT=0; A.aimHead=Math.random()<B.head; } A.seenAt=now; A.mem={x:E.x,z:E.z,t:now}; }
      else if((shot||hit)&&(!A.mem||now-A.mem.t>0.7))A.mem={x:E.x+ckGauss()*3,z:E.z+ckGauss()*3,t:now}; } }
  var wx=0,wz=0,yaw=I.yaw,pit=0,turn=B.turn;
  if(A.vis&&E){
    var hh=playerHeight(E.crouch),ty=A.aimHead&&A.head||!A.body?E.y+hh-0.18:E.y+hh*0.62,lead=B.lv<2?0:far/(def.vel||600),X=E.x+E.vx*lead-eye.x,Z=E.z+E.vz*lead-eye.z,Y=ty-eye.y,dd=Math.hypot(X,Z)||0.1;
    if(now>=A.errT){ A.errT=now+0.22+Math.random()*0.3; var m=B.err*(1+Math.min(E.speed2d,6)*0.07)*(1+1.4*Math.exp(-(now-A.since)/0.7))*Math.min(1,0.35+far/14)*Math.PI/180; A.tx=ckGauss()*m; A.ty=ckGauss()*m*0.7; }
    A.ex=lerp(A.ex,A.tx,1-Math.exp(-6*dt)); A.ey=lerp(A.ey,A.ty,1-Math.exp(-6*dt));
    var aim=Math.atan2(-X,-Z); A.rate=was===false||A.py==null||now-A.pt>0.1?0:lerp(A.rate||0,ckAng(aim-A.py)/dt,0.15); A.py=aim; A.pt=now; /* follows a moving target, better bots follow better */
    yaw=aim+A.ex+clamp(A.rate,-3,3)/B.turn*[0.2,0.6,1][B.lv-1]; pit=Math.atan2(Y,dd)+A.ey-(P.spray>0?Math.min(P.spray*0.32,4.2)*Math.PI/180*B.rec:0);
    var cat=def.cat,want=w.id==="knife"?1:cat==="Shotguns"?5:cat==="SMGs"?11:cat==="Pistols"?12:cat==="Snipers"||def.scope?24:16;
    /* keeps a good distance and steps from side to side */
    if(now>A.strafeT){ A.strafeT=now+0.45+Math.random()*0.8; A.strafe=Math.random()<B.strafe?(Math.random()<0.5?-1:1):0; A.low=B.lv>1&&Math.random()<0.16&&far>8; }
    var ux=(E.x-P.x)/far,uz=(E.z-P.z)/far,go=far>want*1.35?1:far<want*0.45?-0.8:0,N=ckNav(map); wx=ux*go-uz*A.strafe; wz=uz*go+ux*A.strafe; if((wx||wz)&&!N.free(P.x+wx*0.8,P.z+wz*0.8)){ A.strafe=-A.strafe; wx=-uz*A.strafe; wz=ux*A.strafe; if(!N.free(P.x+wx*0.8,P.z+wz*0.8))wx=wz=0; }
    if(A.low)I.btn|=BTN.crouch;
    if(now>=A.react){
      if(def.scope||(B.lv>1&&far>18))I.btn|=BTN.aim;
      var steady=!(def.scope&&!def.auto)||P.speed2d<1.3; if(def.scope&&!def.auto&&now-P.lastFire>def.rate-0.25){ wx=wz=0; }
      var close=Math.abs(ckAng(yaw-I.yaw))<Math.max(0.03,0.42/far),inR=far<(def.range||120)*0.95;
      if(!A.on&&now>=(A.rest||0)){ A.on=true; A.until=now+(def.auto&&far>7?B.burst[0]*(0.7+Math.random()*0.8):0.9); } if(A.on&&now>A.until){ A.on=false; A.rest=now+(def.auto&&far>7?B.burst[1]:B.lv===1?0.25:0.05)*(0.7+Math.random()*0.7); }
      if(A.on&&close&&steady&&inR&&w.ammo>0&&!(E.spawnProtectUntil>now)&&(!def.scope||now-A.react>0.12))I.btn|=BTN.fire;
      if(w.ammo<=0&&P.reloadEnd<=now)startReload(P);
    }
  } else {
    if(def.mag&&w.ammo<def.mag*0.45&&P.reloadEnd<=now&&now-(A.seenAt||-9)>0.7)startReload(P);
    var N2=ckNav(map); if(A.mem&&now-A.mem.t>9)A.mem=null;
    if(A.mem){ A.goal={x:A.mem.x,z:A.mem.z}; A.goalT=now+4; if(dist2d(P.x,P.z,A.mem.x,A.mem.z)<1.6){ A.mem=null; A.goal=null; } }
    if(!A.goal||now>A.goalT||dist2d(P.x,P.z,A.goal.x,A.goal.z)<1.4){ var c=N2.list[Math.random()*N2.list.length|0],g=N2.at(c); if(E&&Math.random()<0.65)for(var t=0;t<30&&dist2d(g.x,g.z,E.x,E.z)>12;t++)g=N2.at(N2.list[Math.random()*N2.list.length|0]); A.goal=g; A.goalT=now+12; A.path=0; }
    A.path-=dt; if(A.path<=0){ A.path=0.3; A.way=N2.next(P,A.goal); if(!A.way)A.goal=null; }
    if(A.way){ var ax=A.way.x-P.x,az=A.way.z-P.z,al=Math.hypot(ax,az); if(al<0.35)A.path=0; else { wx=ax/al; wz=az/al; } }
    var look=A.mem&&dist2d(P.x,P.z,A.mem.x,A.mem.z)<9?A.mem:null; if(look)yaw=Math.atan2(P.x-look.x,P.z-look.z); else if(wx||wz)yaw=Math.atan2(-wx,-wz)+Math.sin(now*0.9+P.spawnIdx)*0.22; turn=Math.min(turn,6); A.on=false;
    /* doors open, low things get jumped, and a new way after that */
    if((wx||wz)&&P.speed2d<0.8){ A.stuck+=dt; if(A.stuck>0.35&&now-(A.doorT||-9)>1.6&&allHostDoors().some(function(d){return d.stage<3&&Math.abs(d.targetAngle)<0.1&&doorDistance(d,P.x,P.z)<1.3;})){ A.doorT=now; I.yaw=Math.atan2(-wx,-wz); toggleHostDoor(P,{}); } if(A.stuck>0.7&&(A.stuck%0.6)<0.1)I.btn|=BTN.jump; if(A.stuck>1.6){ var s=wx; wx=-wz; wz=s; } if(A.stuck>2.6){ A.stuck=0; A.goal=null; A.mem=null; } } else A.stuck=Math.max(0,A.stuck-dt*2);
  }
  var dy=ckAng(yaw-I.yaw),dp=pit-I.pitch,k=1-Math.exp(-turn*dt),lim=turn*0.75*dt; I.yaw=ckAng(I.yaw+clamp(dy*k,-lim,lim)); I.pitch=clamp(I.pitch+clamp(dp*k,-lim,lim),-1.3,1.3);
  I.mz=clamp(-(wx*Math.sin(I.yaw)+wz*Math.cos(I.yaw)),-1,1); I.mx=clamp(wx*Math.cos(I.yaw)-wz*Math.sin(I.yaw),-1,1);
}
