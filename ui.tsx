import Hub from './hub.tsx'
import {Workflow} from 'lucide-react'
import Inspector from './inspector'
import {Scan} from 'lucide-react'
import Vault from './vault'
import {Library} from 'lucide-react'
import Assets from './assets.tsx'
import {Layers} from 'lucide-react'
import {ScanLine} from 'lucide-react'
import Audit from './audit.tsx'
import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {House,FolderOpen,ListChecks,Timer,Sparkles,Settings,PanelLeft,Minus,Square,X,Play,Pause,Plus,ArrowUpRight,Search,Send,Maximize,Copy} from 'lucide-react'
const api=window.vile,icons=[House,FolderOpen,ListChecks,Timer,Sparkles,Settings,Monitor,ScanLine,Layers,Library,Scan,Workflow]
const fmt=n=>[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,'0')).join(':')
import RichText from './rich'
import {Terminal,SquareArrowOutUpRight,Trash2,Check,ArrowUp} from 'lucide-react'
function CopyText({value}){
 const [done,D]=useState(false)
 return <button onClick={async()=>{await api('copy',value);D(true);setTimeout(()=>D(false),1300)}}>{done?<Check/>:<Copy/>}</button>
}
function Message({x,t}){
 const user=x.role==='user'
 return <div className={'bubble '+x.role}><div className="who">{!user&&<em>V</em>}<small>{user?t('Вы|You|あなた'):'ECHO'}</small><i/><CopyText value={x.content}/></div>
 {user?<p>{x.content}</p>:<RichText text={x.content}/>}</div>
}
const ChatLine=React.memo(Message)
function Project({x,t,open,remove}){
 const [s,S]=useState({}),[error,E]=useState(false)
 const action=async a=>{const res=await api('workspace',{dir:x.path,action:a});if(typeof res==='boolean')E(!res);else S(res||{})}
 useEffect(()=>{action('status')},[])
 useEffect(()=>{if(s.running){const id=setInterval(()=>action('status'),1000);return()=>clearInterval(id)}},[s.running])
 return <div className="project"><div className="row"><strong>{x.name}</strong><i/><button onClick={()=>open(x)}><FolderOpen/></button>{!s.running&&remove}</div>
 <p>{x.path}</p><small>{s.stack}</small>
 <div className="row controls">{s.cmd&&<button className="primary" onClick={()=>action(s.running?'stop':'start')}>{s.running?<><Square/>{t('Стоп|Stop|停止')}</>:<><Play/>{s.cmd}</>}</button>}
 <button onClick={()=>action('terminal')}><Terminal/>{t('Терминал|Terminal|ターミナル')}</button><button onClick={()=>action('cursor')}>Cursor ↗</button>
 {s.running&&s.url&&<button onClick={()=>action('preview')}><SquareArrowOutUpRight/>{s.url}</button>}</div>
 {error&&<p>{t('Не удалось запустить приложение. Проверь установку.|Could not launch. Check installation.|起動できません。インストールを確認してください。')}</p>}
 {s.cmd&&!s.running&&<p>{t('Запускай только доверенные проекты|Run trusted projects only|信頼できるプロジェクトのみ実行')} · {s.script}</p>}
 {s.log&&<pre>{s.log}</pre>}</div>
}

