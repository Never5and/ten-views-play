/* One catalog for the gallery and the editor. URLs and pairing identifiers stay in code. */
(function(root){
'use strict'
const seed={"version":1,"categories":[{"id":"0","name":"游戏与合集"},{"id":"3","name":"影音与漫游"}],"tags":[{"id":"arcade","name":"街机","color":"purple"},{"id":"together","name":"双人","color":"blue"},{"id":"solo","name":"单人","color":"teal"},{"id":"action","name":"动作","color":"orange"},{"id":"rhythm","name":"音乐","color":"pink"},{"id":"tour","name":"漫游","color":"teal"},{"id":"relax","name":"休闲","color":"sky"},{"id":"speed","name":"竞速","color":"orange"},{"id":"mystery","name":"解谜","color":"purple"},{"id":"versus","name":"对战","color":"pink"},{"id":"drive","name":"驾驶","color":"blue"},{"id":"story","name":"剧情","color":"amber"}],"games":[{"id":"tofu","title":"豆腐大战理想同学","subtitle":"寒冰冲刺 · 砧板生存","category":"0","tags":["action","together"],"visible":true},{"id":"western","title":"理想同学大战西部快枪手","subtitle":"原声口令 · 西部对决","category":"0","tags":["solo","together","versus"],"visible":true},{"id":"howl","title":"哈尔的移动城堡","subtitle":"风起四季 · 3D 漫游","category":"3","tags":["tour","relax"],"visible":true},{"id":"five","title":"理克理克","subtitle":"五个世界 · 四十关","category":"0","tags":["relax","solo"],"visible":true},{"id":"tv","title":"怪事 TV","subtitle":"双屏闪玩秀","category":"0","tags":["arcade","together"],"visible":true},{"id":"beat","title":"节拍派对","subtitle":"20 关节奏挑战","category":"0","tags":["rhythm","together"],"visible":true},{"id":"dash","title":"理想大逃亡","subtitle":"单人挑战 · 双人分屏","category":"0","tags":["speed","solo","together"],"visible":true},{"id":"music","title":"理想点歌台","subtitle":"双屏 MV · 两首可选","category":"3","tags":["rhythm"],"visible":true},{"id":"road","title":"末路狂飙","subtitle":"2026 狂潮车队","category":"0","tags":["speed","drive"],"visible":true},{"id":"wind","title":"风谷对决","subtitle":"双人攻塔","category":"0","tags":["versus","together"],"visible":true},{"id":"forest","title":"林间来信","subtitle":"四季驾驶","category":"0","tags":["drive","relax"],"visible":true},{"id":"studio","title":"回光照相馆","subtitle":"恐怖解谜 · 含惊吓与闪光","category":"0","tags":["mystery","story"],"visible":true},{"id":"arc","title":"十景街机厅","subtitle":"10 款游戏合集","category":"0","tags":["arcade","together"],"visible":true}]},titles={"arc":{"name":"十景街机厅","sub":"10 款游戏合集","title":"十景街机厅","url":"https://never5and.github.io/ten-views-play/","thumb":"img/arc.webp","cover":"menu/arc.jpg","wide":"wide/arc.jpg","aliases":"赤霄飞行队 开拍！双响局 漂移邮差 剪影急行 地下万物志 百鬼渡 余烬铁城 风脊信使 温室回声 九龙擂台"},"tofu":{"name":"豆腐大战理想同学","sub":"寒冰冲刺 · 砧板生存","title":"豆腐大战理想同学","url":"https://never5and.github.io/tofu/","thumb":"img/tofu.webp","cover":"menu/tofu.jpg","wide":"wide/tofu.jpg","aliases":"刀下留豆"},"music":{"name":"理想点歌台","title":"理想点歌台 · 理想 Vibe-2 · 稳稳地接住你","url":"https://never5and.github.io/lixiang-vibe-2/","sub":"双屏 MV · 两首可选","thumb":"img/music.webp","cover":"menu/music.jpg","wide":"wide/music.jpg"},"howl":{"name":"哈尔的移动城堡","title":"风起四季 · 哈尔移动城堡","url":"https://never5and.github.io/howl-wayfarer/","sub":"风起四季 · 3D 漫游","thumb":"img/howl.webp","cover":"menu/howl.jpg","wide":"wide/howl.jpg"},"beat":{"name":"节拍派对","sub":"20 关节奏挑战","title":"理想同学 · 节拍派对！","url":"https://never5and.github.io/beat-party/","thumb":"img/beat.webp","cover":"menu/beat.jpg","wide":"wide/beat.jpg"},"road":{"name":"末路狂飙","sub":"2026 狂潮车队","title":"末路狂飙 · 2026 狂潮车队","url":"https://never5and.github.io/last-road-2026/","thumb":"img/road.webp","cover":"menu/road.jpg","wide":"wide/road.jpg"},"wind":{"name":"风谷对决","sub":"双人攻塔","title":"风谷对决 · 双人攻塔","url":"https://never5and.github.io/windvale-duel/","thumb":"img/wind.webp","cover":"menu/wind.jpg","wide":"wide/wind.jpg","aliases":"双桥奇兵"},"dash":{"name":"理想大逃亡","sub":"单人挑战 · 双人分屏","title":"理想大逃亡","url":"https://never5and.github.io/twin-dash/","thumb":"img/dash.webp","cover":"menu/dash.jpg","wide":"wide/dash.jpg","aliases":"双线飞驰 TWIN DASH"},"five":{"name":"理克理克","sub":"五个世界 · 四十关","title":"Lico Rico理克理克 · 五个世界 · 四十关","url":"https://never5and.github.io/rolling-orchard-stage-1/five/","thumb":"img/five.webp","cover":"menu/five.jpg","wide":"wide/five.jpg","aliases":"滚滚果园 花吹谷 滚动吧！理想同学"},"forest":{"name":"林间来信","sub":"四季驾驶","title":"你的理想来信，请查收","url":"https://never5and.github.io/forest-letters-mega/","thumb":"img/forest.webp","cover":"menu/forest.jpg","wide":"wide/forest.jpg"},"tv":{"name":"怪事 TV","sub":"双屏闪玩秀","title":"怪事 TV · 双屏闪玩秀","url":"https://never5and.github.io/oddtv-twin/","thumb":"img/tv.webp","cover":"menu/tv.jpg","wide":"wide/tv.jpg"},"studio":{"name":"回光照相馆","sub":"恐怖解谜 · 含惊吓与闪光","title":"回光照相馆 · Afterimage","url":"https://never5and.github.io/afterimage-studio/","thumb":"img/studio.webp","cover":"menu/studio.jpg","wide":"wide/studio.jpg"},"western":{"name":"理想同学大战西部快枪手","sub":"原声口令 · 西部对决","title":"理想同学大战西部快枪手","url":"https://never5and.github.io/lixiang-western-duel/","thumb":"img/western.webp","cover":"menu/western.jpg","wide":"wide/western.jpg","aliases":"牛仔帽 西部快枪手 快枪对决 听口令 反应力 开枪 双联屏 双屏双人 western quickdraw duel"}}
const colors=['purple','teal','sky','orange','blue','pink','amber']
const ids=seed.games.map(g=>g.id)
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const copy=item=>JSON.parse(JSON.stringify(item))
const key=t=>String(t).normalize('NFKC').trim().toLowerCase()
function check(ok,reason){if(!ok)throw Error(reason)}
function str(value,n,what,optional=false){
 check(typeof value==='string',what+'格式无效')
 const t=value.trim()
 check((optional||t.length)&&[...t].length<=n&&!/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069<>]/u.test(value),what+'限 '+n+' 个字，请检查是否留空或含特殊符号')
 return t
}
function id(s){
 check(typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,28}$/.test(s)&&!['all','any','constructor','prototype','none'].includes(s),'目录编号无效')
 return s
}
const unique=arr=>new Set(arr).size===arr.length
function validate(data){
 check(data&&data.version===1,'暂不支持这个目录版本')
 const categories=data.categories,tags=data.tags
 let games=data.games
 check(Array.isArray(categories)&&categories.length>=1&&categories.length<=24,'请保留 1 至 24 个分类')
 check(Array.isArray(tags)&&tags.length<=48,'最多可建 48 个标签')
 // Migrate a previously saved twelve-title catalog without changing the
 // user's category, title, tag, visibility or relative order choices.
 if(Array.isArray(games)&&games.length===ids.length-1&&games.every(g=>g&&g.id!=='western')&&
    ids.every(id=>id==='western'||games.some(g=>g.id===id))){
   const extra=copy(seed.games.find(g=>g.id==='western'))
   if(!categories.some(c=>c.id===extra.category))extra.category=categories[0].id
   extra.tags=extra.tags.filter(k=>tags.some(t=>t.id===k))
   games=games.slice();games.splice(1,0,extra)
 }
 check(Array.isArray(games)&&games.length===ids.length,'游戏数量与当前版本不一致，请刷新页面')
 const seen=new Set(),names=new Set(['全部'])
 const cats=categories.map(c=>{
   const name=str(c.name,14,'分类名称'),k=id(c.id)
   check(!seen.has(k)&&!names.has(key(name)),'分类名称或编号重复')
   seen.add(k);names.add(key(name))
   return {id:k,name}
 })
 const labels=new Set(),tagNames=new Set(['全部','全部标签'])
 const palette=tags.map(t=>{
   const name=str(t.name,10,'标签名称'),k=id(t.id)
   check(colors.includes(t.color),'请选择标签颜色')
   check(!labels.has(k)&&!tagNames.has(key(name)),'标签名称或编号重复')
   labels.add(k);tagNames.add(key(name))
   return {id:k,name,color:t.color}
 })
 const visible=new Set(),used=new Set(),named=new Set()
 const items=games.map(g=>{
   const k=id(g.id),title=str(g.title,23,'游戏名称'),subtitle=str(g.subtitle,45,'游戏简介',true)
   check(ids.includes(k)&&!used.has(k),'游戏编号无效或重复')
   check(!named.has(key(title)),'已有同名游戏，请使用不同的名称')
   check(seen.has(g.category),'请为每个游戏指定已有分类')
   check(typeof g.visible==='boolean','上架状态无效')
   check(Array.isArray(g.tags)&&unique(g.tags)&&g.tags.length<=6&&g.tags.every(t=>labels.has(t)),'每款游戏最多选择 6 个已有标签')
   used.add(k);named.add(key(title));if(g.visible)visible.add(k)
   return {id:k,title,subtitle,category:g.category,tags:g.tags.slice(),visible:g.visible}
 })
 check(visible.size>0,'至少保留一个上架入口')
 return {version:1,categories:cats,tags:palette,games:items}
}
function matches(data,g,query){
 const original=titles[g.id]
 const cat=data.categories.find(c=>c.id===g.category)
 const tags=data.tags.filter(t=>g.tags.includes(t.id)).map(t=>t.name)
 const hay=key([g.title,g.subtitle,cat?.name,...tags,original.name,original.title,original.aliases,original.url].filter(Boolean).join(' '))
 return key(query).replace(/^#/,'').split(/\s+/).every(s=>hay.includes(s))
}
function changes(a,b){
 const lines=[]
 for(const [list,name] of [['categories','分类'],['tags','标签']]){
   const old=a[list],next=b[list]
   for(const x of next){
     const y=old.find(z=>z.id===x.id)
     if(!y)lines.push('新建'+name+'「'+x.name+'」')
     else if(x.name!==y.name)lines.push(name+'「'+y.name+'」更名为「'+x.name+'」')
     else if(x.color!==y.color)lines.push('调整「'+x.name+'」颜色')
   }
   for(const x of old)if(!next.some(z=>z.id===x.id))lines.push('删除'+name+'「'+x.name+'」')
   if(!same(old.filter(x=>next.some(z=>z.id===x.id)).map(x=>x.id),next.filter(x=>old.some(z=>z.id===x.id)).map(x=>x.id)))lines.push('调整'+name+'顺序')
 }
 if(!same(a.games.map(g=>g.id),b.games.map(g=>g.id)))lines.push('调整游戏顺序，首位为「'+b.games.find(g=>g.visible).title+'」')
 for(const g of b.games){
   const old=a.games.find(v=>v.id===g.id),edits=[]
   if(g.visible!==old.visible)edits.push(g.visible?'重新上架':'隐藏')
   if(old.title!==g.title)edits.push('原名「'+old.title+'」')
   if(old.subtitle!==g.subtitle)edits.push('修改简介')
   if(old.category!==g.category)edits.push('移至「'+b.categories.find(c=>c.id===g.category).name+'」')
   if(!same(old.tags,g.tags))edits.push('调整标签')
   if(edits.length)lines.push('「'+g.title+'」 '+edits.join('、'))
 }
 return lines
}
const Catalog=Object.freeze({defaults:()=>copy(seed),titles,colors,validate,copy,same,key,changes,matches,
 dump(data){return JSON.stringify(validate(data),null,2)+'\n'}})
if(typeof module==='object'&&module.exports)module.exports=Catalog
else root.HallCatalog=Catalog
})(globalThis)
