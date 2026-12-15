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
const samples=[
'**Проверка и исправления**\n\n\\| № | Объект | Проблема | Evidence | Hypothesis | Fix | Retest | |---|---|---|---|---|---|---| | 1 | `<html>` | Не задан язык | Нет lang | Проверь атрибут | `<html lang="en">` | 1. Открой сайт.\\<br>2. Проверь язык. |',
'У ORBIT три замечания. Их можно исправить в начале HTML-документа.\n\n### Язык страницы\nОсновной текст на английском. Укажи `lang="en"` в открывающем теге `<html>`.\n\n### Описание и масштаб на мобильных\nДобавь в `<head>` описание студии и настройки ширины экрана.\n\n```html\n<meta name="description" content="ORBIT sound studio — recording, sound design, mixing and mastering.">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n```\n\n**Проверка** — повтори аудит на трёх ширинах и проверь мобильное меню.'
]
await app.evaluate((_,samples)=>{global.fetch=async(_,opt)=>{const a=JSON.parse(opt.body);return {ok:true,json:async()=>({choices:[{message:{content:samples.shift()}}]})}}},samples)
await w.getByTitle('Аудит').click()
for(const visual of [false,true]){
await w.locator('.aiOpen').click()
if(visual)await w.locator('.aiReview input').check()
await w.locator('.aiReview .primary').click()
await w.locator('.aiReview').waitFor({state:'hidden'})
await w.locator(visual?'.snippet':'.record br').first().waitFor({state:'attached'})
console.log(await w.locator('.rich').innerText())
await w.screenshot({path:visual?'../clean.png':'../table.png'})
console.log(await app.evaluate(()=>global.payload))
}
}finally{await app?.close()}
})()
