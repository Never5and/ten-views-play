/* One-use, user-confirmed WebRTC transfer. Only a validated public catalog can be transferred.
   No handler on this channel can change the live catalog or invoke the local CLI. */
(function(){
 'use strict'
 const A=window.HallApp
 if(!A)return
 const {B,S,$,esc,icon,btn,toast,dialog,dismiss,status,modal,view,events,intro,note,menuLink}=A
 const pattern=/^([0-9a-f]{32})\.([0-9a-f]{48})$/
 const random=length=>Array.from(crypto.getRandomValues(new Uint8Array(length)),v=>v.toString(16).padStart(2,'0')).join('')
 const prefix='n5-desk-'
 let rtc=null,library=null,received=null,fault=''
 const open=()=>modal.open&&modal.classList.contains('transfer')
 function peerjs(){
  if(window.Peer)return Promise.resolve()
  if(library)return library
  library=new Promise((resolve,reject)=>{
   const el=document.createElement('script')
   el.src='../peer.js?v=3'
   el.onload=()=>{try{if(typeof pairingClient==='function')pairingClient();if(window.Peer)resolve();else reject(Error())}catch(e){reject(e)}}
   el.onerror=()=>{library=null;reject(Error())}
   document.head.append(el)
  })
  return library
 }
 function stop(message=''){
  const s=rtc
  rtc=null
  if(s){
   clearTimeout(s.timer);clearTimeout(s.awaitReceipt)
   try{s.link?.close()}catch{}
   try{s.peer?.destroy()}catch{}
  }
  fault=message;status()
 }
 function end(s,message){
  if(rtc!==s)return
  stop(message)
  if(open())show()
  else if(message)toast(message,true)
 }
 function expire(s){
  clearTimeout(s.timer)
  s.timer=setTimeout(()=>end(s,s.ready?'连接已结束，草稿留在当前设备。':'连接未完成，请在电脑上重新生成二维码。'),s.ready?20*60*1000:(s.host?4*60*1000:80000))
 }
 function sendMessage(s,msg){
  if(s!==rtc||!s.link?.open)return false
  try{s.link.send(JSON.stringify(msg));return true}catch{return false}
 }
 function ready(s){
  s.ready=true;s.pass='';s.url='';s.image='';expire(s)
  status()
  if(open()){dismiss();toast('已连接'+(s.host?'另一台设备':'电脑'))}
 }
 function network(s,link){
  if(rtc!==s||s.link){link.close();return}
  s.link=link
  link.on('open',()=>{
   if(rtc!==s)return
   if(!s.host){
    s.code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0')
    sendMessage(s,{kind:'hello',token:s.pass,code:s.code})
    if(open())show()
   }
  })
  link.on('close',()=>end(s,s.ready?'跨设备连接已断开，草稿仍保存在本机。':'连接未完成，请重新扫码。'))
  link.on('error',()=>end(s,'连接中断，请检查网络。'))
  link.on('data',raw=>{
   if(rtc!==s||typeof raw!=='string'||raw.length>32768)return
   let msg
   try{msg=JSON.parse(raw)}catch{return}
   if(!msg||typeof msg!=='object')return
   if(!s.ready){
    if(s.host&&msg.kind==='hello'&&msg.token===s.pass&&/^\d{6}$/.test(msg.code)&&!s.code){
     s.code=String(msg.code);s.image='';s.url=''
     status()
     if(open()||!modal.open&&!view.busy&&!A.preview.open)show()
     return
    }
    if(!s.host&&msg.kind==='approved'&&s.code&&msg.code===s.code)return ready(s)
    return end(s,'验证失败或对方拒绝了连接。')
   }
   if(msg.kind==='received'){
    clearTimeout(s.awaitReceipt);s.awaitReceipt=null
    if(msg.ok)toast('对方已收到草稿，尚未发布')
    else toast('对方正核对另一份草稿，请稍后再发送。',true)
    return
   }
   if(msg.kind!=='draft')return
   if(received){sendMessage(s,{kind:'received',ok:false});return}
   try{
    const data=B.validate(msg.data)
    received={data,time:Date.now()}
    sendMessage(s,{kind:'received',ok:true})
    expire(s);status()
    if((!modal.open||open())&&!view.busy&&!A.preview.open)inbox()
   }catch{end(s,'收到的草稿格式不正确，已停止传输。')}
  })
 }
 async function begin(pass){
  const host=!pass
  if(host&&!S.desk||!host&&!S.trusted)return
  const m=pass&&pattern.exec(pass)
  if(pass&&!m)return toast('二维码格式不正确。',true)
  stop()
  const s=rtc={host,pass:m?m[2]:random(24),id:m?m[1]:random(16),code:'',ready:false}
  show();expire(s)
  try{
   await peerjs()
   if(rtc!==s)return
   const peer=s.peer=new Peer(prefix+(s.host?s.id:random(16)),{secure:true,debug:0,config:{iceServers:[]},referrerPolicy:'no-referrer'})
   peer.on('error',()=>end(s,'无法连接另一台设备，请检查两端网络，或改用导入与导出。'))
   peer.on('connection',link=>{if(!s.host||s.code||s.ready)link.close();else network(s,link)})
   peer.on('open',async()=>{
    if(s!==rtc)return
    if(!s.host)return network(s,peer.connect(prefix+s.id,{reliable:true,serialization:'json'}))
    try{
     s.url=S.home+'admin/#join='+s.id+'.'+s.pass
     s.image=await S.qr(s.url)
     if(rtc===s&&open()&&!s.code)show()
    }catch{end(s,'生成二维码失败，请重新打开电脑管理后台。')}
   })
   peer.on('disconnected',()=>{if(!s.ready&&!s.code)end(s,'未能连接信令服务，请检查网络。')})
  }catch{end(s,'当前浏览器没有载入传输功能，可以改用导出草稿。')}
 }
 function inbox(){
  if(!received)return show()
  const item=received
  dialog({title:'收到一份草稿',cls:'transfer',icon:'ClipboardList',
   html:intro('载入后会替换本页草稿，可撤销。只有确认发布后，玩家才能看到修改。')+A.differences(view.data,item.data),
   extra:btn('reject-draft',null,'忽略这份','link-btn'),cancel:'稍后',ok:'载入草稿',save:()=>{
    if(received!==item)return
    received=null;dismiss();A.resetFilters();A.change(item.data,{clear:true});A.navigate('games')
    status();toast('已接收草稿，请核对后发布')
   }})
 }
 function show(){
  const s=rtc
  const config={title:'跨设备编辑',icon:'MonitorSmartphone',cls:'transfer'}
  if(received)return inbox()
  if(!s){
   if(S.desk&&!fault)return begin()
   let html=(fault?intro(fault):intro('手机或其他电脑可以独立编辑。把草稿发回电脑确认发布，只需连接一次。'))
   if(!S.desk)html+='<ol class="instructions"><li>在发布电脑上双击“打开管理后台”。</li><li>进入左下角“跨设备编辑”，用手机浏览器扫描二维码。也可以将一次性地址复制到另一台电脑。</li><li>核对两端数字，连接后点“发回电脑”。在电脑载入草稿并确认发布。</li></ol>'+note('建议两端连接同一 Wi-Fi。使用同一浏览器打开二维码，可保留本机草稿。')
   else html+=menuLink('pair-reset','QrCode','生成新二维码','旧二维码将失效。')
   html+=menuLink('backup','FileJson','也可以导出与导入','不方便连接时，用 JSON 在设备间传递草稿。')
   return dialog({...config,html,extra:!S.desk?btn('account','KeyRound','独立授权','link-btn'):''})
  }
  if(s.ready){
   const text=s.host?'发送到另一设备':'发回电脑'
   return dialog({...config,title:s.host?'另一台设备已连接':'电脑已连接',html:intro('当前草稿包含 '+view.data.games.length+' 款游戏、'+view.data.categories.length+' 个分类、'+view.data.tags.length+' 个标签。')+
     note('仅传递草稿内容，接收方可先查看差异。连接闲置 20 分钟后断开。'),ok:text,submitIcon:'Send',extra:btn('unlink','Unlink2','断开连接','link-btn'),save:send})
  }
  if(s.code){
   const html=intro(s.host?'请核对另一台设备的数字。只有两边完全一致时才允许连接。':'请在发布电脑上核对以下数字，点击允许连接。')+'<div class="number-code">'+esc(s.code)+'</div>'+note('连接只用于交换游戏厅草稿，不会传递 GitHub 登录。')
   return dialog({...config,title:'核对连接码',html,cancel:'稍后',extra:btn('unlink',null,s.host?'拒绝':'取消连接','link-btn'),
    ok:s.host?'允许连接':null,save:()=>{if(s===rtc&&sendMessage(s,{kind:'approved',code:s.code}))ready(s);else end(s,'连接失败，请重试。')}})
  }
  if(s.host&&s.image){
   return dialog({...config,title:'扫码连接电脑',html:intro('用手机浏览器扫描下方二维码，或将一次性链接复制到另一台电脑。')+
    '<div class="code-card"><img alt="连接管理电脑的临时二维码" src="'+esc(s.image)+'"></div>'+
    note('有效期 4 分钟，请勿公开。建议两端连接同一 Wi-Fi，扫码后在此核对连接码。'),cancel:'收起',extra:btn('copy-invite','Copy','复制链接','link-btn')+btn('unlink','X','取消','link-btn')})
  }
  return dialog({...config,html:'<div class="pair-loading">'+icon('LoaderCircle')+(s.host?'正在生成临时二维码':'正在连接发布电脑')+'</div>'+note('请保持页面打开。如果长时间没有响应，可改用导入与导出。'),extra:btn('unlink',null,'取消连接','link-btn'),cancel:'收起'})
 }
 function send(){
  const s=rtc
  if(!s?.ready)return show()
  if(!open())return show()
  if(s.awaitReceipt)return A.showError('正在等待另一端确认收到。')
  const data=B.validate(view.data)
  if(!sendMessage(s,{kind:'draft',data}))return end(s,'连接已经断开，请重新连接。')
  dismiss();expire(s)
  s.awaitReceipt=setTimeout(()=>{s.awaitReceipt=null;toast('尚未收到回执，请在接收端检查。',true)},12000)
 }
 Object.assign(events,{pair:show,
  'pair-reset':()=>begin(),unlink:()=>{stop();dismiss();toast('已取消连接')},
  'reject-draft':()=>{received=null;dismiss();status();toast('已忽略收到的草稿')},
  'copy-invite':async b=>{
   if(!rtc?.url)return
   try{await navigator.clipboard.writeText(rtc.url);b.innerHTML=icon('Check')+'已复制'}
   catch{A.showError('浏览器无法复制，可直接用手机扫描二维码。')}
  }
 })
 window.DeskLink=Object.freeze({
  show,send,join:()=>begin(S.invite),
  get guest(){return !!rtc?.ready&&!rtc.host},
  get active(){return !!rtc?.ready},
  get note(){
   if(received)return ['收到一份草稿，待核对。','pair','查看差异']
   if(!rtc)return
   if(rtc.ready)return [rtc.host?'另一台设备已连接，收到草稿后可核对并发布。':'发布电脑已连接，改好后可发回电脑。','pair','连接管理']
   return [rtc.code?'请核对两端的数字。':'跨设备编辑正在等待连接。','pair',rtc.code?'核对数字':'查看连接']
  }
 })
 addEventListener('pagehide',()=>stop())
})()
