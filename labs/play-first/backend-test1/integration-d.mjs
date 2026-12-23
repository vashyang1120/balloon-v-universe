import {existsSync} from 'node:fs'
import {serve} from './server.mjs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const app=await serve(':memory:',{uiRoot:process.argv[2]||fileURLToPath(new URL(existsSync(new URL('../../../mini-games/index.html',import.meta.url))?'../../../mini-games':'../../../../D/mini-games',import.meta.url))})
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.PF_CHROMIUM?{executablePath:process.env.PF_CHROMIUM,args:['--disable-gpu','--disable-dev-shm-usage']}:{channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1024,height:768}})
 page.on('pageerror',e=>console.error(e.message))
 await page.goto(app.url+'/away')
 const rows=await page.evaluate(async()=>{
 const {settlementFromTicket}=await import('/adapter.mjs')
 const games=Array.from({length:20},(_,i)=>{
   const modeId=i%2?'classic':'happy'
   const frame=document.createElement('iframe')
   frame.width=180;frame.height=102
   frame.src='/play-first/?host=B&level='+modeId
   document.body.append(frame)
   return new Promise(ok=>frame.onload=()=>ok([i,modeId,frame.contentWindow]))
 })
 return Promise.all(games.map(async job=>{
    const [i,modeId,w]=await job
    while(w.miniSession?.state!=='home')await new Promise(ok=>setTimeout(ok,90))
    const miniSession=w.miniSession
    let bearer,grant,runId
    const api={call:async(op,args={})=>{
      const res=await fetch('/v2/play-first/'+op,{method:'POST',headers:{'Content-Type':'application/json',...(bearer?{Authorization:'Bearer '+bearer}:{})},body:JSON.stringify({...args,runId,grant})})
      const data=await res.json();if(!res.ok)throw Error(op+' '+data.code)
      bearer??=data.bearer;grant??=data.grant;runId??=data.runId;return data
    }}
    await api.call('guest')
    const r=await api.call('start',{gameId:'whack-a-mole',modeId,rulesVersion:modeId==='happy'?'happy-test2':'whack-a-mole-v0.1.4-test-1',requestId:crypto.randomUUID()})
    const result=new Promise(ok=>w.addEventListener('mini-game',e=>{if(e.detail.op==='finish')ok(e.detail)}))
    if(!miniSession.start(modeId,r)) throw Error('start')
    const c=w.document.querySelector('canvas')
    const timer=setInterval(()=>{
     if(miniSession.state==="paused")miniSession.resume()
     const rect=c.getBoundingClientRect()
     c.dispatchEvent(new w.PointerEvent('pointerdown',{pointerType:'touch',button:0,bubbles:true,clientX:rect.x+rect.width*.5,clientY:rect.y+rect.height*.5}))
    },450+i*9)
    const d=await result
    clearInterval(timer)
    await new Promise(ok=>setTimeout(ok,150))
    const body=settlementFromTicket(r,d)
    const rec=await api.call('finish',body)
    await api.call('create',{displayId:'測試'+i,baseAvatarKey:'cat1'})
    await api.call('claim')
    const rank=await api.call('rank')
    await api.call('nextPlayer')
    return [modeId,body.localEvidence.inputs.length,body.score,rank.best,rank.total,rec.state]
 }))
 })
 console.log(rows)
 for(const mode of ['classic','happy']){
  const group=rows.filter(r=>r[0]===mode)
  assert.equal(group.length,10)
  assert(group.every(r=>r[1]>0&&r[2]===r[3]&&r[5]==='pending'))
  assert.equal(Math.max(...group.map(r=>r[4])),10)
 }
 console.log('20 full games PASS')
}finally{await browser.close();await app.close()}
