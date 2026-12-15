const {_electron}=require('playwright-core'),path=require('path'),fs=require('fs')
;(async()=>{
let dir=path.resolve('../qa-release'+Date.now()),app
try{
app=await _electron.launch({executablePath:process.argv[2]||require('electron'),args:['--user-data-dir='+dir,...(process.argv[2]?[]:['.'])],timeout:18000})
const w=await app.firstWindow();w.setDefaultTimeout(6000)
const errors=[]
w.on('pageerror',e=>errors.push(String(e)))
await w.waitForSelector('.welcome .primary')
await w.waitForTimeout(1000)
await w.screenshot({path:'../intro.png'})
await w.locator('.welcome .primary').click()
await w.waitForTimeout(1100)
await w.screenshot({path:'../release.png'})
await w.locator('header .tone').click()
await w.waitForTimeout(400)
await w.screenshot({path:'../crimson.png'})
await w.keyboard.press('Control+k')
await w.locator('.commands input').fill('Ассеты')
await w.keyboard.press('Enter')
await w.waitForSelector('.assets')
const buttons=w.locator('aside button')
for(let lang=0;lang<3;lang++){
 await buttons.last().click()
 await w.locator('.prefs select').first().selectOption(String(lang))
 if(lang===1)await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(920,620))
 for(let i=0;i<12;i++){
 await buttons.nth(i).click()
 await w.waitForTimeout(110)
 const status=await w.evaluate(()=>{const s=document.querySelector('main>section'),nav=document.querySelector('aside');return [s.scrollWidth-s.clientWidth,nav.scrollHeight-nav.clientHeight,document.querySelector('[aria-current]').innerText]})
 if(status[0]>2||status[1]>2)console.log('overflow',lang,i,status)
 }
}
console.log('pages',36,errors)
if(errors.length)throw Error('page errors')
}finally{await app?.close()}
})()
