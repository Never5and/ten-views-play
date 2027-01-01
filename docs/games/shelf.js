/* The DOM order is editorial. The online protocol always uses the game's immutable key. */
'use strict'
const $=s=>document.querySelector(s),dialog=$('#preview'),list=$('#list')
let group='all',tag='',current=0,library
const source=window.HallRoutes,book=window.HallCatalog
const names=new Map(games.map((g,i)=>[g.k,{g,i}]))
const canon='n5.shelf.v1'
const tagBox=$('#tag-filter')
const labelFor=(dat,k)=>dat.tags.find(t=>t.id===k)
function element(name,cls,text){
 const x=document.createElement(name)
 if(cls)x.className=cls
 if(text!==undefined)x.textContent=text
 return x
}
function bindLink(a,g){
 a.href=source.get(g).href;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label','打开'+g.name)
}
function buildCard(entry,pos){
 const {g,i}=names.get(entry.id)
 g.name=entry.title;g.sub=entry.subtitle
 const card=element('article')
 card.dataset.id=g.k
 const cover=element('a','cover'),pic=element('img')
 bindLink(cover,g);pic.alt='';pic.decoding='async'
 if(pos>5)pic.loading='lazy'
 pic.src=g.thumb||g.cover;cover.append(pic)
 const line=element('div','line'),meta=element('div','meta'),title=element('h2'),a=element('a','',g.name)
 bindLink(a,g);title.append(a);meta.append(title)
 if(g.sub)meta.append(element('p','',g.sub))
 const tools=element('div','tools')
 for(const [kind,icon,hint,aria]of [['cover','zoom','放大主界面','查看'+g.name+'的主界面'],['qr','code','扫码玩','显示'+g.name+'的二维码']]){
  const b=element('button');b.dataset.kind=kind;b.title=hint;b.setAttribute('aria-label',aria)
  b.innerHTML='<svg class="icon" aria-hidden="true"><use href="#'+icon+'"/></svg>'
  b.onclick=()=>{current=i;show(kind);dialog.showModal();dialog.scrollTop=0}
  tools.append(b)
 }
 line.append(meta,tools);card.append(cover,line)
 if(entry.tags.length){
  const labels=element('div','shelf-labels')
  for(const v of entry.tags){
   const t=labelFor(library,v),button=element('button','shelf-pill tone-'+t.color,t.name)
   button.dataset.label=v;button.setAttribute('aria-label','筛选标签 '+t.name)
   button.onclick=()=>{group='all';tag=tag===v?'':v;tagBox.value=tag;$('#search').value='';filter();$('.filters').scrollIntoView({block:'nearest'})}
   labels.append(button)
  }
  card.append(labels)
 }
 return card
}
function render(data){
 if(!data||book.same(data,library))return
 library=data
 const visible=library.games.filter(x=>x.visible)
 const cats=[{id:'all',name:'全部'},...library.categories]
 const block=$('.filters')
 block.replaceChildren()
 if(!cats.some(c=>c.id===group&&visible.some(g=>g.category===c.id)))group='all'
 for(const c of cats){
  const n=visible.filter(g=>c.id==='all'||g.category===c.id).length
  if(!n)continue
  const b=element('button','',c.name)
  b.dataset.group=c.id;b.append(element('small','',n))
  b.onclick=()=>{group=c.id;filter();b.scrollIntoView({block:'nearest',inline:'nearest'})}
  block.append(b)
 }
 tagBox.replaceChildren(new Option('全部标签',''))
 for(const t of library.tags){
  if(visible.some(g=>g.tags.includes(t.id)))tagBox.add(new Option(t.name,t.id))
 }
 tagBox.value=tag;tag=tagBox.value||'';tagBox.value=tag
 tagBox.parentElement.hidden=tagBox.options.length===1
 list.replaceChildren(...visible.map(buildCard))
 list.setAttribute('aria-busy','false')
 filter()
}
function filter(){
 let count=0
 const find=$('#search').value
 for(const card of list.children){
   const g=library.games.find(x=>x.id===card.dataset.id)
   const hit=(group==='all'||g.category===group)&&(!tag||g.tags.includes(tag))&&book.matches(library,g,find)
   card.hidden=!hit
   if(hit)count++
   for(const btn of card.querySelectorAll('[data-label]'))btn.setAttribute('aria-pressed',String(btn.dataset.label===tag))
 }
 for(const btn of document.querySelectorAll('[data-group]'))btn.setAttribute('aria-pressed',String(btn.dataset.group===group))
 $('#empty').hidden=!!count;tagBox.classList.toggle('picked',!!tag)
}
tagBox.onchange=()=>{tag=tagBox.value;filter()}
$('#search').oninput=()=>{if(library)filter()}
$('#clear-filter').onclick=()=>{group='all';tag=tagBox.value='';$('#search').value='';filter()}
const qrSrc=g=>source.atMirror&&g.k==='western'?'qr/western-wb.png':source.enabled?g.qr+'?v=shelf1':g.qr
function show(type){
 const g=games[current],url=source.get(g).href
 dialog.querySelector('.row').hidden=false
 $('#link').removeAttribute('download')
 $('#link').firstChild.nodeValue=g.group===3?'打开体验':'开始游戏'
 dialog.classList.toggle('isQR',type==='qr')
 $('#title').textContent=g.name
 $('#link').href=url
 $('#address').textContent=url
 $('#address').hidden=type!=='qr'
 $('#detail').src=type==='qr'?qrSrc(g):g[type]
 $('#detail').alt=g.name+({wide:'大连屏主菜单',cover:'主菜单',qr:'试玩二维码'})[type]
 for(const el of document.querySelectorAll('[data-view]'))el.setAttribute('aria-pressed',String(el.dataset.view===type))
}
function apply(next){
 if(dialog.open){dialog.addEventListener('close',()=>apply(next),{once:true});return}
 if(library&&!$('#theater').hidden){
  const watcher=new MutationObserver(()=>{if($('#theater').hidden){watcher.disconnect();apply(next)}})
  watcher.observe($('#theater'),{attributes:true,attributeFilter:['hidden']});return
 }
 render(next)
}
async function refreshBooks(){
 const controller=typeof AbortController!=='undefined'?new AbortController():null
 const timeout=setTimeout(()=>controller?.abort(),6500)
 try{
  const dest=new URL('catalog.json',location.href)
  // Keep every navigation and game resource on the mirror. Only the
  // published ordering is refreshed in the background from the editor.
  if(source.atMirror)dest.href=source.primary+'/ten-views-play/games/catalog.json'
  dest.searchParams.set('v',Math.floor(Date.now()/120000))
  const r=await fetch(dest,{cache:'no-store',credentials:'omit',signal:controller?.signal})
  if(!r.ok)throw Error('目录加载失败')
  const data=book.validate(await r.json())
  try{localStorage.setItem(canon,JSON.stringify(data))}catch{}
  apply(data)
 }catch{if(!library)render(cached())}
 finally{clearTimeout(timeout)}
}
function cached(){
 try{return book.validate(JSON.parse(localStorage.getItem(canon)))}catch{return book.defaults()}
}
if(source.proof){
 document.documentElement.classList.add('draft-preview')
 document.addEventListener('click',e=>{
   if(e.target.closest('a,#connect-lobby,#choose-car,.share')){e.preventDefault();e.stopImmediatePropagation()}
 },true)
 window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='preview-library')return
  try{render(book.validate(e.data.value));parent.postMessage({type:'preview-rendered'},location.origin)}catch{}
 })
 parent.postMessage({type:'preview-ready'},location.origin)
}else{
 if(source.atMirror)render(cached())
 else setTimeout(()=>{if(!library)render(cached())},1350)
 refreshBooks()
 let stamp=Date.now()
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&Date.now()-stamp>90000&&$('#theater').hidden){
   stamp=Date.now();refreshBooks()
  }
 })
}

