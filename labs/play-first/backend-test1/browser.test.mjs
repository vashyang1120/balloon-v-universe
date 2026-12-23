import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {serve} from './server.mjs'
import {startBody,finishBody,profile} from './fixture.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
test('Browser: offline mid-game, reload, two tabs, delayed response, next and back',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'pf-edge-'))
  let time=Date.now()
  const app=await serve(join(dir,'test.sqlite'),{now:()=>time})
  t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true})})
  const browser=await chromium.launch({...(process.env.PF_CHROMIUM?{executablePath:process.env.PF_CHROMIUM}:{channel:process.env.PF_BROWSER||'chrome'}),headless:true,ignoreDefaultArgs:['--disable-back-forward-cache']})
  t.after(()=>browser.close())
  const ctx=await browser.newContext()
  const page=await ctx.newPage()
  const init=p=>p.evaluate(async()=>{
    const {playFirst}=await import('/adapter.mjs')
    window.api=playFirst({onClear:()=>document.querySelector('main').textContent='cleared',
      transport:async(...args)=>{
        const res=await fetch(...args)
        if(window.delay&&args[0].endsWith('/rank'))await new Promise(ok=>window.resume=ok)
        return res
      }})
  })
  const call=(op,b={},p=page)=>p.evaluate(([op,b])=>api.call(op,b),[op,b])
  await page.goto(app.url)
  await init(page)
  await call('guest')
  const r=await call('start',startBody())
  time+=30000
  await ctx.setOffline(true)
  await assert.rejects(call('finish',finishBody(r)),/OFFLINE/)
  await ctx.setOffline(false)
  await call('finish',finishBody(r))
  await page.reload()
  await init(page)
  const restored=await call('status')
  assert.deepEqual([restored.state,restored.modeId,restored.boardId,restored.rulesVersion],['pending','happy','happy','happy-test2'])
  await call('create',profile(1))
  const [tab]=await Promise.all([ctx.waitForEvent('page'),page.evaluate(()=>{window.open('/')})])
  await tab.waitForLoadState()
  await init(tab)
  const [x,y]=await Promise.all([call('claim'),call('claim',{},tab)])
  assert.deepEqual(x,y)
  await tab.evaluate(()=>{document.querySelector('main').textContent='private'})
  await page.evaluate(()=>{
    window.delay=true
    window.late=api.call('rank').then(()=> 'leak',e=>e.code)
  })
  await page.waitForFunction(()=>!!window.resume)
  await call('nextPlayer')
  assert.equal(await page.evaluate(()=>{window.resume();return window.late}),'STALE')
  await tab.waitForFunction(()=>document.querySelector('main').textContent==='cleared')
  await assert.rejects(call('rank',{},tab),/REVOKED/)
  await page.evaluate(()=>{window.delay=false})
  await call('guest')
  const second=await call('start',startBody())
  time+=30000
  await call('finish',finishBody(second,[]))
  await call('create',profile(2))
  await call('claim')
  assert.equal((await call('rank')).best,0)
  await page.evaluate(()=>{document.querySelector('main').textContent='private'})
  await page.goto(app.url+'/away')
  await page.goBack()
  assert.doesNotMatch(await page.locator('main').innerText(),/private/)
  await page.evaluate(()=>window.api?.dispose())
  await init(page)
  await ctx.setOffline(true)
  await assert.rejects(call('nextPlayer'),/OFFLINE/)
  await assert.rejects(call('guest'),/RESET_PENDING/)
  await ctx.setOffline(false)
  await call('nextPlayer')
  await page.goto(app.url+'/away')
  await page.goBack()
  assert.doesNotMatch(await page.locator('main').innerText(),/private/)
  await page.reload()
  await init(page)
  await assert.rejects(call('status'),/REVOKED/)
})
