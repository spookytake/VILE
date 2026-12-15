const {app,BrowserWindow,ipcMain,safeStorage,shell,dialog}=require('electron')
const path=require('path')
const fs=require('fs'),{spawn}=require('child_process')
const jobs=new Map()
const system=path.join(process.env.SystemRoot,'System32')
function inspect(dir){
 const has=f=>fs.existsSync(path.join(dir,f))
 let m={}
 try{m=JSON.parse(fs.readFileSync(path.join(dir,'package.json'),'utf8').replace(/^\uFEFF/,''))||{}}catch{}
 const deps={...m.dependencies,...m.devDependencies}
 const stack=Object.keys(deps).filter(k=>['react','next','vite','vue','nuxt','svelte','astro','typescript','tailwindcss','express','electron','@angular/core'].includes(k))
 const manager=['pnpm','yarn','bun','npm'].find(k=>m.packageManager?.startsWith?.(k+'@'))||(has('pnpm-lock.yaml')?'pnpm':has('yarn.lock')?'yarn':has('bun.lock')||has('bun.lockb')?'bun':'npm')
 const script=['dev','start'].find(k=>typeof m.scripts?.[k]==='string')
 return {stack:stack.join(' · ')||(has('package.json')?'Node.js':has('index.html')?'HTML':'—'),cmd:script?manager+' run '+script:'',script:m.scripts?.[script]}
}
function stop(job){
 if(!job?.child?.pid||job.child.exitCode!==null)return
 spawn(path.join(system,'taskkill.exe'),['/pid',String(job.child.pid),'/t','/f'],{windowsHide:true}).on('error',()=>{})
}
app.on('before-quit',()=>jobs.forEach(stop))
function workspace(dir,action,cursor){
 const meta=inspect(dir)
 if(action==='terminal'||action==='cursor'){
 const exe=action==='terminal'?path.join(system,'cmd.exe'):cursor||[path.join(process.env.LOCALAPPDATA,'Programs','cursor','Cursor.exe'),path.join(process.env.ProgramFiles,'Cursor','Cursor.exe')].find(x=>fs.existsSync(x))
 if(!exe)return false
 return new Promise(resolve=>{const proc=spawn(exe,action==='terminal'?['/d','/k']:[dir],{cwd:dir,detached:true,stdio:'ignore'});proc.once('error',()=>resolve(false));proc.once('spawn',()=>{proc.unref();resolve(true)})})
 }
 let job=jobs.get(dir)
 if(action==='start'&&meta.cmd&&!job?.child){
 job={log:'> '+meta.cmd+'\n'}
 jobs.set(dir,job)
 const proc=job.child=spawn(path.join(system,'cmd.exe'),['/d','/c',meta.cmd],{cwd:dir,windowsHide:true,env:{...process.env,NO_COLOR:'1'},stdio:['ignore','pipe','pipe']})
 const append=data=>{
 job.log=(job.log+data).replace(/\x1b\[[0-9;?]*[a-zA-Z]/g,'').slice(-10000)
 job.url=job.log.match(/https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\]):\d{1,5}\b/)?.[0]||job.url
 }
 for(const s of [proc.stdout,proc.stderr])s.setEncoding('utf8').on('data',append)
 proc.once('error',e=>append(e.message))
 proc.once('close',code=>{job.child=null;append('\nExit '+code)})
 }
 if(action==='stop')stop(job)
 if(action==='preview'&&job?.child&&job.url){
 const preview=new BrowserWindow({width:1060,height:740,webPreferences:{sandbox:true,nodeIntegration:false,contextIsolation:true,partition:'vile-preview'}})
 const origin=new URL(job.url).origin
 preview.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 preview.webContents.session.setPermissionRequestHandler((a,b,cb)=>cb(false))
 for(const k of ['will-navigate','will-redirect'])preview.webContents.on(k,(e,u)=>{if(new URL(u).origin!==origin)e.preventDefault()})
 preview.loadURL(job.url).catch(()=>{})
 }
 return {...meta,running:!!job?.child,log:job?.log,url:job?.url}
}

