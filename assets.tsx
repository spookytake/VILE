import React,{useEffect,useRef,useState} from 'react'
import {Upload,Download,X,Copy,ImagePlus,Layers} from 'lucide-react'
const api=window.vile
const size=n=>n>=1048576?(n/1048576).toFixed(2)+' MB':(n/1024).toFixed(1)+' KB'
async function demo(){
 const c=document.createElement('canvas');c.width=1600;c.height=1000
 const g=c.getContext('2d')
 const bg=g.createRadialGradient(960,490,30,800,550,990)
 ;['#ddd4ff','#8255eb','#3a1c8b','#130832','#06040c'].forEach((v,i)=>bg.addColorStop(i/4,v))
 g.fillStyle=bg;g.fillRect(0,0,1600,1000)
 g.save();g.translate(800,500);g.rotate(-.43)
 for(let i=0;i<8;i++){
 g.rotate(.39)
 const l=g.createLinearGradient(-480,-240,350,240)
 ;['#06031a','#8c81b7','#fff','#282537','#060513','#eaebff','#806dc6','#19112d','#cfcfff','#ffffff','#080315'].forEach((v,j)=>l.addColorStop(j/10,v))
 g.strokeStyle=l;g.lineWidth=68-i*4;g.beginPath();g.ellipse(0,0,630-i*39,130+12*i,0,0,2*Math.PI);g.stroke()
 }
 g.restore();g.fillStyle='white';g.font='bold 92px Arial';g.fillText('VILE',64,124)
 g.font='24px monospace';g.fillText('FORM STUDIES   /   01',65,938);g.fillText('CHROME   ✦   06',1320,938)
 return new Promise(resolve=>c.toBlob(async b=>resolve({name:'Chrome-01.png',bytes:await b.arrayBuffer()})))
}
export default function Assets({t}){
 const [items,I]=useState([]),[idx,J]=useState(0),[s,S]=useState({quality:82,width:'',format:'auto',prefix:''}),[out,O]=useState(null),[notice,N]=useState(''),[drag,G]=useState(false),[busy,B]=useState(false),[split,L]=useState(50)
 const picker=useRef(null),file=items[idx]
 const set=o=>{S({...s,...o});N('')}
 async function add(files){
 let bytes=items.reduce((a,x)=>a+x.bytes.byteLength,0),newItems=[],skip=0
 for(const f of files){
 if(!/\.(avif|webp|jpe?g|png|svg|otf|ttf|woff2?)$/i.test(f.name)||f.size>33554432||bytes+f.size>134217728){skip++;continue}
 bytes+=f.size
 try{newItems.push({name:f.name,bytes:await f.arrayBuffer()})}catch{skip++}
 }
 if(newItems.length){I([...items,...newItems]);J(items.length)}
 N(skip?t('Пропущено|Skipped|スキップ')+' '+skip+' · 32 MB / 128 MB':'')
 }
 useEffect(()=>{
 let dead=false,face
 O(null)
 if(!file)return
 const id=setTimeout(async()=>{
 try{
 const result=await api('assets',{mode:'preview',file,settings:s})
 if(dead)return
 if(result.font){
 face=new FontFace('AssetPreview',file.bytes)
 await face.load();if(dead)return
 document.fonts.add(face)
 }
 O(result)
 }catch{if(!dead)O({error:'Preview'})}
 },180)
 return()=>{dead=true;clearTimeout(id);if(face)document.fonts.delete(face)}
 },[file,s.quality,s.format,s.width])
 async function save(){
 B(true);N('')
 try{const r=await api('assets',{mode:'export',items,settings:s})
 if(r.dir)N(t('Сохранено|Saved|保存済み')+' '+r.count+' · '+r.dir+(r.errors.length?' · ✕ '+r.errors.join(', '):'  (˶ᵔ ᵕ ᵔ˶)'))
 else if(r.error)N(r.error)
 }catch{N('Export ✕')}finally{B(false)}
 }
 return <div className={'assets '+(drag?'dragging':'')} onDragOver={e=>{e.preventDefault();G(true)}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))G(false)}} onDrop={e=>{e.preventDefault();G(false);if(!busy)add(e.dataTransfer.files)}}>
 <div className="row"><h2>{t('Ассеты|Assets|アセット')}</h2><i/><button disabled={busy} onClick={async()=>{if(items.reduce((a,x)=>a+x.bytes.byteLength,0)>125829120)return N('128 MB');const x=await demo();I([...items,x]);J(items.length);N('')}}>CHROME / DEMO</button><button disabled={busy} onClick={()=>picker.current.click()}><Upload/>{t('Добавить|Add files|追加')}</button></div>
 <input hidden ref={picker} type="file" multiple accept=".svg,.png,.jpeg,.jpg,.webp,.avif,.woff,.woff2,.ttf,.otf" onChange={e=>{add([...e.target.files]);e.target.value=''}}/>
 <div className="bench"><div className="stage">
 {!file?<button className="drop" onClick={()=>picker.current.click()}><ImagePlus/><strong>{t('Перетащи файлы сюда|Drop files here|ファイルをドロップ')}</strong><small>PNG　JPG　WEBP　AVIF　SVG</small><small>TTF　OTF　WOFF　WOFF2</small><span>32 MB / 128 MB　(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧</span></button>:<>
 <div className="row fileline"><Layers/>{file.name}<i/><small>{size(file.bytes.byteLength)}</small></div>
 {!out?<div className="panel">◈ · · ·</div>:out.error?<output>{out.error}</output>:out.font?<div className="panel type"><small>{out.family} / {out.style} · АЯ {out.cy?'✓':'—'}</small><div style={{fontFamily:'AssetPreview',fontSize:42}} contentEditable suppressContentEditableWarning>VILE 0123 · Привет</div><pre>{out.css}</pre><button onClick={()=>{api('copy',out.css);N('CSS ✓')}}><Copy/>CSS</button></div>:<>
 <div className="compare"><img src={out.before}/><img style={{clipPath:'inset(0 0 0 '+split+'%)'}} src={out.after}/><div className="split" style={{left:split+'%'}}>↔</div><input aria-label="Before / After" type="range" min="0" max="100" value={split} onChange={e=>L(+e.target.value)}/><small>{t('До|Before|前')}</small><small>{t('После|After|後')}</small></div>
 <div className="row output"><small>{out.ext}　{out.w} × {out.h}</small><i/>{size(out.size)} <span>{out.size>file.bytes.byteLength?'+':''}{Math.round((out.size/file.bytes.byteLength-1)*100)}%</span></div>
 <div className="colors">{out.colors.map(c=><button key={c} title={c} onClick={()=>{api('copy',c);N(c+' ✓')}}><div style={{background:c}}/>{c}</button>)}</div></>}
 </>}
 </div>
 <div className="panel options"><small>{t('Экспорт|Export|書き出し')}　/　{items.length}</small>
 <label>{t('Формат|Format|形式')}<select value={s.format} onChange={e=>set({format:e.target.value})}><option value="auto">WebP / SVG</option>{['webp','jpeg','png','avif','icons'].map(x=><option key={x} value={x}>{x==='icons'?'Favicon × 6':x.toUpperCase()}</option>)}</select></label>
 <label>{t('Качество|Quality|品質')}<span>{s.quality}</span></label><input disabled={['png','icons'].includes(s.format)} type="range" value={s.quality} min="1" max="100" onChange={e=>set({quality:+e.target.value})}/>
 <label>{t('Макс. ширина|Max width|最大幅')}<input type="number" placeholder="px" min={1} max={8192} disabled={s.format==='icons'} value={s.width} onChange={e=>set({width:e.target.value})}/></label>
 <label>{t('Префикс|Prefix|接頭辞')}<input placeholder="vile-01" value={s.prefix} onChange={e=>set({prefix:e.target.value})}/></label>
 <p>{t('Авто → WebP, SVG → SVG, шрифты → CSS. Оригиналы сохраняются.|Auto → WebP, SVG → SVG, fonts → CSS. Originals preserved.|自動 → WebP、SVG → SVG、フォント → CSS。元ファイルは保持。')}</p>
 <button className="primary exportAssets" disabled={!items.length||busy} onClick={save}><Download/>{busy?'…':t('Сохранить все|Export all|すべて保存')}</button>
 </div></div>
 {notice&&<div className="assetNotice">{notice}</div>}
 <div className="queue">{items.map((x,i)=><div className={idx===i?'current':''} key={i}><button onClick={()=>J(i)}>{x.name}</button><button disabled={busy} onClick={()=>{I(items.filter((_,k)=>i!==k));J(Math.max(0,idx-(i<idx||idx===items.length-1?1:0)));N('')}}><X/></button></div>)}</div>
 </div>
}
