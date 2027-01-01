(function(){
 'use strict'
 const A=window.HallApp
 if(!A)return
 const {B,S,$,all,esc,icon,btn,ib,chip,category,tag,countFor,opts,fmt,selected,events,view,dirty,conflict,id,toast,
   menu,hide,showError,busy,dismiss,dialog,confirm,persist,setBase,sync,change,edit,status,resetFilters,render,navigate,modal,preview,pair}=A
 const tones=['紫色','青色','天蓝','橙色','蓝色','粉色','琥珀']
 const note=text=>'<p class="help">'+esc(text)+'</p>'
 const intro=text=>'<p class="intro">'+esc(text)+'</p>'
 const field=(txt,inside)=>'<label class="field"><span>'+esc(txt)+'</span>'+inside+'</label>'
 const input=(name,value,num,required=true)=>'<input type="text" name="'+name+'" value="'+esc(value)+'" maxlength="'+num+'" '+(required?'required':'')+'>'
 const select=(name,list,pick,empty)=>'<span class="select"><select name="'+name+'" required>'+opts(list,pick,empty)+'</select>'+icon('ChevronDown')+'</span>'
 const box=(arr,show=true)=>arr.map(t=>'<label class="check-tag tone-'+t.color+'"><input name="tags" type="checkbox" value="'+t.id+'" '+(show===true||!show.includes(t.id)?'':'checked')+'><span>'+icon('Check')+esc(t.name)+'</span></label>').join('')
 const apply=(data,opts={})=>{if(change(data,opts))dismiss()}
 const term=kind=>kind==='tags'?'标签':'分类'
 const newName=k=>k==='tags'?'tag':'cat'
 function tax(kind,k,attach){
  const what=term(kind),isTag=kind==='tags',record=view.data[kind].find(t=>t.id===k)
  const count=record?countFor(kind,k).length:0
  const current=record?.color||B.colors[view.data.tags.length%B.colors.length]
  const palette='<fieldset><legend>标签颜色</legend><div class="palette">'+B.colors.map((c,i)=>'<label class="tone-'+c+'"><input type="radio" name="color" aria-label="'+tones[i]+'" value="'+c+'" '+(c===current?'checked':'')+'><span>'+icon('Check')+'</span></label>').join('')+'</div><div class="sample"><span class="muted">预览</span><span id="sample" class="chip tone-'+current+'">'+esc(record?.name||'新标签')+'</span></div></fieldset>'
  dialog({title:(record?'编辑':'新建')+what,icon:isTag?'Tag':'FolderPlus',focus:'[name=name]',
    html:'<div data-editor>'+field(what+'名称',input('name',record?.name||'',isTag?10:14))+(isTag?palette:'')+
     note(attach?'新建后会自动将当前游戏移到这个分类。':record?'同步修改关联的 '+count+' 款游戏。':'分配给已上架的游戏后，会在大厅显示。')+'</div>',
    ok:record?'保存更改':'创建'+what,save:f=>{
     const data=B.copy(view.data)
     const next={id:k||id(newName(kind)),name:f.get('name')}
     if(isTag)next.color=f.get('color')
     if(record)data[kind][data[kind].findIndex(t=>t.id===k)]=next
     else data[kind].push(next)
     if(attach)data.games.find(g=>g.id===attach).category=next.id
     apply(data,{message:(record?'已更新':'已创建')+what})
    }})
  if(isTag)$('form',modal).oninput=()=>{
   const v=new FormData($('form',modal)),x=$('#sample')
   x.textContent=v.get('name').trim()||'新标签'
   x.className='chip tone-'+v.get('color')
  }
 }
 function remove(kind,k){
  const record=view.data[kind].find(t=>t.id===k),isTag=kind==='tags'
  const count=countFor(kind,k).length
  if(!isTag&&view.data.categories.length===1)return toast('请至少保留一个分类',true)
  const move=!isTag&&count
  const content=move?field('将关联游戏移至',select('to',view.data.categories.filter(c=>c.id!==k),null,'请选择目标分类')):''
  confirm('删除'+term(kind)+'「'+record.name+'」',count?(isTag?'将同时移除 '+count+' 款游戏上的这个标签。':'这个分类里有 '+count+' 款游戏，请先选择转移位置。'):'这个'+term(kind)+'当前没有关联游戏。','确认删除',f=>{
    const data=B.copy(view.data)
    data[kind]=data[kind].filter(t=>t.id!==k)
    for(const g of data.games){
     if(isTag)g.tags=g.tags.filter(t=>t!==k)
     else if(g.category===k)g.category=f.get('to')
    }
    return change(data,{message:'已从草稿删除，可撤销'})
   },{content,icon:'Trash2',danger:true})
 }
 function game(k,tagFocus=false){
  const data=B.copy(view.data),g=data.games.find(g=>g.id===k)
  const img='../'+B.titles[k].thumb
  const add=(key,title)=>'<div class="inline-create" data-create="'+key+'" hidden><input type="text" maxlength="'+(key==='tags'?10:14)+'" aria-label="新'+title+'名称" placeholder="输入'+title+'名称">'+btn('quick-save','Plus','添加','button','data-kind="'+key+'"')+'</div>'
  dialog({title:'编辑游戏',icon:'SquarePen',cls:'drawer',
    html:'<div data-editor><div class="game-photo"><img alt="" src="'+img+'"><div><b>'+esc(B.titles[k].name)+'</b><small>大厅第 '+(data.games.indexOf(g)+1)+' 位</small></div></div>'+
     field('展示名称',input('title',g.title,23))+field('游戏简介',input('subtitle',g.subtitle,45,false))+
     '<div class="field"><div class="field-head"><label for="edit-category">所属分类</label>'+btn('quick','Plus','新建分类','link-btn','data-kind="categories"')+'</div>'+
     select('category',data.categories,g.category)+add('categories','分类')+'</div>'+
     '<fieldset class="tag-field"><div class="field-head"><span>游戏标签 <small id="tag-count"></small></span>'+btn('quick','Plus','新建标签','link-btn','data-kind="tags"')+'</div><div class="choices">'+box(data.tags,g.tags)+'</div>'+add('tags','标签')+'</fieldset>'+
     '<label class="surface"><span><b>在游戏厅上架</b><small>关闭后，玩家在大厅中看不到该游戏。</small></span><input class="toggle-input" type="checkbox" name="visible" '+(g.visible?'checked':'')+'></label></div>',
    ok:'保存更改',submitIcon:'Check',save:f=>{
     if(all('.inline-create:not([hidden]) input',modal).some(el=>el.value.trim()))return showError('请先点“添加”或清空新名称。')
     Object.assign(g,{title:f.get('title'),subtitle:f.get('subtitle'),category:f.get('category'),tags:f.getAll('tags'),visible:f.has('visible')})
     apply(data,{message:'已保存到草稿'})
    }})
  const list=$('.choices',modal),cat=$('[name=category]',modal)
  cat.id='edit-category'
  function count(){
   const n=all('[name=tags]:checked',modal).length
   $('#tag-count').textContent=n+' / 6'
   for(const el of all('[name=tags]',modal))el.disabled=n>=6&&!el.checked
  }
  count()
  list.onchange=count
  const quick=(kind,submit)=>{
   const row=$('[data-create="'+kind+'"]',modal),x=$('input',row)
   if(!submit){row.hidden=!row.hidden;if(!row.hidden)x.focus();else x.value='';return}
   const label=x.value.trim()
   const copy=B.copy(data),key=id(newName(kind)),tags=kind==='tags'
   if(tags&&all('[name=tags]:checked',modal).length>=6)return showError('每款游戏最多选择 6 个标签。')
   const obj={id:key,name:label}
   if(tags)obj.color=B.colors[data.tags.length%B.colors.length]
   copy[kind].push(obj)
   try{B.validate(copy)}catch(e){return showError(e.message)}
   data[kind].push(obj)
   if(tags){list.insertAdjacentHTML('beforeend',box([obj],[key]));count()}
   else{cat.add(new Option(label,key));cat.value=key}
   x.value='';row.hidden=true;$('[data-error]',modal).hidden=true
  }
  for(const b of all('[data-kind]',modal))b.onclick=()=>quick(b.dataset.kind,b.dataset.act==='quick-save')
  for(const x of all('.inline-create input',modal))x.onkeydown=e=>{
   if(e.key==='Enter'&&!e.isComposing){e.preventDefault();quick(x.parentElement.dataset.create,true)}
  }
  if(tagFocus)list.scrollIntoView({block:'center'})
 }
 function batch(type){
  if(!selected.size)return
  const tags=type==='tags',cat=type==='category',visible=type==='show'
  const arr=view.data.games.filter(g=>selected.has(g.id))
  const items='<div class="picked">'+arr.map(g=>'<span>'+esc(g.title)+'</span>').join('')+'</div>'
  if(tags&&!view.data.tags.length)return toast('请先新建标签',true)
  const extra=cat?field('移动到分类',select('to',view.data.categories,null,'选择分类')):
   tags?'<div class="radio-row"><label><input type="radio" name="op" value="add" checked> 添加标签</label><label><input type="radio" name="op" value="remove"> 移除标签</label></div>'+
     '<div class="choices">'+box(view.data.tags)+'</div>'+note('保留其他标签，每款游戏最多 6 个标签。'):note(visible?'所选游戏会在发布后上架。':'发布后会从大厅隐藏，仍可在后台恢复上架。')
  dialog({title:(tags?'批量管理标签':cat?'批量移动分类':visible?'批量上架':'批量隐藏')+' · '+arr.length+' 款',html:items+extra,
   icon:tags?'Tags':cat?'FolderOpen':visible?'Eye':'EyeOff',ok:'应用到草稿',save:f=>{
    const data=B.copy(view.data),ids=f.getAll('tags')
    if(tags&&!ids.length)return showError('请至少选择一个标签。')
    for(const game of data.games.filter(g=>selected.has(g.id))){
     if(cat)game.category=f.get('to')
     else if(tags){
      game.tags=f.get('op')==='add'?[...new Set([...game.tags,...ids])]:game.tags.filter(t=>!ids.includes(t))
      if(game.tags.length>6)return showError('「'+game.title+'」会超过 6 个标签，请减少选择。')
     }else game.visible=visible
    }
    apply(data,{message:'已更新 '+arr.length+' 款游戏',clear:true})
   }})
 }
 function fileSave(data=view.data){
  const a=document.createElement('a')
  const blob=new Blob([B.dump(data)],{type:'application/json;charset=utf-8'})
  a.href=URL.createObjectURL(blob);a.download='游戏厅目录-'+new Date().toISOString().slice(0,16).replace(/[T:]/g,'-')+'.json'
  document.body.appendChild(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 const differences=(a,b)=>{
  const lines=B.changes(a,b)
  return '<ul class="delta">'+(lines.length?lines.map(x=>'<li>'+esc(x)+'</li>').join(''):'<li>目录与当前内容一致</li>')+'</ul>'
 }
 function importDraft(data,header='导入草稿',msg='确认后替换当前草稿，可撤销。玩家看到的内容暂时不变。',fn=null){
  data=B.validate(data)
  if(B.same(view.data,data)){if(modal.open)dismiss();toast('内容与当前草稿一致');fn?.();return}
  dialog({title:header,icon:'FileJson',html:intro(msg)+differences(view.data,data),ok:'载入草稿',extra:btn('export','Download','备份当前','link-btn'),save:()=>{
   resetFilters()
   if(change(data,{clear:true})){dismiss();navigate('games');fn?.();toast('已载入草稿，可预览后发布')}
  }})
 }
 const menuLink=(act,ico,title,desc)=>'<button type="button" class="option" data-act="'+act+'">'+icon(ico)+'<span><b>'+esc(title)+'</b><small>'+esc(desc)+'</small></span>'+icon('ChevronRight')+'</button>'
 function backup(){
  dialog({title:'导入与导出',icon:'FileJson',html:'<div class="option-list">'+
   menuLink('export','Download','导出当前草稿','保存为 JSON，包含顺序、名称、分类、标签和上架状态。')+
   menuLink('import','Upload','导入目录','只接受本游戏厅的目录文件，导入后可预览、撤销。')+
   menuLink('discard','RotateCcw','还原为已发布版本','放弃本机更改前，会先显示差异。')+'</div>'+note('备份中不包含账号信息、游戏存档或发布权限。')})
 }
 $('#import').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{
    if(file.size>65536)throw Error('备份文件过大，请选择游戏厅导出的 JSON。')
    const data=JSON.parse((await file.text()).replace(/^\uFEFF/,''))
    importDraft(data)
  }catch(e){showError(e instanceof SyntaxError?'无法读取，请使用游戏厅导出的 JSON。':e.message)}
 }
 async function history(){
  const el=$('#history')
  el.innerHTML='<div class="empty">'+icon('LoaderCircle')+'读取发布记录中</div>'
  if(!S.desk&&!S.connected){
   el.innerHTML='<div class="table"><div class="empty">'+icon('History')+'<b>连接账号后可恢复历史版本</b><span>登录前也可以在 GitHub 上查看公开的目录更新记录。</span>'+btn('account','KeyRound','连接发布账号','button primary')+'<a href="https://github.com/Never5and/ten-views-play/commits/main/docs/games/catalog.json" class="ink-link" rel="noopener noreferrer" target="_blank">查看公开记录'+icon('ExternalLink')+'</a></div></div>'
   return
  }
  try{
   const list=await S.logs()
   el.innerHTML='<div class="table logs">'+list.map((item,i)=>'<div class="log"><span class="history-icon">'+icon(i?'Clock3':'CloudCheck')+'</span><div><strong>'+esc(item.title)+(i?'':'<em>最新版本</em>')+'</strong><small>'+esc(fmt(item.time))+'　'+esc(item.name)+'　'+esc(item.sha.slice(0,7))+'</small></div>'+
    btn('restore','RotateCcw','恢复为草稿','button','data-ref="'+item.sha+'"')+'</div>').join('')+'</div>'
   if(!list.length)el.innerHTML='<div class="empty">暂无发布记录</div>'
  }catch(e){el.innerHTML='<div class="empty">'+icon('CircleAlert')+esc(e.message)+btn('reload-log','RefreshCw','重试')+'</div>'}
 }
 async function restore(button){
  button.disabled=true
  try{const prev=await S.current(button.dataset.ref);importDraft(prev.data,'恢复历史版本','将所选版本恢复为草稿，核对后可以重新发布。')}
  catch(e){toast(e.message,true)}
  finally{button.disabled=false}
 }
 const sizes={desktop:[1420,852],phone:[390,810],car:[1240,560],wide:[2360,576]}
 function resizePreview(key){
  const sc=$('.screen',preview),frame=$('iframe',sc),[w,h]=sizes[key]
  const scale=Math.min(sc.clientWidth/w,sc.clientHeight/h)
  Object.assign(frame.style,{width:w+'px',height:h+'px',transform:'translate(-50%,-50%) scale('+scale+')'})
  for(const b of all('[data-display]',preview))b.setAttribute('aria-pressed',String(b.dataset.display===key))
 }
 let currentMode='desktop'
 function openPreview(){
  if(modal.open)dismiss()
  if(preview.open)return
  currentMode=innerWidth<670?'phone':'desktop'
  const controls=[['desktop','Monitor','电脑'],['phone','Smartphone','手机'],['car','Tablet','车机单屏'],['wide','PanelLeft','大连屏']]
  preview.innerHTML='<div class="modal-head"><h2>'+icon('Eye')+'草稿预览</h2><div class="devices">'+controls.map(([k,i,n])=>btn('display',i,n,'device','data-display="'+k+'"')).join('')+'</div>'+ib('exit-preview','X','关闭预览')+'</div><div class="screen"><p>正在载入预览…</p><iframe title="玩家大厅预览" src="../run.html?vehicle=pc&amp;desk-preview=1" referrerpolicy="no-referrer"></iframe></div>'
  preview.showModal()
  resizePreview(currentMode)
  preview.onclose=()=>preview.replaceChildren()
 }
 addEventListener('resize',()=>{if(preview.open)resizePreview(currentMode)})
 addEventListener('message',e=>{
  if(!preview.open||e.origin!==location.origin||e.source!==$('iframe',preview)?.contentWindow)return
  if(e.data?.type==='preview-ready')e.source.postMessage({type:'preview-library',value:view.data},e.origin)
  if(e.data?.type==='preview-rendered')$('.screen p',preview).hidden=true
 })
 function openAccount(nextPublish=false){
  if(S.connected){
   dialog({title:'发布账号',icon:'ShieldCheck',html:'<div class="profile"><span class="avatar">N</span><div><strong>Never5and</strong><small>ten-views-play · main</small></div></div>'+
    intro(S.desk?'电脑已连接本机的 GitHub CLI。点“确认发布”才会更新游戏厅目录。':'本页已获得发布授权。刷新或关闭此页后，需要重新授权。')+
    (S.desk?note('关闭启动窗口即可停止电脑端服务。'):''),
    extra:S.desk?'':btn('logout','LogOut','退出授权','link-btn')})
   return
  }
  if(!S.trusted){
   dialog({title:'连接发布账号',icon:'KeyRound',html:intro(S.desk?'未能读取电脑的 GitHub 账号。请确认已登录 Never5and，并重新连接。':'请从正式管理地址或电脑端启动器进入。')+
    '<a class="button" href="'+S.home+'admin/" rel="noopener noreferrer" target="_blank">打开正式管理页'+icon('ExternalLink')+'</a>',extra:btn('sync','RefreshCw','重新连接','link-btn')})
   return
  }
  const create='https://github.com/settings/personal-access-tokens/new?name=GameHall&amp;description=Update+the+game+catalog&amp;contents=write&amp;expires_in=30'
  dialog({title:nextPublish?'连接后发布':'连接发布账号',icon:'KeyRound',html:
   intro('可在这台设备上授权发布，也可以把草稿发回电脑审核。')+
   menuLink('pair','MonitorSmartphone','用电脑确认发布','在电脑端打开跨设备编辑，扫码连接后发送草稿。')+
   '<div class="separate"><span>在本机连接 GitHub</span></div>'+
   '<ol class="instructions"><li>用 Never5and 打开 <a class="ink-link" href="'+create+'" target="_blank" rel="noreferrer noopener">精细化令牌设置'+icon('ArrowUpRight')+'</a>。</li><li>仅选择 <b>ten-views-play</b>，将 <b>Contents</b> 设为 <b>Read and write</b>，保留默认元数据读取权限。</li><li>生成后粘贴到下方，仅本页临时使用。</li></ol>'+
   field('GitHub 精细化令牌','<input required type="password" name="access" inputmode="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="github_pat_…" maxlength="255">')+
   note('只在本人设备输入。令牌直接发往 GitHub，不随草稿保存，请勿发到聊天或转给他人。'),ok:'连接账号',submitIcon:'LockKeyhole',save:async f=>{
    busy(true)
    const x=$('[name=access]',modal)
    x.value=''
    try{await S.authorize(f.get('access'))}
    finally{f.delete('access');busy(false)}
    dismiss();await sync(true)
    if(view.page==='history')history()
    if(nextPublish)publish()
    else toast('已连接发布账号')
   }})
 }
 function tabs(){
  const record=view.other
  if(!record)return
  dialog({title:'另一个标签页有更改',icon:'TriangleAlert',html:intro('另一份草稿保存于 '+fmt(record.time)+'。下面列出它与本页的差异。')+
   differences(view.data,record.data)+note('使用本页会替换另一份本机草稿。你也可以先导出本页。'),ok:'载入另一份',extra:btn('keep-tab',null,'使用本页','link-btn')+btn('export',null,'导出','link-btn'),save:()=>{
    view.other=false;view.base=record.base;view.sha=record.sha
    change(record.data,{clear:true});persist();dismiss();render();sync(true)
   }})
 }
 function resolve(){
  if(view.other)return tabs()
  const now=view.live
  if(!now)return sync()
  dialog({title:'核对线上更新',icon:'TriangleAlert',html:intro('线上目录已变化。以下是从线上版本切换到本机草稿时会发生的更改。')+
   differences(now.data,view.data)+note('选择保留草稿只更新对照版本。发布仍需再次确认。'),ok:'保留本机草稿',
   extra:btn('discard',null,'采用线上版','link-btn')+btn('export',null,'导出','link-btn'),save:()=>{
    view.base=B.copy(now.data);view.sha=now.sha;view.warning='';view.pending=null;persist();dismiss();render();toast('已核对，可继续编辑')
   }})
 }
 async function discard(){
  if(view.other)return tabs()
  if(modal.open)dismiss()
  if(!await sync(true))return toast('没有读取到线上版本，草稿已保留。',true)
  const now=view.live
  if(!dirty()){toast('已是线上版本');return}
  dialog({title:'还原为已发布版本',icon:'RotateCcw',html:intro('用线上版本替换当前草稿，发布内容不受影响。')+differences(view.data,now.data),
   ok:'还原草稿',extra:btn('export','Download','导出','link-btn'),save:()=>{
    view.base=B.copy(now.data);view.sha=now.sha;view.pending=null
    change(now.data,{clear:true});persist();dismiss();render();toast('已还原，可撤销')
   }})
 }
 let poll,tries=0
 async function checkLive(manual=false){
  clearTimeout(poll)
  if(!view.published)return
  const target=view.published
  let data
  try{data=await S.pages()}catch{}
  if(view.published!==target)return
  if(data&&B.same(data,target)){
   view.published='';view.warning='';status();toast('已在游戏厅核对，新目录已上线')
  }else{
   if(manual)toast('GitHub 已接收，游戏厅仍在更新中')
   if(++tries<14)poll=setTimeout(()=>checkLive(),11000)
  }
 }
 async function publish(){
  if(view.busy||view.syncing)return
  if(view.other)return tabs()
  if(pair()?.guest)return pair().send()
  if(!dirty()){
   if(view.published)return checkLive(true)
   return toast('当前没有待发布的更改')
  }
  if(!S.connected)return openAccount(true)
  if(!await sync(true))return toast('暂时无法核对线上版本，草稿已保留。',true)
  if(conflict())return resolve()
  if(!dirty())return toast('目录与线上一致')
  const data=B.validate(view.data),base=view.sha,n=data.games.filter(g=>g.visible).length
  dialog({title:'确认发布到游戏厅',icon:'CloudUpload',html:intro('发布后大厅将展示 '+n+' 款游戏，隐藏 '+(data.games.length-n)+' 款。')+
   differences(view.base,data)+note('发布会更新公开目录。以后可从发布记录恢复为草稿。'),ok:'确认发布',submitIcon:'CloudUpload',extra:btn('preview','Eye','预览','link-btn'),save:async()=>{
    if(view.other||base!==view.sha||!B.same(view.data,data))return showError('草稿已更改，请关闭并重新核对。')
    busy(true)
    let next
    try{next=await S.publish(data,base)}
    catch(e){
     busy(false)
     if(e.code==='conflict'){dismiss();await sync(true);if(conflict())return resolve();return toast('请重新核对线上目录',true)}
     if(e.code==='auth'&&!S.desk){S.signout();dismiss();status();return openAccount(true)}
     throw e
    }
    busy(false);dismiss();setBase(next,true);view.warning=''
    view.published=next.test?'':next.data
    tries=0;render()
    if(view.page==='history')history()
    toast(next.test?'已完成本机发布测试':'已提交，游戏厅更新后会提示')
    if(!next.test)poll=setTimeout(()=>checkLive(),9000)
   }})
 }
 function tools(){
  dialog({title:'管理工具',icon:'SlidersHorizontal',html:'<div class="option-list">'+
   menuLink('sync','RefreshCw','核对线上版本',dirty()?'本机有待发布的更改':'获取线上最新内容')+
   menuLink('pair','MonitorSmartphone','跨设备编辑',pair()?.active?'已连接，可发送或接收草稿':'扫码与电脑交换草稿')+
   menuLink('account','KeyRound',S.connected?'账号已连接':'连接发布账号',S.connected?S.title():'连接 GitHub 后可直接发布')+
   menuLink('backup','FileJson','导入与导出','备份、导入或还原本机草稿')+
   '<a class="option" href="'+S.home+'" target="_blank" rel="noopener noreferrer">'+icon('ExternalLink')+'<span><b>打开游戏厅</b><small>查看玩家当前看到的版本</small></span>'+icon('ChevronRight')+'</a></div>'})
 }
 Object.assign(A,{importDraft,differences,intro,note,menuLink,openAccount})
 Object.assign(events,{
  edit:(b,k)=>view.page==='games'?game(k):tax(view.page,k),
  'edit-tags':(b,k)=>game(k,true),add:()=>tax(view.page),'add-cat':(b,k)=>tax('categories',null,k),
  delete:(b,k)=>remove(view.page,k),'bulk-cat':()=>batch('category'),'bulk-tags':()=>batch('tags'),'bulk-hide':()=>batch('hide'),'bulk-show':()=>batch('show'),
  import:()=>$('#import').click(),export:()=>fileSave(),backup,'reload-log':history,restore,
  preview:openPreview,display:b=>{currentMode=b.dataset.display;resizePreview(currentMode)},'exit-preview':()=>preview.close(),
  account:()=>openAccount(false),logout:()=>{S.signout();dismiss();status();if(view.page==='history')history();toast('已退出授权')},
  publish,discard,tools,'check-live':()=>checkLive(true),resolve,'resolve-tabs':tabs,
  'keep-tab':()=>{view.other=false;persist();dismiss();render();sync(true)},
  sync:async()=>{
   if(modal.open)dismiss()
   if(view.other)return tabs()
   view.pending=null
   if(await sync()&&conflict())resolve()
  }
 })
})()
