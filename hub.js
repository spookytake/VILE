const fs=require('fs'),path=require('path')
const exec=require('util').promisify(require('child_process').execFile)
const cmd=path.join(process.env.SystemRoot,'System32','cmd.exe')
function find(name){
 for(const folder of [...process.env.PATH.split(';'),path.join(process.env.APPDATA,'npm')]){
 const base=folder.replaceAll('"','')
 if(!path.isAbsolute(base))continue
 for(const ext of name==='git'?['.exe']:['.exe','.cmd']){
 const file=path.join(base,name+ext)
 if(fs.existsSync(file))return file
 }
 }
}
module.exports=({w,folders,inspect,read})=>{
 const sessions=new Map()
 const programs={codex:find('codex'),claude:find('claude'),git:find('git'),cmd}
 const send=(id,data,exit)=>{if(!w.isDestroyed())w.webContents.send('pty-out',{id,data,exit})}
 function shutdown(){for(const p of sessions.values())try{p.kill()}catch{}sessions.clear()}
 w.on('closed',shutdown)
 w.webContents.on('did-start-navigation',(_,url,inPlace,main)=>{if(main&&!inPlace)shutdown()})
 return async ({action,dir,id,text,tool,cols,rows,ref})=>{
 try{
 if(action==='tools')return {...programs,cursor:[read('cursor'),path.join(process.env.LOCALAPPDATA,'Programs','cursor','Cursor.exe'),path.join(process.env.ProgramFiles,'Cursor','Cursor.exe')].find(x=>x&&fs.existsSync(x))}
 const session=sessions.get(id)
 if(action==='close'){session?.kill();return}
 if(action==='write'){if(session)session.write(text);return}
 if(action==='resize'){if(session&&cols>1&&rows>1)session.resize(cols,rows);return}
 if(!folders.has(dir)||!fs.statSync(dir).isDirectory())return {error:'Folder'}
 if(action==='start'){
 const exe=programs[tool]
 if(!exe||!['codex','claude','cmd'].includes(tool)||sessions.has(id))throw Error('CLI')
 const batch=exe.endsWith('.cmd')
 const p=require('node-pty').spawn(batch?cmd:exe,batch?['/d','/c',exe]:tool==='cmd'?['/d']:[],{cwd:dir,cols:cols||90,rows:rows||18,name:'xterm-256color',env:{...process.env,TERM:'xterm-256color'}})
 sessions.set(id,p)
 p.onData(data=>send(id,data))
 p.onExit(({exitCode})=>{sessions.delete(id);send(id,'\r\n[exit '+exitCode+']',true)})
 return {pid:p.pid}
 }
 if(action==='instructions'){
 if(!['AGENTS.md','CLAUDE.md'].includes(tool)||!text.trim())throw Error('File')
 await fs.promises.writeFile(path.join(dir,tool),text,{flag:'wx'})
 return {saved:true}
 }
 const git=async(...args)=>(await exec(programs.git,['--no-pager','-c','core.fsmonitor=false','-c','core.hooksPath=NUL',...args],{cwd:dir,timeout:12000,maxBuffer:2097152,windowsHide:true})).stdout.trimEnd()
 if(action==='context'){
 const files=(await fs.promises.readdir(dir,{withFileTypes:true})).filter(f=>!f.isSymbolicLink()&&!/^(\.|node_modules$|dist$|build$|coverage$)|secret|token|password|credential|private|\.key$|\.pem$|\.pfx$|\.env/i.test(f.name)).map(f=>f.name+(f.isDirectory()?'/':'')).slice(0,60)
 const m=inspect(dir)
 return {files,stack:m.stack,cmd:m.cmd}
 }
 if(!programs.git)return {error:'Git'}
 if(action==='state'){
 const branch=await git('branch','--show-current')
 const status=await git('-c','core.quotepath=false','status','--porcelain','--','.')
 const refs=await git('for-each-ref','--sort=-refname','--count=12','--format=%(refname:short)','refs/vile/')
 return {branch:branch||'HEAD',status,refs:refs.split('\n').filter(Boolean)}
 }
 if(action==='checkpoint'){
 if(await git('rev-parse','--show-prefix'))return {error:'Root'}
 const hash=await git('-c','user.name=VILE','-c','user.email=vile@localhost','stash','create','VILE')||await git('rev-parse','HEAD')
 if(!/^[a-f0-9]{40,64}$/.test(hash))throw Error('Git')
 const name='vile/'+Date.now()
 await git('update-ref','refs/'+name,hash,'')
 return {name}
 }
 if(action==='diff'){
 const base=/^vile\/\d+$/.test(ref)?'refs/'+ref:'HEAD'
 return {diff:(await git('diff','--no-ext-diff','--no-textconv',base,'--','.')).slice(0,50000)}
 }
 }catch(e){return {error:e.code==='EEXIST'?'Exists':String(e.stderr||e.message).slice(0,250)}}
 }
}
