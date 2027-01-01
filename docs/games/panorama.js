/* A pair is one panoramic display. Both browsers run the same unmodified
   menu and game modes. Only timed inputs travel between the two seats. */
(function(){
'use strict';
const slots={
 tofu:['tofu-battle.3'],classic:['knife-tender.2'],wind:['windvale-1-*'],
 dash:['twindash.duet.3','twindash.duet.1'],lite:['twindash.duet.3','twindash.duet.1'],
 twinline:['twindash.duet.1'],tv:['oddtv_dual_v1'],beat:['idealBeatParty.offline.1'],
 roll:['gggy.orchard.v1','gggy.rest.v1','gggy.rest.v1.later','gggy.challenge.v1'],
 forest:['forest-letters-1','ideal-letters.box.1'],studio:['afterimage.26.*'],
 five:['rolling-orchard/five-gardens/v2/*','lico-rico/tilt-strength/v1'],
 fiveintro:['rolling-orchard/five-gardens/v2/*'],
 valley:['rolling-orchard/first-valley/v1/*','lico-rico/tilt-strength/v1'],
 oldroad:['MEGA_fury_1'],road:['road26./last-road-2026/*','road26.livis.layout.v1']
};
const permitted=(k,name)=>typeof name==='string'&&name.length<=120&&
 (slots[k]||[]).some(s=>s.endsWith('*')?name.startsWith(s.slice(0,-1)):s===name);
function snapshot(k){
 const saved=[];
 let bytes=0;
 try{
  if(slots[k])for(let i=0;i<localStorage.length&&saved.length<128;i++){
   const name=localStorage.key(i);
   if(!permitted(k,name))continue;
   const v=localStorage.getItem(name);
   if(typeof v==='string'&&bytes+v.length<67000){
    bytes+=v.length;saved.push([name,v]);
   }
  }
 }catch{}
 return saved;
}
function storage(k,entries,seat){
 const live=new Map();
 for(const entry of entries){
  if(!Array.isArray(entry))continue;
  const [name,v]=entry;
  if(permitted(k,name)&&typeof v==='string'&&v.length<67000)live.set(name,v);
 }
 // The left browser owns the save. Never overwrite a passenger's profile.
 return {
  getItem(n){return live.get(n)??null},
  setItem(n,v){if(!permitted(k,n))return;live.set(n,String(v));if(!seat)localStorage.setItem(n,v)},
  removeItem(n){if(!permitted(k,n))return;live.delete(n);if(!seat)localStorage.removeItem(n)}
 };
}
// Preserve the launch handshake for peers with cached versions of the hall.
// Current clients take their actual dimensions from the live stage.
const designHeight=540,basePane=960,minPane=850,maxPane=1480;
const validPane=n=>Number.isInteger(n)&&n>=minPane&&n<=maxPane;
function paneWidth(){
 const page=document.documentElement,view=window.visualViewport;
 const visible=view&&Math.abs(view.scale-1)<.01;
 const width=visible?view.width:page.clientWidth,height=visible?view.height:window.innerHeight;
 if(!(width>0&&height>0))return basePane;
 return Math.max(minPane,Math.min(maxPane,Math.ceil(designHeight*width/height-1e-6)));
}
function sharedPane(other){
 // A previously loaded version only understands 1920x540 input packets.
 if(!validPane(other))return basePane;
 // The geometric mean balances the proportional difference of unlike panels.
 return Math.round(Math.sqrt(paneWidth()*other));
}
// The native viewport can change well after fullscreenchange on Android.
// Reflow the game at a constant height, then apply ONE scale to both axes.
// Only the subpixel remainder is clipped. Always keep the seam anchored.
function fit(box,f,seat,mode){
 const joined=mode==='wide'||mode==='station',half=joined&&seat===1;
 f.dataset.pane=seat?'right':'left';
 f.dataset.fit=mode;
 const style=f.style;
 style.position='absolute';
 style.transformOrigin='0 0';
 style.height=designHeight+'px';
 let lastW=0,lastH=0,lastPane=0;
 function layout(){
   const {width:w,height:h}=box.getBoundingClientRect();
   if(!(w>0&&h>0)||w===lastW&&h===lastH)return;
   lastW=w;lastH=h;
   const width=w*designHeight/h;
   // Never turn a pair of portrait phones into a single-screen game. The
   // ten fixed-size arcade titles also need their entire 16:9 playfield.
   const part=joined?Math.min(maxPane,Math.max(minPane,Math.ceil(width-1e-6))):basePane;
   const fit=Math.abs(width-part)>=1;
   const scale=fit?Math.min(w/part,h/designHeight):Math.max(w/part,h/designHeight);
   const oldScale=Number(f.dataset.projection);
   f.dataset.projection=String(scale);
   // A fullscreen transition may double the available pixels with no
   // change to the logical dimensions of the panorama.
   if(part===lastPane&&oldScale&&Math.abs(oldScale-scale)>.002){
     const w=f.contentWindow;
     if(w?.N5Display&&!w.N5Display.low)w.dispatchEvent(new w.Event('resize'));
   }
   if(part!==lastPane){
     style.width=(joined?2*part:part)+'px';
     lastPane=part;
   }
   const gap=w-part*scale;
   // Fixed-size arcade worlds meet at the inside edge of each panel.
   style.left=((half?-part*scale:0)+(seat?0:gap))+'px';
   style.top=((h-designHeight*scale)/2)+'px';
   style.transform='scale('+scale+')';
   style.clipPath=joined&&fit?(half?'inset(0 0 0 50%)':'inset(0 50% 0 0)'):'';
   box.classList.toggle('bounded',fit);
   box.classList.toggle('fixed-art',fit&&!joined);
 }
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(layout):null;
 observer?.observe(box);
 const watch=[[window,'resize'],[window,'orientationchange'],[window.visualViewport,'resize'],
  [document,'fullscreenchange'],[document,'webkitfullscreenchange']];
 for(const [target,type]of watch)target?.addEventListener(type,layout);
 layout();
 function release(){
  observer?.disconnect();
  box.classList.remove('bounded','fixed-art');
  for(const [target,type]of watch)target?.removeEventListener(type,layout);
 }
 release.resize=layout;
 return release;
}
function install(w,device,{k,seat,seed,saved,ready,error,otherPane,actionHints}){
 const doc=w.document,real=w.performance.now.bind(w.performance);
 const raf=requestAnimationFrame,caf=cancelAnimationFrame,pending=new Map();
 let tick=0,seq=0,clock=1000,random=seed>>>0,ref=0,channel=null,dead=false;
 let prev=0,anchor=0,confirmed=0,slowPeer=false,started=false,lastReply=0;
 let focus=true,remoteFocus=true,stalled=false;
 const waiting=[];
 const music=k==='beat';
 let cue=null,otherCue=-1,cueTimer=0;
 function clearCue(){
  clearTimeout(cueTimer);cue=null;
 }
 function startCue(id){
  if(cue?.id!==id)return;
  const play=cue.play;
  clearCue();otherCue=-1;
  try{play()}catch{error('无法开始演出，请确认两屏均可播放声音。')}
 }
 if(music){
  // Decoders finish independently. Start together and use the audible
  // screen's position for notes, holds and scoring on both sides.
  device.syncSong=(id,play,current)=>{
    clearCue();
    cue={id,play,current};
    if(seat)channel.send(['song',id]);
    cueTimer=setTimeout(()=>{
      if(!dead&&current())error('歌曲载入超时，请确认两屏都能播放声音再重试。');
      clearCue();
    },20000);
  };
  device.songError=()=>error('未能在两屏同时加载歌曲，请重新载入。');
 }
 const gate=['forest','road','oldroad'].includes(k);
 let scene=null,peerScene=0,sceneTimer=0;
 function finishScene(matched){
   clearTimeout(sceneTimer);
   const current=scene;scene=null;
   if(current)current.resolve(matched);
 }
 if(gate){
   device.sceneError=()=>error('场景加载失败，请检查网络后重新载入。');
   device.waitScene=id=>{
     if(dead||!channel?.active)return Promise.resolve(false);
     if(scene)finishScene(false);
     return new Promise(resolve=>{
       scene={id,resolve};
       if(seat)channel.send(['scene',id]);
       sceneTimer=setTimeout(()=>{
         if(!dead&&scene?.id===id){
           finishScene(false);
           error('场景同步超时，请检查另一屏后重试。');
         }
       },65000);
     });
   };
 }
 w.addEventListener('n5profile',()=>{
   if(dead)return;
   slowPeer=false;anchor=0;
   if(device.low&&device.pref==='auto'&&channel?.active)channel.send(['eco']);
 });
 device.realNow=real;
 device.store=storage(k,saved,seat);
 device.roll=()=>{
   random=(Math.imul(random,1664525)+1013904223)>>>0;
   return random/4294967296;
 };
 // Some engines save Math.random in a local variable while the script
 // is parsed, or pass it as a default argument to their shuffler. Set
 // the game frame's PRNG before those scripts, never the lobby's.
 w.Math.random=device.roll;
 const view=Object.freeze({key:k,actionHints,get peerPane(){return otherPane?.()},get frame(){return tick},get seat(){return seat},get time(){return clock},
   get pending(){return pending.size},get shared(){return channel?.path==='同机直连'},
   get paused(){return !focus||!remoteFocus},get live(){return !!channel?.active&&!dead}});
 Object.defineProperty(w,'PanoramicPlay',{value:view});
 Object.defineProperty(w.performance,'now',{configurable:true,value:()=>clock});
 w.requestAnimationFrame=fn=>{pending.set(++seq,fn);return seq};
 w.cancelAnimationFrame=n=>pending.delete(n);
 // Keep fullscreen controls within the paired viewport. Promoting a single
 // iframe to fullscreen would reveal the entire 32:9 canvas in one seat.
 let inputSeat=-1;
 device.localInput=()=>inputSeat===-1||inputSeat===seat;
 function fullscreen(){
   // A replay is delivered on both browsers. Only the seat where the player
   // actually tapped is allowed to request browser fullscreen.
   if(inputSeat===seat||inputSeat===-1&&w.navigator.userActivation?.isActive)device.fullscreen();
   return Promise.resolve();
 }
 w.Element.prototype.requestFullscreen=fullscreen;
 if(w.Element.prototype.webkitRequestFullscreen)w.Element.prototype.webkitRequestFullscreen=fullscreen;
 // A blur of the iframe (toolbar or the other window) is not an instruction
 // to pause just one game. Backgrounding either tab holds the shared clock.
 const block=e=>{
  if(e.isTrusted&&(e.type==='visibilitychange'||e.target===w))e.stopImmediatePropagation();
 };
 w.addEventListener('blur',block,true);doc.addEventListener('visibilitychange',block,true);
 const controls=TwinControls.bind(w,seat,view,packet=>{
   if(!started||!channel?.active)return;
   if(seat)channel.send(['i',packet]);
   else if(waiting.length<180)waiting.push(packet);
 });
 function visibility(){
   focus=!document.hidden;
   if(channel?.active)channel.send(['v',focus]);
   if(!focus){controls.release();if(music)device.holdSong?.()}
   prev=anchor=0;
 }
 document.addEventListener('visibilitychange',visibility);
 let silence;
 if(seat){
   // Still run the local beat clock. Play the soundtrack through one screen.
   const node=w.AudioNode?.prototype,connect=node?.connect;
   if(connect)node.connect=function(...args){
     const dest=args[0];
     if(dest&&dest===this.context.destination){
       if(!silence||silence.context!==this.context){
         silence=this.context.createGain();silence.gain.value=0;
         connect.call(silence,dest);
       }
       args[0]=silence;
       const result=connect.apply(this,args);
       return result===silence?dest:result;
     }
     return connect.apply(this,args);
   };
   doc.addEventListener('play',e=>{if(e.target instanceof w.HTMLMediaElement)e.target.muted=true},true);
 }
 function execute(){
  for(const [n,fn] of Array.from(pending)){
   if(!pending.delete(n))continue;
   try{fn.call(w,clock)}catch(e){
    console.error('画面更新失败',e);error('游戏画面更新失败，请重新加载。');return false;
   }
  }
  return true;
 }
 function step(dt,events,beat){
  tick++;clock+=dt;
  if(music)device.audioBeat=beat;
  random=(seed^Math.imul(tick,0x9e3779b1))>>>0;
  for(const event of events){
    inputSeat=event[1];
    try{controls.deliver(event,clock)}finally{inputSeat=-1}
  }
  return execute();
 }
 function drive(now){
  if(dead||!channel?.active)return;
  ref=raf(drive);
  if(!focus||!remoteFocus){anchor=prev=0;return}
  const fps=device.low||device.pref==='auto'&&slowPeer?30:60;
  const interval=1000/fps;
  if(anchor&&now-anchor+.8<interval)return;
  anchor=anchor&&now-anchor<interval*1.65?anchor+interval:now;
  controls.sample();
  if(seat){device.sample(now);return}
  if(tick-confirmed>=7||channel.buffered>88000){
   if(now-lastReply>15500){error('另一屏暂时没有响应，请确认两屏都在前台后重试。');return}
   stalled=true;prev=0;return;
  }
  const dt=prev?Math.max(4,Math.min(100,now-prev)):interval;
  prev=now;
  device.sample(now);
  if(music&&cue){
   if(!cue.current())clearCue();
   else if(otherCue===cue.id&&channel.send(['song',cue.id]))startCue(cue.id);
  }
  // Resolve both asynchronous vehicle/level loads between the same two
  // simulation ticks, even if one device took longer to decode its models.
  if(gate&&scene&&peerScene===scene.id&&channel.send(['scene',peerScene])){
    peerScene=0;finishScene(true);return;
  }
  const events=waiting.splice(0,64);
  if(stalled){stalled=false;lastReply=now}
  const msg=['t',tick+1,dt,events];
  if(music)msg.push(device.readBeat?.()??null);
  if(channel.send(msg))step(dt,events,msg[4]);
 }
 function receive(m){
  if(dead||!Array.isArray(m))return;
  const [op,n,dt,events]=m;
  if(op==='eco'){if(device.pref==='auto'){slowPeer=true;device.adapt()}return}
  if(op==='song'&&music&&Number.isSafeInteger(n)&&n>=0){
    if(seat)startCue(n);else otherCue=n;
    return;
  }
  if(op==='scene'&&gate&&Number.isSafeInteger(n)&&n>0){
    if(seat){if(scene?.id===n)finishScene(true)}
    else peerScene=n;
    return;
  }
  if(op==='v'&&typeof n==='boolean'){
   remoteFocus=n;prev=anchor=0;
   if(!n){controls.release();waiting.length=0;if(music)device.holdSong?.()}
   return;
  }
  if(seat){
   if(op!=='t')return;
   if(n!==tick+1||!Number.isFinite(dt)||dt<3||dt>101||!Array.isArray(events)||events.length>64||
      !events.every(e=>TwinControls.valid(e))){
    error('双屏进度不同，请重新载入。');return;
   }
   if(music&&m[4]!=null&&(!Number.isFinite(m[4])||Math.abs(m[4])>100000))return;
   if(step(dt,events,m[4])&&tick%2===0)channel.send(['a',tick,device.low]);
  }else if(op==='a'&&Number.isInteger(n)&&n<=tick&&n>confirmed){
   confirmed=n;lastReply=performance.now();slowPeer=dt===true&&device.pref==='auto';
  }else if(op==='i'&&waiting.length<180&&TwinControls.valid(n,1))waiting.push(n);
 }
 function go(ch){
  if(dead||!ch.active)return;
  channel=ch;started=true;focus=!document.hidden;
  doc.documentElement.dataset.wide=seat?'right':'left';
  clock=1000;lastReply=performance.now();
  ch.onmessage=receive;ch.send(['v',focus]);
  ref=raf(drive);
 }
 function boot(){
   if(dead)return;
   if(!execute())return;
   // Some original titles compile shaders, decode images or wait for a
   // frame before the menu exists. Let this finish on both sides first.
   const ok=doc.readyState==='complete'&&
      (k==='twinline'?doc.querySelector('#loading')?.hidden:k==='bridges'?device.loaded:
       w.CarArcade?.menuReady===true);
   if(ok){ready(go);return}
   ref=raf(boot);
 }
 ref=raf(boot);
 return ()=>{
    dead=true;caf(ref);pending.clear();waiting.length=0;clearCue();finishScene(false);
    document.removeEventListener('visibilitychange',visibility);
    controls.destroy();
    if(channel)channel.onmessage=null;
 };
}
window.TwinPanorama=Object.freeze({install,fit,snapshot,paneWidth,sharedPane,validPane});
})();
