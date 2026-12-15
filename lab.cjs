const {_electron}=require('playwright-core'),path=require('path'),fs=require('fs')
;(async()=>{
let dir=path.resolve('../qa-lab'+Date.now()),app
try{
app=await _electron.launch({executablePath:process.argv[2]||require('electron'),args:['--user-data-dir='+dir,...(process.argv[2]?[]:['.'])],timeout:15000})
const w=await app.firstWindow();w.setDefaultTimeout(5000);w.on('pageerror',console.log);w.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
await w.locator('.welcome .primary').click()
await w.getByTitle('Адаптив').click()
await w.waitForTimeout(1600)
fs.writeFileSync('../lab.png',Buffer.from(await app.evaluate(async({BrowserWindow})=>[...(await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG()])))
const read=()=>w.evaluate(()=>Promise.all([...document.querySelectorAll('webview')].map(v=>v.executeJavaScript('[document.title,innerWidth,innerHeight,scrollY]'))))
console.log(await read())
await app.evaluate(({dialog},f)=>{dialog.showOpenDialog=async()=>({filePaths:[f]})},dir)
await w.locator('.lab').getByText('PNG',{exact:true}).click()
await w.waitForTimeout(800)
console.log(fs.readdirSync(dir).filter(s=>s.endsWith('.png')),await w.locator('.lab .note').innerText())
await w.screenshot({path:'../after.png'})
await w.locator('webview').first().hover()
await w.waitForTimeout(300)
await w.mouse.wheel(0,280)
await w.waitForTimeout(700)
console.log(await read())
const server=require('http').createServer((q,r)=>r.end('<title>Local test</title>'))
await new Promise(r=>server.listen(0,'127.0.0.1',r))
try{
await w.locator('.lab form input').fill('127.0.0.1:'+server.address().port)
await w.locator('.lab form button').click()
await w.waitForTimeout(1200)
if((await read()).some(x=>x[0]!=='Local test'))throw Error('http')
await w.locator('.device').last().locator('button').last().click()
await w.waitForTimeout(400)
if((await read())[2][1]!==844)throw Error('rotation')
console.log('LOCAL + ROTATION PASS')
}finally{server.close()}
}finally{await app?.close()}
})()

