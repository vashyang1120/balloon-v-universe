// Real wall clock and a fresh, disposable database. Does not contact an external server.
import {serve} from './server.mjs'
import {post,startBody,finishBody,profile} from './fixture.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'pf-smoke-'))
const app=await serve(join(dir,'test.sqlite'),{idle:35000,pending:2000})
try{
  const {bearer}=await post(app.url,'guest')
  const send=(op,b)=>post(app.url,op,b,bearer)
  const before=Date.now()
  const runs=await Promise.all(['classic','happy','happy'].map(m=>send('start',startBody(m))))
  await assert.rejects(send('finish',finishBody(runs[0])),/TOO_EARLY/)
  await wait(30100)
  for(const r of runs)await send('finish',finishBody(r))
  console.log('Three pending after ms',Date.now()-before)
  const {grant}=await send('create',{runId:runs[0].runId,...profile('甲')})
  for(const {runId,modeId} of runs.slice(0,2)){
    await send('claim',{runId,grant})
    const rank=await send('rank',{runId,grant})
    assert.equal(rank.total,1)
    console.log(modeId,rank.me)
  }
  await wait(2100)
  await assert.rejects(send('status',{runId:runs[2].runId}),/RUN/)
  console.log('Pending expired, elapsed ms',Date.now()-before)
  await send('next')
}finally{await app.close();rmSync(dir,{recursive:true,force:true})}
