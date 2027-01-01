/* Replay only game-facing actions. No HTML, URLs, arbitrary DOM selectors,
   clipboard contents or text input are accepted from the peer. */
(function(){
'use strict';
const keyboard=/^(Key[A-Z]|Digit\d|Arrow(Left|Right|Up|Down)|Shift(Left|Right)|Control(Left|Right)|Space|Enter|Escape|Numpad(Enter|\d)|Backspace|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Minus|Equal|PageUp|PageDown|Tab|Home|End)$/;
const points=['pointerdown','pointermove','pointerup','pointercancel','click','pointerleave'];
const types=['mouse','touch','pen'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const coord=(x,y,side)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=-1&&x<=1921&&y>=-1&&y<=541&&
 (side==null||side===1&&x>=959||side===0&&x<=961);
function valid(e,owner){
 if(!Array.isArray(e)||e.length<3||e.length>11||![0,1].includes(e[1])||owner!=null&&owner!==e[1])return false;
 if(e[0]==='k')return e.length===6&&typeof e[2]==='string'&&keyboard.test(e[2])&&
   [0,1].includes(e[3])&&[0,1].includes(e[4])&&[0,1].includes(e[5]);
 if(e[0]==='p')return (e.length===10||e.length===11&&Number.isInteger(e[10])&&
   e[10]>=0&&e[10]<4096&&['pointerdown','pointerup','click'].includes(e[2]))&&points.includes(e[2])&&Number.isInteger(e[3])&&e[3]>=0&&e[3]<65536&&
   coord(e[4],e[5],e[1])&&types.includes(e[6])&&[0,1,2,3,4].includes(e[7])&&
   [0,1].includes(e[8])&&[-1,0,1,2].includes(e[9]);
 if(e[0]==='g')return e.length===3&&Array.isArray(e[2])&&e[2].length<=2&&e[2].every(p=>
    Array.isArray(p)&&p.length===3&&[0,1,2].includes(p[0])&&Array.isArray(p[1])&&Array.isArray(p[2])&&
    p[1].length<=8&&p[2].length<=20&&p[1].concat(p[2]).every(v=>Number.isFinite(v)&&Math.abs(v)<=1));
 if(e[0]==='w')return e.length===6&&coord(e[2],e[3],e[1])&&e.slice(4).every(n=>Number.isFinite(n)&&Math.abs(n)<=2400);
 if(e[0]==='r')return e.length===6&&[0,1].includes(e[2])&&Number.isInteger(e[3])&&e[3]>=0&&e[3]<50&&
   Number.isFinite(e[4])&&Math.abs(e[4])<100000&&[0,1].includes(e[5]);
 if(e[0]==='s')return e.length===6&&Number.isInteger(e[2])&&e[2]>=0&&e[2]<5000&&
   e.slice(3,5).every(v=>Number.isFinite(v)&&Math.abs(v)<100000)&&e[5]===0;
 return false;
}
function bind(w,seat,view,send){
 const doc=w.document,held=new Map(),captures=new Map(),keys=new Map(),pads=[[],[]],lastPoint=new Map();
 const disposers=[],moves=new Map(),replayed=new WeakSet(),scrolling=new WeakMap();
 let nativeScan,destroyed=false,padKey='[]';
 const id=(seat,pointer)=>100000+seat*65536+pointer;
 const on=(target,type,fn,passive=false)=>{
  target.addEventListener(type,fn,{capture:true,passive});
  disposers.push(()=>target.removeEventListener(type,fn,true));
 };
 // Send and replay in normalized coordinates. Re-read the game viewport
 // in both directions, including after a mid-game fullscreen or bar change.
 const rx=()=>w.innerWidth/1920,ry=()=>w.innerHeight/540;
 const xWire=x=>clamp(x/rx(),seat*960,seat*960+959.99),yWire=y=>clamp(y/ry(),0,539.99);
 on(w,'resize',()=>{lastPoint.clear();releasePointers()});
 const hit=(x,y)=>{
   let node=doc.elementFromPoint(clamp(x,.01,w.innerWidth-.01),clamp(y,.01,w.innerHeight-.01))||doc.body;
   const shadow=node?.shadowRoot;
   if(shadow)node=shadow.elementFromPoint(x,y)||node;
   return node;
 };
 function dispatch(target,e,time){
   if(!target||!target.isConnected&&target!==w)return;
   try{Object.defineProperty(e,'timeStamp',{value:time})}catch{}
   replayed.add(e);target.dispatchEvent(e);
 }
 function unlock(){try{w.CarArcade?.unlock?.()}catch{}}
 // A responsive UI can move a button even while both games are on the
 // same frame. Exchange only its numeric position in a local list of game
 // buttons. Legacy partners, continuous gestures and canvases keep the
 // original packets. No peer-supplied selector, text or action is executed.
 const buttonSelector='button,[role=button],[data-do],[data-act],[data-action],.pressable,.playNow';
 const buttonFor=node=>node?.closest?.(buttonSelector);
 // The studio's standalone touchend shortcut otherwise flips the local
 // control panel before the shared pointer/click reaches the other seat.
 if(view.key==='studio')on(w,'touchend',e=>{
   if(e.isTrusted&&e.target?.closest?.('button[data-command="move-controls"]'))e.stopImmediatePropagation();
 },true);
 function annotate(packet,node){
   if(!view.actionHints||!['pointerdown','pointerup','click'].includes(packet[2]))return;
   const b=buttonFor(node);
   if(!b||b.disabled||b.getRootNode()!==doc||b.closest('a,[data-lounge-link]'))return;
   const i=Array.prototype.indexOf.call(doc.querySelectorAll(buttonSelector),b);
   if(i>=0&&i<4096)packet.push(i);
 }
 function buttonPoint(index,side,x,y){
   const b=doc.querySelectorAll(buttonSelector)[index];
   if(!b||b.disabled||b.closest('a,[inert],[hidden],[data-lounge-link]'))return null;
   if(buttonFor(hit(x,y))===b)return [x,y];
   const rect=b.getBoundingClientRect(),cx=rect.left+rect.width*.5,cy=rect.top+rect.height*.5;
   const half=w.innerWidth/2;
   if(!(rect.width>0&&rect.height>0&&cx>=side*half&&cx<(side+1)*half&&cy>=0&&cy<w.innerHeight))return null;
   if(Math.abs(cx-x)>half*.26||Math.abs(cy-y)>w.innerHeight*.3||!b.contains(hit(cx,cy)))return null;
   return [cx,cy];
 }
 const cancelled=new Set();
 function pointer(e){
  if(!e.isTrusted||replayed.has(e))return;
  if(e.type==='pointerleave'&&e.target!==doc.documentElement)return;
  // The connection dialog belongs to the physical screen that opened it.
  if(e.composedPath?.().some(n=>n.hasAttribute?.('data-lounge-link')))return;
  if(e.type==='pointerdown')unlock();
  if(e.type==='click'&&e.target?.closest?.('a[download]'))return;
  e.stopImmediatePropagation();
  if(e.type==='click'&&!e.target?.closest?.('input[type=range]'))e.preventDefault();
  const pid=Math.abs(e.pointerId||0)%65536;
  if(e.type==='pointerdown')cancelled.delete(pid);
  else if(cancelled.has(pid)){
    // Ignore the compatibility click following a drag cancelled by a reflow.
    if(e.type==='click'){cancelled.delete(pid);e.preventDefault()}
    if(e.type!=='pointermove'||e.buttons)return;
  }
  const p=['p',seat,e.type,pid,xWire(e.clientX),yWire(e.clientY),
    types.includes(e.pointerType)?e.pointerType:'mouse',e.buttons&3,e.isPrimary?1:0,clamp(e.button,-1,2)];
  if(e.type==='pointermove'){
    moves.set(pid,p);return;
  }
  annotate(p,e.target);
  if(moves.has(pid)){send(moves.get(pid));moves.delete(pid)}
  if(e.type==='pointerdown')held.set(pid,p);
  if(e.type==='pointerup'||e.type==='pointercancel')held.delete(pid);
  send(p);
 }
 for(const type of points)on(w,type,pointer);
 on(w,'pointerrawupdate',e=>{if(e.isTrusted)e.stopImmediatePropagation()},true);
 on(w,'wheel',e=>{
   if(!e.isTrusted)return;
   const p=['w',seat,xWire(e.clientX),yWire(e.clientY),clamp(e.deltaX,-2400,2400),clamp(e.deltaY,-2400,2400)];
   if(valid(p)){send(p);e.stopImmediatePropagation()}
 },true);
 // Native sliders/scroll containers still behave locally. Replicate their values.
 const ranges=()=>doc.querySelectorAll('input[type=range],input[type=checkbox]');
 for(const t of ['input','change'])on(w,t,e=>{
   if(!e.isTrusted||!e.target?.matches?.('input[type=range],input[type=checkbox]'))return;
   const a=e.target,check=a.type==='checkbox',i=Array.from(ranges()).indexOf(a);
   const p=['r',seat,check?1:0,i,check?+a.checked:a.valueAsNumber,t==='change'?1:0];
   if(valid(p)){e.stopImmediatePropagation();send(p)}
 });
 on(doc,'scroll',e=>{
   const a=e.target;
   if(a===doc||!a?.tagName||!view.live||!a.clientHeight)return;
   const old=scrolling.get(a);
   if(old&&old[0]===a.scrollLeft&&old[1]===a.scrollTop)return;
   const i=Array.from(doc.getElementsByTagName('*')).indexOf(a);
   const p=['s',seat,i,a.scrollLeft,a.scrollTop,0];
   if(valid(p))send(p);
 },true);
 for(const type of ['keydown','keyup'])on(w,type,e=>{
   if(!e.isTrusted||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||!keyboard.test(e.code))return;
   if(e.target?.matches?.('input:not([type=range]),textarea,[contenteditable=true]'))return;
   e.stopImmediatePropagation();e.preventDefault();
   const p=['k',seat,e.code,type==='keydown'?1:0,+e.repeat,+e.shiftKey];
   if(p[3]){keys.set(e.code,p);unlock()}else keys.delete(e.code);
   send(p);
 });
 // Browsers do not assign capture to synthetic pointer IDs. Model capture
 // inside this frame only, so concurrent touches on both halves do not clash.
 const proto=w.Element.prototype;
 for(const prop of ['setPointerCapture','hasPointerCapture','releasePointerCapture']){
  const native=proto[prop];
  proto[prop]=function(n){
   if(n<100000||n>=231072)return native?.call(this,n);
   if(prop==='setPointerCapture')captures.set(n,this);
   else if(prop==='hasPointerCapture')return captures.get(n)===this;
   else if(captures.get(n)===this)captures.delete(n);
  };
 }
 const padIds=['Standard Gamepad','DualSense Wireless Controller','Xbox Wireless Controller'];
 function emulate(){
  const all=pads[0].length&&pads[1].length?[pads[0][0],pads[1][0]]:pads[0].concat(pads[1]);
  return all.map(([style,axes,buttons],i)=>({id:padIds[style],mapping:'standard',connected:true,index:i,axes,
    timestamp:view.time,buttons:buttons.map(value=>({value,pressed:value>.48,touched:value>.01}))}));
 }
 try{
  if(navigator.getGamepads){
    nativeScan=navigator.getGamepads.bind(navigator);
    Object.defineProperty(w.navigator,'getGamepads',{value:emulate,configurable:true});
  }
 }catch{nativeScan=null}
 const round=n=>Math.round(clamp(n||0,-1,1)*100)/100;
 function sample(){
  if(destroyed)return;
  for(const p of moves.values())send(p);moves.clear();
  if(!nativeScan)return;
  try{
   let list=Array.from(nativeScan()||[]).filter(p=>p?.connected&&p.buttons?.length).slice(0,2);
   if(view.shared&&list.length)list=list.slice(seat,seat+1);
   const p=list.map(a=>[/054c|Dual|PlayStation/i.test(a.id)?1:/Xbox|045e/i.test(a.id)?2:0,
    Array.from(a.axes).slice(0,8).map(round),Array.from(a.buttons).slice(0,20).map(b=>round(b.value||+b.pressed))]);
   const key=JSON.stringify(p);
   if(key!==padKey){padKey=key;send(['g',seat,p])}
  }catch{}
 }
 // Canvas games can have different safe widths while only one
 // car browser has hidden its dock. The top row is anchored to the panel's
 // right edge, while Lico Rico's title controls are centred. Preserve
 // those offsets instead of replaying a tap on a neighbouring camera button.
 function localPoint(side,u,v){
   const from=view.peerPane,to=w.innerWidth/2;
   if(side===seat||!from||from===to||view.key!=='five'&&view.key!=='beat')return [u*rx(),v*ry()];
   const offset=(u-side*960)*from/960,edge=from-offset;
   let x=offset*to/from,y=v;
   if(v<67&&edge<238)x=to-edge;
   else if(view.key==='five'&&w.CarArcade?.menuReady){
     // The stage picker drops a row below 1276 design units.
     const sourceY=from<957?164.25:102;
     if(edge<168&&Math.abs(v-sourceY)<26){x=to-edge;y+=(to<957?164.25:102)-sourceY}
     else x=to/2+(offset-from/2);
   }
   return [side*to+clamp(x,.01,to-.01),y*ry()];
 }
 function deliver(p,time){
  const [op,s,t,index,u,v,type,buttons,primary,button]=p;
  let [x,y]=op==='p'?localPoint(s,u,v):[u,v];
  if(op==='p'&&s!==seat&&view.actionHints&&p.length===11&&!captures.has(id(s,index))){
    const point=buttonPoint(p[10],s,x,y);
    if(point)[x,y]=point;
  }
  const init={bubbles:true,cancelable:true,composed:true,view:w};
  if(op==='p'){
   const pid=id(s,index),before=lastPoint.get(pid),target=captures.get(pid)||hit(x,y);
   if(target?.closest?.('a[href],input[type=file],input[type=password],textarea'))return;
   const props={...init,clientX:x,clientY:y,pointerId:pid,pointerType:type,buttons,button,
     pressure:buttons?.5:0,isPrimary:!!primary,detail:t==='click'?1:0,
     movementX:before?x-before[0]:0,movementY:before?y-before[1]:0};
   if(t==='pointermove'||t==='pointerdown')lastPoint.set(pid,[x,y]);
   dispatch(target,new w.PointerEvent(t,props),time);
   if(t==='pointerup'||t==='pointercancel'||t==='pointerleave'){
     lastPoint.delete(pid);captures.delete(pid);
   }
  }else if(op==='k'){
   const key=t==='Space'?' ':t.startsWith('Key')?(y?t.slice(3):t.slice(3).toLowerCase()):t.startsWith('Digit')?t.slice(5):t;
   dispatch(doc.body,new w.KeyboardEvent(index?'keydown':'keyup',{...init,key,code:t,repeat:!!x,shiftKey:!!y}),time);
  }else if(op==='w'){
   dispatch(hit(t*rx(),index*ry()),new w.WheelEvent('wheel',{...init,clientX:t*rx(),clientY:index*ry(),deltaX:x,deltaY:y}),time);
  }else if(op==='g'){
   const change=pads[s].length!==t.length;
   pads[s]=t;
   if(change)w.dispatchEvent(new w.Event(t.length?'gamepadconnected':'gamepaddisconnected'));
  }else if(op==='r'){
   const a=ranges()[index];if(!a||t!==+(a.type==='checkbox'))return;
   if(t)a.checked=!!x;else a.value=String(x);
   dispatch(a,new w.Event(y?'change':'input',init),time);
  }else if(op==='s'&&s!==seat){
   const a=doc.getElementsByTagName('*')[t];if(!a||!a.clientHeight)return;
   a.scrollLeft=index;a.scrollTop=x;scrolling.set(a,[a.scrollLeft,a.scrollTop]);
  }
 }
 function releasePointers(){
   // A resize can move controls out from under a held finger. The queued
   // press may still be in flight, so never repurpose its packet in place.
   for(const p of held.values()){
     if(cancelled.size>=128)cancelled.delete(cancelled.values().next().value);
     cancelled.add(p[3]);
     const cancel=p.slice(0,10);
     cancel[2]='pointercancel';cancel[7]=0;send(cancel);
   }
   held.clear();moves.clear();
 }
 function release(){
   releasePointers();
   for(const p of keys.values()){const up=p.slice();up[3]=0;send(up)}
   keys.clear();padKey='';
 }
 return {sample,release,deliver,destroy(){destroyed=true;for(const f of disposers)f();captures.clear();moves.clear()}};
}
window.TwinControls=Object.freeze({valid,bind});
})();
