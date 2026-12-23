// Same-origin integration for Play First UX Test 2. B owns the outer UI.
(() => {
  const page = new URL('../index.html',document.currentScript.src)
  window.registerWhack = registerGame => registerGame('whack-a-mole',async ({root,send,modeId,fullscreen})=>{
    if(!['classic','happy'].includes(modeId))throw Error('Unknown MG-01 mode')
    const iframe=document.createElement('iframe')
    iframe.title='氣球打地鼠'
    iframe.allow='autoplay'
    iframe.style.cssText='display:block;width:100%;height:100%;border:0'
    const url=new URL(page)
    url.searchParams.set('host','B')
    url.searchParams.set('level',modeId)
    let session,closed=false,resetting=false
    const ready=new Promise((resolve,reject)=>{
      iframe.onload=()=>{
        try{
          const win=iframe.contentWindow
          session=win.miniSession
          if(!session&&!win.loadingFailed)throw Error('MG-01 unavailable')
          win.addEventListener('mini-game',({detail:e})=>{
            if(closed||resetting)return
            if(e.op==='ready')resolve()
            if(e.op==='exit'&&!e.runId){reject(Error('MG-01 cancelled'));return}
            if(e.op==='error')reject(Error('MG-01 load failed'))
            if(['start','replay','finish','exit','next'].includes(e.op))send(structuredClone(e))
          })
          if(session?.state==='home')resolve()
        }catch(err){reject(err)}
      }
      iframe.src=url.href
      root.replaceChildren(iframe)
    })
    const port={
      start(m=modeId,ticket){return !closed&&m===modeId&&session.start(m,ticket)},
      pause(){if(!closed)session.pause('host')},
      resume(){if(!closed)session.resume()},
      nextPlayer(){if(!closed){resetting=true;try{session.nextPlayer()}finally{resetting=false}}},
      fullscreen(on){if(!closed)iframe.dataset.fullscreen=String(!!on)},
      dispose(){if(!closed){closed=true;session?.dispose();iframe.remove()}}
    }
    try{await ready}catch(err){port.dispose();throw err}
    port.fullscreen(fullscreen)
    return port
  })
})()