const getTask=p=>p.tasks.find(x=>x.id===p.active)
function tally(p,n){
 const dt=p.start?Math.max(0,n-p.start):0, parts={...(p.parts||{})}
 if(!p.parts&&p.elapsed)parts.free={ms:p.elapsed}
 const id=p.active||'free'
 if(dt)parts[id]={ms:(parts[id]?.ms||0)+dt,name:getTask(p)?.name,project:getTask(p)?.project}
 return {parts,elapsed:p.elapsed+dt,start:p.start?n:0}
}
function Tracker({p,set,t,now,page,toggle,secs,update}){
 const [saved,H]=useState(''),[report,R]=useState(''),[copied,D]=useState(false)
 const current=tally(p,now),free=t('Без задачи|No task|タスクなし'),locale=['ru','en','ja'][p.lang]
 const select=(active,play=false)=>{const n=Date.now();set(old=>({...old,...tally(old,n),active,start:play||old.start?n:0}))}
 const modify=(id,remove)=>set(old=>{
 const n=Date.now()
 const tasks=remove?old.tasks.filter(x=>x.id!==id):old.tasks.map(x=>x.id===id?{...x,done:!x.done,completed:x.done?0:n}:x)
 return {...old,tasks,...(old.active===id?{...tally(old,n),start:0,active:''}:{})}
 })
 const total=id=>fmt(Math.floor((p.sessions.reduce((sum,s)=>sum+(s.parts?.[id]?.ms||0),0)+(current.parts[id]?.ms||0))/1000))
 const finish=()=>{const n=Date.now(),a=tally(p,n);update({start:0,active:'',parts:{},elapsed:0,sessions:[{date:n,secs:Math.floor(a.elapsed/1000),parts:a.parts},...p.sessions]})}
 const days=Array.from({length:7},(_,i)=>{const d=new Date(now);d.setDate(d.getDate()+i-6);return d})
 const same=(ms,d)=>new Date(ms).toDateString()===d.toDateString()
 const sums=days.map((d,i)=>p.sessions.filter(s=>same(s.date,d)).reduce((a,s)=>a+s.secs,i===6?secs:0))
 const done=p.tasks.filter(x=>x.completed&&same(x.completed,days[6]))
 const build=()=>{
 const list={}
 for(const s of [...p.sessions.filter(s=>same(s.date,days[6])),current]){
 for(const [id,x] of Object.entries(s.parts||{free:{ms:s.secs*1000}}))list[id]={...x,ms:(list[id]?.ms||0)+x.ms}
 }
 const lines=[days[6].toLocaleDateString(locale)+' · '+fmt(sums[6]),'',...Object.values(list).map(x=>'• '+[x.project,x.name||free,fmt(Math.floor(x.ms/1000))].filter(Boolean).join(' — '))]
 if(done.length)lines.push('',t('Готово|Completed|完了'),...done.map(x=>'✓ '+x.name))
 H('');R(lines.join('\n'));D(false)
 }
 if(page===2)return <>
 <form onSubmit={e=>{e.preventDefault();const f=e.currentTarget;if(f[0].value.trim())update({tasks:[{id:crypto.randomUUID(),name:f[0].value.trim(),project:f[1].value},...p.tasks]});f.reset()}}>
 <input required maxLength={140} placeholder={t('Новая задача|New task|新しいタスク')}/><select style={{maxWidth:'35%'}}><option value="">{t('Без проекта|No project|プロジェクトなし')}</option>{p.projects.map(x=><option key={x.path}>{x.name}</option>)}</select><button className="primary"><Plus/></button></form>
 {p.tasks.map(x=><div key={x.id} className={'card '+(p.active===x.id?'tracking':'')}><input type="checkbox" checked={!!x.done} onChange={()=>modify(x.id,false)}/><span style={{textDecoration:x.done?'line-through':''}}>{x.name}<br/><small>{x.project}</small></span><i/><small>{total(x.id)}</small>{!x.done&&<button className="taskPlay" onClick={()=>p.active===x.id?toggle():select(x.id,true)}>{p.active===x.id&&p.start?<Pause/>:<Play/>}</button>}<button onClick={()=>modify(x.id,true)}><X/></button></div>)}</>
 return <>
 <div className="row topTools"><button onClick={()=>api('mini')}>◈　Mini VILE</button><button onClick={build}>{t('Отчёт за сегодня|Daily report|日報')}</button></div>
 <div className="metrics"><div className="panel shift">
 <small>{t('Смена|Shift|勤務')}　/　{fmt(p.hours*3600)}</small>
 <h2 className="big">{fmt(secs)}</h2><progress value={secs} max={p.hours*3600}/>
 <select value={p.active||''} onChange={e=>select(e.target.value)}><option value="">{free}</option>{p.tasks.filter(x=>!x.done).map(x=><option key={x.id} value={x.id}>{[x.project,x.name].filter(Boolean).join(' / ')}</option>)}</select>
 <div className="row"><button className="primary shiftToggle" onClick={toggle}>{p.start?<Pause/>:<Play/>}{p.start?t('Пауза|Pause|一時停止'):t('Старт|Start|開始')}</button><button className="finish" disabled={!secs} onClick={finish}>{t('Завершить смену|Finish shift|勤務終了')}</button></div>
 </div><div className="panel stats"><small>{t('Последние 7 дней|Last 7 days|過去7日間')}</small><h2>{fmt(sums.reduce((a,b)=>a+b,0))}</h2>
 <div className="bars">{days.map((d,i)=><div key={i} title={d.toLocaleDateString(locale)+' · '+fmt(sums[i])}><div style={{height:Math.max(3,110*sums[i]/Math.max(p.hours*3600,...sums))}}/><small>{d.toLocaleDateString(locale,{weekday:'short'})}</small></div>)}</div>
 <div className="row">{t('Сегодня|Today|今日')}<i/>{fmt(sums[6])}</div></div></div>
 <small>{t('История смен|Shift history|勤務履歴')}　/　{p.sessions.length}</small>
 {p.sessions.map(s=><details key={s.date} className="panel"><summary>{new Date(s.date).toLocaleString(locale)}　·　{fmt(s.secs)}</summary>{Object.values(s.parts||{free:{ms:s.secs*1000}}).map((x,i)=><div className="row" key={i}><span>{[x.project,x.name||free].filter(Boolean).join(' / ')}</span><i/>{fmt(Math.floor(x.ms/1000))}</div>)}</details>)}
 {report!==null&&report!==''&&<div className="overlay" onClick={()=>R('')}><div className="modal report" onClick={e=>e.stopPropagation()}><div className="row"><h3>{t('Отчёт за сегодня|Daily report|日報')}</h3><i/><button onClick={()=>R('')}><X/></button></div><textarea rows={9} value={report} onChange={e=>{R(e.target.value||' ');D(false);H('')}}/><div className="row"><button className="primary" onClick={async()=>{await api('copy',report);D(true)}}>{copied?<Check/>:<Copy/>}{t('Копировать|Copy|コピー')}</button><button onClick={async()=>{const ok=await api('export',report);H(ok?'✓':ok===false?t('Ошибка записи|Write error|書き込み失敗'):'')}}>↓ TXT {saved}</button></div></div></div>}
 </>
}

