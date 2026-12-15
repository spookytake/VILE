const {BrowserWindow,session}=require('electron')
function inspectPage(){
 const all=q=>Array.from(document.querySelectorAll(q))
 const hits={}
 const root=document.documentElement
 function selector(el){
 const parts=[]
 while(el&&el!==root&&parts.length<5){
 if(el.id&&document.querySelectorAll('#'+CSS.escape(el.id)).length===1){parts.unshift('#'+CSS.escape(el.id));break}
 let n=1,s=el
 while(s=s.previousElementSibling)if(s.localName===el.localName)n++
 parts.unshift(el.localName+':nth-of-type('+n+')')
 el=el.parentElement
 }
 return parts.join(' > ').slice(0,200)||'html'
 }
 function hit(key,detail){
 const items=hits[key]??=[]
 if(items.length<10)items.push(detail)
 }
 if(!document.title.trim())hit('title','head > title')
 if(!document.querySelector('meta[name="description" i]')?.content.trim())hit('description','meta[name="description"]')
 if(!document.querySelector('meta[name="viewport" i]')?.content.includes('width=device-width'))hit('viewport','meta[name="viewport"]')
 if(!root.lang.trim())hit('lang','html[lang]')
 const hs=all('h1')
 if(hs.length!==1||!hs[0].textContent.trim())hit('heading','h1 × '+hs.length)
 if(root.scrollWidth>root.clientWidth+1){
 hit('overflow','html +'+(root.scrollWidth-root.clientWidth)+' px')
 for(const e of all('body *').slice(0,6000)){
 if(e.getBoundingClientRect().right>root.clientWidth+1)hit('overflow',selector(e))
 if(hits.overflow.length>=6)break
 }
 }
 for(const img of document.images){
 if(!img.hasAttribute('alt')&&!['presentation','none'].includes(img.role))hit('alt',selector(img))
 if(img.complete&&!img.naturalWidth&&img.currentSrc)hit('image',selector(img))
 }
 for(const el of all('input:not([type=hidden],[type=submit],[type=reset],[type=button],[type=image]),textarea,select,button')){
 if(el.getClientRects().length&&!el.labels?.length&&!el.getAttribute('aria-label')?.trim()&&!el.getAttribute('aria-labelledby')&&!el.title&&!el.textContent.trim()&&!el.querySelector('img[alt],svg title'))hit('label',selector(el))
 }
 const ids=new Set()
 for(const e of all('[id]')){
 if(ids.has(e.id))hit('duplicate',selector(e))
 ids.add(e.id)
 }
 for(const e of all('a[href^="#"]')){
 const href=e.getAttribute('href')
 if(href.length<2||href.includes(':~:text='))continue
 let id=href.slice(1)
 try{id=decodeURIComponent(id)}catch{}
 if(!document.getElementById(id)&&!document.getElementsByName(id).length&&id.toLowerCase()!=='top')hit('anchor',selector(e))
 }
 return {hits,width:innerWidth,height:innerHeight}
}
module.exports=function auditHandler(parent,demo){
 const ses=session.fromPartition('vile-audit')
 ses.setPermissionRequestHandler((a,b,cb)=>cb(false))
 ses.setPermissionCheckHandler(()=>false)
 ses.on('will-download',e=>e.preventDefault())
 let active=false
 return async ({url,sizes,capture=false})=>{
 if(active)return {error:'Busy'}
 if(url==='demo')url=demo
 else try{const u=new URL(url);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error()}catch{return {error:'URL'}}
 if(!Array.isArray(sizes)||sizes.length!==(capture?1:3)||!sizes.every(d=>Array.isArray(d)&&d.length===2&&d.every(n=>Number.isInteger(n)&&n>=240&&n<=3840)))return {error:'Size'}
 active=true
 try{
 const results=[]
 for(const [width,height] of sizes){
 const view=new BrowserWindow({parent,show:false,frame:false,useContentSize:true,width,height,enableLargerThanScreen:true,webPreferences:{session:ses,sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false,disableDialogs:true}})
 const wc=view.webContents
 let timer
 try{
 wc.setWindowOpenHandler(()=>({action:'deny'}))
 wc.setAudioMuted(true)
 for(const event of ['will-navigate','will-redirect'])wc.on(event,(e,u)=>{if(!/^https?:\/\//i.test(u))e.preventDefault()})
 let errors=0
 wc.on('console-message',(e,level)=>{if(e.level==='error'||level===3)errors++})
 const run=async()=>{
 await view.loadURL(url)
 await new Promise(resolve=>setTimeout(resolve,450))
 if(capture){
 await wc.executeJavaScriptInIsolatedWorld(121,[{code:'document.fonts.ready.then(()=>true)'}])
 const grab=async()=>{
 const pic=await wc.capturePage()
 if(pic.isEmpty())throw Error('PNG')
 return pic.resize({width,height}).toPNG()
 }
 const original=await grab()
 if(url!==demo)return {original}
 await wc.insertCSS('h1{transform:translate(24px,0)}button{background:#7034c8!important}figure{transform:translateY(-14px)}')
 await new Promise(resolve=>setTimeout(resolve,200))
 return {original,variant:await grab()}
 }
 const result=await wc.executeJavaScriptInIsolatedWorld(121,[{code:'('+inspectPage.toString()+')()'}])
 try{
 const pic=await wc.capturePage()
 if(!pic.isEmpty()){
 const size=pic.getSize()
 const thumb=Math.max(size.width,size.height)>1440?pic.resize(size.width>size.height?{width:1440}:{height:1440}):pic
 result.shot='data:image/jpeg;base64,'+thumb.toJPEG(82).toString('base64')
 }
 }catch{}
 if(errors)result.hits.console=['console.error × '+errors]
 return result
 }
 results.push(await Promise.race([run(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Timeout')),15000)})]))
 }finally{clearTimeout(timer);if(!view.isDestroyed())view.destroy()}
 }
 return {results}
 }catch(e){return {error:String(e.message).split(' loading ')[0].slice(0,95)}}
 finally{active=false}
 }
}
