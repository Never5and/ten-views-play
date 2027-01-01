/* Loaded by the same-origin lobby, after the original landscape viewer.
   Use its JoinedScreens instance, including its lens, clock and touch logic. */
(function(){
 'use strict';
 if(parent===window||location.origin!==parent.location.origin||new URLSearchParams(location.search).get('hall')!=='2')return;
 function readyToJoin(){
   if(!loaded||lost){requestAnimationFrame(readyToJoin);return}
   parent.Never5andLounge.register(window,'howl',channel=>{
     if(!channel.active||duet.linked)return;
     const seat=channel.seat;
     const wire=new WindowLink(seat,channel.code,()=>{},()=>{},packet=>duet.read(packet),()=>channel.close());
     duet.seat=seat;
     duet.wire=wire;
     wire.link='hall';
     wire.send=msg=>{if(!wire.ended)channel.send(msg)};
     wire.close=()=>{if(wire.ended)return;wire.ended=true;clearInterval(wire.timer);channel.close()};
     channel.onmessage=m=>wire.deliver(m);
     wire.timer=setInterval(()=>{if(channel.active)wire.send({k:'pulse',at:performance.now()});else clearInterval(wire.timer)},540);
     duet.begin(channel.path==='同机直连'?'bc':'rtc');
     $('pairButton').addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();channel.menu()},{capture:true});
   });
 }
 readyToJoin();
})();
