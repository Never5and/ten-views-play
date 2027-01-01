/* Both screens keep the shelf alive. Games borrow a new data channel for
   each selection. Only locally defined title IDs are accepted from the peer. */
(function(){
'use strict';
if(window.HallRoutes?.proof)return;
const W=window.TwinWire,q=s=>document.querySelector(s),id=k=>document.getElementById(k);
const open=id('connect-lobby'),panel=id('linker'),pin=id('pin'),action=id('link-now');
const stage=id('theater'),holder=id('playing'),waiting=id('stage-wait'),tip=id('session-tip');
const local=document.documentElement.dataset.edition==='local';
const byKey=new Map(linkedTitles.map(g=>[g.k,g]));
const route=new Map(linkedTitles.map(g=>[g.k,HallRoutes.paired(g)]));
for(const [key,name] of [['duet','理想 Vibe-2'],['steady','稳稳地接住你']]){
  byKey.set(key,{...byKey.get('music'),k:key,name,mode:'film',room:key});
  route.set(key,HallRoutes.film(route.get('music'),key));
}
const pinKey='n5.twin-session.v2';
const search=new URLSearchParams(location.search);
const cars=N5Cars,editor=id('car-editor'),chooser=id('choose-car');
function carLabel(){
 const v=N5Display.vehicle;
 chooser.querySelector('span').textContent=v.family||v.best?v.title:'选择设备';
 chooser.title=v.family?'理想 '+v.title+' · '+v.layout+'，点击更换车型':v.best?v.title+' · 最佳画质，点击更换设备':'更换设备';
 chooser.setAttribute('aria-label',chooser.title);
 open.hidden=N5Display.wide&&state==='idle';
}
function edit(){
 if(game||state!=='idle'&&!ready())return settings();
 const f=document.createElement('iframe'),u=new URL('index.html',location.href);
 if(HallRoutes.atMirror)u.searchParams.set('sharecode',new URL(HallRoutes.share).searchParams.get('sharecode'));
 u.searchParams.set('choose','1');u.searchParams.set('editor','1');
 u.searchParams.set('vehicle',N5Display.vehicle.id);
 if(ready())u.searchParams.set('linked','1');
 f.title='选择设备';f.src=u.href;
 editor.replaceChildren(f);editor.showModal();
}
function swap(id,temporary=false){
 if(!cars.get(id)||game)return;
 if(editor.open)editor.close();
 N5Display.choose(id,temporary);
 const u=new URL(location.href);
 u.searchParams.delete('perf');u.searchParams.delete('vehicle');u.searchParams.delete('seat');
 if(cars.read(true)?.id!==id)u.searchParams.set('vehicle',id);
 history.replaceState(history.state,'',u);
 manage();
}
function vehicle(source,id){
 if(!editor.open||editor.firstElementChild?.contentWindow!==source)return;
 editor.close();
 const record=cars.get(id);
 if(game||!record)return;
 if(ready()&&record.screen==='wide')drop();
 if(ready()&&seat){sent(['car-request',id]);return}
 if(ready())sent(['car',id]);
 swap(id);
 if(!ready()&&target&&!N5Display.wide)settings();
}
chooser.onclick=edit;
editor.addEventListener('close',()=>{if(!editor.open)editor.replaceChildren()});
let target=linkedTitles.find(g=>g.k===search.get('game'))?.k||'';
// The left screen owns each session's choice. It carries an actual grade in
// the launch message, independent of any earlier 8155 throttle on either seat.
function profile(){
 const current=game?.view||N5Display;
 const choice=game?.config.picture||current.pref;
 for(const b of document.querySelectorAll('[data-perf]')){
   b.setAttribute('aria-pressed',String(b.dataset.perf===(choice==='fine'?'full':choice)));
 }
 id('render-note').textContent=current.title+(game?' · 双屏同步':' · 本机默认');
 id('quick-picture').textContent='画质 · '+current.title;
 if(game)id('seat-badge').querySelector('span').textContent=sideText()+' · 已联动';
}
function applyPicture(k,value){
 if(!N5Display.valid(value))return;
 if(!k){
   N5Display.receive(value);
 }else if(game?.g.k===k){
   game.config.picture=value;
   N5Display.rememberFor(k,value);
   game.view?.receive(value);
   game.config.low=game.view?.low??value==='8155';
   game.config.full=value==='full'||value==='fine';
 }
 profile();
}
function changePicture(value){
 if(!N5Display.valid(value))return false;
 const k=game?.g.k||'';
 if(!ready()){applyPicture(k,value);return true}
 if(seat){
   sent(['picture-ask',round,k,value]);
 }else{
   sent(['picture-set',round,k,value]);
   applyPicture(k,value);
 }
 return true;
}
function picture(source,value){
 if(!game||game.frame?.contentWindow!==source||!ready())return false;
 // Panoramic controls are replayed in both frames. Only the initiator sends.
 if(game.view?.localInput?.()===false)return true;
 return changePicture(value);
}
function qualityMenu(source){
 if(!game?.view||game.frame?.contentWindow!==source||!ready())return false;
 if(game.view.localInput?.()===false)return true;
 return N5Display.picker(game.view,changePicture);
}
function connectPicture(source,device){
 const a=game;
 if(!a||a.frame?.contentWindow!==source)return;
 a.view=device;
 source.addEventListener('n5profile',()=>{if(game===a)profile()});
 if(N5Display.valid(a.config.picture)&&device.pref!==a.config.picture)device.receive(a.config.picture,false);
 profile();
}
id('quick-picture').onclick=()=>{
 if(game?.view)N5Display.picker(game.view,changePicture);
 else settings();
};
id('profiles').onclick=e=>{
 const b=e.target.closest('[data-perf]');if(!b)return;
 changePicture(b.dataset.perf);
 const address=new URL(location.href);
 if(address.searchParams.has('perf')){address.searchParams.delete('perf');history.replaceState(history.state,'',address)}
};
window.addEventListener('n5profile',profile);
const sideText=()=>seat?'右屏':'左屏';
let state='idle',seat=search.get('seat')==='right'?1:0,code='',ticket='',attempt=0,wire=null,restoring=false,started=0;
let game=null,round=0,returnFocus=null,backLive=false,quiet=false,tipTimer=0,restoreTimer=0;
let interrupted='';
let nextCode=W.pin(),rightCode='',isHistory=false;
const ready=()=>state==='paired'&&wire?.active;
const sent=data=>wire?.active&&wire.send(data);
const say=(text,danger=false)=>{id('pair-status').textContent=text;id('pair-status').dataset.error=String(danger)};
const clean=v=>String(v).replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/\D/g,'').slice(0,4);
function toast(text,ttl=3300){
  tip.textContent=text;tip.hidden=!text;
  clearTimeout(tipTimer);tipTimer=setTimeout(()=>tip.hidden=true,ttl);
}
function remember(){
  if(!ready()||!W.validToken(ticket))return;
  try{sessionStorage.setItem(pinKey,JSON.stringify({seat,code,ticket,expires:Date.now()+125000}))}catch{}
}
function forget(){try{sessionStorage.removeItem(pinKey)}catch{}}
function bare(){
  carLabel();updateFull();
  open.dataset.state=ready()?'paired':state==='idle'?'idle':'waiting';
  const label=ready()?'已联动 · '+sideText():state==='idle'?'双联屏':restoring?'恢复中':'正在配对';
  open.querySelector('span').textContent=label;
  open.title=ready()?'管理双联屏连接':'双联屏';
  open.setAttribute('aria-label',open.title+(ready()?'，'+sideText():''));
  id('shelf-guide').textContent=ready()?'两块屏已联动。点任意封面一起进入，返回大厅后可以直接换游戏。':
    N5Display.wide?'大连屏已适配。点封面打开游戏，无需配对。':
    (state==='idle'?'点封面直接打开，或先连双屏，换游戏不用再配对。':'正在等待另一屏。点右上角查看连接。');
  document.documentElement.classList.toggle('paired',!!ready());
}
function seats(){
  const idle=state==='idle',right=!!seat;
  id('seat-left').setAttribute('aria-pressed',String(!right));
  id('seat-right').setAttribute('aria-pressed',String(right));
  id('seat-right').disabled=id('seat-left').disabled=!idle;
  id('roll-pin').hidden=!idle||right;pin.readOnly=!idle||!right;
  id('digits').hidden=!idle||!right;
  q('.pair-body').classList.toggle('typing',!id('digits').hidden);
  id('pin-label').textContent=right?'输入左屏的四位投屏码':'左屏投屏码';
  pin.value=idle?(right?rightCode:nextCode):code;
  action.disabled=idle&&right&&rightCode.length!==4;
  action.textContent=idle?(right?'加入并全屏':'配对并全屏'):(restoring?'停止恢复':'取消配对');
  if(idle)say(right?'看左屏，输入相同的四位数字。':'点「配对并全屏」，再让右屏输入上面的数字。');
}
function manage(){
  bare();
  profile();
  id('pair-intro').textContent=target==='western'?'配对后两屏拼成一张大连屏，先进入游戏主菜单，再选单人或双人。':target?'配对成功后一起打开《'+byKey.get(target).name+'》的主菜单。':'配对一次，两屏拼成大连屏。进游戏后再选单人或双人。';
  const linked=!!ready();
  id('initial').hidden=linked;id('joined').hidden=!linked;
  if(linked){
    id('side-label').textContent='已联动 · '+sideText();
    id('via').textContent=wire.path;
    id('link-tip').textContent=game?'两屏正在体验《'+game.g.name+'》。返回大厅会保留连接。':'任一屏点选游戏，两边一起进入。换游戏时不需要再输投屏码。';
    id('continue').textContent=game?'继续体验':'继续选游戏';
    id('back-pair').hidden=!game;
  }else seats();
  id('consent-note').hidden=linked;
  if(local)id('pair-net').textContent='两块屏打开同一台电脑提供的游戏厅地址，保持启动窗口开启。';
}
function settings(){
  manage();if(!panel.open)panel.showModal();
  panel.scrollTop=0;
  (ready()?id('continue'):seat&&state==='idle'?pin:action).focus({preventScroll:true});
}
function choose(n){
  if(state!=='idle')return;
  seat=n;seats();
  if(n)pin.focus({preventScroll:true});
}
function input(v){
  if(!seat||state!=='idle')return;
  rightCode=clean(v);pin.value=rightCode;action.disabled=rightCode.length!==4;
  say(rightCode.length===4?'核对投屏码后加入左屏。':'看左屏，输入相同的四位数字。');
}
function drop(reason='',prominent=false){
  attempt++;clearTimeout(restoreTimer);
  const c=wire;wire=null;state='idle';ticket='';code='';interrupted='';restoring=false;forget();
  c?.close();unload(true);endSessionScreen();round=0;nextCode=W.pin();rightCode='';
  manage();
  if(reason){if(panel.open||prominent){settings();say(reason,true)}else toast(reason)}
}
function begin(){
  if(state!=='idle')return;
  const next=clean(pin.value);
  if(next.length!==4){say('请输入四位数字。',true);return}
  code=next;ticket='';restoring=false;started=Date.now();
  // Both seats get a real tap here. Do not wait for the network or try
  // to forward a privileged browser gesture through a peer connection.
  state='waiting';
  localFullscreen(false);
  dial();
}
function restore(lost=false){
  if(!ticket||!W.validToken(ticket)||!seat&&seat!==0)return;
  if(!restoring){
    started=Date.now();
    // Retry one interrupted title load only. A running game, a page
    // refresh and an intentional disconnect must never restart a match.
    interrupted=lost&&!seat&&game&&!game.live&&!game.problem&&!game.config.retry?
      (game.g.mode==='film'?'music':game.g.k):'';
  }
  restoring=true;state='waiting';wire?.drop();wire=null;attempt++;round=0;
  unload(true);manage();
  if(Date.now()-started>55000){drop('未能恢复连接。请两边重新配对。',true);return}
  say('正在恢复与另一屏的连接…');
  toast('正在恢复双联屏…',5800);
  clearTimeout(restoreTimer);restoreTimer=setTimeout(dial,700+Math.floor(Math.random()*350));
}
function dial(){
  const gen=++attempt;
  state='waiting';manage();
  say(restoring?'正在恢复与另一屏的连接…':seat?'正在寻找左屏…':'等待右屏加入，投屏码 '+code);
  wire=W.dial({seat,room:restoring?ticket:code,relay:local,
    loading:()=>!!game&&!game.live&&!game.problem,
    report:msg=>{if(attempt===gen)say(msg)},
    connected:c=>{
      if(gen!==attempt)return c.drop();
      wire=c;state='greeting';
      if(!seat){
        if(!restoring)ticket=W.token();
        sent(['welcome',ticket,code,[target,N5Display.low,N5Display.vehicle.id,localPane(),1]]);
      }
      setTimeout(()=>{if(attempt===gen&&state==='greeting')drop('版本不一致，请两边刷新后重试。',true)},8500);
    },
    received:m=>{if(gen===attempt)packet(m)},
    ended:(msg,retry,wasLive)=>{
      if(gen!==attempt)return;
      if(ticket&&(retry||restoring&&!wasLive)){restore(retry);return}
      drop(msg,!wasLive);
    }
  });
  if(restoring)setTimeout(()=>{if(attempt===gen&&!ready())drop('未能恢复连接。请两边重新配对。',true)},Math.max(1000,56000-(Date.now()-started)));
}
let peerPane=0,lastSentPane=0,actionHints=false;
function localPane(){return TwinPanorama.paneWidth()}
function dimensions(){
 if(!ready())return;
 const pane=localPane();
 if(pane!==lastSentPane&&sent(['pane',pane]))lastSentPane=pane;
}
window.addEventListener('resize',dimensions);
window.visualViewport?.addEventListener('resize',dimensions);
function joined(data){
  actionHints=Array.isArray(data)&&data[4]===1;
  peerPane=Array.isArray(data)&&TwinPanorama.validPane(data[3])?data[3]:0;
  lastSentPane=0;
  const remote=Array.isArray(data)&&linkedTitles.some(g=>g.k===data[0])?data[0]:'';
  const conflict=!!target&&!!remote&&remote!==target;
  const next=conflict?'':target||remote;
  target='';
  const again=restoring;restoring=false;state='paired';round=0;
  if(search.has('dual')||search.has('game')){
    const u=new URL(location.href);u.searchParams.delete('dual');u.searchParams.delete('game');u.searchParams.delete('seat');u.searchParams.delete('vehicle');
    if(cars.read(true)?.id!==N5Display.vehicle.id)u.searchParams.set('vehicle',N5Display.vehicle.id);
    history.replaceState(history.state,'',u);
  }
  clearTimeout(restoreTimer);remember();manage();dimensions();
  if(panel.open)panel.close();
  toast(conflict?'所选游戏不同。已配对，请重新选择一款游戏。':(again?'联动已恢复':'双联屏已连接')+' · '+sideText()+'，任选一款一起进入。');
  const resume=interrupted;interrupted='';
  if(again&&!seat&&resume&&allowed(resume))dispatch(resume,true);
  else if(next&&!again&&!seat)request(next);
}
function packet(m){
  if(!Array.isArray(m))return;
  const [op,n,v,p]=m;
  if(state==='greeting'){
    if(seat&&op==='welcome'&&W.validToken(n)&&(!restoring||n===ticket)&&v===code){
      const owner=Array.isArray(p)&&cars.get(p[2]);
      if((owner?.screen==='twin'||owner?.best)&&N5Display.vehicle.id!==owner.id)N5Display.choose(owner.id,true);
      ticket=n;sent(['welcome-ok',ticket,[target,N5Display.low,N5Display.vehicle.id,localPane(),1]]);joined(p);
    }else if(!seat&&op==='welcome-ok'&&n===ticket)joined(v);
    return;
  }
  if(!ready())return;
  if(op==='pane'){if(TwinPanorama.validPane(n))peerPane=n;return}
  if(op==='refresh'){restore();return}
  if((op==='car-request'&&!seat||op==='car'&&seat)&&!game&&cars.get(n)&&cars.get(n).screen!=='wide'){
    if(!seat)sent(['car',n]);
    swap(n,!!seat);
    toast('已同步设备 · '+N5Display.vehicle.title);
    return;
  }
  if(op==='picture-set'||op==='picture-ask'){
    if(n!==round||v!==(game?.g.k||'')||!N5Display.valid(p))return;
    if(seat&&op==='picture-set')applyPicture(v,p);
    if(!seat&&op==='picture-ask')changePicture(p);
    return;
  }
  if(!Number.isSafeInteger(n)||n<0)return;
  if(op==='request'&&!seat&&n===round&&allowed(v)){dispatch(v);return}
  if(op==='launch'&&seat&&n===round+1&&allowed(v)&&p&&Number.isInteger(p.seed)&&
    Array.isArray(p.saved)&&p.saved.length<=128&&typeof p.low==='boolean'){loadTitle(v,n,p);return}
  if(op==='home'&&n===round){unload(true);return}
  if(!game||game.n!==n)return;
  const a=game;
  if(op==='ready'){a.peerReady=true;prepare(a)}
  else if(op==='controls'&&a.live&&a.g.mode==='wide'&&!id('pad-help').hidden){
    a.frame?.contentWindow.CarArcade?.openHelp();
  }
  else if(op==='ribbon'&&a.live&&typeof v==='boolean')ribbon(v);
  else if(op==='go'&&seat&&a.start&&!a.live)run(a);
  else if(op==='game'&&a.live){
    if(a.channel?.onmessage){
      try{a.channel.onmessage(v)}catch(err){failed(a,'同步中断，请重新加载。')}
    }else if(a.queue.length<40)a.queue.push(v);
  }else if(op==='error')failed(a,'另一屏未能加载，可以重试或一起返回大厅。',false);
}
function allowed(key){
  if(typeof key!=='string'||!byKey.has(key))return false;
  if(!game)return key!=='duet'&&key!=='steady';
  if(game.g.k===key)return game.problem;
  if(game.g.k==='music')return key==='duet'||key==='steady';
  return game.g.mode==='film'&&key==='music';
}
function request(key){
  if(!ready()||!allowed(key))return;
  if(seat)sent(['request',round,key]);
  else dispatch(key);
}
function dispatch(key,retry=false){
  const n=round+1;
  const picture=N5Display.profileFor(key);
  const low=picture==='8155'||picture==='auto'&&N5Display.low;
  const p={seed:crypto.getRandomValues(new Uint32Array(1))[0],saved:TwinPanorama.snapshot(key),low,retry,picture,
    car:N5Display.vehicle.id,full:picture==='full'||picture==='fine',pane:TwinPanorama.sharedPane(peerPane)};
  if(sent(['launch',n,key,p]))loadTitle(key,n,p);
}
function home(){
  if(!game)return;
  sent(['home',round]);unload(true);
}
function unload(back){
  const a=game;
  if(!a)return;
  document.querySelector('n5-picture')?.dismiss?.();
  game=null;clearTimeout(a.timeout);clearTimeout(a.slow);clearTimeout(a.retryTimer);
  if(panel.open)panel.close();
  try{a.release?.()}catch{}
  try{a.unfit?.()}catch{}
  holder.replaceChildren();a.start=null;a.channel=null;
  profile();
  if(!back)return;
  stage.hidden=true;document.documentElement.classList.remove('in-show');
  id('root').inert=false;q('.ribbon').hidden=false;id('reveal').hidden=true;
  if(isHistory&&history.state?.n5stage){quiet=true;history.back()}
  isHistory=false;
  if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
  returnFocus=null;manage();
}
function failed(a,text,notify=true){
  if(game!==a||a.problem)return;
  a.problem=true;clearTimeout(a.timeout);clearTimeout(a.slow);clearTimeout(a.retryTimer);
  if(notify)sent(['error',a.n]);
  waiting.hidden=false;id('retry-title').hidden=false;
  id('wait-note').textContent=text;
  q('.ribbon').hidden=false;id('reveal').hidden=true;updateFull();
}
function prepare(a){
  if(a!==game||a.problem||a.live||!a.start)return;
  if(!a.ready){a.ready=true;sent(['ready',a.n])}
  if(!seat&&a.peerReady){if(sent(['go',a.n]))run(a);return}
  if(!a.peerReady)id('wait-note').textContent='本屏已就绪，等待另一屏…';
}
function run(a){
  if(game!==a||a.live||a.problem)return;
  a.live=true;
  clearTimeout(a.timeout);clearTimeout(a.slow);clearTimeout(a.retryTimer);
  const active=()=>ready()&&game===a&&a.live&&!a.problem;
  let onmessage=null;
  const ch=a.channel={seat,code,lobby:true,
    get path(){return wire?.path||''},get rtt(){return wire?.rtt||0},
    get active(){return !!active()},get buffered(){return wire?.buffered||0},
    get onmessage(){return onmessage},
    set onmessage(fn){
      onmessage=fn;
      if(typeof fn==='function')for(const data of a.queue.splice(0))fn(data);
    },
    menu:()=>{if(active())settings()},
    close:()=>{if(active())home()},
    send:m=>active()&&sent(['game',a.n,m])};
  try{
    const init=a.start(ch);
    if(init?.catch)init.catch(()=>failed(a,'双屏启动失败，请重试。'));
    if(game!==a||a.problem)return;
    waiting.hidden=true;
    ribbon(true);
  }catch(err){failed(a,'双屏启动失败，请重试。')}
}
function register(source,name,fn){
  const a=game;
  if(!a||a.problem||a.start||a.frame?.contentWindow!==source||typeof fn!=='function'||a.g.room!==name)return false;
  try{
    if(source.location.origin!==location.origin||source.location.pathname!==a.path)return false;
  }catch{return false}
  a.start=fn;prepare(a);return true;
}
function seatOf(source,name){
  if(!game||game.frame?.contentWindow!==source||game.g.room!==name||!ready())return -1;
  try{return source.location.origin===location.origin&&source.location.pathname===game.path?seat:-1}
  catch{return -1}
}
function init(source,k,device){
 const a=game;
 connectPicture(source,device);
 if(!a||a.release||a.g.mode!=='wide'||seatOf(source,a.g.room)<0||
  k!==a.g.k&&!(k==='dash'&&a.g.k==='lite'))return false;
 a.release=TwinPanorama.install(source,device,{k:a.g.k,seat,seed:a.config.seed,saved:a.config.saved,
   actionHints,otherPane:()=>peerPane,ready:fn=>register(source,a.g.room,fn),error:msg=>failed(a,msg)});
 return true;
}
window.Never5andLounge=Object.freeze({register,seatOf,init,vehicle,picture,qualityMenu,
 pad:(source,yes)=>{if(game?.frame?.contentWindow===source&&ready())id('pad-help').hidden=!yes},
 fullscreen:source=>game?.frame?.contentWindow===source&&ready()?localFullscreen():Promise.resolve(),
 settings:source=>{if(game?.frame?.contentWindow===source&&ready())settings()}});
function loadTitle(key,n,config){
  if(!ready())return;
  const entry=key==='lite'?'dash':key;
  const g=byKey.get(key),u=new URL(route.get(entry));
  if(!g||u.origin!==location.origin)return;
  if(editor.open)editor.close();
  if(panel.open)panel.close();
  if(id('preview').open)id('preview').close();
  tip.hidden=true;
  if(!game){
    returnFocus=document.activeElement;
    try{history.pushState({n5stage:true},'',location.href);isHistory=true}catch{}
  }else unload(false);
  round=n;
  const a=game={g,n,config,path:u.pathname,start:null,ready:false,live:false,frame:null,peerReady:false,problem:false,queue:[]};
  id('root').inert=true;stage.hidden=false;document.documentElement.classList.add('in-show');
  id('seat-badge').querySelector('span').textContent=sideText()+(config.low?' · 流畅':' · 已联动');
  id('game-title').textContent=g.name;
  stage.dataset.entry=key;stage.dataset.side=seat?'right':'left';
  id('pad-help').hidden=true;
  syncViewport();ribbon(false);
  id('quick-picture').textContent='画质';
  id('stage-cover').src=g.thumb;id('wait-name').textContent=g.name;
  id('wait-note').textContent='正在为两块屏幕加载…';
  waiting.hidden=false;id('retry-title').hidden=true;
  a.slow=setTimeout(()=>{if(a===game&&!a.live&&!a.problem)id('wait-note').textContent=a.ready?'另一屏还在加载，请保持页面在前台。':'正在加载资源，首次打开需要一些时间。'},12000);
  a.timeout=setTimeout(()=>failed(a,'载入时间过长。请检查网络并重试。'),100000);
  const f=a.frame=document.createElement('iframe');
  f.title=g.name+' · '+sideText();
  f.allow='autoplay; fullscreen; gamepad';f.allowFullscreen=true;
  f.referrerPolicy='no-referrer';
  // A transient gateway error can be delivered as a normal iframe load.
  // Retry just this unregistered frame on the original mirror. Do not touch
  // the other seat, a live round, or any title that has already booted.
  let retries=0;
  function openError(text){
    if(game!==a||a.problem||a.retryTimer)return;
    if(!HallRoutes.atMirror||a.live||a.start||a.ready||a.release||retries>=2)return failed(a,text);
    const link=new URL(f.src);
    if(link.origin!==location.origin)return failed(a,text);
    link.searchParams.set('retry',String(++retries));
    id('wait-note').textContent=sideText()+'载入中断，正在重试（'+retries+'/2）…';
    a.retryTimer=setTimeout(()=>{
      a.retryTimer=0;
      if(game!==a||a.problem||a.live||a.start||a.ready||a.release)return;
      try{f.contentWindow.location.replace(link.href)}catch{f.src=link.href}
    },(retries===1?650:1800)+seat*175);
  }
  f.addEventListener('error',()=>openError('打开失败，请检查网络。'));
  f.addEventListener('load',()=>{
    if(a!==game||a.problem)return;
    let w,doc;
    try{w=f.contentWindow;doc=f.contentDocument;if(!doc||w.location.origin!==location.origin)throw Error('Origin')}
    catch{return openError('当前页面不能载入，试试返回大厅后重新打开。')}
    if(w.location.href==='about:blank'||w.location.pathname===HallRoutes.bridge)return;
    if(HallRoutes.atMirror&&!a.live&&(!doc.body||
       (g.mode==='duel'?!doc.getElementById('world'):!w.N5Display))){
      return openError('本屏暂时不能载入游戏，请检查网络后重试。');
    }
    if(w.location.pathname!==u.pathname){failed(a,'已离开当前游戏，请返回大厅。');return}
    if(!doc.body||doc.title.includes('Page not found'))return openError('游戏页面暂时不可用，请重试。');
    if(w.N5Display&&a.view!==w.N5Display)connectPicture(w,w.N5Display);
     localScreenButtons(w,g.mode);
    if(g.k==='wind'||g.mode==='station'){
      const style=doc.createElement('style');
      // Leave a clear centre gap so the start button and the song labels
      // each stay on a single physical display.
      style.textContent=g.k==='wind'?
        '#lobby:not(.pairmode) .lobbyCenter,#lobby:not(.pairmode) .titleArea,#lobby .choice{left:31%}':
        'main h1{right:calc(var(--size)*.84)}';
      doc.head.appendChild(style);
    }
    if(g.mode==='film'){
      // Use the player's full-height layout. Its normal 16:9 aperture is
      // otherwise aligned to the seam with an empty strip on each outside.
      const style=doc.createElement('style');
      // Keep the entire panel video visible and its inside edge at the seam,
      // even when one OS bar leaves a non-16:9 player.
      const edge=seat?'left':'right',still=seat?'right.jpg':'left.jpg';
      style.textContent='body.immersive #stage #aperture{width:100%!important;height:100%!important;aspect-ratio:auto}'+
        'body.immersive #aperture .poster{background-size:cover;background-position:'+edge+' center}'+
        'body.immersive #slab video{position:relative;object-fit:contain;object-position:'+edge+' center;background:transparent}'+
        '@media(max-aspect-ratio:177/100),(min-aspect-ratio:179/100){body.immersive #slab::before{content:"";position:absolute;inset:-18px;background:#0b0e18 url("'+still+'") center/cover;filter:blur(14px) brightness(.55)}}';
      doc.head.appendChild(style);
    }
    if(g.mode==='station'||g.mode==='film'){
      doc.addEventListener('click',e=>{
        const t=e.target.closest?.('a[data-single],a#songs');
        if(!t)return;
        const key=t.id==='songs'?'music':t.dataset.single;
        if(!['music','duet','steady'].includes(key))return;
        e.preventDefault();e.stopImmediatePropagation();request(key);
      },true);
    }
    if(g.mode==='station'){
      a.start=()=>{};prepare(a);
    }else if(g.mode==='castle'){
      const js=doc.createElement('script');
      js.src=new URL('castle.js?v=3',location.href).href;
      js.onerror=()=>failed(a,'城堡双屏组件加载失败。');
      doc.body.appendChild(js);
    }else if(g.mode==='wide'&&!a.release){
      failed(a,'此游戏仍为旧版本，请刷新两屏后重试。');
    }else if(!a.start&&!w.CarArcade&&g.mode==='native'){
      failed(a,'游戏未能启动，请重新加载。');
    }
  });
  u.searchParams.set('hall','2');
  u.searchParams.set('v','quality1');
  u.searchParams.set('perf',N5Display.valid(config.picture)?config.picture:config.low?'8155':config.full?'full':'auto');
  const car=cars.get(config.car);
  const run=cars.page(u,car?.screen==='twin'||car?.best?car.id:N5Display.vehicle.id);
  // The game itself measures both panels for the duel. Use only its own crop.
  f.src=HallRoutes.frame(run,entry);
  if(HallRoutes.atMirror)f.dataset.provider='workbuddy';
  holder.replaceChildren(f);
  if(['wide','station','native'].includes(g.mode))a.unfit=TwinPanorama.fit(holder,f,seat,g.mode);
}
function solo(key){
 const u=HallRoutes.get(byKey.get(key==='lite'?'dash':key));
 u.searchParams.set('vehicle',N5Display.vehicle.id);
 const choice=N5Display.profileFor(key);
 if(choice!=='auto')u.searchParams.set('perf',choice);
 return u.href;
}
function selectLink(e){
  const target=e.target.closest?.('a[href]');
  if(!target||target.hasAttribute('download'))return;
  const box=target.closest('article[data-id]');
  const key=box?.dataset.id||(target.id==='link'?games[current]?.k:null);
  if(!key)return;
  if(!ready()){
    if(state!=='idle'){e.preventDefault();settings()}
    else target.href=solo(key);
    return;
  }
  e.preventDefault();e.stopImmediatePropagation();request(key);
}
document.addEventListener('click',selectLink,true);
document.addEventListener('auxclick',e=>{if(ready()&&e.button===1)selectLink(e)},true);
open.onclick=settings;
id('link-x').onclick=()=>panel.close();
id('seat-left').onclick=()=>choose(0);
id('seat-right').onclick=()=>choose(1);
id('roll-pin').onclick=()=>{const old=nextCode;do{nextCode=W.pin()}while(old===nextCode);seats()};
pin.oninput=()=>input(pin.value);
pin.onfocus=()=>{if(!pin.readOnly)pin.select()};
id('digits').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const k=b.dataset.key;
  input(k==='clear'?'':k==='del'?rightCode.slice(0,-1):(rightCode.length===4?'':rightCode)+b.textContent);
};
action.onclick=()=>state==='idle'?begin():drop();
id('continue').onclick=()=>panel.close();
id('end-pair').onclick=()=>{panel.close();drop();toast('双联屏已断开。')};
id('seat-badge').onclick=settings;
id('pad-help').onclick=()=>{
 if(!game?.live)return;
 if(game.g.mode==='wide')sent(['controls',round]);
 game.frame?.contentWindow.CarArcade?.openHelp();
 game.frame?.focus({preventScroll:true});
};
id('back-pair').onclick=id('lobby-return').onclick=home;
id('retry-title').onclick=()=>{if(game)request(game.g.k)};
// Fullscreen belongs to one browsing context. The same root stays mounted
// while picking a game, switching titles, and returning to the library.
const nativeButton=id('browser-full'),quick=id('seat-full'),inPanel=id('pair-full');
const root=document.documentElement;
const fullscreenRoot=()=>document.fullscreenElement||document.webkitFullscreenElement||document.webkitCurrentFullScreenElement;
const owner=()=>fullscreenRoot()===root||!fullscreenRoot()&&document.webkitIsFullScreen===true;
let fullBusy=false,sessionScreen=false;
function updateFull(){
 const active=owner(),on=sideText()+'全屏',title=active?'退出全屏':on;
 for(const b of [nativeButton,inPanel]){
   b.setAttribute('aria-label',title);
   b.setAttribute('aria-pressed',String(active));
   b.title=title;
   b.querySelector('span').textContent=title;
 }
 quick.querySelector('span').textContent=on;
 quick.setAttribute('aria-label',on);
 quick.hidden=active||!game?.live||game.problem||id('reveal').hidden;
}
function syncViewport(){
 if(!game)return;
 const v=window.visualViewport,normal=v&&Math.abs(v.scale-1)<.01;
 // Leave normal dimensions to CSS so a delayed resize event cannot pin
 // the previous size. Override only a real visual viewport inset.
 const css=stage.style;
 css.width=normal&&v.width>0&&Math.abs(v.width-root.clientWidth)>1?v.width+'px':'';
 css.height=normal&&v.height>0&&Math.abs(v.height-window.innerHeight)>1?v.height+'px':'';
 css.left=normal&&v.offsetLeft?v.offsetLeft+'px':'';
 css.top=normal&&v.offsetTop?v.offsetTop+'px':'';
 game.unfit?.resize?.();
}
let pass=0,settle=0;
function resized(){
 updateFull();syncViewport();
 cancelAnimationFrame(pass);clearTimeout(settle);
 pass=requestAnimationFrame(syncViewport);
 settle=setTimeout(()=>{updateFull();syncViewport();dimensions()},380);
}
for(const ev of ['resize','orientationchange','pageshow'])window.addEventListener(ev,resized);
window.visualViewport?.addEventListener('resize',resized);
window.visualViewport?.addEventListener('scroll',resized);
function ribbon(hide){
 q('.ribbon').hidden=hide;
 id('reveal').hidden=!hide;
 updateFull();syncViewport();
 if(game?.live&&!panel.open)game.frame?.focus({preventScroll:true});
}
function toggleTools(){
 const hide=!q('.ribbon').hidden;
 if(game?.live)sent(['ribbon',round,hide]);
 ribbon(hide);
}
function leaveScreen(){
 const exit=document.exitFullscreen||document.webkitExitFullscreen||document.webkitCancelFullScreen;
 if(!owner()||!exit)return;
 try{return exit.call(document)?.catch?.(()=>{})}catch{}
}
function endSessionScreen(){
 if(sessionScreen)leaveScreen();
 sessionScreen=false;
}
async function localFullscreen(toggle=true,manual=toggle){
 if(state==='idle'||fullBusy)return;
 if(owner()){
   if(toggle)await leaveScreen();
   resized();return;
 }
 fullBusy=true;sessionScreen=true;
 if(game?.live&&!game.problem&&!panel.open&&!q('.ribbon').hidden){
   sent(['ribbon',round,true]);ribbon(true);
 }
 try{
   const expand=root.requestFullscreen||root.webkitRequestFullscreen||root.webkitRequestFullScreen;
   if(!expand)throw Error('unsupported');
   if(expand===root.requestFullscreen){
     // Older WebViews only support the no-argument form.
     try{await expand.call(root,{navigationUI:'hide'})}
     catch(e){if(e?.name!=='TypeError'||owner())throw e;await expand.call(root)}
   }else await expand.call(root);
   if(state==='idle')leaveScreen();
 }catch{
   // A blocked or unavailable API must never cancel pairing or fake success.
   if(manual&&!owner()&&state!=='idle'){
     const note='请在'+sideText()+'使用车机浏览器的全屏按钮收起系统栏。';
     if(panel.open)id('link-tip').textContent=note;
     else toast(note,4800);
   }
 }finally{
   fullBusy=false;
   resized();
 }
}
// Route a child game's fullscreen button to the parent. Promoting the iframe
// itself would expose both halves, or hide the only way back to the lobby.
function localScreenButtons(w,mode){
 if(mode==='wide'||!w.Element)return;
 const go=()=>window.Never5andLounge.fullscreen(w);
 w.Element.prototype.requestFullscreen=go;
 if(w.Element.prototype.webkitRequestFullscreen)w.Element.prototype.webkitRequestFullscreen=go;
}
for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,()=>{
 if(state==='idle'&&owner()&&sessionScreen)endSessionScreen();
 resized();
});
nativeButton.onclick=inPanel.onclick=()=>localFullscreen();
quick.onclick=()=>localFullscreen(false,true);
id('maximize').onclick=id('reveal').onclick=toggleTools;
updateFull();
panel.addEventListener('close',()=>{if(game?.live)game.frame?.focus({preventScroll:true})});
document.addEventListener('keydown',e=>{
  if(!panel.open||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
  if(state==='idle'&&seat&&e.key==='Enter'&&clean(pin.value).length===4){e.preventDefault();begin();return}
  if(e.target===pin||!seat||state!=='idle')return;
  if(/^\d$/.test(e.key)){e.preventDefault();input((rightCode.length>=4?'':rightCode)+e.key)}
  if(e.key==='Backspace'){e.preventDefault();input(rightCode.slice(0,-1))}
},true);
window.addEventListener('popstate',()=>{
  if(quiet){quiet=false;return}
  if(game){isHistory=false;home()}
  else if(history.state?.n5stage)history.replaceState(null,'',location.href);
});
function restoreTab(){
  let saved=null;
  try{saved=JSON.parse(sessionStorage.getItem(pinKey)||'null')}catch{}
  if(saved&&[0,1].includes(saved.seat)&&W.validToken(saved.ticket)&&/^\d{4}$/.test(saved.code)&&Date.now()<saved.expires){
    seat=saved.seat;code=saved.code;ticket=saved.ticket;restoring=false;restore();return true;
  }
  forget();return false;
}
addEventListener('pagehide',()=>{
  if(ready()){remember();sent(['refresh'])}
  attempt++;wire?.drop();wire=null;clearTimeout(restoreTimer);
  if(game){isHistory=false;unload(true)}
  state='idle';
});
addEventListener('pageshow',e=>{if(e.persisted&&state==='idle'){bare();restoreTab()}});
setInterval(remember,30000);
if(history.state?.n5stage)history.replaceState(null,'',location.href);
manage();
if(N5Display.wide)forget();
if((N5Display.wide||!restoreTab())&&target&&(N5Display.wide||search.get('open')==='1')){
 location.replace(solo(target));
}else if(state==='idle'&&search.has('dual')&&!N5Display.wide)settings();
})();
