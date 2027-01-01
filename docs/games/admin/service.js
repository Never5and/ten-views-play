/* Catalog service. Credentials stay in the current editor tab or in the owner's local GitHub CLI. */
(function(){
 'use strict'
 const book=window.HallCatalog
 const home='https://never5and.github.io/ten-views-play/games/',repo='/repos/Never5and/ten-views-play'
 const file='docs/games/catalog.json',endpoint=repo+'/contents/'+file
 const host='https://api.github.com'
 const publicEditor=location.origin+location.pathname.replace(/index\.html$/,'')===home+'admin/'&&window===parent
 const point=location.hostname==='127.0.0.1'&&location.protocol==='http:'&&location.pathname.startsWith('/games/admin/')&&window===parent
 const fragment=new URLSearchParams(location.hash.slice(1))
 const invite=fragment.get('join')||''
 const validId=x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x)
 let localKey='',token='',authorized=false,login=''
 if(point){
  try{
   let k=fragment.get('desk')||sessionStorage.getItem('hall.editor.capability')
   if(/^[\da-f]{64}$/.test(k)){localKey=k;sessionStorage.setItem('hall.editor.capability',k)}
  }catch{localKey=fragment.get('desk')||''}
 }
 if(location.hash)history.replaceState(null,'',location.pathname+location.search)
 const desk=!!(point&&localKey)
 const error=(code,message)=>Object.assign(new Error(message),{code})
 const fail=()=>{throw error('conflict','线上已有新版本。请先核对变化，再决定如何保留草稿。')}
 async function request(url,options={},timeout=16000){
  const abort=new AbortController()
  const time=setTimeout(()=>abort.abort(),timeout)
  let res
  try{
   res=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',...options,signal:abort.signal})
   if(!res.ok){
    const data=await res.json().catch(()=>null)
    if(res.status===409||res.status===422)fail()
    if(res.status===401)throw error('auth',desk?'本机授权已失效，请重新打开电脑上的管理后台。':'授权无效或已到期，请检查后重试。')
    if(res.status===403||res.status===429){
     if(res.headers.get('x-ratelimit-remaining')==='0'||res.status===429)throw error('rate','GitHub 请求次数已达上限，请稍后重试或使用电脑管理后台。')
     throw error('permission',data?.reason||'没有写入权限，请检查仓库和目录内容权限。')
    }
    if(res.status===404)throw error('missing','没有读到仓库目录，请检查所选仓库及授权范围。')
    throw error('server',desk&&data?.reason||'暂时无法访问目录服务，请稍后重试。')
   }
   return await res.json()
  }catch(e){
   if(e.code&&typeof e.code==='string')throw e
   throw error('network',abort.signal.aborted?'请求超时，请检查网络后重试。':'连接失败，请检查网络或电脑管理后台是否仍在运行。')
  }finally{clearTimeout(time)}
 }
 function github(path,method='GET',body,secret=token){
  const headers={Accept:'application/vnd.github+json'}
  if(secret){
   if(!publicEditor)throw error('host','请从正式管理地址进入后授权。')
   headers.Authorization='Bearer '+secret
  }
  if(body)headers['Content-Type']='application/json'
  return request(host+path,{method,headers,body:body?JSON.stringify(body):undefined},method==='GET'?14500:28000)
 }
 function local(op,payload={}){
  if(!desk)throw error('auth','请在电脑上双击打开管理后台。')
  return request('/api/'+op,{method:'POST',headers:{'X-Hall-Admin':localKey,'Content-Type':'application/json'},body:JSON.stringify(payload)},op==='publish'?55000:30000)
 }
 function encode(text){
  const bytes=new TextEncoder().encode(text)
  let raw=''
  for(let pos=0;pos<bytes.length;pos+=8192)raw+=String.fromCharCode(...bytes.subarray(pos,pos+8192))
  return btoa(raw)
 }
 function decode(json){
  if(!validId(json.sha)||json.encoding!=='base64'||json.size>65536||json.path!==file)throw error('format','读取的目录文件格式不正确。')
  const txt=new TextDecoder().decode(Uint8Array.from(atob(json.content.replace(/\s/g,'')),x=>x.charCodeAt(0)))
  return {sha:json.sha,data:book.validate(JSON.parse(txt))}
 }
 async function current(ref='main'){
  if(ref!=='main'&&!validId(ref))throw error('ref','版本编号无效。')
  if(desk){
   const json=await local('state',{ref})
   if(!validId(json.sha))throw error('format','无法确定线上版本。')
   authorized=!!json.owner;login=json.owner||''
   return {sha:json.sha,data:book.validate(json.data),test:!!json.test}
  }
  if(!token&&ref==='main')return {sha:'',data:await pages()}
  return decode(await github(endpoint+'?ref='+ref))
 }
 async function pages(){
  const src=location.href.startsWith(home)?'../catalog.json':home+'catalog.json'
  const json=await request(src+'?v='+Date.now(),{},9600)
  return book.validate(json)
 }
 async function authorize(secret){
  if(!publicEditor)throw error('host','请仅在正式管理网址授权。')
  secret=String(secret||'').trim()
  if(!/^github_pat_[A-Za-z0-9_]{24,255}$/.test(secret))throw error('auth','请输入按仓库授权的 GitHub 精细化令牌。')
  const user=await github('/user','GET',null,secret)
  if(user.login?.toLowerCase()!=='never5and'||user.id!==266004897)throw error('auth','请使用游戏厅所属的 Never5and 账号。')
  const project=await github(repo,'GET',null,secret)
  if(project.full_name?.toLowerCase()!=='never5and/ten-views-play'||project.permissions?.push===false)throw error('permission','该账号没有这个仓库的写入权限。')
  decode(await github(endpoint+'?ref=main','GET',null,secret))
  token=secret;authorized=true;login=user.login
  return login
 }
 function signout(){token='';authorized=false;login=''}
 async function logs(){
  let list
  if(desk)list=await local('logs')
  else list=(await github(repo+'/commits?path='+encodeURIComponent(file)+'&per_page=20')).map(r=>({
   sha:r.sha,time:r.commit.committer.date,name:r.commit.author.name,title:r.commit.message.split('\n')[0]}))
  return list.filter(r=>validId(r.sha)).slice(0,20)
 }
 async function publish(raw,base){
  if(!authorized)throw error('auth','请先连接发布账号。')
  const data=book.validate(raw)
  if(!validId(base))fail()
  if(desk){
   const result=await local('publish',{data,base})
   if(!validId(result.sha)||!validId(result.commit))throw error('format','提交结果待确认，请先检查线上版本。')
   return {sha:result.sha,commit:result.commit,data,test:!!result.test}
  }
  const now=await current()
  if(now.sha!==base)fail()
  if(book.same(data,now.data))throw error('same','目录没有变化。')
  const update=await github(endpoint,'PUT',{branch:'main',message:'更新游戏厅展示目录',sha:base,content:encode(book.dump(data))})
  if(!validId(update.content?.sha)||!validId(update.commit?.sha))throw error('format','提交结果待确认，请先检查线上版本。')
  return {sha:update.content.sha,commit:update.commit.sha,data}
 }
 const qr=url=>local('qr',{url}).then(r=>r.image)
 const title=()=>login
 window.HallService=Object.freeze({home,desk,current,pages,qr,publish,logs,authorize,signout,validId,invite,title,
  get connected(){return authorized},get trusted(){return publicEditor}})
})()
