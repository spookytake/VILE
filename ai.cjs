const {_electron}=require('playwright-core'),path=require('path'),fs=require('fs')
;(async()=>{
let dir=path.resolve('../qa-audit'+Date.now()),app
const server=require('http').createServer((q,r)=>{r.setHeader('content-type','text/html');r.end('<title>QA</title><style>@media(max-width:500px){body{width:660px}}</style><h1>Title</h1><a href="#missing">link</a><input><img src="data:image/png;base64,AAA"><div id="a"></div><div id="a"></div><script>console.error("sample")</script>')})
try{
app=await _electron.launch({executablePath:process.argv[2]||require('electron'),args:['--user-data-dir='+dir,...(process.argv[2]?[]:['.']),'--vile-preview'],timeout:15000})
const w=await app.firstWindow();w.setDefaultTimeout(7500);w.on('pageerror',console.log)
await w.waitForTimeout(3000)

await w.locator('.aiOpen').click()
await w.locator('.aiReview input').check()
await w.screenshot({path:'../ai.png'})
await w.locator('.aiReview .primary').click()
await w.locator('[type=password]').fill('fake')
await w.locator('.prefs form button').click()
await app.evaluate(()=>{global.fetch=async(_,opt)=>{const a=JSON.parse(opt.body);global.payload=[a.model,a.messages.length,typeof a.messages[1].content==='string'?0:a.messages[1].content.length];return {ok:true,json:async()=>({choices:[{message:{content:'TEST'}}]})}}})
await w.getByTitle('Аудит').click()
for(const visual of [false,true]){
await w.locator('.aiOpen').click()
if(visual)await w.locator('.aiReview input').check()
await w.locator('.aiReview .primary').click()
await w.locator('.aiReview').waitFor({state:'hidden'})
await w.getByText('TEST',{exact:true}).waitFor()
console.log(await app.evaluate(()=>global.payload))
}
}finally{await app?.close()}
})()