/* Compose the poster from the current visible catalog. All images are shipped locally. */
async function exportPoster(evt){
 if(!evt.currentTarget.hasAttribute('download')||!library||!source.enabled)return
 evt.preventDefault()
 const el=evt.currentTarget
 if(el.getAttribute('aria-busy')==='true')return
 el.setAttribute('aria-busy','true')
 const data=library,items=[{name:'游戏厅',pic:source.atMirror?'qr/hall-wb.png':hubCode,sub:'选年款，或选择手机、PC'},...data.games.filter(g=>g.visible).map(g=>({name:g.title,pic:qrSrc(names.get(g.id).g),sub:g.subtitle}))]
 try{
  const images=await Promise.all(items.map(item=>new Promise((ok,fail)=>{
    const i=new Image();i.onload=()=>ok(i);i.onerror=fail;i.src=item.pic
  })))
  const c=document.createElement('canvas'),ctx=c.getContext('2d')
  const cols=items.length<6?2:items.length<=9?3:4,W=414,H=490,p=22
  c.width=W*cols+p;c.height=H*Math.ceil(items.length/cols)+240
  ctx.fillStyle='#f7f6f0';ctx.fillRect(0,0,c.width,c.height)
  function line(text,x,y,size,color,max,width=700){
    ctx.fillStyle=color;ctx.font=width+' '+size+'px "Microsoft YaHei",system-ui,sans-serif'
    let str=text
    if(ctx.measureText(text).width>max){
      const parts=[...text];while(parts.length&&ctx.measureText(parts.join('')+'…').width>max)parts.pop()
      str=parts.join('')+'…'
    }
    ctx.fillText(str,x,y)
  }
  line('拉少年下水 · 游戏厅',38,76,48,'#172342',c.width-82,900)
  line('扫码进入游戏　请安全驻车后体验',40,129,24,'#556178',c.width-82)
  images.forEach((pic,i)=>{
   const x=p+i%cols*W,y=172+Math.floor(i/cols)*H
   ctx.fillStyle=i?'#ffffff':'#e8edff';ctx.fillRect(x,y,W-p,H-p)
   line(items[i].name,x+25,y+50,27,'#172342',W-p-50)
   ctx.imageSmoothingEnabled=false;ctx.drawImage(pic,x+(W-p-336)/2,y+70,336,336)
   line(items[i].sub,x+25,y+439,19,'#47546c',W-p-50,550)
  })
  const blob=await new Promise(ok=>c.toBlob(ok,'image/png'))
  if(!blob)throw Error('QR')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download='扫码游戏厅.png';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5500)
 }catch{$('#address').textContent='二维码暂时没有加载完成，请重试。'}
 finally{el.removeAttribute('aria-busy')}
}
$('#link').addEventListener('click',exportPoster)
