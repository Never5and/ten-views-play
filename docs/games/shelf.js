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
const localCodes={"arc":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAe8AAAHvCAAAAABY4ggRAAAFiElEQVR42u3dzW7jIBSAUTPy+78ys5xZREL3B+y056yqKiUkn+gCYXvMi1/kj69Ab/RGb/RGb/RGb/RGb/RGb/TWG73RG73RG73RG73RG73RG73RW2/0Rm/0Rm/0Rm/0Rm/0Rm/0Rm+90Ru90Ru90Ru90Ru90Ru90Ru99UZv9EZv9EZv9EZv9EZv9EZv9P6l7voQo3M+MzDuLM93vuBTJMe1vtEbvfVGb/RGb/RGb/TmuLt1tPoO565x58cfx+ot6i848O1Y3+iN3nqjN3qjN3qjN3pzxr1r4Poe6a5DnmffYte3Y32jN3rrjd7ojd7ojd7ozXH3e6fWeja0fo60ftjV+kZv9EZv9EZv9NYbvdGb7/bi/dT6JurnwVpHsL7RG73RG73RG73RG7315vfYtp86j447js63dXPW+kZv9EZv9EZvvdEbvdGbb9G7nzo2DRbZwJyBEZLvlpzZsL7RG73RG73RG731Rm/05qs17Kc+dtYyubW6HKH1RqjT+kZv9EZv9EZv9EZvvdGbn2LU9/sip0AjNyFtndnVOcnkC2bn12d9ozd6643e6I3e6I3e6M1xvedTk7uAn0dIHhNNXnbf+inqM9v19Cvr2/9z9EZv9EZv9EZv9EZv8nrvnxrZUvz827Mbja13Px3l72HXJqr17f85eqM3eqM3eqM3eqM3LRr2UyNbf/UNzORtAlofLLX8QMl3s77RG73RG7319hXojd7ojd682onr/SN/NgPjJi+wr58jfeyLsr7RG73RW2/0Rm/0Rm/05kn3roHn0dfWj5TOwAuSb7zc3h3WN3qjN3qjt97ojd7ojd682Zi7Bv73Y+tjoa7yuFfgz5Yza72cf1rf6I3e6I3eeqM3eqM3evNmDfupkQ3M+muv1QjJbdjkx4zM4cAkrW/01hu90Ru90Ru90Ru92aj3ev/6VuVcjZu8sj85h8f2Pa1v9EZv9EZvvdEbvdEbvXmfbc+jqj9NKrKtWb+7QHI6ux5YFfls1jd6o7fe6I3e6I3e6I3enDHOHrA8cN6zfpuA5FZwcmu1vvFsfaM3euuN3uiN3uiN3ujNGeOxC9aTD3VqfQDU0jw69Wv1KZxPRW/0Rm+90Ru90Ru90ZsnNVzvf3YLdOTm8Nmug6aR39afXWV9ozd6643e6I3e6I3e6M0Z966BZ/m1bziUWj9HeuAafusbvdFbb/RGb/RGb/RGb87ofR7VfyJPUfr82sif1ee7HDd5iHb5GKvWM7LWN3rrjd7ojd7ojd7ojd5s1Hs+NXJ4tP4AqF1a736a3Fp1vT96ozd6o7fe6I3e6I3evE/v/VM/qx80rd9gdT419eRrrW/0Rm/0Rm+90Ru90Ru9eZ8x3zu1fz+23rv0CoybPJSa3Iad1jd6ozd6o7fe6I3e6I3evNmJ86kRrQdC5/6pR47WzsAkI5uz1jd6o7fe6I3e6I3e6I3enNF7/9Tk1l/yev8Dp0Dr25r1SbZurVrf/p+jN3qjN3qjN3qjN3qTd+8auH5r0shF/pGHOtVPuLbe7zXylCrrG73RG731Rm/0Rm/0Rm+edL93asktxeRdVSO3Xb1WI0Q+0PK3zqeiN3qjt97ojd7ojd7ozUvc3zbh5U1IlwdYI28R+bNRHmH5Ma1v9EZv9NYbvdEbvdEbvXnStv3UuX+E5UX+V2CE1ulcuanXX2t9o7fe6I3e6I3e6I3e6M1Go75FNzrnE3kOU/IFu46qtm7kOp+K3uiN3uitN3qjN3qjN+8zpu/A+kZv9EZv9EZv9EZv9EZv9EZvvdEbvdEbvdEbvdEbvdEbvdEbvfVGb/RGb/RGb/RGb/RGb/RGb/TWG73RG73RG73RG73RG73RG73RW2/0Rm/0Rm/0Rm/0Rm/0Rm/0Rm+9+fn+Amei/PhbPDWaAAAAAElFTkSuQmCC","tofu":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAcMAAAHDCAAAAAB97S4CAAAEuUlEQVR42u3dwY6mKhCAUZn4/q/MLGcxJqSgygb7fKubG5tf5wQXBLX1S4f3xz8BQzEUQzFkKIZiKIYMxVAMxZChGIqhGDIUQzEUQ4ZiKIZiyFAMxVAMGYqhGIohQzEUQzFkKIZiKIYMxVAMxZChGIqhGDIUQzEUQ4ZiKIZiyFAMxVAMGYqhGIrh57vXh2iZ59NH40YOuIqOrbpi89C9VAzFUAwZiqEYiiFDHd2dOtrkulFbHjd10axnntnkFZuH7qViKIZiyFAMxVAMGeq87qqB310/ixzw/BPt8T/7q1dsHrqXiqEYiiFDMRRDMWSoo7v3PbXIktfksdfjnzXzUAzFkKEYiqEYMhRDMdREG6+1Pa9+DdfEhstuB6+qmYfupWIohmLIUAzFUAwZaufK1tp60WBVu902u2Lz0L1UDMVQDBmKoRiKIUOdV+5aWysarNcfG/m/VVdsHrqXiqEYiiFDMRRDMWSoo2t931MLHBv5tujzT3TzUAzFkKEYiqEYMhRDMdRaCfvaIi9Ti7wrrWr1a/JLppO73SZXAc1D91IxFEMxZCiGYiiGDHVeP/dthOEq1eRi3OSznpMPg7a5M2vmoRgyFEMxFEOGYiiGYvi9cp8hnXxtWqT1rXPvPk5atZnNPHQvFUMxFEOGYiiGYshQ21X2DOnw2Gv0Z5Fx17eMVX3q9IWVPfPQvVQMxVAMGYqhGIohQ+1Rwr62yXWj9ccoe+Y5rH+SdHht3TwUQ4ZiKIZiyFAMxVAMP13Z+9omd6VFBltfE+tF1/Z8Or6NIIYMxVAMxZChGIqhGH67hLW2yec3U7eMrS+7RX7tCpyDeSiGDMVQDMWQoRiKoRj+mn7uO6TDpanJzWyT4w6b/L5p6tKfeeheKoZiKIYMxVAMxZChdi73fW3PTT72mfrI5frK3hUYIXLx5qEYMhRDMRRDhmIohmL4lXKfIX0ude/XC2ti19xgkZe0mYdiyFAMxVAMGYqhGIrhB0tYa6ta/Yr88PAnJktdBfQdUjFkKIZiKIYMxVAMxfDbvbGv7bn1DyJEzmG4Cpi62808FEOGYiiGYshQDMVQDH9jufvaIsdO7v2KLJr1wAiRHXfNPBRDMWQohmIohgzFUAz1f63ve2r//rPqlXCRY9fPYfhr5qF7qRiKoRgyFEMxFEOGOrqX97UN68t/FtnX9nwVLXDFPfPMzEP3UjEUQzFkKIZiKIYMdXR36mjrr267lkfocwe8cJlVp2MeupeKoRiKIUMxFEMxZKg9uqsGrvqcQeRh0PUNapHdblfgJO1rE0OGYiiGYshQDMVQDD/Yve+prT8MegUOePf7DPa1iSFDMRRDMWQohmIohh/sPu2EJ/eJ9aJxh8dWvaTNPHQvFUMxFEOGYiiGYshQ21W21pb6VrQWOGB909kVGLdn/pl56F4qhmIohgzFUAzFkKGOLnetrRUNFnladH2dqxWdr3kohgzFUAzFkKEYiqEYfrvW/RuYh2IohmLIUAzFUAwZiqEYiiFDMRRDMWQohmIohgzFUAzFkKEYiqEYMhRDMRRDhmIohmLIUAzFUAwZiqEYiiFDMRRDMWQohmIohgzFUAzFkKEYiqEYMhRDMRRDhtq9v8x5u6ngNl25AAAAAElFTkSuQmCC","music":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAe8AAAHvCAAAAABY4ggRAAAFnklEQVR42u3dS46jMBRAUbuV/W+Z3gCS9T42JHXOsJQYwpVrYBmY1+AP+ecS6I3e6I3e6I3e6I3e6I3e6I3eeqM3eqM3eqM3eqM3eqM3eqM3euuN3uiN3uiN3uiN3uiN3uiN3uitN3qjN3qjN3qjN3qjN3qjN3qjt97ojd7ojd7ojd7ojd7ojd7ojd5/1Kc+xOw8n2t1iGv118j5Xvt/xYGrY36jN3rrjd7ojd7ojd7ozRmf1tGS632zfLTl0mpk7TU5wnzX1TG/0Vtv9EZv9EZv9EZv9KbbZ9fA9dXF+hrpDHwtOcJjV8f8Rm/01hu90Ru90Ru90ZvjPt92wvWNppFxk1tgzW/0Rm/0Rm/0Rm/01hu9+UXfsZ46yx9Y2rXD1fxGb/RGb/RGb/RGb73Rm5+xbT312j/u7DzwzB0teQ6X+Y3e6I3e6I3e6K03eqM336d3PXXXLe/L2+4j+0iXN+5fuRHmU1fH/EZv9NYbvdEbvdEbvdGbMxrWUw/stUwuYNaPFvnr9dTVMb/RG731Rm/0Rm/0Rm/05oyG9dTWxc7l80jrr4VKbjRN/rb6dTC/0Ru90Vtv9EZv9EZv9OYltt3vH7nB/n6Ee/Ul29Z3V839I0Qun/mN3nqjN3qjN3qjN3qjNxvNs3frL11Hv3Y/wv2pJxeIR27cUT6E+Y3eeqM3eqM3eqM3eqM33RrWU+vvbGo9h+W4kS2wY//VGUdPx/z2/xy90Ru90Ru90Ru90Zu8595H1br2mnzWanLBdeTO9+xCrvmN3nqjN3qjN3qjN3qjN93mgb2hu56JGrkD/7EP1L82ViOY3+iN3nqjN3qjN3qjN3pzxivu97935Q4xAkdLvh5r19dG4LeZ3+iN3nqjN3qjN3qjN3pz3Nz1sNB7u+5oP/A80l27bM9eKPPb/3P0Rm/0Rm/0Rm/0Rm/yGp6fOjeNENmJOgIjjNy4kcEiX4tsdnW/P3qjN3rrjd7ojd7ojd486cT7qOprmcvBlqez/OuBB7dGDmx/KnqjN3qjt97ojd7ojd68T+/+1OT65Nlnrd5/beTOIXKIGThJz09Fb/RGb/TWG73RG73Rm/fZtj+1dVFyebTlYMl1z3v1EUbus+Y3eqM3euuN3uiN3uiN3jxp2/NT6+ue94do3X46cueQ/MAIXJLWcc1v/8/RG73RG73RG73RG71p8dk1cGSTZ2Qdsf5Sp/uv1c+h/jN33eRvfvt/jt7ojd7ojd7ojd7oTYve9dTIK5nuP7Bc4VyOW39Z1Aicw/Lpp8mjeX4qeqM3eqO33uiN3uiN3rzPif2p9RXOyLLmCBxiuec0+aTU5MLoDJyv+Y3e6K03eqM3eqM3eqM3x836El3r25nqDuxPnZ0/M7LKaj0VvdEbvfVGb/RGb/RGb57UsD/1Kn/g3sydw+wcd/kkgtbHuXp+KnqjN3qjt94ugd7ojd7ozas1rKe2bj+NrFren0Pkiab3B279xbN8CM9PRW/0Rm+90Ru90Ru90ZuXOPE+qqX6s0vrf40suF65r43czzS/0Ru90Vtv9EZv9EZv9OYlTryP6l59xXD5EqrWd2JFlndbH6Xq+anojd7orTd6ozd6ozd68xKfbzvhyGpoZGl1lMcducHMb/RGb/RGb/TWG73RG735Fl+3nlpfn5zlcSOLqMltrdfqzMxv9EZvvdEbvdEbvdEbvTlu23rq9dQIV+4Dy7XM1n2v9qeiN3qjN3qjN3rrjd7ozRfqXU+d7xpsBj6QXIZNLqLWH/JqfqM3euuN3uiN3uiN3ujNcfNyDcxv9EZv9EZv9EZv9EZv9EZv9NYbvdEbvdEbvdEbvdEbvdEbvdFbb/RGb/RGb/RGb/RGb/RGb/RGb73RG73RG73RG73RG73RG73RG731Rm/0Rm/0Rm/0Rm/0Rm/0Rm/01pvf9x+F/gAWHLQ8KgAAAABJRU5ErkJggg==","howl":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAcMAAAHDCAAAAAB97S4CAAAErklEQVR42u3dUc6rIBCAUblx/1vmbsCEzDBU8D/fY6NWe4IPxErrlw7vn5+AoRiKoRgyFEMxFEOGYiiGYshQDMVQDBmKoRiKIUMxFEMxZCiGYiiGDMVQDMWQoRiKoRgyFEMxFEOGYiiGYshQDMVQDBmKoRiKIUMxFEMxZCiGYiiGDMVQDMXw893zh2iV59MDx33etgfOtwcuqK+/YuPQvVQMxVAMGYqhGIohQx3dXXq05LxRq9wtOe32fBVtrys2Dt1LxVAMxZChGIqhGDLUzt2rDjw/SzV8bG346ZX7ishsXekVG4fupWIohmLIUAzFUAwZ6ujufU+t9LG1HtigGYdiKIYMxVAMxZChGIqhEm081zac/Yr8A7QZh2IohmLIUAzFUAwZiqEWt2yurb913Pn3tW12xcahe6kYiqEYMhRDMRRDhjqk2rm2tuhgfa9PV12xceheKoZiKIYMxVAMxZChjq71fU/t8dPIRFjkK7pxKIZiyFAMxVAMGYqhGGqugufaIgsMRFYgiGxbulDp/CRf8icxDt1LxVAMxZChGIqhGDLU0RXMtZVOY13rjxA5bunprFrq1Dh0LxVDMRRDhmIohmLIUHv0i3VI59+VFqlVntlwt+TpdONQDBmKoRiKIUMxFEMx/F6t9Imw/tZupe92W7Xt/G7GoXupGIqhGDIUQzEUQ4baufbbf19GXm9W+sWRM0suSTo8s24ciiFDMRRDMWQohmIohp+udh3SyHoHwyP06a9Ink7pygbzP4lx6F4qhmIohgzFUAzFkKEOqfZ9bcnpsfl1PVet9tly23bjUAwZiqEYiiFDMRRDMfyDvfe+tuHBIs0/AzfcrXRbayOIIUMxFEMxZCiGYiiGH6z11745sO38C9LmH527AkdInoNx6F4qhmIohgzFUAzFkKGObtlc26plRudfkPZc8lG0yBTdlftJjEP3UjEUQzFkKIZiKIYMdUi/+A9p8pGx5DRW8mDJVRtee5jNOHQvFUMxFEOGYiiGYshQ21WwNkLkH5Xzy4wmz6EHzmx43MgGxqEYMhRDMRRDhmIohmL4Z2qrljNIPor2fITnb0u+ji35bfN5rk0MGYqhGIohQzEUQzH8dq3ve2qPn65aOvR5t9deFGccupeKoRiKIUMxFEMxZKjzKvgP6Q+e/Vo1Ifg8q9YCV9xzX2FtBDFkKIZiKIYMxVAMxfCD3aVHS04hlU5uDY/b37pM/yEVQ4ZiKIZiyFAMxVAMv9296sDJF6QNNxhOuw13a5W7DU99/ncwDt1LxVAMxZChGIqhGDLUId37ntr8mgur5rkii5r+YM0F49C9VAzFUAwZiqEYiiFD7dH9uSsq/eNon9521UvajEP3UjEUQzFkKIZiKIYMtV3L5tr2fSva8+zX/KfX9G7GoXupGIqhGDIUQzEUQ4Y6utq5tvbWweanx+av4gdPsBmH7qViKIZiyFAMxVAMGWrnWvcbGIdiKIZiyFAMxVAMGYqhGIohQzEUQzFkKIZiKIYMxVAMxZChGIqhGDIUQzEUQ4ZiKIZiyFAMxVAMGYqhGIohQzEUQzFkKIZiKIYMxVAMxZChGIqhGDIUQzEUQ4bavf9KZbmaCTsy0QAAAABJRU5ErkJggg==","beat":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAcMAAAHDCAAAAAB97S4CAAAEw0lEQVR42u3dQW7kIBBAUTPy/a/MrEbKwgpDVdHB5P1l1KHtfsILhO3WL728P34ChmIohmLIUAzFUAwZiqEYiiFDMRRDMWQohmIohgzFUAzFkKEYiqEYMhRDMRRDhmIohmLIUAzFUAwZiqEYiiFDMRRDMWQohmIohgzFUAzFkKEYiqEYMhRDMRTD47vzQ7TK4+npL+6jz/aJcfteZ2weupaKoRiKIUMxFEMxZKidu0tHC64btYm/9tG3tfQX/9gZm4eupWIohmLIUAzFUAwZ6tXdqwYerib1iQ+0iW8b/lvpFrfSMzYPXUvFUAzFkKEYiqEYMtSru19xlM/rZ6VrV8/jdvNQDMWQoRiKoRgyFEMx1P+28VrbzOPYhotxqzazmYdiKIYMxVAMxZChGIqh/rVsra0vGiH/pLPhDrb2U2dsHrqWiqEYiiFDMRRDMWSoV1e71tYWDVa6mW3mKW6ffSWpeehaKoZiKIYMxVAMxZChXl3rbzvg9AjBxbhuHoqhGDIUQzEUQ4ZiKIb6toJ9bcE9ZaXvO5hZKcu/nfSKjbDqOXDmoWupGIqhGDIUQzEUQ4bao4J9baVrTMGVsiv2FcHP5s+4dNnNPHQtFUMxFEOGYiiGYshQe1Swry3/ts/8uC19DMNHws2cRf5FC+aha6kYiqEYMhRDMRRDhnpftfvahq3adHbFjiH/SoUe+6HcQyqGDMVQDMWQoRiKoRgeWO17SIObzoK3XJYu3M2M0NJf7B5SMWQohmIohgzFUAzF8MBq7yH90sxqUv4u1F55ZKvuAF01rnnoWiqGYiiGDMVQDMWQofao9j2kX8rfATqzp2zmGIJb59qiH8o8FEOGYiiGYshQDMVQDE/pXjVw6d2ipS8fzZ9FPs9rE0OGYiiGYshQDMVQDA9s2XtIr9hfP/sGz+cvviaOd2aE58E8r00MGYqhGIohQzEUQzE8pWX72kqftjbc7TZcuOt7nabntYkhQzEUQzFkKIZiKIYHVvu8tuFq0vBRaD097lU5wjUaIXg45qEYMhRDMRRDhmIohmJ4YK10w9fMfaHB5bEP3GQafC1q8CzMQzFkKIZiKIYMxVAMxfCUCtbaVj14bdUS3ZU+splDNw/FkKEYiqEYMhRDMRTDX1PtuxGCH3gu+EqFmXF75VfMHG/+1zEPXUvFUAzFkKEYiqEYMtR21T6vLd/wgW7Pn30+nOA7F2bOOP+gOPNQDBmKoRiKIUMxFEMxPKXa95CW7mAbjvu8ohVcgWvrT9N7SMWQoRiKoRgyFEMxFMOzu1cNnL93slV+Nr9JLr8YZ1+bGDIUQzEUQ4ZiKIZieHb3vocWXLDKv+0zuMgX/IB5KIYMxVAMxZChGIqhGJ7Sxmtt+VtEhyMMt6194IFu5qEYMhRDMRRDhmIohmJ4SsvW2vr6EVr6r8/flt+rFnxmnHnoWiqGYiiGDMVQDMWQoV5d7Vpb23aw0vcSfOBNpuaha6kYiqEYMhRDMRRDhnpfrfsNzEMxFEMxZCiGYiiGDMVQDMWQoRiKoRgyFEMxFEOGYiiGYshQDMVQDBmKoRiKIUMxFEMxZCiGYiiGDMVQDMWQoRiKoRgyFEMxFEOGYiiGYshQDMVQDBmKoRiKIUPt3l9Dd8KpO332rAAAAABJRU5ErkJggg==","road":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAe8AAAHvCAAAAABY4ggRAAAFkElEQVR42u3dW47lKBBAQWh5/1umN2AJZSZgqiria1S6gx9H9AfCdh+NP+SfW6A3eqM3eqM3eqM3eqM3eqM3euuN3uiN3uiN3uiN3uiN3uiN3uitN3qjN3qjN3qjN3qjN3qjN3qjt97ojd7ojd7ojd7ojd7ojd7ojd56ozd6ozd6ozd6ozd6ozd6ozd6/1FPfYi+8nzG67jTvyZPJzJu5BBj/90xv9EbvfVGb/RGb/RGb/TmuGfpaMn1vr5ysPqZTU8nuZC79O6Y3+iN3nqjN3qjN3qjN3pz3LNr4KWri9Otqm32g10j1C+ofnfMb/RGb73RG73RG73RG70547n31JIP7k//2nMj9NwI5jd6ozd6ozd6ozd6643e/BrPr7uiyItQIyOMlYcwv9EbvdEbvdEbvfVGb/TmB9q2nrrr7aeRB/cj+0iXfv1qHL075jd6o7fe6I3e6I3e6I3enLF2PbVfcEWRtdex6Wj33h3z27/n6I3e6I3e6I3e6I3e5C1YTz271zKygBkZIbLZdVx7d8xv9NYbvdEbvdEbvdEbvdlowXpqZKExsoA5HWEquSl1+mR/Dxyt5c43eX/Nb/TWG73RG73RG73RG73ZaNv+1PoCZv0c2uzM6kfr5TPrs3s2zG/0Rm/01hu90Ru90Ru9ucOJ/am9PEJ7/UEPHKIFTjK5rbW+j3TXS17Nb/+eozd6ozd6ozd6ozd6s0RfulqX/Np9/WgHViKnl9lWno71VPRGb/RGb73RG73RG725T79hsXPp7tIWOMTYdG1Jw/xGb/RGb/TWG73RG73Rm5ud2J86NTYNlnxaP3KSLXe0XSOY3+itN3qjN3qjN3qjN3qz0YL11MjWzwM7USO/Tf4gaemOXPMbvdFbb/RGb/RGb/RGb457Dhxj6aP/9cXO5Fpm/bNbbTaC+Y3e6I3e6K23W6A3eqM3enO1w9+jWvolp8iKbH2EiMiyceTMzG/0Rm/01hu90Ru90Ru9+dK2/alj02/f9cAPxut/Jhcwk8ulu14pYH6jt97ojd7ojd7ojd7ozUYL1lN3fTdqlEdIrrIuvbbI0Yb5jd7ojd7orTd6ozd6ozc3++79qW321+kI9ef92+x/a4HBkjtch/mN3uiN3uiN3nqjN3qjNz/Ebe9PbbMRpgce5R/Uz6Hl7sOBV6ma3/49R2/0Rm/0Rm/0Rm/0Jq8vfXdpcuW0vlzaZgfe9Z2r5AVFjuZ7VOiN3uitN3qjN3qjN3pziQXP+9e/uJR8RP99hF3Pzx9Ye+3mN3qjN3qjt97ojd7ojd7crB94fWf9UfrpYEsfpa+vhib/2nJXYX6jN3rrjd7ojd7ojd7ozRkL9qfW34laX9a84SH/6ensenms+Y3e6K03eqM3eqM3eqM3Z2x73n/pCPWdnZEfRA6c3Ec6XXAd5jd6ozd6o7fe6I3e6I3eXOe7/anvxspD9JWHSL4mtr4x1v5U9EZv9NYbvdEbvdEbvbnEs3S05NJf8mn9yBJonw02yqeTvCWRvazen4re6I3eeqM3eqM3eqM3X3p2DVz/CFVyhB4YIXlm9Yt//+0wv9EbvdEbvfVGb/RGb/TmZs+9p1Z/9L++ZPs+WHIva8v91vP+6I3e6K03eqM3eqM3enOJ56ed8NJPPUVeKTAd4cC1md/ojd7orTd6ozd6ozd686W+9OH28dUI03Gnkuu0Bz4hZX6jN3qjt97ojd7ojd7ozSXW7k/tXw2WXNbsuQOf/YSU71GhN3qjt97ojd7ojd7ozSX6cA/Mb/RGb/RGb/RGb/RGb/RGb/TWG73RG73RG73RG73RG73RG73RW2/0Rm/0Rm/0Rm/0Rm/0Rm/0Rm+90Ru90Ru90Ru90Ru90Ru90Ru99UZv9EZv9EZv9EZv9EZv9EZv9Nab3+8/S2D3662X25MAAAAASUVORK5CYII=","wind":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAcMAAAHDCAAAAAB97S4CAAAEuUlEQVR42u3dyw6jOBRAwXjE//+yezO7RnLfhwmQOsuIEEjJLCwDY3708P7zFzAUQzEUQ4ZiKIZiyFAMxVAMGYqhGIohQzEUQzFkKIZiKIYMxVAMxZChGIqhGDIUQzEUQ4ZiKIZiyFAMxVAMGYqhGIohQzEUQzFkKIZiKIYMxVAMxZChGIqhGL6+o76L0Xk883S/M3c4s/OE5v4zNg5dS8VQDMWQoRiKoRgy1KM7WvfWOrmV/Nos/9rMbXvBGRuHrqViKIZiyFAMxVAMGerOHbt2XJ+l2rUqba6+Vl9Q13pCxqFrqRiKoRgyFEMxFEOGekjHfQ8tMmk2AjubgU+NQzEUQ4ZiKIZiyFAMxVD/3I3n2s5nv5aLzpaTZsM4FEMxFEOGYiiGYshQDLWjbXNtc9POxqYNbnbGxqFrqRiKoRgyFEMxFEOGel69c21j085mbtvkWxAi70IdxqEYiiFDMRRDMWQohmKo/2uYa/vaeq7RuYcZOLdpHIqhGDIUQzEUQ4ZiKIb6u4a5tsiasl2LziIHmdw2udot8pcYh66lYiiGYshQDMVQDBnq0X3veW2R+0Jbf631jQmR+bNdz4wzDl1LxVAMxZChGIqhGDLUPRqt90Mmp8ciS9yWP1x/ttsFf8k0DsWQoRiKoRgyFEMxFMP3dcW6tuVCsuQSt1nednm89Um+WT5549C1VAzFUAwZiqEYiiFDPaRt69qSN0y23lm6/IlR/jRykNM4FEOGYiiGYshQDMVQDF9dw1xb61Ta+X6TK9iS96a2vtlgdP4lxqFrqRiKoRgyFEMxFEOGunMN95DW58+Sk2a7ZuA+5W2ncSiGDMVQDMWQoRiKoRj+YMcFvxF5XttYfa3+xtFkkZm95eF4N4IYMhRDMRRDhmIohmL4whrm2uoPJ0s+Nu0T+Fr9GM43iGxrHIohQzEUQzFkKIZiKIbvbts9pPUXDJzv7GuHk9zvMA7FkKEYiqEYMhRDMRTDX6l3XVvyPsvkjZjLY7jgnaWRY/AeUjFkKIZiKIYMxVAMxfDdXfFuhPrbPuvTeZGfqJ+bcSiGDMVQDMWQoRiKoRj+Ylc8ry25Iux8g/rtpJFtI/NyxqEYMhRDMRRDhmIohmL4441530NbbRB5Y0J9v7N8vJ/AQRqHrqViKIZiyFAMxVAMGep5bVvXlmwGPm39icjSueQrFXY9us04dC0VQzEUQ4ZiKIZiyFD36GjdW3IKaZS/FnkH6PzWaXo3ghgyFEMxFEOGYiiGYvjujl07jtypudyg/ki45UHuelBc/X8wDl1LxVAMxZChGIqhGDLUQzrue2j1VWkjt219FrD+3lTj0LVUDMVQDBmKoRiKIUM9r+MRRxlZJ3b+tfNaF50l37FqHIohQzEUQzFkKIZiKIZvadtc266noiXXiZ1Pec3c1yLL1rwbQQwZiqEYiiFDMRRDMfyZeufaxqadXfvottbjNQ7FkKEYiqEYMhRDMRTDn2lM/4FxKIZiKIYMxVAMxZChGIqhGDIUQzEUQ4ZiKIZiyFAMxVAMGYqhGIohQzEUQzFkKIZiKIYMxVAMxZChGIqhGDIUQzEUQ4ZiKIZiyFAMxVAMGYqhGIohQzEUQzFkqLv3B1BMta9zKiPiAAAAAElFTkSuQmCC","dash":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAcMAAAHDCAAAAAB97S4CAAAExUlEQVR42u3dwZKdIBBAUUn5/79MtllYId00RJxzl1NvePpO4YJCbf3S4f3yEzAUQzEUQ4ZiKIZiyFAMxVAMGYqhGIohQzEUQzFkKIZiKIYMxVAMxZChGIqhGDIUQzEUQ4ZiKIZiyFAMxVAMGYqhGIohQzEUQzFkKIZiKIYMxVAMxZChGIqhGH6+e36IVnk8PfdtPXA4ka/oLzhj89C1VAzFUAwZiqEYiiFDHdJdOlpy3agF/po8nFY57qozNg9dS8VQDMWQoRiKoRgy1NHdqwae31423FPWR/+2YYtb6Rmbh66lYiiGYshQDMVQDBnq6O7TDvh5KW1+2e15sG4eiqEYMhRDMRRDhmIohvrXXrzWNnwy2/CzV2CE58GstYmhGDIUQzEUQ4ZiKIb655attfXKESJPWxtuZhvuYGv/64zNQ9dSMRRDMWQohmIohgx1dLVrbW3RYD3w1+eSK3B7X0lqHrqWiqEYiiFDMRRDMWSoo2v9tAOeHiG5cNfNQzEUQ4ZiKIZiyFAMxVB/rWCtLbn/LLl7rFcew3O98neIfMA8dC0VQzEUQ4ZiKIZiyFBHt2NfW+ka0/yms8jh7F0bNA9dS8VQDMWQoRiKoRgy1NEVPK8t+ay00ls5kytwwyWvnjv5+RctmIeupWIohmLIUAzFUAwZ6rw2P68tuTQ1/zC10gXByBdfo3HNQzFkKIZiKIYMxVAMxfArLXte2/ADqzZ8rdqK1hedsXtIxZChGIqhGDIUQzEUw69UcA9pcjVp/kFmbXqEnjuhVT+UeehaKoZiKIYMxVAMxZChjm7H89pa5biR9bPnZbfIIl/p8lgzD8WQoRiKoRgyFEMxFMNPd5eOtuq5apGHqbXAuFfgcPqiH8o8FEOGYiiGYshQDMVQDL/SjncjzK+fRf5t+MXXaNz5ETyvTQwZiqEYiiFDMRRDMfyJ1e5ri9y0eT1+YNWy26olxZ77STyvTQwZiqEYiiFDMRRDMfxgy95Dmtx0lly7uhZ9cXKlrPSMzUPXUjEUQzFkKIZiKIYMdUjL3kOavHcy+R7SyC66a/qL5xcEPa9NDBmKoRiKIUMxFEMx/GA73kP6R6ueilZ6kG3RaXbzUAwZiqEYiiFDMRRDMfx0O96NkD20x7++7CbT4bjJ+03NQ9dSMRRDMWQohmIohgx1Xpv3tQ0b3gwaWbsa3mQauXH0CvzbhhcimIeupWIohmLIUAzFUAwZ6nXVvod0/llpkQ9EFuOSm9lKT9M8FEOGYiiGYshQDMVQDL/dvWrg+Xsnk9vAhhvJkgt3712MMw9dS8VQDMWQoRiKoRgy1Du633tokfeb9txg1+iv8wuCzTwUQ4ZiKIZiyFAMxVAMf0ovXmuLLLAll92GX7zhgW7moRgyFEMxFEOGYiiGYviVlq219coRhmtXkc+26eNN3h/bKn8d89C1VAzFUAwZiqEYiiFDva7atba2frD53W7zbwbd8CZT89C1VAzFUAwZiqEYiiFDnVfrfgPzUAzFUAwZiqEYiiFDMRRDMWQohmIohgzFUAzFkKEYiqEYMhRDMRRDhmIohmLIUAzFUAwZiqEYiiFDMRRDMWQohmIohgzFUAzFkKEYiqEYMhRDMRRDhmIohmLIUG/vN5IkxpppnxzhAAAAAElFTkSuQmCC","five":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAe8AAAHvCAAAAABY4ggRAAAFkklEQVR42u3dSW7jMBRAQbKh+1+ZvUwWBoQ/kJadqlVgKBr8QC8ISppr8If88xXojd7ojd7ojd7ojd7ojd7ojd56ozd6ozd6ozd6ozd6ozd6ozd6643e6I3e6I3e6I3e6I3e6I3e6K03eqM3eqM3eqM3eqM3eqM3eqO33uiN3uiN3uiN3uiN3uiN3uiN3n/UVd/F7DyfFTjEKp/v2n8VB74d4xu90Vtv9EZv9EZv9EZvzrha91af4Yzsd+a2XXefjqNXUd+v8Y3e6K03eqM3eqM3eqM3Z1y7dlyfXawvSr2dLr2dWp2P/XaMb/RGb73RG73RG73RG7057vqIs4zMht5uEFmfGlnsanyjN3qjN3qjN3qjN3rrzZe7vu6KZm6DWT7aMr7RG73RG73RG73RG7315rttm0992Oxi5OkCkfv914d9O8a333P0Rm/0Rm/0Rm/0Rm/yeudT5/4TTj4TNbKHsWm/0/hGb/RGb/RGb/TWG73Rm4/WMJ96YK3lE14WlVyquoxv9EZv9EZv9EZv9NYbvfkWsz7f1zrZGbkvfwQOfHaDsf97ML7RG731Rm/0Rm/0Rm/05rjD9/vXp0tX7t9ar6112njmDmx8ozd6643e6I3e6I3e6M1x8+ycY3INZ+vOIvvd9T6qyNGW8Y3e6I3eeqM3eqM3eqM3z9CwPjW5fjIyMZqcp62vZV25yzzwQADjG73RW2/0Rm/0Rm/0Rm+OO/H81F3Tj6t8ZiN36vX9jk1XbHyjt97ojd7ojd7ojd7ozUYN61PrM5HJbSPPWq1PSh6YnL391PhGb/RGb73RG73RG73Rm3c6sT51vNxgBLatPxN1BE5ndF7FyJ1D66JU49vvOXqjN3qjN3qjN3qjNy1630f1e8c/f9afAlBfUjqO7iz5gq36SRrf6K03eqM3eqM3eqM3erPRdfZwycWjM/fprciU7e0hIqtsz84rG99+z9EbvdEbvdEbvdEbvWlxYn3qrdZb9F+fw9p/vq3PMmh99Kvx7fccvdEbvdEbvdEbvdGbFr3PT/0luWL09R5uD1xftZqcDR2dBz5w67/x7fccvdEbvdEbvdEbvdGbvBPvo1pH/2107iFi1xJY4xu90Ru99UZv9EZv9EZvHqL3fv/k3e/j7t/qR2vdoHVOd5R3ZnyjN3rrjd7ojd7ojd7ozRkN76N62+38kdNpncCsr6eNvKVqGt/ojd7orTd6ozd6ozd68wxX697qL2pKHuJ22xE4h8hK1OS859mXUBnffs/RG73RG73RG73RG71pce3a8Qp8+kvrNGzrbGjyJv/6+6iMb/RGb/TWG73RG73RG715iN73Ub3WurIzeYj6qY9NV1GfYja+0Ru99UZv9EZv9EZv9OaMuZ57aj9/tt4IX58Nrb83Krly1nwqeqM3euuN3uiN3uiN3rzT+95H9drrdza93uDsMtHkFc/yITw/Fb3RG731Rm/0Rm/0Rm8eYtv7qCJm4NOVO4fWpwC0fiWz85s0vtFbb/RGb/RGb/RGb/Rmo23vo0o+mjS53/qDUJP/9nphbH2N7K5ZVuPb7zl6ozd6ozd6ozd6ozd516edcHL56dseu5qcyDW+0Ru90Ru99UZv9EZv9OZ5rg8+9+QMZ2TpZ3017AxssOuhqca333P0Rm/0Rm/0Rm/0Rm9abJtPXZ17uL2V/nZqNflp5MxW4HuwPhW90Ru90Ru90Vtv9EZvPtCsz3vuen1Tfd4zcupr08UnT33XUlXj2+85eqM3eqM3eqM3eqM3eXP5Doxv9EZv9EZv9EZv9EZv9EZv9NYbvdEbvdEbvdEbvdEbvdEbvdFbb/RGb/RGb/RGb/RGb/RGb/RGb73RG73RG73RG73RG73RG73RG731Rm/0Rm/0Rm/0Rm/0Rm/0Rm/01pvv9x8MEAP/+Na9yQAAAABJRU5ErkJggg==","forest":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAe8AAAHvCAAAAABY4ggRAAAFj0lEQVR42u3dQW7jMAxAUXuQ+19Z3c4igECKZJz2vWXhOIo/1IUg2/e6+EP+uQR6ozd6ozd6ozd6ozd6ozd6o7fe6I3e6I3e6I3e6I3e6I3e6I3eeqM3eqM3eqM3eqM3eqM3eqM3euuN3uiN3uiN3uiN3uiN3uiN3uitN3qjN3qjN3qjN3qjN3qjN3qj9x/1Oj/FXTmetfuKFRjO6h/v9lcMXB3zG73RW2/0Rm/0Rm/0Rm9mvErPllzvu3PnTa6crsAZkiebvTrmN3qjt97ojd7ojd7ojd7MeHWd+Hx1cbuAuQLHbs97B84b+ZldV8f8Rm/01hu90Ru90Ru90Ztxr68YZenK6fZjkTF03dlvfqM3eqM3euuN3uiN3ujN87y+bcDbBcztYmdkcXblzmt+ozd6ozd6ozd6o7fe6M1v1Lae2rW6eP7I08jS6n08htmrY36jt97ojd7ojd7ojd7oTaPa9dSP3fJ+vil1K7kx9glXx/z2/xy90Ru90Ru90Ru90ZsSBeupT7jPPbJV9fyhqZExLPMbvdEbvdEbvdEbvfVGb36LgvXUrl2g63g4yaFHflvXptRlfqM3eqM3euuN3uiN3ujN49TuT71zH9u6Awecv0Lq/LGr59fsPr5m5jd6643e6I3e6I3e6I3eVHvE/tSuB4tGhtO1IruOr9kyv9EbvdFbb/RGb/RGb/TmGe6B53tGnjxaent8cjU08isGHkpw/m3mt//n6I3e6I3e6I3e6I3elChYT03utexaZS1d4ezaXTqwE9X8Rm+90Ru90Ru90Ru90Ztqbeup7w94L7kMuwIj235x5Axdt/5fx+M1v9Fbb/RGb/RGb/RGb/Sm0cT9/vtB7A6IPNH0/ceSw5ldyPX8VPw/R2/0Rm+9XQK90Ru90ZtHe33sm5OPMX1/hitwsvOF0eTQu441v9EbvfVGb/RGb/RGb/RmxvD+1K43RK3KA7pu0R9Y/zW/0Vtv9EZv9EZv9EZv9KZR2/7UO3BA6WNMS8db+vzUrqGb3+iN3nqjN3qjN3qjN3ozo/Z9VP8ZeMfU+ebRK3ey1X8drsAlMb/RG731Rm/0Rm/0Rm/0Zkbt/f6lL5aafevTueRLs67crzC/0Ru99UZv9EZv9EZv9GbcxPuout76tCrPcOXOsP0VkfEOPAXA/Pb/HL3RG73RG73RG73Rm7zh+/27XjcVkXx31XU8htKXZpnf6I3eeqM3eqM3eqM3ejOudn9q1y3vpV8cGUPyoQTJn+n5qfh/jt7ojd56uwR6ozd6ozeP1na/f/I1S8kb96/jA5K7bLtu3F/mN3qjN3qjt97ojd7ojd48Tu166vs1x8hzTq/Ax67AAecfO98CO7D91PxGb73RG73RG73RG73Rm0b3eu7QdgcMbDQ9/7btb1u5v5rf6I3eeqM3eqM3eqM3ejOuYH9q6TNRt9taI+9sSj40dVX+4q6XcZnf6I3eeqM3eqM3eqM3ejOuYH/q+dLfwG7NyMfOF4jPv8L+VPw/R2/0Rm+90Ru90Ru9eZ6291El75+/ch/brjkmVziTe2RLX0Jlfyp6ozd6643e6I3e6I3ePMTri8deuud05T42e177U9EbvdFbb/RGb/RGb/Tmk75jPfX8+amRZc3zh7Fu33OV3GVrfqM3eqO33uiN3uiN3ujNJ7Wtp67KM5Q+bvQOfMX5UwCS+1PNb/RGb/RGb73RG73RG715ntr11LvpZKvyK2ZfeZW8cb9rq6r57f85eqM3eqM3eqM3eqM3efdyDcxv9EZv9EZv9EZv9EZv9EZv9NYbvdEbvdEbvdEbvdEbvdEbvdFbb/RGb/RGb/RGb/RGb/RGb/RGb73RG73RG73RG73RG73RG73RG731Rm/0Rm/0Rm/0Rm/0Rm/0Rm/01pvf7wf0BvUE5BtxsQAAAABJRU5ErkJggg==","tv":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAcMAAAHDCAAAAAB97S4CAAAEwklEQVR42u3dQY6cMBBAURxx/ys725EGySm7CmHn/VUUdUMzT2ZhGdz6pc3740/AUAzFUAwZiqEYiiFDMRRDMWQohmIohgzFUAzFkKEYiqEYMhRDMRRDhmIohmLIUAzFUAwZiqEYiiFDMRRDMWQohmIohgzFUAzFkKEYiqEYMhRDMRRDhmIohmJ4fPf6IVrm7+mjU/TAiSMHG15Qf/WKjUP3UjEUQzFkKIZiKIYMtV936tEm540ik2brE2ypV1F1xcahe6kYiqEYMhRDMRRDhtqvu+rAk3NiwyP0ud9QtSot9YqNQ/dSMRRDMWQohmIohgy1dfduP7hlfm04GdeNQzEUQ4ZiKIZiyFAMxVD/2h5zbZOr0tZf/rbFtJtx6F4qhmIohgzFUAzFkKG+UdlcW+rU1OTDoJObHPQPXLFx6F4qhmIohgzFUAzFkKH2K3eurepVaMMHPFP/9xp99oUrNg7dS8VQDMWQoRiKoRgy1H4lzLW9sJ5rciKsakOEbhyKoRgyFEMxFEOGYiiG+l3CXFvqbp/98Z/DEw9/TuQIV9HX7EMqhgzFUAzFkKEYiqEYnl3ZM6Trb0VLXba2/pq3SOvXZhy6l4qhGIohQzEUQzFkqP1qVYutqt6gVlXkdWxVuysYh+6lYiiGYshQDMVQDBlq6xLm2iZnyiYntyKfnVztlroLQuQUxqF7qRiKoRgyFEMxFEOG2rrcubYfrb8rbX3iLvLTJxffpf5JjEP3UjEUQzFkKIZiKIYMtXVl69rWD3Y9Hjey/ix1b4TUqT/vaxNDhmIohmLIUAzFUAwPrL07PTbshfmzyCkm58SsaxNDhmIohmLIUAzFUAz/xxL2Ie3LH3iuajvQ5/mzybnBtnxi41AMGYqhGIohQzEUQzE8pU/sjbC+L8H6dga9/uKtaxNDhmIohmLIUAzFUAzP7n7hHJGFb6mzVJEZuPVVdJFpN+9rE0OGYiiGYshQDMVQDA+sbK6tajuDyVL3Fp183vQqukzj0L1UDMVQDBmKoRiKIUN9o7K5tsh6rqq5q8k1ZVVr67yvTQwZiqEYiiFDMRRDMTy7N/YhHX72+Wtt+QORE6c2+d4649C9VAzFUAwZiqEYiiFDbV3r3/1pj//bl7+WumvDFTjuNXdBxqF7qRiKoRgyFEMxFEOG2qSEZ0hTl4w9P1m6fuLI+9ra3MEi12YciiFDMRRDMWQohmIohgeW+762ydmkyHvVItNjzx8YzpStb4s6udGCceheKoZiKIYMxVAMxZChtu7lvRF+1DMP9nzcyAxc1SOiw90gjEMxZCiGYiiGDMVQDMXwlO7dfvD6Q5uTO6RGaoH/ta5NDBmKoRiKIUMxFEMxPKXt5trWl6JFHkiNvMUtknVtYshQDMVQDBmKoRiK4YEl7EO6/u6xqkc511+8FpmMW/+aceheKoZiKIYMxVAMxZChti53XVt79WCT01ip69qGj55WTbAZh+6lYiiGYshQDMVQDBnqc7Xub2AciqEYiiFDMRRDMWQohmIohgzFUAzFkKEYiqEYMhRDMRRDhmIohmLIUAzFUAwZiqEYiiFDMRRDMWQohmIohgzFUAzFkKEYiqEYMhRDMRRDhmIohmLIUAzFUAwZ6uv9BQpCvZdRHYCuAAAAAElFTkSuQmCC","studio":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAcMAAAHDCAAAAAB97S4CAAAExUlEQVR42u3dQY6cMBBAURxx/yt7NpGyCJKnymUa0++voojQkCezsAxu/dDm/fFfwFAMxVAMGYqhGIohQzEUQzFkKIZiKIYMxVAMxZChGIqhGDIUQzEUQ4ZiKIZiyFAMxVAMGYqhGIohQzEUQzFkKIZiKIYMxVAMxZChGIqhGDIUQzEUQ4ZiKIZi+PrO+VO0yuvpl+ft0z88PEN/wB0bh56lYiiGYshQDMVQDBlq687SsyXnjVrugB44w/XJIjN7996xcehZKoZiKIYMxVAMxZCh9utcdeLhbFLPHdByP9FGJxse29ffsXHoWSqGYiiGDMVQDMWQobbu3PjaI5NxyYm7bhyKoRgyFEMxFEOGYiiG+m0PnmuLvFlaOifWjUMxFEOGYiiGYshQDMVQiZbNtd0w+5X8ituqFWzdOBRDhmIohmLIUAzFUAy/u9q5trb+glftbJA8bzMOxVAMGYqhGIohQzEUQ/2tYK7tY+u5Sue5+g53bBx6loqhGIohQzEUQzFkqCdXMNeW3H+zLTq29C564DY/dhfGoWepGIqhGDIUQzEUQ4Z6Ru2GNVqRFzxLZ7QiM2XJWbVj+t7MtYkhQzEUQzFkKIZiKIZvqXZdW2RfguGxPffDw+Y/6BY5IHmscehZKoZiKIYMxVAMxZCh9qvd8CLmdcm9Bnrucj72vmk3DsWQoRiKoRgyFEMxFMNvadn32iJbfB6BAyI/HHnJNPITw1YtyTMOPUvFUAzFkKEYiqEYMtSTW7YP6XCCLbmu7RidN3Ky5LfdkjXjUAwZiqEYiiFDMRRDMXx1Z+nZkp9uOy7/2b3Nb4s6zPfaxJChGIqhGDIUQzEUw3d3rjrx/FuSpWvgjtzJ5l90jVyDcehZKoZiKIYMxVAMxZChtq5gb4Tki5jJrQTm301NfqStdOsD32sTQ4ZiKIZiyFAMxVAMX1jt99qSS9FWrRO74eXVVYvvjEPPUjEUQzFkKIZiKIYMtV+169qGrZqBi+x62hfdUPKLb9a1iSFDMRRDMWQohmIohm+prdqMIPJmaXI+KrlAbX7z0dLXSY1DMWQohmIohgzFUAzF8C0VvEOaXJU2/7W1yExZ6Vq1+X0U7I0ghgzFUAzFkKEYiqEYvrDWn3tp//44vzJu2KotFY7RXXiHVAwZiqEYiiFDMRRDMXxLy9a1JbtetnZ9wHB5WXKKLnLHvfK8xqFnqRiKoRgyFEMxFEOG2rqz9Gzzc1fDv42sP4tMu0VWmnXjUAzFkKEYiqEYMhRDMdT/1e5DWrp16DE62fwX347AryXrxqEYMhRDMRRDhmIohmL4LZ27XXBy69Dj8p9F3gBNTghGVtwZh56lYiiGYshQDMVQDBlq6x4815Z8q3N+Bdv8dN78Vg3GoWepGIqhGDIUQzEUQ4bar2VzbaXvTkY+3dZzF9lylxNZA9eNQzFkKIZiKIYMxVAMxfDV1c61rVq5FVmg1hf9xPDYyMSdd0jFkKEYiqEYMhRDMRTDF9a6/wPjUAzFUAwZiqEYiiFDMRRDMWQohmIohgzFUAzFkKEYiqEYMhRDMRRDhmIohmLIUAzFUAwZiqEYiiFDMRRDMWQohmIohgzFUAzFkKEYiqEYMhRDMRRDhmIohmLIUE/vBy3FtaPiY9CFAAAAAElFTkSuQmCC"}
const qrSrc=g=>!source.enabled?g.qr:source.currentMirror?
 (g.k==='western'?'qr/western-wb.png':g.qr+'?v=shelf1'):(localCodes[g.k]||g.qr)
window.addEventListener('n5-mirror-ready',()=>{
 for(const a of list.querySelectorAll('article[data-id] a[href]')){
  const item=names.get(a.closest('article').dataset.id)
  if(item)bindLink(a,item.g)
 }
 if(dialog.open&&!dialog.querySelector('.row').hidden){
  const selected=dialog.querySelector('[data-view][aria-pressed=true]')
  if(selected)show(selected.dataset.view)
 }
})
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
  // The mirror includes the editor's published catalog. Read it with the
  // same share code as the games, including during a GitHub outage.
  const path=new URL('catalog.json',location.href)
  const dest=source.atMirror?source.cloud(path.pathname):path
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