import {Monitor,Tablet,Smartphone,Camera,RotateCw,Link2,RefreshCw} from 'lucide-react'
const demo=new URL('orbit.html',location.href).href
function Responsive({p,t,update}){
 const [url,U]=useState(''),[src,S]=useState(demo),[sync,Y]=useState(true),[rev,V]=useState(0),[note,N]=useState(''),[one,O]=useState(-1),[space,Z]=useState([900,480]),[bad,B]=useState({})
 const box=React.useRef(null),lead=React.useRef(0)
 const dims=p.screens||[[1440,900],[768,1024],[390,844]]
 const visible=dims.map((d,i)=>i).filter(i=>one<0||i===one)
 const scale=Math.min(1,(space[0]-16*(visible.length-1))/visible.reduce((a,i)=>a+dims[i][0],0),(space[1]-52)/Math.max(...visible.map(i=>dims[i][1])))
 const views=()=>Array.from(box.current?.querySelectorAll('webview')||[])
 function load(u){
 let addr=u.trim()
 if(addr&&!/^https?:\/\//i.test(addr))addr='http://'+addr
 try{if(addr)new URL(addr)}catch{return N('URL ?')}
 U(addr);S(addr||demo);V(v=>v+1);B({});N('')
 }
 useEffect(()=>{
 const ro=new ResizeObserver(([e])=>Z([e.contentRect.width,e.contentRect.height]))
 ro.observe(box.current)
 return()=>ro.disconnect()
 },[])
 useEffect(()=>{
 const guests=views()
 guests.forEach((g:any)=>g.addEventListener('did-fail-load',e=>{if(e.isMainFrame&&e.errorCode!==-3)B(b=>({...b,[g.id]:e.errorDescription}))}))
 let last=-1,source,waiting=false
 const timer=setInterval(async()=>{
 if(!sync||waiting||guests.length<2)return
 const g=guests.find(e=>e.matches(':hover'))||guests[lead.current]||guests[0]
 if(source!==g){source=g;last=-1}
 waiting=true
 try{
 const y=await g.executeJavaScript('scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)')
 if(Number.isFinite(y)&&y!==last){
 if(last!==-1)for(const v of guests)if(v!==g)v.executeJavaScript('window.scrollTo({behavior:"instant",top:'+y+'*Math.max(0,document.documentElement.scrollHeight-innerHeight)})').catch(()=>{})
 last=y
 }
 }catch{}finally{waiting=false}
 },100)
 return()=>clearInterval(timer)
 },[src,rev,one,sync])
 function size(i,j,val){
 const arr=dims.map(d=>[...d])
 if(j<0)arr[i].reverse()
 else arr[i][j]=Math.max(240,Math.min(3840,Number(val)||dims[i][j]))
 update({screens:arr})
 }
 async function shoot(){
 try{const dir=await api('shots',views().map(v=>v.getWebContentsId()));N(dir===false?'PNG ✕':dir?'PNG ✓ '+dir:'')}catch{N('PNG ✕')}
 }
 return <div className="lab"><div className="row"><h2>{t('Адаптив|Responsive|レスポンシブ')}</h2><i/><button onClick={()=>load('')}>ORBIT / DEMO</button><button className={sync?'primary':''} onClick={()=>Y(!sync)}><Link2/>{t('Прокрутка|Scroll|スクロール')} {sync?'ON':'OFF'}</button><button onClick={shoot}><Camera/>PNG</button></div>
 <form onSubmit={e=>{e.preventDefault();load(url)}}><input list="sites" placeholder="localhost:3000　/　https://…" value={url} onChange={e=>U(e.target.value)}/><datalist id="sites">{p.projects.filter(x=>/^https?:/.test(x.path)).map(x=><option key={x.path} value={x.path}>{x.name}</option>)}</datalist><button className="primary"><RefreshCw/>{t('Открыть|Open|開く')}</button></form>
 <div className="devices">{dims.map(([w,h],i)=>{const Icon=[Monitor,Tablet,Smartphone][i];return <div key={i} className="device"><button className={one===i?'primary':''} onClick={()=>{O(one===i?-1:i);B({})}}><Icon/></button>{[w,h].map((v,j)=><React.Fragment key={j}>{!!j&&'×'}<input type="number" key={v} defaultValue={v} onBlur={e=>size(i,j,e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/></React.Fragment>)}<button onClick={()=>size(i,-1,0)}><RotateCw/></button></div>})}</div>
 <div ref={box} className="screens">{visible.map((i,k)=>{const [w,h]=dims[i];return <div key={i+'-'+rev} onMouseEnter={()=>lead.current=k} style={{width:w*scale}}><small>0{i+1}　{w}×{h}</small><div className="deviceFrame" style={{height:h*scale}}><webview id={'view'+i} src={src} partition="vile-responsive" style={{width:w,height:h,transform:'scale('+scale+')',transformOrigin:'top left'}}/>{bad['view'+i]&&<output>{bad['view'+i]}</output>}</div></div>})}</div>
 <div className="note">{note||t('Нажми на значок устройства, чтобы развернуть экран|Click a device icon to isolate it|アイコンで単独表示')}<i/>{Math.round(scale*100)} %</div></div>
}

function Feedback(){
 const [toast,T]=useState('')
 useEffect(()=>{let id
 const show=e=>{T(e.detail);clearTimeout(id);id=setTimeout(()=>T(''),2600)}
 window.addEventListener('vile-toast',show)
 return()=>{clearTimeout(id);window.removeEventListener('vile-toast',show)}},[])
 return toast?<div className="toast" role="status">✦　{toast}</div>:null
}
const notify=text=>window.dispatchEvent(new CustomEvent('vile-toast',{detail:text}))
function Studio({initial}){
 const [confirmClear,CC]=useState(false)
 const [p,set]=useState(()=>({lang:0,red:false,motion:!matchMedia("(prefers-reduced-motion: reduce)").matches,hours:4,projects:[],sessions:[],chat:[],start:0,elapsed:0,...initial.data,ready:initial.data.ready||location.hash==='#hub'||location.hash==='#inspect'||location.hash==='#vault'||location.hash==='#assets'||location.hash==='#preview',tasks:(initial.data.tasks||[]).map(x=>({...x,id:x.id||crypto.randomUUID()})),model:(!initial.data.model?.trim()||initial.data.model==='llama-3.3-70b-versatile'&&!initial.data.modelMigrated)?'openai/gpt-oss-20b':initial.data.model.trim(),modelMigrated:true}))
 const [key,K]=useState(initial.key),[page,P]=useState(location.hash==='#hub'?11:location.hash==='#inspect'?10:location.hash==='#vault'?9:location.hash==='#assets'?8:location.hash==='#preview'?7:0),[now,N]=useState(Date.now()),[palette,C]=useState(false),[query,Q]=useState(''),[focus,F]=useState(false),[busy,B]=useState(false),[err,E]=useState(''),[msg,M]=useState('')
 const update=React.useCallback(o=>set(old=>({...old,...o})),[]),t=React.useCallback(s=>s.split('|')[p.lang],[p.lang]),names=['Главная|Home|ホーム','Проекты|Projects|プロジェクト','Задачи|Tasks|タスク','Трекер|Tracker|タイマー','ECHO AI|ECHO AI|ECHO AI','Настройки|Settings|設定','Адаптив|Responsive|レスポンシブ','Аудит|Audit|サイト診断','Ассеты|Assets|アセット','Библиотека|Vault|ライブラリ','Инспектор|Inspector|インスペクター','AI Hub|AI Hub|AI Hub'].map(t)
 const visited=React.useRef(new Set());visited.current.add(page)
 const go=i=>{P(i);C(false);CC(false);F(false);E('')},theme=p.red?'Crimson':'Violet',last=p.projects[0],secs=Math.floor((p.elapsed+(p.start?Math.max(0,now-p.start):0))/1000)
 const toggle=()=>{const n=Date.now();N(n);set(old=>({...old,...tally(old,n),start:old.start?0:n}))}
 useEffect(()=>{window.onMini(toggle)},[])
 useEffect(()=>{try{window.initSigil()}catch{document.querySelector("h1").style.color="#e2e8f0"};const id=setInterval(()=>{if(!document.hidden)N(Date.now())},1000);return()=>clearInterval(id)},[])
 useEffect(()=>{
 const section=document.querySelector('main>section')
 section.scrollTop=0
 if(p.motion)section.animate([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:210,easing:'ease-out'})
 },[page])
 const prev=React.useRef(p)
 useEffect(()=>{
 const old=prev.current
 if(old.sessions.length<p.sessions.length)notify(t('Смена сохранена|Shift saved|勤務を保存しました'))
 else if(old.start&&!p.start)notify(t('Таймер на паузе|Timer paused|一時停止'))
 else if(!old.start&&p.start)notify(t('Таймер запущен|Timer started|タイマー開始'))
 else if(old.projects.length<p.projects.length)notify(t('Проект добавлен|Project added|追加しました'))
 prev.current=p
 },[p])
 useEffect(()=>{api('save',p).catch(()=>notify(t('Ошибка сохранения|Save failed|保存失敗')));document.documentElement.lang=['ru','en','ja'][p.lang];window.updateSigil?.(p.red,p.motion)},[p])
 useEffect(()=>{window.onkeydown=e=>{if(e.target.closest?.('.consoleBox'))return;if(e.key==='Escape'){C(false);F(false);CC(false)}if(e.ctrlKey&&e.code==='KeyK'&&p.ready){e.preventDefault();Q('');C(!palette)}}})
 useEffect(()=>{document.querySelector('#end')?.scrollIntoView()},[p.chat,page,busy])
 const open=async item=>{if(await api('open',item.path))update({projects:[item,...p.projects.filter(x=>x.path!==item.path)]});else E(t('Проверь путь или URL|Check path or URL|パスまたはURLを確認してください'))}
 const [handoff,send]=useState(null)
 const transfer=(text,source)=>{send({text,source});go(11)}
 const add=item=>update({projects:[item,...p.projects.filter(x=>x.path!==item.path)]})
 const pref=<><label>{t('Язык|Language|言語')}<select value={p.lang} onChange={e=>update({lang:+e.target.value})}>{['Русский','English','日本語'].map((l,i)=><option key={l} value={i}>{l}</option>)}</select></label>
 <label>{t('Тема|Theme|テーマ')}<button className="tone" onClick={()=>update({red:!p.red})}>{theme}</button></label>
 <label>{t('Анимация|Animation|アニメーション')}<input type="checkbox" checked={p.motion} onChange={()=>update({motion:!p.motion})}/></label>
 <label>{t('Смена, ч|Shift, h|勤務時間')}<select value={p.hours} onChange={e=>update({hours:+e.target.value})}>{Array.from({length:24},(_,i)=><option key={i}>{i+1}</option>)}</select></label></>
 const clock=<button onClick={toggle} className="mono">{p.start?<Pause/>:<Play/>}{fmt(secs)}</button>
 const remove=(k,i)=><button title={t('Убрать из списка|Remove from list|リストから削除')} onClick={()=>update({[k]:p[k].filter((_,j)=>j!==i)})}><X/></button>
 return <main className={(p.motion?'motion ':'')+(p.small?'small ':'')+(focus?'focus':'')} style={{'--rgb':p.red?'153,27,27':'124,58,237'}}>
 <Feedback/><header><b>VILE</b><button title={t('Меню|Menu|メニュー')} onClick={()=>update({small:!p.small})}><PanelLeft/></button><small>/　{names[page]}</small><i/><button onClick={()=>{Q('');C(true)}}><Search/>Ctrl K</button><button className="tone" onClick={()=>update({red:!p.red})}>{theme}</button>{clock}<button onClick={()=>api('min')}><Minus/></button><button onClick={()=>api('max')}><Square/></button><button title={t('Закрыть|Close|閉じる')} onClick={()=>api('quit')}><X/></button></header>
 <aside>{[0,1,6,10,7,8,9,2,3,4,11,5].map(i=><React.Fragment key={i}>{i===5&&<i/>}{[1,8,2,4].includes(i)&&<small>{({1:t('Разработка|Development|開発'),8:t('Ресурсы|Resources|素材'),2:t('Планирование|Planning|計画'),4:t('Ассистенты|Assistants|アシスタント')})[i]}</small>}<button aria-current={page===i?'page':undefined} title={names[i]} className={page===i?'active':''} onClick={()=>go(i)}>{React.createElement(icons[i])}<span>{names[i]}</span></button></React.Fragment>)}</aside>
 <section className={[6,7,8,9,10,11].includes(page)?'inner testing':page===4?'inner echo':page?'inner':''}>
 {page>0&&<div className="pageRule"><span>✦</span></div>}
 <article style={{display:page?'none':'grid'}}><h1>VILE</h1><small>+　FIG. 01</small><small>LIQUID CHROME　+</small>
 <svg viewBox="0 0 300 38"><path id="s" d="M150 37 Q146 14 112 4 Q131 13 135 20 L96 14 113 20 0 21 128 23 119 19 Q143 22 150 37 M150 29 L143 4 150 16Z"/><use href="#s" transform="translate(300) scale(-1 1)"/></svg>
 <button onClick={()=>F(!focus)}><Maximize/>{focus?'Esc':''}</button></article>
 {!page&&<div className="bottom"><div className="card"><small>01 /</small><strong>{last?.name||names[1]}</strong><i/>{last&&<button onClick={()=>go(1)}>{names[1]}</button>}<button className="primary" onClick={()=>last?open(last):go(1)}>{last?t('Открыть|Open|開く'):t('Добавить проект|Add project|追加')}<ArrowUpRight/></button></div><div className="row"><button onClick={()=>go(2)}><ListChecks/>{names[2]} · {p.tasks.filter(x=>!x.done).length}</button><i/><button onClick={()=>go(3)}><Timer/>{fmt(secs)} / {fmt(p.hours*3600)}</button></div></div>}
 {!!page&&page!==4&&page!==6&&page!==7&&page!==8&&page!==9&&page!==10&&page!==11&&<h2>{names[page]}</h2>}
 {page===1&&<><form onSubmit={e=>{e.preventDefault();const f=e.currentTarget;add({name:f[0].value,path:f[1].value});f.reset()}}><input required maxLength={50} placeholder={t('Название|Name|名前')}/><input required type="url" pattern="https?://.+" placeholder="http://localhost:3000"/><button className="primary"><Plus/>URL</button></form>
 <button onClick={async()=>{const path=await api('folder');if(path)add({name:path.split(/[\\/]/).pop()||path,path})}}><FolderOpen/>{t('Добавить папку|Add folder|フォルダを追加')}</button>
 {p.projects.map((x,i)=>!/^https?:/i.test(x.path)?<Project key={x.path} x={x} t={t} open={open} remove={remove('projects',i)}/>:<div className="card" key={x.path}><strong>{x.name}</strong><i/><span>{x.path}</span><button onClick={()=>open(x)}><ArrowUpRight/></button>{remove('projects',i)}</div>)}</>}
 {[2,3].includes(page)&&<Tracker key={page} {...{p,set,t,now,page,toggle,secs,update}}/>}
 {page===4&&<><div className="chathead"><em>V</em><div><h2>ECHO</h2><small>GROQ　/　{p.model}</small></div><i/><button disabled={busy||!p.chat.length} onClick={()=>CC(true)}><Trash2/>{t('Очистить|Clear|クリア')}</button></div>
 {!key&&<button className="primary" onClick={()=>go(5)}>Groq API key ↗</button>}
 <div className="history">{!p.chat.length&&!busy&&<div className="empty"><em>V</em><h2>{t('С чего начнём?|Where shall we start?|何から始めますか？')}</h2></div>}
 {p.chat.map((x,i)=><ChatLine key={i} x={x} t={t}/>)}
 {busy&&<><Message x={{role:'user',content:msg}} t={t}/><small>ECHO　◈ · · ·</small></>}<div id="end"/></div>
 {confirmClear&&<div className="overlay" onClick={()=>CC(false)}><div className="modal" onClick={e=>e.stopPropagation()}><h3>{t('Удалить историю ECHO?|Delete ECHO history?|履歴を削除しますか？')}</h3><div className="row"><button onClick={()=>CC(false)}>{t('Отмена|Cancel|キャンセル')}</button><button className="primary" onClick={()=>{update({chat:[]});CC(false)}}>{t('Удалить|Delete|削除')}</button></div></div></div>}
  <form onSubmit={async e=>{e.preventDefault();if(!msg.trim()||busy||!key)return;const messages=[...p.chat,{role:'user',content:msg}];B(true);E('');const r=await api('ask',{messages:[{role:'system',content:'Respond in the user language. Be concise and direct. Use short paragraphs, blank lines, lists and fenced code blocks. Avoid wide tables and HTML line breaks.'},...messages.slice(-19)],model:p.model.trim()});B(false);if(r.text){update({chat:[...messages,{role:'assistant',content:r.text}]});M('')}else E('Groq · '+r.error+' '+(r.code||'')+' '+(r.error===404?t('Проверь доступ к модели в настройках Groq.|Check model access in Groq settings.|Groqのモデル権限を確認してください。'):r.error===401?t('Проверь API-ключ.|Check API key.|APIキーを確認してください。'):'')+' '+(r.detail||''))}}><textarea readOnly={busy} autoFocus rows={1} value={busy?'':msg} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing&&e.nativeEvent.keyCode!==229){e.preventDefault();if(!e.repeat&&!busy&&key)e.currentTarget.form.requestSubmit()}}} onChange={e=>M(e.target.value)} placeholder={t('Напиши ECHO…|Message ECHO…|ECHOに質問…')}/><button className="primary" disabled={!key||busy||!msg.trim()}><ArrowUp/></button></form><div className="note">{t('До 19 сообщений отправляются в Groq|Up to 19 messages sent to Groq|Groqに最大19件送信')}<i/>Shift + Enter　↵</div></>}
 {visited.current.has(11)&&<div style={{display:page===11?"contents":"none"}}><Hub {...{p,t,add,visible:page===11,handoff}}/></div>}
 {visited.current.has(10)&&<div style={{display:page===10?"contents":"none"}}><Inspector {...{p,t,transfer,visible:page===10}}/></div>}
 {visited.current.has(9)&&<div style={{display:page===9?"contents":"none"}}><Vault {...{t,p,update,hasKey:key,go}}/></div>}
 {visited.current.has(8)&&<div style={{display:page===8?"contents":"none"}}><Assets t={t}/></div>}
 {page===7&&<Audit {...{p,t,go,transfer,hasKey:key}}/>}
 {page===6&&<Responsive {...{p,t,update}}/>}
 {page===5&&<div className="prefs"><div className="panel"><div className="row"><img width="44" src="mark.png"/><h3>VILE　/　1.0</h3><i/><small>{theme}</small></div>{pref}</div><div className="panel"><h3>ECHO / Groq</h3><label>{t('Модель|Model|モデル')}<datalist id="models"><option value="openai/gpt-oss-20b"/><option value="openai/gpt-oss-120b"/></datalist><input list="models" value={p.model} onChange={e=>update({model:e.target.value})}/></label><form onSubmit={async e=>{e.preventDefault();const f=e.currentTarget;if(f[0].value.trim()&&await api('key',f[0].value.trim())){K(true);f.reset();notify(t('Ключ сохранён|Key saved|キーを保存しました'))}else E(t('Шифрование недоступно|Encryption unavailable|暗号化を利用できません'))}}><input required type="password" pattern=".*\S.*" placeholder={key?'Groq API key ✓':'Groq API key'}/><button className="primary">{t('Сохранить|Save|保存')}</button></form>{key&&<button onClick={async()=>{await api('key','');K(false)}}>{t('Удалить ключ|Delete key|キーを削除')}</button>}</div></div>}
 {err&&<output>{err}</output>}
 </section>
 <footer><small>VILE　/　1.0.0</small><i/><small>{p.start?'◉ '+(getTask(p)?.name||names[3]):'✦　ヴァイル'}</small><i/><small>{new Date(now).toLocaleTimeString('en-GB',{timeZone:'Europe/Moscow'})} MSK</small></footer>
 {!p.ready&&<div className="overlay welcome"><div className="modal"><div className="row"><img width="62" src="mark.png"/><b>VILE</b><i/><small>ヴァイル / 1.0</small></div>{pref}<button className="primary" onClick={()=>update({ready:true})}>{t('Начать|Start|開始')}<ArrowUpRight/></button></div></div>}
 {palette&&p.ready&&<div className="overlay" onClick={()=>C(false)}><div className="modal commands" onClick={e=>e.stopPropagation()}><input autoFocus placeholder={t('Перейти…|Go to…|移動…')} value={query} onChange={e=>Q(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.nextElementSibling?.click()}}/>{names.map((n,i)=>n.toLowerCase().includes(query.toLowerCase())&&<button key={i} onClick={()=>go(i)}>{React.createElement(icons[i])}{n}</button>)}</div></div>}
 </main>
}
api('load').then(initial=>createRoot(document.querySelector('#root')).render(<Studio initial={initial}/>))
