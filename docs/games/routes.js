/* Keep every paired title inside its existing shelf and preserve save slots. */
(function(){
 'use strict'
 const remote='https://a59a07b6183bd1a9b.app.workbuddy.host',key='SQBIPW2JK6',paths={"arc":"/ten-views-play/","tofu":"/","music":"/vibe2/","howl":"/howl/","beat":"/beat-party/","road":"/last-road-2026/","wind":"/windvale-duel/","dash":"/twin-dash/","roll":"/orchard/","forest":"/forest-letters-mega/","tv":"/oddtv-twin/","studio":"/afterimage-studio/","g1":"/ten-views-play/play/01.html","g2":"/ten-views-play/play/02.html","g3":"/ten-views-play/play/03.html","g4":"/ten-views-play/play/04.html","g5":"/ten-views-play/play/05.html","g6":"/ten-views-play/play/06.html","g7":"/ten-views-play/play/07.html","g8":"/ten-views-play/play/08.html","g9":"/ten-views-play/play/09.html","g10":"/ten-views-play/play/10.html","lite":"/twin-dash/lite/","five":"/lico/five/","valley":"/lico/valley/"}
 // A WorkBuddy installation has a complete local tree, including the
 // duel. It never launches a github.io page or the GitHub bridge.
 const primary='https://never5and.github.io',base='/ten-views-play/games/'
 const atMirror=location.origin===remote,atPublic=location.origin===primary
 const local=document.documentElement.dataset.edition==='local'
 const proof=window.parent!==window&&new URL(location.href).searchParams.has('desk-preview')
 const enabled=!local&&!proof&&(atMirror||atPublic)
 paths.western='/lixiang-western-duel/'
 const pass=atMirror?(new URL(location.href).searchParams.get('sharecode')||key):key
 function cloud(path){
   const u=new URL(path,remote)
   u.searchParams.set('sharecode',pass)
   return u
 }
 // Only a GitHub visit needs to check the mirror. A WorkBuddy visit never
 // leaves that host, even when the connection is interrupted.
 let mirrorReady=atMirror
 async function checkEdition(){
   if(!atPublic||!enabled||!window.fetch||!window.AbortController)return
   const request=new AbortController(),timer=setTimeout(()=>request.abort(),5500)
   try{
     const u=cloud(base+'bridge.html')
     u.searchParams.set('v','quality1')
     const file=await fetch(u.href,{mode:'cors',credentials:'omit',cache:'no-cache',redirect:'error',referrerPolicy:'no-referrer',signal:request.signal})
     if(!file.ok)return
     const version=await file.text()
     if(!version.includes('name="n5-edition" content="quality1"'))return
     mirrorReady=true
     window.dispatchEvent(new Event('n5-mirror-ready'))
   }catch{}finally{clearTimeout(timer)}
 }
 checkEdition()
 function get(g,paired=false){
   const path=paths[g.k]
   if(path&&enabled&&mirrorReady&&(!paired||atMirror))return cloud(path)
   const target=new URL(g.url,location.href)
   // Future local additions retain the host even before an alias is supplied.
   return atMirror&&enabled?cloud(target.pathname):target
 }
 function film(music,part){
   const u=new URL(part+'/',music)
   if(atMirror)u.searchParams.set('sharecode',pass)
   return u
 }
 const bridge=base+'bridge.html'
 function frame(run,k){
   if(!atPublic||!enabled||!mirrorReady||!window.crypto?.subtle||!window.fetch||!window.TextDecoder||!window.AbortController)return run.href
   const u=new URL(bridge,location.origin)
   u.searchParams.set('v','quality1')
   u.searchParams.set('title',k)
   for(const p of ['vehicle','perf'])if(run.searchParams.has(p))u.searchParams.set(p,run.searchParams.get(p))
   return u.href
 }
 window.HallRoutes=Object.freeze({atMirror,local,primary,remote,enabled,proof,get,film,cloud,frame,bridge,get currentMirror(){return mirrorReady},
   share:atMirror?cloud(base).href:primary+base,paired:g=>get(g,true)})
})()
