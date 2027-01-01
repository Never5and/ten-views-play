(function(){
 'use strict'
 const B=window.HallCatalog,S=window.HallService
 if(window!==top){document.body.textContent='请在独立窗口中打开管理后台。';return}
 const $=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>Array.from(r.querySelectorAll(s))
 const esc=t=>String(t??'').replace(/[&"'<>]/g,c=>({'&':'&amp;','"':'&quot;',"'":'&#39;','<':'&lt;','>':'&gt;'}[c]))
 const icon=(name,cls='')=>'<svg class="i '+cls+'" viewBox="0 0 24 24" aria-hidden="true"><use href="icons.svg#'+name+'"></use></svg>'
 const btn=(a,ico,txt='',cls='button',attrs='')=>'<button type="button" class="'+cls+'" data-act="'+a+'" '+attrs+'>'+(ico?icon(ico):'')+esc(txt)+'</button>'
 const label=t=>'title="'+esc(t)+'" aria-label="'+esc(t)+'"'
 const ib=(a,ico,title,cls='icon-btn',attrs='')=>btn(a,ico,'',cls,label(title)+' '+attrs)
 const pair=()=>window.DeskLink
 const selected=new Set(),past=[],future=[],events={}
 const id=prefix=>prefix+Array.from(crypto.getRandomValues(new Uint8Array(7)),n=>n.toString(16).padStart(2,'0')).join('')
 const versionKey='hall.editor.review.v1',writer=id('w')
 const view={page:'games',base:B.defaults(),data:B.defaults(),live:null,sha:'',syncing:true,online:false,storage:true,
  warning:'',pending:null,time:0,other:false,busy:false,test:false,displayed:[],notice:'',published:''}
 const info={games:['游戏列表','拖动左侧手柄调整展示顺序，发布后玩家可见。'],categories:['分类管理','分类按这里的顺序展示，暂时没有上架游戏的分类会自动收起。'],tags:['标签管理','用标签标记玩法和特色，玩家可在大厅点选筛选。'],history:['发布记录','可将最近 20 次发布中的任意版本恢复为草稿。']}
 const dirty=()=>!B.same(view.base,view.data)
 const conflict=()=>!!view.live&&!B.same(view.base,view.live.data)&&!B.same(view.data,view.live.data)
 const filtered=()=>!!($('#find').value.trim()||$('#category').value||$('#label').value||$('#state').value)
 const category=id=>view.data.categories.find(v=>v.id===id)
 const tag=id=>view.data.tags.find(v=>v.id===id)
 const chip=t=>'<span class="chip tone-'+t.color+'">'+esc(t.name)+'</span>'
 const countFor=(kind,id)=>view.data.games.filter(g=>kind==='categories'?g.category===id:g.tags.includes(id))
 const opts=(items,selected,empty)=>((empty?'<option value="">'+esc(empty)+'</option>':'')+items.map(t=>'<option value="'+t.id+'"'+(selected===t.id?' selected':'')+'>'+esc(t.name)+'</option>').join(''))
 const fmt=(value,short=false)=>new Date(value).toLocaleString('zh-CN',{...(!short&&{year:'numeric',month:'2-digit',day:'2-digit'}),hour:'2-digit',minute:'2-digit',hour12:false})
 const preview=$('#review'),pop=$('#popover'),modal=$('#modal')
 let timer,returnTo=null,onSave=null,onDismiss=null
 function toast(message,error=false){
  const t=$('#toast')
  clearTimeout(timer);t.hidden=false;t.classList.toggle('bad',error)
  t.innerHTML=icon(error?'CircleAlert':'CircleCheck')+'<span>'+esc(message)+'</span>'
  timer=setTimeout(()=>{t.hidden=true},error?4700:2450)
 }
 function hide(){pop.hidden=true;pop.replaceChildren()}
 function menu(anchor,body){
  if(!pop.hidden&&returnTo===anchor){hide();return}
  hide();returnTo=anchor;pop.innerHTML=body;pop.hidden=false
  const r=anchor.getBoundingClientRect(),b=pop.getBoundingClientRect()
  pop.style.left=Math.max(8,Math.min(innerWidth-b.width-8,r.right-b.width))+'px'
  pop.style.top=Math.max(6,Math.min(innerHeight-b.height-9,r.bottom+5+b.height<innerHeight?r.bottom+5:r.top-b.height-5))+'px'
  if(anchor.matches(':focus-visible'))$('button:not([disabled])',pop)?.focus({preventScroll:true})
 }
 function showError(message){
  if(!modal.open)return toast(message,true)
  const x=$('[data-error]',modal)
  if(!x)return toast(message,true)
  x.textContent=message;x.hidden=false;x.scrollIntoView({block:'nearest'})
 }
 function busy(yes){
  view.busy=yes
  for(const b of all('button,input,select',modal)){
   if(yes){if(!b.disabled)b.dataset.pause='1';b.disabled=true}
   else if(b.dataset.pause){b.disabled=false;delete b.dataset.pause}
  }
  modal.setAttribute('aria-busy',String(yes))
  status()
 }
 function dismiss(){
  if(view.busy)return
  const fn=onDismiss;onDismiss=onSave=null
  if(modal.open)modal.close()
  modal.replaceChildren()
  if(fn)fn()
 }
 function dialog(o){
  if(view.busy)return
  hide()
  if(modal.open)dismiss()
  modal.className=o.cls||''
  modal.innerHTML='<form id="modal-form" autocomplete="off"><div class="modal-head"><h2 id="modal-title">'+(o.icon?icon(o.icon):'')+esc(o.title)+'</h2>'+ib('close','X','关闭')+'</div><div class="modal-body">'+o.html+'<div role="alert" data-error hidden></div></div>'+
   (o.foot===false?'':'<div class="modal-footer">'+(o.extra||'')+'<span class="push"></span>'+btn('close','',o.cancel||(o.ok?'取消':'关闭'))+(o.ok?'<button type="submit" class="button '+(o.danger?'danger':'primary')+'">'+(o.submitIcon?icon(o.submitIcon):'')+esc(o.ok)+'</button>':'')+'</div>')+'</form>'
  onDismiss=o.dismiss||null;onSave=o.save||null
  modal.showModal()
  $('form',modal).onsubmit=async e=>{
   e.preventDefault()
   if(!onSave||view.busy)return
   $('[data-error]',modal).hidden=true
   try{await onSave(new FormData(e.currentTarget))}catch(err){if(view.busy)busy(false);showError(err.message)}
  }
  if(o.focus)$(o.focus,modal)?.focus({preventScroll:true})
  return modal
 }
 function confirm(title,txt,ok,act,opt={}){
  return dialog({title,icon:opt.icon||'CircleHelp',html:'<p class="intro">'+esc(txt)+'</p>'+(opt.content||''),ok,danger:opt.danger,cancel:opt.cancel,save:async f=>{const res=await act(f);if(res!==false)dismiss()}})
 }
 function remembered(raw){
  if(!raw)return
  const rec=JSON.parse(raw)
  const base=B.validate(rec.base),data=B.validate(rec.data)
  return {data,base,sha:S.validId(rec.sha)?rec.sha:'',time:rec.time||0,writer:rec.writer||''}
 }
 function recover(){
  try{
   const rec=remembered(localStorage.getItem(versionKey))
   if(rec)Object.assign(view,{base:rec.base,data:rec.data,time:rec.time,sha:rec.sha})
  }catch{view.storage=false}
 }
 function persist(){
  if(view.other)return
  view.time=Date.now()
  try{
   localStorage.setItem(versionKey,JSON.stringify({data:view.data,base:view.base,sha:view.sha,time:view.time,writer}))
   view.storage=true
  }catch{view.storage=false}
 }
 function setBase(snapshot,reset=false){
  view.live=snapshot;view.online=true
  view.pending=null
  if(!dirty()||B.same(view.data,snapshot.data)||reset){
   const changed=!B.same(view.data,snapshot.data)
   view.base=B.copy(snapshot.data)
   view.data=B.copy(snapshot.data)
   view.sha=snapshot.sha
   if(changed||reset){past.length=future.length=0;selected.clear()}
  }else if(B.same(view.base,snapshot.data))view.sha=snapshot.sha
  if(snapshot.test)view.test=true
  if(!view.other)persist()
 }
 async function sync(silent=false){
  if(view.busy)return false
  if(view.syncing&&view.started)return false
  view.syncing=true;view.started=true;status()
  try{
   const result=await S.current()
   view.warning=''
   if((modal.open&&view.live&&modal.querySelector('[data-editor]'))||view.other){
    view.pending=result
   }else setBase(result)
   if(!silent)toast(conflict()?'已检测到线上新版':'已核对线上目录')
   return true
  }catch(e){
   view.online=false
   view.warning=e.message
   if(!view.live){
    try{
     const data=await S.pages()
     if(!dirty()&&!view.other){view.base=B.copy(data);view.data=data;view.sha=''}
     view.warning='已读取玩家版目录。发布前需要重新连接 GitHub。'
    }catch{view.warning='暂时无法核对线上版本，可先编辑并导出草稿。'}
   }
   if(!silent)toast(view.warning,true)
   return false
  }finally{view.syncing=false;render()}
 }
 function change(next,options={}){
  let data
  try{data=B.validate(next)}
  catch(e){showError(e.message);return false}
  if(B.same(data,view.data))return true
  past.push(view.data);if(past.length>80)past.shift()
  future.length=0
  view.data=data
  if(options.clear)selected.clear()
  persist();render()
  if(options.message)toast(options.message)
  if(options.focus)focusRow(options.focus)
  return true
 }
 const edit=(fn,options)=>{const d=B.copy(view.data);fn(d);return change(d,options)}
 function jump(direction){
  if(modal.open||preview.open||view.busy)return
  const [stack,other]=direction==='undo'?[past,future]:[future,past]
  if(!stack.length)return
  other.push(view.data);view.data=stack.pop()
  selected.clear();persist();render();toast(direction==='undo'?'已撤销':'已重做')
 }
 function status(){
  const has=dirty(),server=!!S.connected
  const state=view.busy?['LoaderCircle','正在处理']:view.syncing?['LoaderCircle','核对线上目录']:view.other?['CircleAlert','草稿冲突']:!view.storage?['TriangleAlert','未自动保存']:conflict()?['CircleAlert','线上有更新']:
    has?['CheckCheck','草稿已保存']:view.published?['Clock3','等待上线']:view.online?['CloudCheck','已同步']:['CloudUpload','仅本机']
  $('#status').innerHTML=icon(state[0])+esc(state[1])
  $('#hint').textContent=has&&view.page==='games'?(view.storage&&!view.other?'本机草稿已保存，发布后玩家可见。':'草稿未保存，请先备份。'):info[view.page][1]
  $('#status').title=has&&view.time&&view.storage&&!view.other?fmt(view.time)+' 已保存到本机，点击查看版本':'点击检查线上版本'
  $('#owner').innerHTML=esc(server?S.title():'发布账号')+'<small>'+(view.test?'测试环境':server?(S.desk?'电脑已连接':'已授权发布'):pair()?.active?'已连接电脑':'本机草稿')+'</small>'
  $('#account').classList.toggle('connected',server)
  const b=$('#publish')
  b.disabled=view.busy||view.syncing
  b.classList.toggle('dirty',has)
  const phrase=pair()?.guest?'发回电脑':'发布更改'
  b.innerHTML=pair()?.guest?icon('Send')+phrase:icon('CloudUpload')+'发布<span class="desk-only">更改</span>'
  $('[data-act=undo]').disabled=!past.length||view.busy
  $('[data-act=redo]').disabled=!future.length||view.busy
  document.body.classList.toggle("has-draft",has)
  const n=$('#notice')
  const option=view.other?['另一标签页更改了本机草稿。此页暂时停止自动保存。','resolve-tabs','查看草稿']:
   conflict()?['其他设备已更新大厅。请核对线上版本，避免覆盖更改。','resolve','核对更改']:
   !view.storage?['当前浏览器无法保存草稿，请在关闭前导出备份。','backup','导出草稿']:
   view.pending?['已读到另一个版本，请核对。','sync','核对版本']:
   view.warning?[view.warning,'sync','重新连接']:
   view.published?['已提交，正在等待游戏厅更新。','check-live','检查进度']:
   view.test?['本机测试环境，发布不会影响玩家。']:
   pair()?.note
  n.hidden=!option
  if(option){
   n.classList.toggle('info',!!(view.published||view.test||pair()?.note)&&!view.warning&&!conflict()&&!view.other)
   n.innerHTML=icon(n.classList.contains('info')?'BadgeInfo':'TriangleAlert')+'<span>'+esc(option[0])+'</span>'+(option[1]?btn(option[1],null,option[2],'link-btn'):'')
  }
 }
 function readGames(){
  const filter=$('#find').value,k=$('#category').value,t=$('#label').value,state=$('#state').value
  return view.data.games.filter(g=>B.matches(view.data,g,filter)&&(!k||g.category===k)&&(!t||g.tags.includes(t))&&(!state||(state==='show')===g.visible))
 }
 function resetFilters(){
  for(const s of ['#category','#label','#state','#find'])$(s).value=''
  selected.clear()
 }
 function ordinal(n){return String(n).padStart(2,'0')}
 function handle(name,disabled){
  return ib('grip','GripVertical',disabled?'清除筛选后拖动排序':'拖动'+name+'，或按 Alt 和上下键排序','grip',disabled?'disabled':'')
 }
 function gameRow(g){
  const n=view.data.games.indexOf(g)+1
  const title=esc(g.title),cat=category(g.category)
  const tags=g.tags.map(k=>chip(tag(k))).join('')||'<span class="muted">添加标签</span>'
  return '<div class="table-row game-row item'+(!g.visible?' dim':'')+(selected.has(g.id)?' marked':'')+'" role="listitem" data-key="'+g.id+'">'+
   '<label class="check"><input type="checkbox" class="row-check" aria-label="选择'+title+'" '+(selected.has(g.id)?'checked':'')+'></label>'+
   '<div class="rank">'+handle(g.title,filtered())+'<span>'+ordinal(n)+'</span></div>'+
   '<button class="item-game" data-act="edit" aria-label="编辑'+title+'"><img src="../'+B.titles[g.id].thumb+'" alt="" width="88" height="50"><span class="item-text"><b>'+title+'</b><small>'+esc(g.subtitle||'点击添加简介')+'</small></span></button>'+
   '<button class="item-cat" data-act="set-cat" aria-label="更改'+title+'的分类"><span>'+esc(cat.name)+'</span>'+icon('ChevronDown')+'</button>'+
   '<button class="item-tags" data-act="edit-tags" aria-label="编辑'+title+'的标签">'+tags+'</button>'+
   '<div class="vis"><button class="switch" type="button" role="switch" data-act="toggle" aria-checked="'+g.visible+'" '+label((g.visible?'隐藏':'上架')+g.title)+'></button></div>'+
   '<div class="row-end">'+ib('edit','Pencil','编辑'+g.title)+ib('more','Ellipsis','更多操作 · '+g.title)+'</div></div>'
 }
 function updateBatch(){
  const size=selected.size,count=view.displayed.length
  const selectAll=$('#all');selectAll.checked=!!size&&size===count;selectAll.indeterminate=!!size&&size<count;selectAll.disabled=!count
  const list=$('#batch');list.hidden=!size
  document.body.classList.toggle('batching',!!size)
  if(size)list.innerHTML='<b>已选 '+size+' 项</b>'+btn('bulk-cat','LayoutGrid','分类','batch-action')+
   btn('bulk-tags','Tags','标签','batch-action')+btn('bulk-show','Eye','上架','batch-action')+btn('bulk-hide','EyeOff','隐藏','batch-action')+
   ib('clear-selection','X','取消选择')
 }
 function renderGames(){
  $('#category').innerHTML=opts(view.data.categories,$('#category').value,'全部分类')
  $('#label').innerHTML=opts(view.data.tags,$('#label').value,'全部标签')
  const arr=readGames(),all=view.data.games.length,n=arr.length
  view.displayed=arr.map(g=>g.id)
  for(const key of selected)if(!view.displayed.includes(key))selected.delete(key)
  $('#subset').hidden=!filtered()
  if(filtered())$('#subset').innerHTML='<span>找到 '+n+' 款游戏 · 清除筛选后可拖动排序</span>'+btn('reset','X','清除筛选','link-btn')
  $('#rows').innerHTML=arr.map(gameRow).join('')||'<div class="empty">'+icon('Search')+'<b>未找到匹配的游戏</b>'+btn('reset',null,'清除筛选','link-btn')+'</div>'
  const live=view.data.games.filter(g=>g.visible).length
  $('#table-footer').innerHTML='<span>共 '+all+' 款游戏</span><span class="dot-count"><em></em>'+live+' 款已上架</span><span>'+(all-live)+' 款隐藏</span><span class="push"></span>'+btn('backup','FileJson','导入与导出','link-btn')
  updateBatch()
 }
 function names(kind){
  const list=view.data[kind],isTags=kind==='tags'
  const title=isTags?'标签':'分类'
  const row=(v,i)=>{
   const count=countFor(kind,v.id)
   const names=count.map(g=>esc(g.title)).join('、')
   return '<div class="tax-row item" role="listitem" data-key="'+v.id+'">'+
    '<div class="rank">'+handle(v.name,false)+'<span>'+ordinal(i+1)+'</span></div>'+
    '<button class="tax-name" data-act="edit">'+(isTags?chip(v):icon('FolderOpen')+'<b>'+esc(v.name)+'</b>')+'</button>'+
    '<div class="tax-info">'+(count.length?'<button data-act="browse" class="link-btn">'+count.length+' 款游戏'+icon('ChevronRight')+'</button>':'<span class="muted">暂未使用</span>')+
    '<span class="tax-list">'+names+'</span></div>'+
    '<div class="row-end">'+ib('edit','Pencil','编辑'+v.name)+ib('delete','Trash2','删除'+v.name,'icon-btn remove')+ib('more','Ellipsis','调整顺序 · '+v.name)+'</div></div>'
  }
  $('#'+kind).innerHTML='<div class="table"><div class="tax-row table-head"><span>顺序</span><span>'+title+'名称</span><span>关联游戏</span><span class="action-head">操作</span></div><div class="tax-items" role="list">'+
   (list.map(row).join('')||'<div class="empty">'+icon('Tags')+'<b>还没有标签</b>'+btn('add','Plus','新建标签')+'</div>')+
   '</div><div class="table-footer">拖动手柄可调整大厅中的'+title+'顺序</div></div>'
 }
 function render(){
  hide()
  const kind=view.page,records=kind==='history'
  $('#side-count').textContent=view.data.games.length
  $('#section-name').textContent=$('#heading').textContent=info[kind][0]
  $('#hint').textContent=info[kind][1]
  $('#total').hidden=records
  $('#total').textContent=view.data[kind]?.length||0
  $('.history-tools').hidden=records
  const b=$('#create')
  b.hidden=kind==='games'
  if(!b.hidden){b.dataset.act=records?'reload-log':'add';b.innerHTML=records?icon('RefreshCw')+'刷新记录':icon('Plus')+(kind==='tags'?'新建标签':'新建分类')}
  for(const x of all('[data-page]'))if(x.dataset.page===kind)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')
  for(const key in info)$('#'+key).hidden=key!==kind
  if(kind==='games')renderGames()
  else{
   selected.clear();updateBatch()
   if(!records)names(kind)
  }
  status()
 }
 function navigate(kind,filter=null){
  if(!info[kind])return
  selected.clear()
  view.page=kind
  if(kind==='games'){
   resetFilters()
   if(filter){
    $('#category').innerHTML=opts(view.data.categories,filter.category,'全部分类')
    $('#label').innerHTML=opts(view.data.tags,filter.tag,'全部标签')
   }
  }
  render()
  if(kind==='history')events['reload-log']()
  scrollTo(0,0)
 }
 const rowSelector=k=>'#'+view.page+' [data-key="'+k+'"]'
 const focusRow=k=>$(rowSelector(k))?.scrollIntoView({block:'nearest'})
 function move(k,to){
  const kind=view.page,arr=view.data[kind]
  if(!arr||kind==='games'&&filtered())return
  const n=arr.findIndex(g=>g.id===k)
  if(n<0||!Number.isInteger(to)||to===n||to<0||to>=arr.length)return
  edit(data=>{const v=data[kind].splice(n,1)[0];data[kind].splice(to,0,v)},{focus:k})
  const el=$(rowSelector(k))
  el?.classList.add('moved')
  setTimeout(()=>el?.classList.remove('moved'),900)
 }
 function more(anchor,k){
  const arr=view.data[view.page],idx=arr.findIndex(t=>t.id===k)
  const blocked=view.page==='games'&&filtered()
  const item=(to,ico,text,action='move')=>btn(action,ico,text,'menu-item','data-id="'+k+'" data-to="'+to+'" '+(action!=='browse'&&(blocked||to<0||to>=arr.length||to===idx)?'disabled':''))
  menu(anchor,'<span class="menu-caption">第 '+(idx+1)+' 位，共 '+arr.length+' 项</span>'+
   (blocked?btn('reset','ListFilter','清除筛选后排序','menu-item')+btn('edit','Pencil','编辑游戏','menu-item','data-id="'+k+'"'):
    item(0,'ArrowUpToLine','置顶')+item(idx-1,'ArrowUp','上移一位')+item(idx+1,'ArrowDown','下移一位')+item(arr.length-1,'ArrowDownToLine','置底')+
    '<hr>'+btn('position','MoveVertical','移到指定位置','menu-item','data-id="'+k+'"')))
 }
 Object.assign(events,{
  move:(b,k)=>move(k,Number(b.dataset.to)),more,undo:()=>jump('undo'),redo:()=>jump('redo'),
  position:(b,k)=>{
   const list=view.data[view.page],from=list.findIndex(i=>i.id===k)
   dialog({title:'移到指定位置',icon:'MoveVertical',html:'<label class="field">新位置<input name="rank" type="number" required min="1" max="'+list.length+'" step="1" value="'+(from+1)+'" inputmode="numeric"></label><p class="help">请输入 1 至 '+list.length+' 的整数。</p>',
    ok:'移动',focus:'input',save:f=>{const rank=+f.get('rank')-1;dismiss();move(k,rank)}})
   $('input',modal).select()
  },
  toggle:(b,k)=>edit(data=>{const g=data.games.find(g=>g.id===k);g.visible=!g.visible}),
  close:dismiss,reset:()=>{resetFilters();renderGames()},
  'clear-selection':()=>{selected.clear();renderGames()},
  'set-cat':(b,k)=>{
    const g=view.data.games.find(g=>g.id===k)
    menu(b,view.data.categories.map(c=>btn('apply-cat',g.category===c.id?'Check':'FolderOpen',c.name,'menu-item '+(g.category===c.id?'chosen':''),'data-id="'+k+'" data-category="'+c.id+'"')).join('')+
     '<hr>'+btn('add-cat','Plus','新建分类','menu-item','data-id="'+k+'"'))
  },
  'apply-cat':(b,k)=>edit(data=>{data.games.find(g=>g.id===k).category=b.dataset.category}),
  browse:(b,k)=>navigate('games',view.page==='tags'?{tag:k}:{category:k})
 })
 let drag=null
 function endDrag(keep){
  if(!drag)return
  const d=drag;drag=null
  cancelAnimationFrame(d.frame)
  document.body.classList.remove('dragging')
  d.ghost?.remove();d.row.classList.remove('dragged')
  for(const row of d.items)row.classList.remove('before','after')
  if(keep&&d.active)move(d.key,d.to)
 }
 function updateDrag(){
  const d=drag
  if(!d||!d.active)return
  const padding=window.innerWidth<700?64:86
  const dy=d.y<padding?-12:d.y>innerHeight-55?12:0
  if(dy)scrollBy(0,dy)
  d.ghost.style.top=Math.max(0,Math.min(innerHeight-d.height,d.y-d.anchor))+'px'
  const rows=d.items.filter(row=>row!==d.row)
  let index=0
  for(const row of rows){
   const rect=row.getBoundingClientRect()
   if(d.y>rect.top+rect.height/2)index++
   row.classList.remove('before','after')
  }
  d.to=index
  if(index!==d.from)(rows[index]||rows[rows.length-1])?.classList.add(index===rows.length?'after':'before')
  d.frame=requestAnimationFrame(updateDrag)
 }
 document.addEventListener('pointerdown',e=>{
  if(!pop.hidden&&!pop.contains(e.target)&&!returnTo?.contains(e.target))hide()
  const h=e.target.closest('.grip')
  if(!h||h.disabled||drag||e.button!==0||view.busy||!e.isPrimary)return
  const row=h.closest('.item'),items=all('.item',row.parentElement)
  if(items.length<2)return
  const r=row.getBoundingClientRect()
  h.setPointerCapture(e.pointerId)
  drag={pid:e.pointerId,row,items,from:items.indexOf(row),key:row.dataset.key,y:e.clientY,startY:e.clientY,anchor:e.clientY-r.top,height:r.height}
 })
 document.addEventListener('pointermove',e=>{
  const d=drag
  if(!d||e.pointerId!==d.pid)return
  d.y=e.clientY
  if(!d.active&&Math.abs(d.startY-d.y)>4){
   d.active=true
   const r=d.row.getBoundingClientRect(),g=d.ghost=d.row.cloneNode(true)
   g.inert=true;g.classList.add('drag-ghost');g.removeAttribute('data-key')
   Object.assign(g.style,{left:r.left+'px',width:r.width+'px',height:r.height+'px'})
   document.body.append(g);document.body.classList.add('dragging');d.row.classList.add('dragged')
   updateDrag()
  }
 })
 document.addEventListener('pointerup',e=>{if(drag?.pid===e.pointerId)endDrag(true)})
 for(const ev of ['pointercancel','lostpointercapture','blur'])window.addEventListener(ev,()=>endDrag(false))
 document.addEventListener('click',e=>{
  const t=e.target.closest('[data-page],[data-act]')
  if(!t||t.disabled||view.busy)return
  if(t.dataset.page){navigate(t.dataset.page);return}
  const action=t.dataset.act,k=t.dataset.id||t.closest('[data-key]')?.dataset.key
  const fn=events[action]
  if(!fn)return
  if(pop.contains(t))hide()
  try{Promise.resolve(fn(t,k,e)).catch(err=>showError(err.message))}catch(err){showError(err.message)}
 })
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
   if(drag){e.preventDefault();endDrag(false)}
   if(!pop.hidden){e.preventDefault();hide();returnTo?.focus()}
  }
  if(modal.open||preview.open||view.busy||e.target.matches('input,select,textarea,[contenteditable]'))return
  if(e.key==='/'&&view.page==='games'){e.preventDefault();$('#find').focus();return}
  if(e.altKey&&e.target.closest('.item')&&['ArrowDown','ArrowUp'].includes(e.key)){
   const key=e.target.closest('.item').dataset.key
   e.preventDefault()
   move(key,view.data[view.page].findIndex(g=>g.id===key)+(e.key==='ArrowUp'?-1:1))
   $(rowSelector(key)+' .grip')?.focus({preventScroll:true})
  }
  if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){
   e.preventDefault();jump(e.shiftKey||e.key.toLowerCase()==='y'?'redo':'undo')
  }
 })
 $('#all').onchange=e=>{
  selected.clear();if(e.target.checked)for(const id of view.displayed)selected.add(id)
  renderGames()
 }
 $('#rows').addEventListener('change',e=>{
  const item=e.target.closest('.game-row')
  if(!item||!e.target.matches('.row-check'))return
  const k=item.dataset.key
  if(e.target.checked)selected.add(k);else selected.delete(k)
  item.classList.toggle('marked',e.target.checked);updateBatch()
 })
 for(const s of ['#category','#label','#state','#find']){
  $(s).addEventListener(s==='#find'?'input':'change',()=>{hide();selected.clear();renderGames()})
 }
 modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
 modal.addEventListener('click',e=>{if(e.target===modal&&!modal.querySelector('[data-editor]'))dismiss()})
 window.addEventListener('scroll',()=>hide(),{passive:true})
 window.addEventListener('resize',()=>{hide();endDrag(false)})
 window.addEventListener('storage',e=>{
  if(e.key!==versionKey||!e.newValue)return
  try{
   const rec=remembered(e.newValue)
   if(!rec||rec.writer===writer)return
   if(B.same(rec.data,view.data)&&B.same(rec.base,view.base)&&!view.other)return
   if(!dirty()&&!modal.open&&!view.busy&&!view.other&&!preview.open){
    Object.assign(view,{data:rec.data,base:rec.base,sha:rec.sha,time:rec.time})
    if(view.live&&!B.same(rec.base,view.live.data))view.live=null
    past.length=0;future.length=0;render()
   }else{view.other=rec;status()}
  }catch{}
 })
 window.addEventListener('beforeunload',e=>{
  if(view.busy||dirty()&&(view.other||!view.storage)){e.preventDefault();e.returnValue=''}
 })
 window.HallApp={B,S,$,all,esc,icon,btn,ib,label,chip,category,tag,countFor,opts,fmt,selected,events,view,dirty,conflict,id,toast,
   menu,hide,showError,busy,dismiss,dialog,confirm,persist,setBase,sync,change,edit,status,resetFilters,render,navigate,modal,preview,pair}
 addEventListener('DOMContentLoaded',async()=>{
  for(const i of all('[data-i]'))i.outerHTML=icon(i.dataset.i)
  recover();render()
  await sync(true)
  if(S.invite&&pair())pair().join()
 })
})()
