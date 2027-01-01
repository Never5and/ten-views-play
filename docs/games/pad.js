/* Standard Xbox / DualSense mapping. The current game owns its controller
   while the frame is active. Only the shelf and its dialogs use these keys. */
(function(){
'use strict';
if(window.HallRoutes?.proof)return;
if(typeof navigator.getGamepads!=='function')return;
const $=s=>document.querySelector(s);
let last=[],next=0,held='',point=null,enabled=false;
function mark(el){
  point?.classList.remove('pad-focus');
  point=el;
  if(!el)return;
  el.classList.add('pad-focus');
  el.focus({preventScroll:true});
  el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
}
function spatial(nodes,direction){
  let near=null,score=Infinity;
  const rc=point.getBoundingClientRect(),x=rc.left+rc.width/2,y=rc.top+rc.height/2;
  const horiz=direction==='l'||direction==='r',sign=['l','u'].includes(direction)?-1:1;
  for(const el of nodes){
    if(el===point)continue;
    const r=el.getBoundingClientRect(),dx=r.left+r.width/2-x,dy=r.top+r.height/2-y;
    const ahead=(horiz?dx:dy)*sign,cross=Math.abs(horiz?dy:dx);
    if(ahead<3)continue;
    const cost=ahead+cross*2+cross*cross/Math.max(16,Math.abs(ahead));
    if(cost<score){score=cost;near=el}
  }
  return near;
}
function tick(now){
  const d=$('dialog[open]'),theater=$('#theater');
  const live=!!d||theater.hidden;
  let pads=[];
  try{pads=Array.from(navigator.getGamepads()).filter(p=>p?.connected&&p.buttons.length>=10)}catch{return}
  const x=pads.find(p=>p.buttons.some(b=>b.pressed)||p.axes.some(n=>Math.abs(n)>.5))||pads[0];
  if(!x){if(enabled){enabled=false;mark(null);last=[]}return}
  const b=Array.from(x.buttons,k=>k.pressed||k.value>.55);
  const tap=i=>b[i]&&!last[i];
  const direction=b[12]||x.axes[1]<-.58?'u':b[13]||x.axes[1]>.58?'d':b[14]||x.axes[0]<-.58?'l':b[15]||x.axes[0]>.58?'r':'';
  const change=!!direction&&(held!==direction||now>next);
  if(change)next=now+(held===direction?140:355);
  held=direction;
  if(!live||(!change&&!b.some((_,i)=>tap(i)))){last=b;return}
  const items=[...(d||document).querySelectorAll(d?'button,a[href]':'#connect-lobby,.brand .share,.filters button,article .cover')].filter(el=>el.offsetWidth&&el.offsetHeight&&!el.disabled&&!el.hidden);
  const first=d?.id==='linker'?$('#joined').hidden?$('#link-now').disabled?$('#digits button'):$('#link-now'):$('#continue'):d?$('#link'):$('article:not([hidden]) .cover');
  if(!enabled){enabled=true}
  if(!items.includes(point))mark(items.includes(first)?first:items[0]);
  if(tap(1)){if(d)d.close();else mark($('article:not([hidden]) .cover'))}
  else if(tap(9)&&!d)$('#connect-lobby').click();
  else if(tap(4)||tap(5)){
    if(d?.id==='linker'){(tap(4)?$('#seat-left'):$('#seat-right')).click();mark(tap(4)?$('#link-now'):$('#digits button'))}
    else if(!d){
      const tabs=[...document.querySelectorAll('[data-group]')],i=tabs.findIndex(t=>t.getAttribute('aria-pressed')==='true');
      if(!tabs.length)return;
      const chosen=tabs[(i+(tap(4)?-1:1)+tabs.length)%tabs.length];chosen.click();
      mark($('article:not([hidden]) .cover')||chosen);
    }
  }else if(tap(0)&&point){
    point.click();
    if(d?.id==='linker'&&$('#pin').value.length===4&&point.closest('#digits'))mark($('#link-now'));
  }else if(tap(2)&&!d&&point?.closest('article'))point.closest('article').querySelector('[data-kind=cover]').click();
  else if(change&&point)mark(spatial(items,direction)||point);
  last=b;
}
setInterval(()=>{if(!document.hidden)tick(performance.now())},42);
document.addEventListener('pointerdown',()=>mark(null),true);
})();
