/* The lobby, not an individual game, owns this ordered two-seat connection.
   No signaling, audio capture, video capture or device permissions on page load. */
(function(){
'use strict';
function token() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
}
function pin(){
  const a=new Uint16Array(1);
  do{crypto.getRandomValues(a)}while(a[0]>=60000);
  return String(a[0]%10000).padStart(4,'0');
}
const validToken=v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
const tooBig=384*1024;
function dial({seat,room,relay,report,connected,received,ended,loading}){
  if(![0,1].includes(seat)||!(/^\d{4}$/.test(room)||validToken(room)))throw Error('Invalid seat');
  const id=token(),born=Date.now(),timers=[],again=(fn,ms)=>timers.push(setInterval(()=>{if(!dead)fn()},ms));
  const later=(fn,ms)=>timers.push(setTimeout(()=>{if(!dead)fn()},ms));
  let bc=null,ws=null,agent=null,lane=null,sender=null,path='',live=false,dead=false,confirmed=false,peer='',last=0;
  let samples=0,rtt=0,chosen='',deadline=0,attempts=0,pausedAt=0;
  const link={seat,send:m=>live&&send(['data',m]),close:()=>close(true),drop:()=>close(false),get active(){return !dead&&live},
    get path(){return path},get rtt(){return rtt},get buffered(){return ws?.bufferedAmount||lane?.dataChannel?.bufferedAmount||0}};
  function close(tell=false){
    if(dead)return;
    if(tell&&live)try{sender(['bye'])}catch{}
    dead=true;live=false;
    timers.forEach(clearTimeout);
    document.removeEventListener('visibilitychange',visibility);
    for(const c of [bc,ws,lane])try{c?.close()}catch{}
    try{agent?.destroy()}catch{}
    bc=ws=agent=lane=sender=null;
  }
  function fail(msg,retry=false){
    if(dead)return;
    const wasLive=live;
    close();
    ended(msg,retry,wasLive);
  }
  const busy=()=>fail((seat?'右屏':'左屏')+'已有人使用。请核对座位，或换一组投屏码。');
  function broken(){fail('另一屏暂时离线，正在恢复联动…',true)}
  function send(m){
    if(!sender||dead)return false;
    try{sender(m);return true}catch{broken();return false}
  }
  function visibility(){
    if(document.hidden)pausedAt=performance.now();
    else if(pausedAt){pausedAt=0;last=performance.now();if(live)send(['ping',last])}
  }
  document.addEventListener('visibilitychange',visibility);
  function attach(name,fn){
    if(sender||dead)return false;
    sender=fn;path=name;last=performance.now();
    if(name!=='同机直连'){bc?.close();bc=null}
    if(name!=='双屏直连'){try{agent?.destroy()}catch{} agent=null;lane=null}
    send(['hello',2,seat,id]);
    let probe=0;
    again(()=>{
      const now=performance.now();
      // First-time model compilation can block a car browser's message loop.
      // Give both message queues one more chance to drain after such a stall.
      const grace=!live?8500:loading?.()?42000:15000;
      if(!document.hidden&&now-last>grace){
        if(probe&&now-probe>1750){broken();return}
        if(!probe)probe=now;
      }else probe=0;
      if(!live)send(['hello',2,seat,id]);
      else send(['ping',now]);
    },1200);
    return true;
  }
  function accept(m){
    if(!Array.isArray(m)||dead||!sender)return;
    const [op,x,y,z]=m;
    last=performance.now();
    if(op==='hello'){
      if(x!==2||y!==1-seat||!validToken(z)||(peer&&z!==peer))return fail('两边版本或座位不一致，请刷新后重新联动。');
      peer=z;
      if(!confirmed){confirmed=true;send(['hello',2,seat,id])}
      if(!live){
        live=true;send(['ping',last]);connected(link);
      }
      return;
    }
    if(!live)return;
    if(op==='bye'){fail('另一屏已结束联动。');return}
    if(op==='ping'&&Number.isFinite(x))send(['pong',x]);
    if(op==='pong'&&Number.isFinite(x)){
      const t=Math.max(0,Math.min(4000,performance.now()-x));rtt=samples++?rtt*.75+t*.25:t;
    }
    if(op==='data')received(x);
  }
  function lan(){
    try{ws=new WebSocket((location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/__seats')}
    catch{return fail('局域网服务连接失败，请检查启动器。',true)}
    const s=ws;
    s.onopen=()=>{if(!dead)s.send(JSON.stringify(['join','hall',room,seat]))};
    s.onmessage=e=>{
      if(dead||typeof e.data!=='string'||e.data.length>tooBig)return;
      const data=e.data[0]==='!';
      let m;try{m=JSON.parse(data?e.data.slice(1):e.data)}catch{return}
      if(!Array.isArray(m))return;
      if(data){accept(m);return}
      if(m[0]==='pair')attach('局域网',msg=>{
        if(s.readyState!==1||s.bufferedAmount>1572864)throw Error('network');
        s.send('!'+JSON.stringify(msg));
      });
      else if(m[0]==='busy')busy();
      else if(m[0]==='left'||m[0]==='slow')broken();
    };
    s.onerror=s.onclose=()=>live?broken():fail('未连上局域网游戏厅，请确认启动窗口保持打开。',true);
  }
  function neighbors(){
    try{bc=new BroadcastChannel('never5and-hall-v2/'+room)}catch{return}
    function emit(kind,to='',payload){
      if(!dead&&bc)bc.postMessage({kind,seat,id,to,payload});
    }
    function lock(who){
      chosen=who;
      attach('同机直连',m=>emit('message',who,m));
    }
    function seek(){if(!sender)emit('seek','',born)}
    bc.onmessage=e=>{
      const m=e.data;
      if(dead||!bc||!m||!validToken(m.id)||m.id===id||(m.to&&m.to!==id)||![0,1].includes(m.seat))return;
      if(m.kind==='message'){
        if(path==='同机直连'&&m.to===id&&chosen===m.id&&seat!==m.seat)accept(m.payload);
        return;
      }
      if(m.kind==='busy'&&!sender){busy();return}
      if(m.kind==='seek'){
        if(sender){if(chosen!==m.id)emit('busy',m.id);return}
        if(seat===m.seat){
          if(m.payload>born||m.payload===born&&m.id>id)emit('busy',m.id);else busy();
        }else if(!seat&&(!chosen||chosen===m.id||performance.now()>deadline)){
          chosen=m.id;deadline=performance.now()+2500;emit('offer',m.id);
        }else if(seat)seek();
        return;
      }
      if(sender||m.seat===seat||!m.to)return;
      if(seat&&m.kind==='offer'&&(!chosen||chosen===m.id||performance.now()>deadline)){
        chosen=m.id;deadline=performance.now()+2500;emit('yes',m.id);
      }else if(!seat&&m.kind==='yes'&&chosen===m.id){emit('ok',m.id);lock(m.id)}
      else if(seat&&m.kind==='ok'&&chosen===m.id)lock(m.id);
    };
    seek();again(seek,360);
  }
  // Same peer directory and local ICE policy as the four-season viewer.
  // Only opaque room ids and WebRTC signaling reach the directory. Once
  // paired, drop the directory entry and retain the ordered data channel.
  function online(){
    if(sender||dead||agent)return;
    if(!window.RTCPeerConnection||!window.WebSocket||typeof pairingClient!=='function'){
      report('此浏览器可用同机双窗口。两台设备请用局域网版。');return;
    }
    const alias='n5-lounge-v2-'+room,label='n5-hall-v2';
    let a;
    function alive(){return !dead&&!sender&&a&&agent===a}
    function unavailable(){
      if(!alive())return;
      agent=null;lane=null;
      try{a.destroy()}catch{}
      report('暂时连不上配对服务，正在重试。同机双窗口仍可连接。');
      later(online,5500);
    }
    try{
      const Peer=pairingClient();
      agent=a=new Peer(seat?'n5-guest-'+id:alias,{config:{iceServers:[]},secure:true,debug:0,referrerPolicy:'no-referrer'});
    }catch{report('浏览器未能建立直连。可用同机双窗口或局域网版。');return}
    const bind=c=>{
      if(!alive()||!c||c.label!==label||c.serialization!=='raw'||lane||
         (seat?c.peer!==alias:!/^n5-guest-[a-f0-9]{32}$/.test(c.peer))){
        try{c?.close()}catch{}
        return;
      }
      lane=c;
      let chunks='',opening=0;
      function lost(){
        if(dead||lane!==c||agent!==a)return;
        if(path==='双屏直连'){broken();return}
        lane=null;clearTimeout(opening);
        try{c.close()}catch{}
        if(!alive())return;
        if(seat)later(meet,Math.min(2800,650+150*attempts));
      }
      opening=setTimeout(lost,12500);timers.push(opening);
      c.on('error',lost);c.on('close',lost);
      c.on('open',()=>{
        if(!alive()||lane!==c){c.close();return}
        if(seat)c.send('join-v2');
      });
      c.on('data',raw=>{
        if(dead||lane!==c||typeof raw!=='string'||raw.length>24000)return;
        if(!sender){
          if(!alive()||raw!==(seat?'ready-v2':'join-v2'))return;
          if(!seat)c.send('ready-v2');
          clearTimeout(opening);
          attach('双屏直连',m=>{
            const p=c.dataChannel;
            if(p.readyState!=='open'||p.bufferedAmount>1572864)throw Error('network');
            const json=JSON.stringify(m);
            for(let i=0;i<json.length;i+=10000)p.send((i+10000>=json.length?'!':'+')+json.slice(i,i+10000));
          });
          if(!a.destroyed&&!a.disconnected)a.disconnect();
          return;
        }
        if(path!=='双屏直连'||!['!','+'].includes(raw[0]))return;
        chunks+=raw.slice(1);
        if(chunks.length>tooBig){broken();return}
        if(raw[0]==='+')return;
        let m;try{m=JSON.parse(chunks)}catch{chunks='';return}
        chunks='';accept(m);
      });
    };
    function meet(){
      if(!alive()||lane||!seat)return;
      attempts++;
      try{bind(a.connect(alias,{label,serialization:'raw',reliable:true}))}catch{unavailable()}
    }
    a.on('open',()=>{if(alive()&&seat)meet()});
    a.on('connection',c=>{if(!seat)bind(c);else c.close()});
    a.on('error',e=>{
      if(!alive())return;
      if(e.type==='unavailable-id'&&!seat){busy();return}
      if(e.type==='peer-unavailable'&&seat){
        const c=lane;lane=null;try{c?.close()}catch{}
        later(meet,Math.min(2700,600+attempts*140));return;
      }
      unavailable();
    });
    a.on('disconnected',()=>{if(alive())unavailable()});
    later(()=>{if(alive()&&!a.open&&!lane)unavailable()},12000);
  }
  later(()=>{if(!live&&!sender&&room.length===4)report(seat?'还没找到左屏，请核对投屏码和网络。':'等待右屏加入。请在右屏选择「右屏」，输入 '+room+'。')},8500);
  later(()=>{if(!live)fail('配对超时，请确认两屏连接同一网络，换码重试。')},45000);
  queueMicrotask(()=>{
    if(dead)return;
    if(relay)lan();
    else {neighbors();later(online,1150)}
  });
  return link;
}
window.TwinWire=Object.freeze({token,pin,dial,validToken});
})();
