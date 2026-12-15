import React,{useEffect,useRef,useState,useMemo} from 'react'
import {ImagePlus,Camera,Download,Scan,Columns2,Layers,ZoomIn,X} from 'lucide-react'
const api=window.vile
async function decode(blob,name){
 if(blob.size>33554432)throw Error('32 MB')
 const bitmap=await createImageBitmap(blob)
 if(Math.max(bitmap.width,bitmap.height)>8192||bitmap.width*bitmap.height>12582912){bitmap.close();throw Error('12 MP / 8192 px')}
 return {bitmap,name,w:bitmap.width,h:bitmap.height}
}
function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h
 return c
}
function raster(item,w,h){
 const c=surface(w,h),ctx=c.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.drawImage(item.bitmap,0,0)
 return ctx.getImageData(0,0,w,h)
}
function compare(pair,limit){
 const {a,b,w,h,left,right}=pair
 const data=new ImageData(w,h)
 let count=0,x0=w,y0=h,x1=-1,y1=-1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=(y*w+x)*4
 const l=x<a.w&&y<a.h,r=x<b.w&&y<b.h
 if(!l&&!r)continue
 const d=Math.max(Math.abs(left[i]-right[i]),Math.abs(left[i+1]-right[i+1]),Math.abs(left[i+2]-right[i+2]))
 const hit=l!==r||d>limit
 if(hit){
 count++;x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
 data.data[i]=255;data.data[i+1]=68;data.data[i+2]=123
 }else{
 const v=12+right[i]*.32
 data.data[i]=v;data.data[i+1]=v;data.data[i+2]=v+9
 }
 data.data[i+3]=255
 }
 const map=surface(w,h);map.getContext('2d').putImageData(data,0,0)
 const area=a.w*a.h+b.w*b.h-Math.min(a.w,b.w)*Math.min(a.h,b.h)
 return {count,percent:(100*count/area).toFixed(2),bounds:count?[x0,y0,x1-x0+1,y1-y0+1]:null,map}
}
export default function Inspector({t,p,transfer,visible}){
 const [a,A]=useState(null),[b,B]=useState(null),[url,U]=useState(''),[mode,M]=useState(0),[amount,L]=useState(50),[limit,T]=useState(12),[zoom,Z]=useState(false),[busy,W]=useState(false),[note,N]=useState(''),[point,P]=useState(''),[dims,D]=useState([1440,900])
 const canvas=useRef(null),leftFile=useRef(null),rightFile=useRef(null),stage=useRef(null)
 const pair=useMemo(()=>{
 if(!visible||!a||!b)return null
 const w=Math.max(a.w,b.w),h=Math.max(a.h,b.h)
 if(w*h>12582912)return null
 return {a,b,w,h,left:raster(a,w,h).data,right:raster(b,w,h).data}
 },[a,b,visible])
 const diff=useMemo(()=>pair&&compare(pair,limit),[pair,limit])
 useEffect(()=>()=>a?.bitmap.close(),[a])
 useEffect(()=>()=>b?.bitmap.close(),[b])
 useEffect(()=>{
 if(!pair)return
 const {w,h}=pair,c=canvas.current
 c.width=w;c.height=h
 const g=c.getContext('2d')
 if(mode===2){g.drawImage(diff.map,0,0);return}
 g.fillStyle='white';g.fillRect(0,0,w,h);g.drawImage(a.bitmap,0,0)
 if(mode===0){g.beginPath();g.rect(w*amount/100,0,w,h);g.clip();g.fillRect(0,0,w,h)}
 else g.globalAlpha=amount/100
 if(mode===1){const back=surface(w,h),ctx=back.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.drawImage(b.bitmap,0,0);g.drawImage(back,0,0)}
 else g.drawImage(b.bitmap,0,0)
 },[pair,diff,mode,amount])
 const invalid=t('Нужен PNG, JPG, WebP или AVIF до 32 МБ и 12 Мп|Use PNG, JPG, WebP or AVIF up to 32 MB and 12 MP|32MB・12MP以下の画像を選択')
 async function upload(f,left){
 if(!f||busy)return
 W(true);P('');N('')
 try{
 if(!/^image\/(png|jpeg|webp|avif)$/.test(f.type))throw Error()
 const x=await decode(f,f.name)
 if(left){A(x);if(x.w>=240&&x.h>=240&&x.w<=3840&&x.h<=3840)D([x.w,x.h])}
 else B(x)
 }catch{N(invalid)}finally{W(false)}
 }
 async function shoot(demo){
 if(busy)return
 W(true);P('');N('')
 try{
 const sizes=demo?[[1440,900]]:[dims]
 const target=demo?'demo':/^https?:\/\//i.test(url.trim())?url.trim():'http://'+url.trim()
 const res=await api('inspectImage',{url:target,sizes})
 if(res.error)throw Error(res.error)
 const {original,variant}=res.results[0]
 if(demo){A(await decode(new Blob([original]),'ORBIT · A'));D(sizes[0]);U('');M(0);L(27);Z(false)}
 B(await decode(new Blob([variant||original]),demo?'ORBIT · B':new URL(target).host))
 }catch(e){N(t('Ошибка снимка|Capture failed|撮影失敗')+' · '+e.message)}finally{W(false)}
 }
 useEffect(()=>{if(location.hash==='#inspect')shoot(true)},[])
 async function save(){
 const blob=await new Promise(r=>diff.map.toBlob(r))
 const ok=await api('saveDiff',await blob.arrayBuffer());N(ok?'PNG ✓ (˶ᵔ ᵕ ᵔ˶)':ok===false?'PNG ✕':'')
 }
 function locate(e){
 const r=canvas.current.getBoundingClientRect()
 const x=Math.floor((e.clientX-r.left)*pair.w/r.width),y=Math.floor((e.clientY-r.top)*pair.h/r.height)
 if(x<0||y<0||x>=pair.w||y>=pair.h)return
 const i=(y*pair.w+x)*4
 const hex=(data,obj)=>x>=obj.w||y>=obj.h?'—':'#'+Array.from(data.slice(i,i+3)).map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase()
 P('X '+x+'　Y '+y+'　 A '+hex(pair.left,a)+'　 B '+hex(pair.right,b))
 }
 return <div className="inspect">
 <div className="row"><h2>{t('Инспектор|Inspector|インスペクター')}</h2><i/><button disabled={busy} onClick={()=>shoot(true)}>ORBIT / DEMO</button><button disabled={!diff||busy} onClick={()=>transfer([t('Проверь расхождения с макетом.|Check visual differences.|差分を確認してください。'),'A: '+a.name+' '+a.w+'×'+a.h,'B: '+b.name+' '+b.w+'×'+b.h,'Δ RGB > '+limit+' · '+diff.percent+'% · '+diff.count+' px',diff.bounds&&'x, y, w, h: '+diff.bounds.join(', ')].filter(Boolean).join('\n'),'Inspector')}>AI Hub ↗</button><button className="saveMap"  disabled={!diff||busy} onClick={save}><Download/>PNG</button></div>
 <div className="inputs">{[a,b].map((item,i)=><div className="source" key={i} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();upload(e.dataTransfer.files[0],!i)}}>
 <input hidden ref={i?rightFile:leftFile} type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={e=>{upload(e.target.files[0],!i);e.target.value=''}}/>
 <button disabled={busy} onClick={()=>(i?rightFile:leftFile).current.click()}><ImagePlus/><small>{i?'B':'A'} / {i?t('Вёрстка|Actual|実装'):t('Макет|Reference|見本')}</small><span>{item?.name||t('Выбрать файл|Select file|選択')}</span><i/>{item&&<small>{item.w}×{item.h}</small>}</button>
 {item&&<button disabled={busy} onClick={()=>{(i?B:A)(null);P('');N('')}}><X/></button>}</div>)}</div>
 <form onSubmit={e=>{e.preventDefault();if(url.trim())shoot(false)}}><input placeholder="localhost:3000　/　https://…" value={url} onChange={e=>U(e.target.value)}/>
 {[0,1].map(j=><React.Fragment key={j}>{!!j&&'×'}<input className="dim" type="number" min="240" max="3840" required value={dims[j]||''} onChange={e=>D(dims.map((n,k)=>k===j?Number(e.target.value):n))}/></React.Fragment>)}<button className="primary" disabled={busy||!url.trim()}><Camera/>{t('Снять B|Capture B|B を撮影')}</button></form>
 {note&&<output>{note}</output>}
 {busy&&<progress/>}
 {a&&b&&!pair&&<output>12 MP max</output>}
 {pair&&<>
 <div className="row modes">{[Columns2,Layers,Scan].map((Icon,i)=><button key={i} className={mode===i?'primary':''} onClick={()=>M(i)}><Icon/>{[t('Шторка|Split|分割'),t('Наложение|Overlay|重ねる'),t('Разница|Difference|差分')][i]}</button>)}<i/>
 {mode!==2?<><input aria-label="Blend" type="range" min="0" max="100" value={amount} onChange={e=>L(+e.target.value)}/>{amount}%</>:<><small>{t('Порог RGB|RGB threshold|RGBしきい値')}</small><input type="range" min="0" max="255" value={limit} onChange={e=>T(+e.target.value)}/>{limit}</>}
 <button className={zoom?'primary':''} onClick={()=>Z(!zoom)}><ZoomIn/>1:1</button></div>
 {(a.w!==b.w||a.h!==b.h)&&<output>{t('Размеры разные. Совмещение по левому верхнему углу без растяжения.|Different sizes. Aligned top left, no stretching.|サイズが異なります。左上基準です。')}</output>}
 <div className={'inspectStage '+(zoom?'native':'')} ref={stage}>
 <div className="inspectPicture" style={{width:zoom?pair.w:'min(100%, '+(pair.w/pair.h*45)+'vh)'}} onPointerMove={locate}>
 <canvas ref={canvas}/>
 {mode===0&&<><div className="split" style={{left:amount+'%'}}>↔</div><input aria-label="Split" type="range" value={amount} min="0" max="100" onChange={e=>L(+e.target.value)}/></>}
 </div></div>
 <div className="row measures"><strong>{diff.percent}%</strong><span>{t('различий|different|差分')} · {diff.count.toLocaleString()} px</span><i/><code>{point||'Δ RGB > '+limit}</code></div>
 </>}
 {!pair&&!busy&&<div className="panel">{t('Добавь макет в A и снимок в B. Или укажи URL, чтобы снять видимую область страницы в выбранном размере.|Add reference A and screenshot B or capture a URL at the selected viewport.|A と B を追加するか URL を撮影してください。')} ( •̀ᴗ•́ )و</div>}
 </div>
}
