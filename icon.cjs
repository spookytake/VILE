const {_electron}=require('playwright-core'),path=require('path'),fs=require('fs')
;(async()=>{
let app=await _electron.launch({executablePath:require('electron'),args:['--user-data-dir='+path.resolve('../qa-icon'),'.']})
try{
const w=await app.firstWindow()
await w.waitForSelector('article canvas')
const pngs=await w.evaluate(async()=>{
const source=document.querySelector('article canvas')
const ctx=source.getContext('webgl2')||source.getContext('webgl')
const old=ctx.drawElements.bind(ctx)
let done
const rendered=new Promise(r=>done=r)
ctx.drawElements=(...args)=>{old(...args);done()}
await rendered
return [256,128,64,48,32,24,16].map(size=>{
const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d')
g.scale(size/256,size/256)
const bg=g.createRadialGradient(128,115,8,128,128,155)
bg.addColorStop(0,'#602eb9');bg.addColorStop(.7,'#21152d');bg.addColorStop(1,'#08070c')
g.fillStyle=bg;g.beginPath();g.roundRect(0,0,256,256,54);g.fill()
g.imageSmoothingQuality='high'
const side=source.height*.93
g.drawImage(source,(source.width-side)/2,(source.height-side)/2,side,side,0,0,256,256)
return c.toDataURL().split(',')[1]})
})
const icons=pngs.map(s=>Buffer.from(s,'base64')),head=Buffer.alloc(6+16*icons.length)
head.writeUInt16LE(1,2);head.writeUInt16LE(icons.length,4)
let pos=head.length
icons.forEach((v,i)=>{const a=6+16*i;head[a]=head[a+1]=[0,128,64,48,32,24,16][i];head.writeUInt16LE(1,a+4);head.writeUInt16LE(32,a+6);head.writeUInt32LE(v.length,a+8);head.writeUInt32LE(pos,a+12);pos+=v.length})
fs.writeFileSync('icon.ico',Buffer.concat([head,...icons]));fs.writeFileSync('mark.png',icons[0])
}finally{await app.close()}
})()
