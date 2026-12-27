/* ---------- rooms over the internet ----------
   The players find each other through a public message server (everything on it is encrypted with the room code), start playing there,
   and move to a direct connection by themselves as soon as one opens. If the direct line breaks they fall back without leaving the match.
   PeerJS stays as a second way in, for networks that block the message server.
   Both look the same to the game: an object with send / close / on("open|data|close"). */
var CK_ICE=[{urls:["stun:stun.l.google.com:19302","stun:stun1.l.google.com:19302"]},{urls:"stun:stun.cloudflare.com:3478"},{urls:"stun:global.stun.twilio.com:3478"}];
var CK_RELAYS=["wss://broker.emqx.io:8084/mqtt","wss://broker.hivemq.com:8884/mqtt"];
function ckEmitter(o){ var h={}; o.on=function(e,f){ (h[e]=h[e]||[]).push(f); return o; }; o.emit=function(e,a){ (h[e]||[]).slice().forEach(function(f){ try{f(a);}catch(x){recordError("net-"+e,x);} }); }; return o; }
/* tiny MQTT client: connect, subscribe, publish */
function ckMqtt(url,topic,onOpen,onMsg,onDown){
  var ws,buf=new Uint8Array(0),te=new TextEncoder(),td=new TextDecoder(),ka=null,dead=false;
  function str(s){ var b=te.encode(s); return [b.length>>8,b.length&255].concat(Array.from(b)); }
  function pkt(t,head,body){ var n=head.length+(body?body.length:0),l=[],x=n; do{ var d=x%128; x=x>>7; l.push(x?d|128:d); }while(x); var o=new Uint8Array(1+l.length+n); o[0]=t; o.set(l,1); o.set(head,1+l.length); if(body)o.set(body,1+l.length+head.length); if(ws.readyState===1)ws.send(o); }
  function down(){ if(dead)return; dead=true; clearInterval(ka); if(onDown)onDown(); }
  try{ ws=new WebSocket(url,"mqtt"); }catch(e){ setTimeout(down,0); return {pub:function(){},close:function(){dead=true;},load:function(){return 0;}}; }
  ws.binaryType="arraybuffer"; ws.onclose=down; ws.onerror=function(){};
  ws.onopen=function(){ pkt(16,str("MQTT").concat([4,2,0,45],str("fw"+Math.random().toString(36).slice(2,12)))); };
  ws.onmessage=function(m){
    var a=new Uint8Array(m.data),b=new Uint8Array(buf.length+a.length); b.set(buf); b.set(a,buf.length); buf=b;
    for(;;){
      if(buf.length<2)return; var n=0,s=0,i=1,by; do{ if(i>=buf.length)return; by=buf[i++]; n|=(by&127)<<s; s+=7; }while(by&128);
      if(buf.length<i+n)return; var t=buf[0]>>4,p=buf.subarray(i,i+n); buf=buf.slice(i+n);
      if(t===2){ if(p[1]!==0){ ws.close(); return; } pkt(130,[0,1].concat(str(topic),[0])); ka=setInterval(function(){pkt(192,[]);},20000); }
      else if(t===9)onOpen();
      else if(t===3){ var tl=p[0]<<8|p[1]; onMsg(td.decode(p.subarray(2,2+tl)),p.slice(2+tl)); }
    }
  };
  return {pub:function(tp,body){ pkt(48,str(tp),body); },close:function(){ dead=true; clearInterval(ka); try{ws.close();}catch(e){} },load:function(){return ws.bufferedAmount;}};
}
/* the room code is the key: strangers on the message server only see noise */
function ckCrypt(code){
  var te=new TextEncoder(),td=new TextDecoder(),sub=crypto.subtle,inQ=Promise.resolve(),outQ=Promise.resolve(),
    raw=sub.digest("SHA-512",te.encode("fps-wannabe-room:"+code.toUpperCase())).then(function(h){ h=new Uint8Array(h); return sub.importKey("raw",h.slice(0,32),"AES-GCM",false,["encrypt","decrypt"]).then(function(k){ return {k:k,id:Array.from(h.slice(32,44)).map(function(x){return (x+256).toString(16).slice(1);}).join("")}; }); });
  function pipe(b,T){ return new Response(new Blob([b]).stream().pipeThrough(new T("deflate-raw"))).arrayBuffer(); }
  return {ready:raw,
    seal:function(o,cb){ var p=raw.then(function(r){ return pipe(te.encode(JSON.stringify(o)),CompressionStream).then(function(z){ var iv=crypto.getRandomValues(new Uint8Array(12)); return sub.encrypt({name:"AES-GCM",iv:iv},r.k,z).then(function(e){ var u=new Uint8Array(12+e.byteLength); u.set(iv); u.set(new Uint8Array(e),12); return u; }); }); }); outQ=outQ.then(function(){return p;}).then(cb).catch(function(){}); },
    open:function(u,cb){ var p=raw.then(function(r){ return sub.decrypt({name:"AES-GCM",iv:u.subarray(0,12)},r.k,u.subarray(12)).then(function(z){ return pipe(z,DecompressionStream); }); }); p.catch(function(){}); inQ=inQ.then(function(){return p;}).then(function(j){ cb(JSON.parse(td.decode(j))); }).catch(function(){}); }};
}
/* direct line on top of a relay link: one offer, one answer, both sent through the relay */
function ckRtc(c,offer,say){
  if(window.ckNoRtc||!window.RTCPeerConnection)return; var pc; try{ pc=new RTCPeerConnection({iceServers:CK_ICE}); }catch(e){ return; } c.pc=pc;
  function use(dc){ dc.onopen=function(){ c.dc=dc; c.relay=false; c.ckFull=true; c.emit("direct",true); };
    dc.onmessage=function(m){ c.seen=performance.now(); var o; try{ o=JSON.parse(m.data); }catch(e){ return; } c.emit("data",o); };
    dc.onclose=function(){ if(c.dc===dc){ c.dc=null; c.relay=true; c.ckFull=true; c.emit("direct",false); } }; }
  function local(d){ return pc.setLocalDescription(d).then(function(){ return new Promise(function(ok){ if(pc.iceGatheringState==="complete")return ok(); var t=setTimeout(ok,2500); pc.onicegatheringstatechange=function(){ if(pc.iceGatheringState==="complete"){ clearTimeout(t); ok(); } }; }); }).then(function(){ say({type:pc.localDescription.type,sdp:pc.localDescription.sdp}); }); }
  function bad(e){ NET.lastError="direct: "+(e&&e.message||e); }
  if(offer){ use(pc.createDataChannel("g",{ordered:true})); pc.createOffer().then(local).catch(bad); } else pc.ondatachannel=function(e){ use(e.channel); };
  c.signal=function(d){ if(!d||typeof d.sdp!=="string")return; pc.setRemoteDescription(d).then(function(){ if(d.type==="offer")return pc.createAnswer().then(local); }).catch(bad); };
}
function ckViaDirect(c,o){ if(c.dc&&c.dc.readyState==="open"){ try{ c.dc.send(JSON.stringify(o)); return true; }catch(e){} } return false; }
function ckEndRtc(c){ var d=c.dc; c.dc=null; setTimeout(function(){ if(d)try{d.close();}catch(e){} if(c.pc)try{c.pc.close();}catch(e){} },900); } /* a last message still gets out */
function ckCanRelay(){ return !!(window.crypto&&crypto.subtle&&window.CompressionStream&&window.WebSocket); }
/* host side: waits on the message servers; every guest that arrives becomes a normal connection */
function ckRelayHost(code){
  if(!ckCanRelay())return; var box=ckCrypt(code),links=[],stop=false,conns={}; NET.relay={close:function(){ stop=true; clearInterval(tm); setTimeout(function(){ links.forEach(function(l){l.close();}); },900); }};
  var tm=setInterval(function(){ Object.keys(conns).forEach(function(k){ if(performance.now()-conns[k].seen>30000)conns[k].die(); }); },5000);
  box.ready.then(function(r){ CK_RELAYS.forEach(function(url,li){
    (function dial(wait){ if(stop)return;
      var l=links[li]=ckMqtt(url,"fpsw/"+r.id+"/h",function(){ wait=3000; NET.relayUp=true; updateLobbyTransport(); },function(tp,b){ box.open(b,function(m){ take(l,li,m); }); },function(){ if(!stop)setTimeout(function(){dial(Math.min(wait*2,60000));},wait); });
    })(3000); }); });
  function take(l,li,m){
    if(!m||typeof m.g!=="string"||m.g.length>40)return; var key=m.g,c=conns[key]; if(c&&c.li!==li)return; /* the guest knocks on every server; the first one that gets through is the one both use */
    if(!c){ if(!m.d||m.d.t!=="join"||Object.keys(conns).length>24)return;
      c=conns[key]=ckEmitter({relay:true,li:li,seen:0,n:0,load:function(){return c.dc?c.dc.bufferedAmount:l.load();},send:function(o){ if(ckViaDirect(c,o))return; c.raw({d:o}); },raw:function(o){ var q=o.q=++c.n; box.seal(o,function(u){ box.ready.then(function(r){ links[li].pub("fpsw/"+r.id+"/g/"+m.g,u); }); }); },
        close:function(){ delete conns[key]; ckEndRtc(c); },die:function(){ delete conns[key]; ckEndRtc(c); c.emit("close"); }}); hostAttach(c); ckRtc(c,false,function(d){ c.raw({rtc:d}); }); }
    c.seen=performance.now(); if(m.rtc&&c.signal)c.signal(m.rtc); if(m.d)c.emit("data",m.d);
  }
}
function ckRelayGuest(code,onReady){
  var c=ckEmitter({relay:true,open:false}),box=ckCrypt(code),me=uid()+uid(),links=[],use=null,last=0,q=[],down=0;
  var sentAt=0,sentBtn=-1;
  function flush(o){ if(!use){ q.push(o); return; } if(ckViaDirect(c,o))return;
    if(o&&o.t==="input"){ var n=performance.now(),b=JSON.stringify([o.btn,o.input&&o.input.btn]); if(n-sentAt<62&&b===sentBtn)return; sentAt=n; sentBtn=b; } /* be kind to the public server */
    raw({d:o}); }
  function raw(o){ o.g=me; box.seal(o,function(u){ box.ready.then(function(r){ if(use)use.pub("fpsw/"+r.id+"/h",u); }); }); }
  c.send=flush; c.load=function(){return c.dc?c.dc.bufferedAmount:use?use.load():0;}; c.close=function(){ ckEndRtc(c); setTimeout(function(){ links.forEach(function(l){l.close();}); },900); };
  box.ready.then(function(r){ CK_RELAYS.forEach(function(url){
    var l=ckMqtt(url,"fpsw/"+r.id+"/g/"+me,function(){ box.seal({g:me,d:c.hello},function(u){ if(!use)l.pub("fpsw/"+r.id+"/h",u); }); },
      function(tp,b){ box.open(b,function(m){ if(use&&use!==l)return; if(!use){ use=l; c.open=true; links.forEach(function(x){if(x!==l)x.close();}); onReady(c); q.splice(0).forEach(flush); ckRtc(c,true,function(d){ raw({rtc:d}); }); } if(m.rtc&&c.signal){ c.signal(m.rtc); return; } if(!m.d)return; if(m.d.t==="sf"&&(c.dc||m.q<=last))return; last=m.q; c.emit("data",m.d); }); },
      function(){ if(use===l){ if(!c.dc)c.emit("close"); } else if(++down===CK_RELAYS.length)c.emit("error",{type:"relay-blocked"}); });
    links.push(l); }); });
  return c;
}
/* ----- host ----- */
function hostAttach(conn){
  NET.pending.push(conn);
  conn.on("data",function(msg){
    var gid=conn._guestId||(msg&&msg.id);
    if(msg&&msg.t==="join"&&msg.id&&msg.id!==G.myId){ var was=NET.conns[msg.id]; conn._guestId=msg.id; NET.conns[msg.id]=conn; conn.ckFull=true; if(was&&was!==conn){ was._guestId=null; try{was.close();}catch(e){} } }
    if(gid) hostOnGuestMessage(gid,msg,conn.relay?"relay":"peer");
  });
  conn.on("close",function(){ if(conn._guestId&&NET.conns[conn._guestId]===conn) hostRemovePlayer(conn._guestId,"disconnected"); });
  conn.on("error",function(err){ NET.lastError=String(err&&err.type||err); });
}
/* only what changed since the last picture is sent, with short numbers */
var ckSent={},ckSnapN=0;
function ckNum(k,v){ return typeof v==="number"&&v%1!==0?Math.round(v*1000)/1000:v; }
function ckSendSnap(snap){
  ckSnapN++; if(NET.tabGuests)bcSend("all",snap);
  var ids=Object.keys(NET.conns); if(!ids.length)return;
  var part=[],full=[],k,j;
  for(k in snap){ if(k==="t")continue; j=JSON.stringify(snap[k],ckNum); if(j===undefined)j="null"; j=JSON.stringify(k)+":"+j; full.push(j); if(ckSent[k]!==j){ ckSent[k]=j; part.push(j); } }
  var d="{"+part.join()+"}",f="{"+full.join()+"}";
  ids.forEach(function(id){ var c=NET.conns[id],load=c.load?c.load():c.dataChannel?c.dataChannel.bufferedAmount:0;
    try{
      if(c.relay){ if(ckSnapN%2===0&&load<60000)c.send({t:"sf",s:f}); return; }
      if(load>120000){ c.ckFull=true; return; }        /* slow line: skip pictures instead of piling them up */
      if(c.ckFull){ c.ckFull=false; c.send({t:"sf",s:f}); } else c.send({t:"sd",s:d});
    }catch(e){}
  });
}
/* ----- guest ----- */
function guestTakeSnap(msg){
  if(msg.t==="sf")NET.base=JSON.parse(msg.s); else if(NET.base)Object.assign(NET.base,JSON.parse(msg.s)); else return;
  var s=Object.assign({},NET.base); s.t="snap";
  if(G.screen==="lobby"){ var n=performance.now(); if(n-(NET.ckAsk||0)>4000){ if(NET.ckAsk)netSendToHost({t:"join",id:G.myId,name:settings.name,version:VERSION,title:settings.title,card:settings.card,skin:settings.finish}); NET.ckAsk=n; } return; }
  NET.ckAsk=0; guestOnHostMessage(s);
}
function guestConnectPeer(code,name,retry){
  NET.broker="connecting…"; NET.base=null; NET.hostBye=false;
  var done=false,tries=0,t0=performance.now(),peer=null,relay=null,direct=null,missing=false,
    hello=function(pid){ return {t:"join",id:G.myId,name:name,version:VERSION,peerId:pid||null,title:settings.title,card:settings.card,skin:settings.finish}; };
  function alive(){ return G.role==="guest"&&G.code===code&&NET.ckTry===token; }
  var token=NET.ckTry={},end=setTimeout(function(){ fail(missing?"Room "+code+" was not found. Check the code, and that your friend's room is still open.":"Couldn't reach room "+code+". Check your internet connection and try again."); },26000);
  function fail(why){ if(done||!alive())return; done=true; clearTimeout(end); if(relay)relay.close(); cleanupNet(); G.role=null; setMenuStatus(why,true); }
  function win(conn,kind){ if(done||!alive())return false; done=true; clearTimeout(end); NET.hostConn=conn; G.transport="peer"; NET.link=kind; NET.broker=kind; if(kind==="direct"&&relay)relay.close(); if(kind==="relay"&&direct){ direct.ckLost=true; try{direct.close();}catch(e){} } return true; }
  function listen(conn,kind){
    var heard=performance.now(),watch=setInterval(function(){ if(conn.ckLost||done&&NET.hostConn!==conn){ clearInterval(watch); return; } if(NET.hostConn===conn&&performance.now()-heard>10000){ clearInterval(watch); conn.emit("close"); } },1500);
    conn.on("data",function(msg){ heard=performance.now(); if(!msg||conn.ckLost)return; if(!done&&(msg.t==="welcome"||msg.t==="error"))win(conn,kind); if(NET.hostConn!==conn)return; if(msg.t==="hostLeft")NET.hostBye=true; if(msg.t==="sf"||msg.t==="sd")guestTakeSnap(msg); else guestOnHostMessage(msg); });
    conn.on("close",function(){ if(NET.hostConn!==conn||G.role!=="guest"||NET.hostBye)return;
      cleanupNet(); if((retry||0)<3){ G.role="guest"; G.code=code; clearWorldEntities(); exitToMenu("Connection lost, reconnecting…"); G.role="guest"; G.code=code; guestConnectPeer(code,name,(retry||0)+1); } else guestHostGone("Connection to the room was lost."); });
    conn.on("error",function(err){ NET.lastError=String(err&&err.type||err); if(kind==="relay")startPeer(); });
    conn.on("direct",function(on){ if(NET.hostConn===conn){ NET.link=on?"direct":"relay"; updateLobbyTransport(); } });
  }
  function dial(){ if(done||!alive()||!peer||peer.destroyed)return; tries++; var c=direct=peer.connect("fpswannabe-"+code.toLowerCase(),{reliable:true}); listen(c,"direct"); c.on("open",function(){ if(done)return; NET.myPeerId=peer.id; c.send(hello(peer.id)); }); }
  function startRelay(){ if(relay||done||!alive()||!ckCanRelay())return; relay=ckRelayGuest(code,function(){}); relay.hello=hello(null); listen(relay,"relay"); }
  function startPeer(){
    if(peer||done||!alive())return; peer=makePeer(null); if(!peer)return; NET.peer=peer; if(relay)setMenuStatus("Connecting another way…");
    peer.on("open",dial);
    peer.on("error",function(err){ NET.lastError=String(err&&err.type||err); if(!done&&err&&err.type==="peer-unavailable"){ missing=true; if(tries<4)setTimeout(dial,2500); } });
  }
  startRelay(); if(!relay)startPeer(); else setTimeout(startPeer,6000);
}
/* the match keeps running when the host looks at another tab (sending the code, answering a message) */
var ckHidden=null;
function ckKeepAlive(){
  if(ckHidden)return; try{ var w=new Worker(URL.createObjectURL(new Blob(["setInterval(function(){postMessage(0)},50)"]))),last=performance.now(); ckHidden=w;
    w.onmessage=function(){ var now=performance.now(),dt=clamp((now-last)/1000,0,0.5); last=now; if(!document.hidden||G.screen!=="game")return;
      if(G.role==="host"&&H){ var me=H.players[G.myId]; if(me){ me.input.mx=me.input.mz=0; me.input.btn=0; } safeSystem("host-hidden",function(){ ckHostRun(dt); }); lastFrame=now; } };
  }catch(e){}
}
function ckHostRun(dt){
  if(!ckReady&&G.screen==="game"&&!document.hidden)dt=0; /* nobody gets shot during the loading screen */
  var sim=ckGuests()?dt:Math.min(dt,0.07); /* alone or with a bot: after a pause the game goes on from the same place */
  hostAcc+=sim; var step=1/60,guard=0; while(hostAcc>=step&&guard<30){ for(var i=0;i<H.order.length;i++){ var q=H.players[H.order[i]]; if(q)q.ckP={x:q.x,y:q.y,z:q.z}; } hostTick(step); hostAcc-=step; guard++; } if(guard>=30)hostAcc=0;
  flushHostEvents(); snapAcc+=dt||0.017;
  if(snapAcc>=0.05){ snapAcc=snapAcc>0.1?0:snapAcc-0.05; G.snap=makeSnapshot(); onSnapshot(G.snap); if(G.role==="host")ckSendSnap(G.snap); }
}
function ckInviteLink(){ return location.origin==="null"||location.protocol==="file:"?"":location.origin+location.pathname+"?room="+G.code; }
function ckOpenInvite(){ var m=/[?&]room=([A-Za-z0-9]{6})\b/.exec(location.search); if(!m)return; setMenuTab("friends"); $("joinCode").value=m[1].toUpperCase(); setMenuStatus("Your friend's room is ready. Type your name and press Join."); $("joinBtn").classList.add("primary"); }