if(!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(()=>{
 const db=new (require('node:sqlite').DatabaseSync)(path.join(app.getPath('userData'),'studio.db'))
 db.exec('CREATE TABLE IF NOT EXISTS prefs(k TEXT PRIMARY KEY,v TEXT)')
 const read=k=>db.prepare('SELECT v FROM prefs WHERE k=?').get(k)?.v
 const put=(k,v)=>db.prepare('REPLACE INTO prefs VALUES(?,?)').run(k,v)
 const w=new BrowserWindow({show:false,width:1320,height:840,minWidth:920,minHeight:620,frame:false,backgroundColor:'#050505',icon:path.join(__dirname,'icon.ico'),webPreferences:{webviewTag:true,preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false}})
 w.once('ready-to-show',()=>w.show())
 w.on('closed',()=>app.quit())
 const guestSession=require('electron').session.fromPartition('vile-responsive')
 guestSession.setPermissionRequestHandler((a,b,cb)=>cb(false))
 guestSession.setPermissionCheckHandler(()=>false)
 guestSession.on('will-download',e=>e.preventDefault())
 const demo=require('url').pathToFileURL(path.join(__dirname,'orbit.html')).href
 const allowed=u=>/^https?:\/\//i.test(u)||u.split('#')[0]===demo
 w.webContents.on('will-attach-webview',(e,p,params)=>{
 if(!allowed(params.src)||params.partition!=='vile-responsive')return e.preventDefault()
 delete p.preload
 Object.assign(p,{nodeIntegration:false,nodeIntegrationInSubFrames:false,contextIsolation:true,sandbox:true,webSecurity:true,webviewTag:false})
 })
 w.webContents.on('did-attach-webview',(_,wc)=>{
 wc.on('did-finish-load',()=>{setTimeout(()=>{if(!wc.isDestroyed())wc.invalidate()},200)})
 wc.setWindowOpenHandler(()=>({action:'deny'}))
 for(const event of ['will-navigate','will-redirect'])wc.on(event,(e,url)=>{if(!allowed(url))e.preventDefault()})
 })

 app.on('second-instance',()=>{if(w.isMinimized())w.restore();w.focus()})
 w.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 w.webContents.on('will-navigate',e=>e.preventDefault())
 w.webContents.session.setPermissionRequestHandler((a,b,cb)=>cb(false))
 const folders=new Set(JSON.parse(read('dirs')||'[]'))
 let mini
 function syncMini(p){
 if(mini&&!mini.isDestroyed())mini.webContents.send('mini',{start:p.start,elapsed:p.elapsed,red:p.red,name:p.tasks.find(x=>x.id===p.active)?.name})
 }

 const hub=require('./hub')({w,folders,inspect,read})
 const audit=require('./audit')(w,demo)
 ipcMain.handle('vile',async(e,k,v)=>{
 if(mini&&e.sender===mini.webContents){
 if(k==='pause')w.webContents.send('mini','toggle')
 if(k==='show'){w.restore();w.show();w.focus()}
 if(k==='close')mini.close()
 return
 }
 if(e.senderFrame!==w.webContents.mainFrame)return
 switch(k){
 case 'copy':require('electron').clipboard.writeText(String(v));return
 case 'hub':return hub(v)
 case 'assets':return require('./assets')(w,v)
 case 'audit':return audit({...v,capture:false})
 case 'inspectImage':return audit({...v,capture:true})
 case 'saveDiff':{
 const {filePath}=await dialog.showSaveDialog(w,{defaultPath:'VILE-Difference.png',filters:[{name:'PNG',extensions:['png']}]})
 if(!filePath)return
 try{await fs.promises.writeFile(filePath,Buffer.from(v));return true}catch{return false}
 }
 case 'shots':{
 const target=await dialog.showOpenDialog(w,{properties:['openDirectory','createDirectory']})
 if(target.canceled)return ''
 try{
 const stamp=Date.now()
 for(const [i,id] of v.entries()){
 const wc=require('electron').webContents.fromId(id)
 if(!wc||wc.hostWebContents!==w.webContents||wc.session!==guestSession)throw Error()
 const pic=await wc.capturePage()
 if(pic.isEmpty())throw Error()
 const {width,height}=pic.getSize()
 await fs.promises.writeFile(path.join(target.filePaths[0],'VILE-'+stamp+'-'+i+'-'+width+'x'+height+'.png'),pic.toPNG())
 }
 return target.filePaths[0]
 }catch{return false}
 }

 case 'vaultExport':
 case 'export':{
 const {filePath}=await dialog.showSaveDialog(w,{...(k==='vaultExport'?{defaultPath:'VILE-Vault.json',filters:[{name:'JSON',extensions:['json']}]}:{defaultPath:'VILE-report.txt',filters:[{name:'Text',extensions:['txt']}]})})
 if(filePath)try{await fs.promises.writeFile(filePath,v,'utf8');return true}catch{return false}
 return}
 case 'mini':
 if(mini){mini.focus();return}
 mini=new BrowserWindow({width:370,height:86,alwaysOnTop:true,resizable:false,frame:false,skipTaskbar:true,backgroundColor:'#09090c',webPreferences:{preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true}})
 mini.on('closed',()=>mini=null)
 mini.webContents.on('did-finish-load',()=>syncMini(JSON.parse(read('data'))))
 mini.loadFile('mini.html')
 return
 case 'min':return w.minimize()
 case 'max':return w.isMaximized()?w.unmaximize():w.maximize()
 case 'quit':return w.close()
 case 'load':return {data:JSON.parse(read('data')||'{}'),key:!!read('key')}
 case 'save':syncMini(v);put('data',JSON.stringify(v));return
 case 'folder':{
 const f=(await dialog.showOpenDialog(w,{properties:['openDirectory']})).filePaths[0]
 if(f){folders.add(f);put('dirs',JSON.stringify([...folders]))}return f}
 case 'workspace':{
 if(!folders.has(v.dir))return false
 let cursor=read('cursor')
 if(v.action==='cursor'&&!(cursor&&fs.existsSync(cursor))){
 const found=[path.join(process.env.LOCALAPPDATA,'Programs','cursor','Cursor.exe'),path.join(process.env.ProgramFiles,'Cursor','Cursor.exe')].find(x=>fs.existsSync(x))
 cursor=found||(await dialog.showOpenDialog(w,{title:'Cursor.exe',properties:['openFile'],filters:[{name:'Cursor',extensions:['exe']}]})).filePaths[0]
 if(!cursor||path.basename(cursor).toLowerCase()!=='cursor.exe')return false
 put('cursor',cursor)
 }
 return workspace(v.dir,v.action,cursor)}
 case 'open':
 if(folders.has(v))return !(await shell.openPath(v))
 try{const u=new URL(v);if(['https:','http:'].includes(u.protocol)){await shell.openExternal(u.href);return true}}catch{}return false
 case 'key':if(v&&!safeStorage.isEncryptionAvailable())return false
 put('key',v?safeStorage.encryptString(v).toString('base64'):'');return true
 case 'ask':try{
 const token=safeStorage.decryptString(Buffer.from(read('key'),'base64'))
 const res=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({model:v.model,messages:v.messages.slice(-20)}),signal:AbortSignal.timeout(60000)})
 if(res.ok)return {text:(await res.json()).choices[0].message.content}
 const info=(await res.json().catch(()=>({})))?.error
 const clean=x=>String(x||'').replaceAll(token,'***').replace(/gsk_[a-zA-Z0-9_-]+/g,'***').slice(0,320)
 return {error:res.status,code:clean(info?.code),detail:clean(info?.message)}
 }catch{return {error:'Network'}}
 }
 })
 w.loadFile('index.html',process.argv.includes('--hub-preview')?{hash:'hub'}:process.argv.includes('--inspect-preview')?{hash:'inspect'}:process.argv.includes('--vault-preview')?{hash:'vault'}:process.argv.includes('--assets-preview')?{hash:'assets'}:process.argv.includes('--vile-preview')?{hash:'preview'}:{})
})
