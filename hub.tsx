import React,{useEffect,useRef,useState} from 'react'
import {Terminal} from '@xterm/xterm'
import {FitAddon} from '@xterm/addon-fit'
import {FolderOpen,TerminalSquare,GitBranch,Play,Copy,RefreshCw,X,Plus,FileCode,Layers,GitCompare,Check} from 'lucide-react'
const api=window.vile,hub=v=>api('hub',v)
const names={codex:'Codex CLI',claude:'Claude Code',cursor:'Cursor',cmd:'Terminal'}
function Session({tab,active,exit}){
 const ref=useRef(null),instance=useRef(null)
 useEffect(()=>{
 const term=new Terminal({fontSize:13,fontFamily:'Consolas, monospace',cursorBlink:true,scrollback:3000,theme:{background:'#09090d',foreground:'#e2e8f0',cursor:'#bfa5ff'}})
 const fit=new FitAddon();term.loadAddon(fit);term.open(ref.current);fit.fit();instance.current={term,fit}
 const id=tab.id
 const off=window.onPty(e=>{if(e.id===id){term.write(e.data);if(e.exit)exit(id)}})
 term.onData(text=>hub({action:'write',id,text}))
 term.onResize(({cols,rows})=>hub({action:'resize',id,cols,rows}))
 term.attachCustomKeyEventHandler(e=>{
 if(e.ctrlKey&&e.key==='c'&&term.hasSelection()){if(e.type==='keydown')api('copy',term.getSelection());return false}
 return true
 })
 hub({...tab,action:'start',cols:term.cols,rows:term.rows}).then(r=>{if(r?.error){term.writeln(r.error);exit(id)}})
 const observer=new ResizeObserver(()=>{if(ref.current?.clientWidth)fit.fit()});observer.observe(ref.current)
 return()=>{observer.disconnect();off();term.dispose();hub({action:'close',id})}
 },[])
 useEffect(()=>{if(active){instance.current.fit.fit();instance.current.term.focus()}},[active])
 return <div ref={ref} className="consoleBox" style={{display:active?'block':'none'}}/>
}
export default function Hub({p,t,add,visible,handoff}){
 const folders=p.projects.filter(x=>!/^https?:/i.test(x.path))
 const [path,S]=useState(''),[tools,T]=useState({}),[tabs,H]=useState([]),[current,C]=useState(''),[state,G]=useState(null),[notice,N]=useState(''),[diff,D]=useState(null),[ref,R]=useState(''),[target,F]=useState('AGENTS.md'),[close,Q]=useState(''),[pending,W]=useState(false),[drafts,B]=useState({}),[context,K]=useState(null)
 const dir=folders.find(x=>x.path===path)?.path||folders[0]?.path||''
 const draft=drafts[dir]||''
 useEffect(()=>{if(dir&&drafts[''])B(old=>({...old,[dir]:[old[dir],old['']].filter(Boolean).join('\n\n'),'':''}))},[dir])
 const set=text=>B(old=>({...old,[dir]:text}))
 const refresh=async()=>{if(dir){const data=await hub({dir,action:'state'});if(dir===latest.current)G(data)}}
 const latest=useRef(dir);latest.current=dir
 useEffect(()=>{if(visible)hub({action:'tools'}).then(T)},[visible])
 useEffect(()=>{N('');R('');D(null);G(null);K(null);if(!visible||!dir)return
 let loading=false
 const tick=async()=>{if(loading)return;loading=true;await refresh();loading=false}
 tick();const id=setInterval(tick,5000);return()=>clearInterval(id)},[dir,visible])
 useEffect(()=>{if(handoff?.text){set([draft,handoff.text].filter(Boolean).join('\n\n'));N(handoff.source+' → AI Hub ✓')}},[handoff])
 async function open(tool){
 N('')
 if(tool==='cursor'){
 const ok=await api('workspace',{dir,action:'cursor'})
 if(ok)T(await hub({action:'tools'}));else N('Cursor.exe ?')
 return
 }
 const id=crypto.randomUUID()
 H(prev=>[...prev,{tool,id,dir}]);C(id)
 }
 function exit(id){H(old=>old.map(x=>x.id===id?{...x,ended:true}:x))}
 function select(tab){C(tab.id);S(tab.dir)}
 function remove(tab){
 if(!tab.ended&&close!==tab.id){Q(tab.id);return}
 const rest=tabs.filter(x=>x!==tab);H(rest);Q('')
 if(current===tab.id){C('');if(rest.length)select(rest.at(-1))}
 }
 async function action(action){
 W(true);N('')
 const r=await hub({action,dir,text:draft,tool:target,ref});W(false)
 if(latest.current!==dir)return
 if(r.error){N(({Exists:t('Файл уже есть. Он не изменён.|File exists. No changes.|既存ファイルは変更されません。'),Root:t('Выбери корень репозитория|Select the repository root|リポジトリのルートを選択')})[r.error]||r.error);return}
 if(action==='context')K([t('Проект|Project|プロジェクト')+' — '+dir.split(/[\\/]/).pop(),r.stack,r.cmd,r.files.join('\n')].filter(Boolean).join('\n'))
 if(action==='checkpoint'){R(r.name);N(t('Контрольная точка сохранена|Checkpoint saved|保存済み')+' ✓');refresh()}
 if(action==='diff')D(r.diff||t('Нет изменений в отслеживаемых файлах|No tracked changes|変更なし'))
 if(action==='instructions'){N(target+' ✓');refresh()}
 }
 const changes=state?.status?.split('\n').filter(Boolean)||[]
 return <div className="hub">
 <div className="row"><h2>AI Hub</h2><i/><select disabled={!folders.length} title={dir} value={dir} onChange={e=>{S(e.target.value);C(tabs.find(v=>v.dir===e.target.value)?.id||'')}}>{!folders.length&&<option>{t('Выбери проект|Select project|プロジェクト選択')}</option>}{folders.map(x=><option key={x.path} value={x.path}>{x.name}</option>)}</select><button className="primary hubFolder" onClick={async()=>{const path=await api('folder');if(path){add({name:path.split(/[\\/]/).pop()||path,path});S(path);C('')}}}><FolderOpen/>{t('Папка|Folder|フォルダ')}</button></div>
 <div className="agents">{Object.entries(names).map(([k,name])=><button key={k} className={'tool-'+k} title={tools[k]||name} disabled={!dir||(!tools[k]&&k!=='cursor')} onClick={()=>open(k)}><div className="toolIcon">{['◈','✳','◩','›_'][Object.keys(names).indexOf(k)]}</div><div>{name}<small>{tools[k]?t('Найден|Detected|検出済み'):k==='cursor'?'Cursor.exe ↗':'—'}</small></div><i/><Play/></button>)}</div>
 {notice&&<div className="hubNote">{notice}</div>}
 <div className="hubGrid"><div>
 <div className="panel shell"><div className="row tabs"><TerminalSquare/><small>{t('Сессии|Sessions|セッション')} {tabs.length}</small>{tabs.map((tab,i)=><div key={tab.id} className={current===tab.id?'chosen':''}><button title={tab.dir} onClick={()=>select(tab)}>{tab.ended?'○':'●'} {names[tab.tool]} {i+1}</button><button onClick={()=>remove(tab)}><X/></button></div>)}</div>
 {close&&<div className="row">{t('Остановить процесс?|Stop process?|終了しますか？')}<button onClick={()=>remove(tabs.find(z=>z.id===close))}>{t('Да|Yes|はい')}</button><button onClick={()=>Q('')}>{t('Отмена|Cancel|キャンセル')}</button></div>}
 {tabs.map(tab=><Session key={tab.id} tab={tab} active={visible&&current===tab.id&&tab.dir===dir} exit={exit}/>)}
 {!tabs.some(z=>z.id===current&&z.dir===dir)&&<div className="noTerm"><em/><h3>{dir?t('Выбери инструмент выше|Choose a tool above|上のツールを選択'):t('Открой папку проекта|Open a project folder|プロジェクトを開く')}</h3><span>{t('Запускай CLI только в доверенных проектах|Run CLI tools only in trusted folders|信頼できるフォルダのみ')}</span></div>}
 </div>
 <div className="panel gitPanel"><div className="row"><GitBranch/><strong>{state?.branch||'Git'}</strong><i/><button onClick={refresh} disabled={!dir}><RefreshCw/></button><button className="checkpoint" disabled={!state?.branch||pending} onClick={()=>action('checkpoint')}><Plus/>{t('Снимок|Checkpoint|保存')}</button></div>
 {state?.branch?<><div className="row"><select value={ref} onChange={e=>R(e.target.value)}><option value="">HEAD</option>{state.refs.map(x=><option value={x} key={x}>{new Date(+x.split('/')[1]).toLocaleString()}</option>)}</select><button className="showDiff" onClick={()=>action('diff')}><GitCompare/>Diff</button></div>
 <p>{t('Снимок сохраняет только отслеживаемые файлы. Статус относительно HEAD.|Tracked files only. Status against HEAD.|追跡済みのみ。HEADからの変更。')}</p>
 <pre>{changes.length?changes.join('\n'):t('Нет изменений|Clean|変更なし')}</pre></>:<p>{dir?t('Git-репозиторий не найден|No Git repository|リポジトリなし'):'—'}</p>}
 </div></div>
 <div className="panel brief"><div className="row"><FileCode/><strong>{t('Задание|Brief|指示')}</strong><i/><button className="getContext" disabled={!dir||pending} onClick={()=>action('context')}><Layers/>{t('Контекст|Context|情報')}</button></div>
 <textarea placeholder={t('Опиши задачу или передай отчёт из Аудита и Инспектора…|Describe a task or add an Audit or Inspector report…|タスクを入力…')} value={draft} onChange={e=>set(e.target.value)}/>
 <button className="primary" disabled={!draft.trim()} onClick={async()=>{await api('copy',draft);N(t('Скопировано. Вставь в нужную сессию.|Copied. Paste into the target session.|コピー済み。セッションに貼り付けてください。'))}}><Copy/>{t('Скопировать задание|Copy brief|指示をコピー')}</button>
 <small>{t('Инструкции проекта|Project instructions|プロジェクト指示')}</small>
 <select value={target} onChange={e=>F(e.target.value)}><option>AGENTS.md</option><option>CLAUDE.md</option></select>
 <button className="saveRules" disabled={!dir||!draft.trim()||pending} onClick={()=>action('instructions')}><Plus/>{t('Создать из задания|Create from brief|指示から作成')}</button>
 <p>{t('Существующий файл не изменится. Черновики хранятся до закрытия VILE.|Existing files stay intact. Drafts last until VILE closes.|既存ファイルは保持。下書きは終了まで。')}</p></div></div>
 {(diff!==null||context!==null)&&visible&&<div className="overlay"><div className="modal hubModal"><div className="row"><strong>{diff!==null?'Git diff':t('Контекст|Context|情報')}</strong><i/><button onClick={()=>{D(null);K(null)}}><X/></button></div><pre>{diff??context}</pre>{context!==null&&<button className="primary append" onClick={()=>{set([draft,context].filter(Boolean).join('\n\n'));K(null)}}><Check/>{t('Добавить к заданию|Append to brief|追加')}</button>}</div></div>}
 </div>
}
