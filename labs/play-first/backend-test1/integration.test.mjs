import {test} from 'node:test'
import {serve} from './server.mjs'
import {settlementFromTicket} from './adapter.mjs'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
test('same-origin game HTML, assets, no cross-origin submissions',async t=>{
  const root=mkdtempSync(join(tmpdir(),'pf-lab-'))
  writeFileSync(join(root,'index.html'),'test host')
  writeFileSync(join(root,'x.mjs'),'export default true')
  const app=await serve(':memory:',{uiRoot:root})
  t.after(async()=>{await app.close();rmSync(root,{recursive:true,force:true})})
  assert.equal(await (await fetch(app.url+'/play-first/?mode=B')).text(),'test host')
  assert.match((await fetch(app.url+'/play-first/x.mjs')).headers.get('content-type'),/javascript/)
  const guest=origin=>fetch(app.url+'/v2/play-first/guest',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'})
  assert.equal((await guest(app.url)).status,200)
  assert.equal((await guest('https://example.org')).status,403)
})
test('only ticket-matched untrusted finish accepted for verification',()=>{
  const r={gameId:'whack-a-mole',modeId:'happy',boardId:'happy',runId:'a',seed:42,rulesVersion:'happy-test2'}
  const d={...r,op:'finish',ticketed:true,mock:true,trusted:false,completed:true,localEvidence:{seed:42,inputs:[]}}
  assert.equal(settlementFromTicket(r,d).runId,'a')
  for(const x of [{ticketed:false},{runId:'b'},{modeId:'classic'},{localEvidence:{seed:22,inputs:[]}},{trusted:true}]){
    assert.throws(()=>settlementFromTicket(r,{...d,...x}),/BINDING/)
  }
})
