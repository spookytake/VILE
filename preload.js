const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('vile',(k,v)=>ipcRenderer.invoke('vile',k,v))
contextBridge.exposeInMainWorld('onMini',callback=>ipcRenderer.on('mini',(_,value)=>callback(value)))
contextBridge.exposeInMainWorld('onPty',fn=>{const handler=(_,msg)=>fn(msg);ipcRenderer.on('pty-out',handler);return()=>ipcRenderer.removeListener('pty-out',handler)})
