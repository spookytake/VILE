import React,{useState,useRef} from 'react'
import {Star,Plus,Copy,Pencil,Trash2,Sparkles,ArrowUpRight,Download,Upload,Code2,BookOpen,Link2,Terminal,FileText,Boxes,Bug,Save,X,Search,Check} from 'lucide-react'
import RichText from './rich'
const api=window.vile
const kinds=['Промпты|Prompts|プロンプト','Инструкции|Rules|指示','Сниппеты|Snippets|スニペット','Компоненты|Components|コンポーネント','Заметки|Notes|メモ','Решения|Solutions|解決策','Ссылки|Bookmarks|リンク']
const icons=[Terminal,BookOpen,Code2,Boxes,FileText,Bug,Link2]
const blank=()=>({id:crypto.randomUUID(),title:'',body:'',tags:'',kind:0,fav:false,url:''})
const tags=x=>[...new Set(x.tags.split(',').map(s=>s.trim().replace(/^#/,'')).filter(Boolean))]
function starter(t){
 return [
 [0,t('Проверка адаптива|Responsive review|レスポンシブ確認'),'frontend, QA',t('Проверь страницу на ширинах 390, 768 и 1440 px. Для каждой проблемы укажи ширину, селектор и причину.\n\n**Что проверить**\n- Горизонтальная прокрутка\n- Меню и длинные заголовки\n- Доступность кнопок и полей\n\nПредложи минимальные правки CSS. После изменений повтори проверку и перечисли то, что не удалось проверить.|Review the page at 390, 768 and 1440 px. Give the width, selector and cause of each issue.\n\n**Check**\n- Overflow\n- Menus and long headings\n- Accessible buttons and fields\n\nSuggest minimal CSS fixes and retest.|390、768、1440pxで横スクロール、メニュー、ボタンを確認し、原因と修正案を示してください。')],
 [2,t('Плавная типографика|Fluid type|可変フォントサイズ'),'CSS, clamp','.hero-title {\n  font-size: clamp(2rem, 1.1rem + 4vw, 5rem);\n  line-height: 1.06;\n  text-wrap: balance;\n}'],
 [3,t('Кнопка из стекла|Glass button|ガラスボタン'),'UI, CSS','<button class="glass" type="button">VILE</button>\n\n<style>\n.glass {\n  color: #e2e8f0;\n  background: #ffffff10;\n  border: 1px solid #ffffff38;\n  border-radius: 14px;\n  padding: 12px 20px;\n  backdrop-filter: blur(12px);\n}\n</style>'],
 [1,'AGENTS.md','agents, QA',t('Перед работой прочитай README и проверь локальные изменения. Сохрани пользовательские правки.\n\nПосле работы запусти доступные тесты и перечисли оставшиеся ограничения.|Read the README and inspect local changes. Preserve user edits. Run relevant tests and list remaining limitations.|README と変更内容を確認し、既存の変更を保持してください。テスト後に制限を報告してください。')],
 [5,t('Переполнение сетки|Grid overflow|グリッドのはみ出し'),'CSS, grid',t('Если длинный текст растягивает колонку, проверь минимальную ширину дочернего элемента.|Check the minimum width of the child when long text stretches a column.|長文で列が広がる場合は子要素の最小幅を確認してください。')+'\n\n```css\n.grid > * { min-width: 0; overflow-wrap: anywhere; }\n```'],
 [6,'MDN · CSS','reference, CSS','CSS / MDN','https://developer.mozilla.org/en-US/docs/Web/CSS']
 ].map(([kind,title,labels,body,url],i)=>({...blank(),id:'starter-'+i,kind,title,tags:labels,body,url:url||'',fav:i===0}))
}
export default function Vault({p,t,update,hasKey,go}){
 const [defaults]=useState(()=>starter(t)),items=p.vault??defaults
 const [query,Q]=useState(''),[kind,K]=useState(-1),[fav,F]=useState(false),[id,I]=useState(''),[draft,D]=useState(null),[notice,N]=useState(''),[del,Del]=useState(false),[builder,B]=useState(false),[busy,W]=useState(false),[fields,G]=useState(['','','','']),[suggestion,A]=useState('')
 const input=useRef(null)
 const cats=kinds.map(t)
 const list=items.filter(x=>(!fav||x.fav)&&(kind<0||x.kind===kind)&&[x.title,x.body,x.tags,x.url,cats[x.kind]].join(' ').toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>Number(b.fav)-Number(a.fav))
 const x=list.find(z=>z.id===id)||list[0]
 const fieldsNames=['Задача|Task|タスク','Стек|Stack|技術','Ограничения|Constraints|制約','Проверка|Verification|テスト'].map(t)
 const prompt=fields.map((v,i)=>v.trim()?fieldsNames[i]+' — '+v.trim():'').filter(Boolean).join('\n\n')
 function reset(){K(-1);Q('');F(false);Del(false);N('')}
 function edit(e,build=false){D(e);B(build);G(['','','','']);A('');N('');Del(false)}
 function save(){
 if(!draft.title.trim()||(!draft.body.trim()&&draft.kind!==6))return N(t('Заполни название и текст|Enter title and body|タイトルと本文が必要です'))
 if(draft.kind===6){try{if(!['http:','https:'].includes(new URL(draft.url).protocol))throw Error()}catch{return N('URL ?')}}
 const item={...draft,title:draft.title.trim(),tags:tags(draft).join(', '),url:draft.kind===6?draft.url:''}
 update({vault:[item,...items.filter(z=>z.id!==item.id)]});reset();I(item.id);D(null);N(t('Сохранено|Saved|保存済み')+' (˶ᵔ ᵕ ᵔ˶)')
 }
 async function improve(){
 W(true);N('')
 try{const r=await api('ask',{model:p.model.trim(),messages:[{role:'system',content:'Rewrite the supplied task into a concise actionable development prompt in the same language. Preserve constraints and do not invent requirements. Return only the revised prompt.'},{role:'user',content:draft.body}]})
 if(r.text)A(r.text);else N('Groq · '+r.error+' '+(r.detail||''))}finally{W(false)}
 }
 async function load(f){
 if(!f)return
 try{
 if(f.size>8000000)throw Error()
 const a=JSON.parse(await f.text())
 if(!Array.isArray(a)||!a.every(o=>o&&Number.isInteger(o.kind)&&cats[o.kind]&&['title','tags','body','url'].every(k=>typeof o[k]==='string')&&(o.kind!==6||/^https?:\/\//i.test(o.url))))throw Error()
 const seen=new Set(items.map(z=>JSON.stringify([z.kind,z.title,z.body,z.url,z.tags])))
 const added=[]
 for(const z of a){const key=JSON.stringify([z.kind,z.title,z.body,z.url,z.tags]);if(!seen.has(key)){seen.add(key);added.push({...blank(),kind:z.kind,title:z.title,body:z.body,url:z.url,tags:z.tags,fav:!!z.fav})}}
 update({vault:[...added,...items]});reset();N(t('Добавлено|Added|追加')+' · '+added.length)
 }catch{N(t('Нужен JSON VILE до 8 МБ|Expected VILE JSON up to 8 MB|8MB以下のVILE JSONを選択'))}
 }
 return <div className="vault">
 <div className="row"><h2>{t('Библиотека|Vault|ライブラリ')}</h2><i/>
 {!draft&&<><button title={t('Импорт JSON|Import JSON|JSON読込')} onClick={()=>input.current.click()}><Upload/></button><input hidden ref={input} type="file" accept=".json" onChange={e=>{load(e.target.files[0]);e.target.value=''}}/>
 <button title={t('Экспорт JSON|Export JSON|JSON保存')} onClick={async()=>{const r=await api('vaultExport',JSON.stringify(items,null,2));N(r?'JSON ✓':r===false?'JSON ✕':'')}}><Download/></button>
 <button className="buildPrompt" onClick={()=>edit(blank(),true)}><Sparkles/>{t('Конструктор|Prompt builder|作成ツール')}</button>
 <button className="primary create" onClick={()=>edit({...blank(),kind:Math.max(kind,0)})}><Plus/>{t('Запись|New|新規')}</button></>}
 </div>
 {notice&&<div className="vaultNote">{notice}</div>}
 {draft?<div className="editVault panel">
 <div className="row"><input className="vTitle" placeholder={t('Название|Title|タイトル')} value={draft.title} onChange={e=>D({...draft,title:e.target.value})}/><select disabled={builder} value={draft.kind} onChange={e=>D({...draft,kind:+e.target.value})}>{cats.map((c,i)=><option value={i} key={i}>{c}</option>)}</select></div>
 <input placeholder={t('Теги через запятую|Comma-separated tags|タグをカンマで区切る')} value={draft.tags} onChange={e=>D({...draft,tags:e.target.value})}/>
 {draft.kind===6&&<input placeholder="https://" value={draft.url} onChange={e=>D({...draft,url:e.target.value})}/>}
 {builder&&<><div className="fields">{fields.map((f,i)=><input key={i} placeholder={fieldsNames[i]} value={f} onChange={e=>G(fields.map((a,j)=>j===i?e.target.value:a))}/>)}</div><button disabled={!prompt||busy} onClick={()=>{D({...draft,title:draft.title||fields[0].slice(0,70),body:prompt});A('')}}>{t('Собрать текст из полей|Build from fields|項目から生成')}</button></>}
 <textarea className="vBody" placeholder={t('Текст или код…|Text or code…|本文またはコード')} rows={9} value={draft.body} onChange={e=>D({...draft,body:e.target.value})}/>
 {builder&&<><div className="row"><small>{t('Только текст выше → Groq|Only text above → Groq|上の本文のみ → Groq')}</small><i/>{hasKey?<button className="enhance" disabled={!draft.body.trim()||busy} onClick={improve}><Sparkles/>{busy?'…':t('Улучшить с ECHO|Improve with ECHO|ECHOで改善')}</button>:<button onClick={()=>go(5)}>Groq API key ↗</button>}</div>
 {suggestion&&<div className="panel"><RichText text={suggestion}/><button className="accept" onClick={()=>{D({...draft,body:suggestion});A('')}}><Check/>{t('Применить вариант|Use suggestion|適用')}</button></div>}</>}
 <div className="row"><button disabled={busy} onClick={()=>{D(null);N('')}}><X/>{t('Отмена|Cancel|キャンセル')}</button><i/><button className="primary vSave" disabled={busy} onClick={save}><Save/>{t('Сохранить|Save|保存')}</button></div></div>:<>
 <div className="row vSearch"><Search/><input placeholder={t('Поиск по названию, тегам и тексту…|Search titles, tags and content…|タイトル、タグ、本文を検索')} value={query} onChange={e=>{Q(e.target.value);Del(false)}}/><button className={fav?'primary':''} onClick={()=>{F(!fav);Del(false)}}><Star/>{t('Избранное|Favorites|お気に入り')}</button></div>
 <div className="row vFilters">{[t('Все|All|すべて'),...cats].map((c,i)=><button key={i} className={kind===i-1?'primary':''} onClick={()=>{K(i-1);Del(false)}}>{c}</button>)}</div>
 <div className="vaultGrid"><div className="vList"><small>{t('Записи|Entries|項目')}　/　{list.length}</small>{list.map(z=><button key={z.id} className={x===z?'primary':''} onClick={()=>{I(z.id);Del(false);N('')}}>{React.createElement(icons[z.kind])}<span>{z.title}<small>{tags(z).join(' · ')}</small></span>{z.fav&&<Star fill="currentColor"/>}</button>)}</div>
 {x?<div className="panel vDetail"><div className="row"><small>VILE　/　{cats[x.kind]}</small><i/><button className="vFav" onClick={()=>{update({vault:items.map(z=>z.id===x.id?{...z,fav:!z.fav}:z)});Del(false)}}><Star fill={x.fav?'currentColor':'none'}/></button><button className="vEdit" onClick={()=>edit(x)}><Pencil/></button><button onClick={()=>Del(!del)}><Trash2/></button></div>
 {del&&<div className="row"><button onClick={()=>Del(false)}>{t('Отмена|Cancel|キャンセル')}</button><button className="primary" onClick={()=>{update({vault:items.filter(z=>z.id!==x.id)});Del(false)}}>{t('Удалить запись|Delete entry|削除')}</button></div>}
 <h3>{x.title}</h3><div className="row vTags">{tags(x).map(a=><button key={a} onClick={()=>{reset();Q(a)}}>#{a}</button>)}</div>
 {x.kind===6&&<button onClick={()=>api('open',x.url)}>{x.url}<ArrowUpRight/></button>}
 <div className="vText">{[2,3].includes(x.kind)?<pre>{x.body}</pre>:<RichText text={x.body}/>}</div>
 <div className="row"><button className="primary" onClick={async()=>{await api('copy',x.kind===6?x.url:x.body);N(t('Скопировано|Copied|コピー済み')+' ✓')}}><Copy/>{t('Копировать|Copy|コピー')}</button>{x.kind===0&&<button onClick={()=>edit({...x,id:crypto.randomUUID(),fav:false},true)}><Sparkles/>ECHO</button>}</div>
 </div>:<div className="panel"><p>{t('Ничего не найдено|No entries|見つかりません')} (｡•́︿•̀｡)</p><button onClick={reset}>{t('Сбросить фильтры|Reset filters|リセット')}</button></div>}</div></>}
 </div>
}
