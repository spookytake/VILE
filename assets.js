const fs=require('node:fs/promises'),path=require('node:path')
const {dialog}=require('electron')
const sharp=require('sharp')
const {optimize}=require('svgo')
const fontkit=require('fontkit')
const image=buf=>sharp(buf,{limitInputPixels:50000000,failOn:'error'})
const preview=async buf=>'data:image/png;base64,'+(await image(buf).rotate().resize({width:1100,height:800,fit:'inside',withoutEnlargement:true}).png().toBuffer()).toString('base64')
const safe=s=>s.replace(/[^\p{L}\p{N} _.-]/gu,'_').replace(/^[. ]+|[. ]+$/g,'').slice(0,90)||'asset'
async function palette(buf){
 const raw=await image(buf).resize(100,100,{fit:'inside'}).toColourspace('srgb').ensureAlpha().raw().toBuffer()
 const map=new Map()
 for(let n=0;n<raw.length;n+=4){
 if(raw[n+3]<100)continue
 const rgb=[raw[n],raw[n+1],raw[n+2]],key=rgb.map(v=>v>>5).join()
 const entry=map.get(key)||[0,0,0,0]
 rgb.forEach((v,i)=>entry[i]+=v);entry[3]++;map.set(key,entry)
 }
 const colors=[]
 for(const a of [...map.values()].sort((a,b)=>b[3]-a[3])){
 const c=a.slice(0,3).map(v=>Math.round(v/a[3]))
 if(colors.every(x=>Math.hypot(...x.map((v,i)=>v-c[i]))>52))colors.push(c)
 if(colors.length===6)break
 }
 return colors.map(c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase())
}
async function convert({file,settings:s},show){
 const input=Buffer.from(file.bytes)
 if(!input.length||input.length>32*1024*1024)throw Error('32 MB')
 const ext=path.extname(file.name).slice(1).toLowerCase()
 if(['woff','woff2','otf','ttf'].includes(ext)){
 const f=fontkit.create(input)
 const family=(f.familyName||'Font').replace(/['"\n\\]/g,'')
 const css="@font-face {\n  font-family: '"+family+"';\n  src: url('./"+encodeURIComponent(file.name).replaceAll("'","%27")+"');\n  font-weight: "+(f['OS/2']?.usWeightClass||400)+";\n  font-style: "+(f.italicAngle?'italic':'normal')+";\n  font-display: swap;\n}"
 return {font:true,family,style:f.subfamilyName,cy:'АяёЁЖ'.split('').every(c=>f.hasGlyphForCodePoint(c.codePointAt(0))),css,files:[['css',Buffer.from(css)]]}
 }
 let base=input,vector=false
 if(ext==='svg'){
 const xml=input.toString()
 if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('SVG DTD')
 base=Buffer.from(optimize(xml,{multipass:true,plugins:['preset-default','removeScripts']}).data)
 vector=s.format==='auto'
 }
 const meta=await image(base).metadata()
 if((meta.pages||1)>1)throw Error('Animation')
 if(ext!=='svg'&&meta.format==='svg')throw Error('SVG')
 const files=[]
 if(vector)files.push(['svg',base])
 else if(s.format==='icons'){
 for(const n of [16,32,48,180,192,512])files.push([n+'.png',await image(base).rotate().resize(n,n,{fit:'contain',background:'#00000000'}).png().toBuffer()])
 }else{
 const format=s.format==='auto'?'webp':s.format
 if(!['jpeg','webp','avif','png'].includes(format))throw Error('Format')
 const pipe=image(base).rotate()
 if(s.width)pipe.resize({width:Math.min(8192,Math.max(1,Math.trunc(s.width))),withoutEnlargement:true})
 if(format==='jpeg')pipe.flatten({background:'#ffffff'})
 const options=format==='png'?{compressionLevel:9}:{quality:s.quality,effort:4}
 files.push([format==='jpeg'?'jpg':format,await pipe.toFormat(format,options).toBuffer()])
 }
 if(!show)return {files}
 const out=files.at(-1)[1],info=await image(out).metadata()
 return {before:await preview(input),after:await preview(out),colors:await palette(out),size:files.reduce((a,f)=>a+f[1].length,0),ext:files.length>1?'PNG × 6':files[0][0],w:info.autoOrient?.width||info.width,h:info.autoOrient?.height||info.height}
}
async function save(dir,name,bytes){
 const ext=path.extname(name),stem=name.slice(0,-ext.length)
 for(let i=0;i<10000;i++){
 try{await fs.writeFile(path.join(dir,stem+(i?'-'+i:'')+ext),bytes,{flag:'wx'});return}
 catch(e){if(e.code!=='EEXIST')throw e}
 }
 throw Error('Name')
}
module.exports=async(w,v)=>{
 try{
 if(v.mode==='preview'){
 const {files,...result}=await convert(v,true)
 return result
 }
 const {filePaths}=await dialog.showOpenDialog(w,{properties:['openDirectory','createDirectory']})
 if(!filePaths.length)return {}
 const errors=[]
 let count=0
 for(const [i,file] of v.items.entries()){
 try{
 const {files}=await convert({file,settings:v.settings},false)
 const stem=v.settings.prefix.trim()?safe(v.settings.prefix)+'-'+String(i+1).padStart(2,'0'):safe(path.parse(file.name).name)+'-vile'
 for(const [suffix,buf] of files){await save(filePaths[0],stem+(suffix.includes('.')?'-':'.')+suffix,buf);count++}
 }catch{errors.push(file.name)}
 }
 return {count,errors,dir:filePaths[0]}
 }catch(e){return {error:String(e.message).slice(0,100)}}
}
