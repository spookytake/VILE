let state
function render(){
 if(!state)return
 const {start,elapsed,name,red}=state
 const n=Math.floor((elapsed+(start?Math.max(0,Date.now()-start):0))/1000)
 document.body.style.setProperty('--rgb',red?'153,27,27':'124,58,237')
 document.querySelector('span').textContent=name||'VILE'
 document.querySelector('strong').textContent=[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,'0')).join(':')
 document.querySelector('#pause').textContent=start?'Ⅱ':'▷'
}
window.onMini(v=>{state=v;render()})
for(const b of document.querySelectorAll('button'))b.onclick=()=>window.vile(b.id)
setInterval(render,300)
