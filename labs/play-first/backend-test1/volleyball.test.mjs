import {test} from 'node:test'
import assert from 'node:assert/strict'
import {serve} from './server.mjs'
import {post,startBody,profile} from './fixture.mjs'
import {settlementVolley} from './adapter.mjs'

const key=(modeId='happy')=>({gameId:'volleyball',modeId,rulesVersion:'volleyball-'+modeId+'-test6'})
const begin=mode=>({...key(mode),requestId:crypto.randomUUID()})
const pt=(winner='left',returns=0,perfect=0)=>({winner,returns,perfect})
const result=(r,score,points)=>settlementVolley(r,{...r,score,points,completed:true,practice:false,preview:false})
async function session(t){
  let clock=0
  const app=await serve(':memory:',{now:()=>clock})
  t.after(()=>app.close())
  async function guest(){
    const {bearer}=await post(app.url,'guest')
    return (op,b)=>post(app.url,op,b,bearer)
  }
  return {guest,advance:n=>{clock+=n}}
}

test('MG02 scores are recomputed per point, independent boards and idempotent finish/claim',async t=>{
  const {guest,advance}=await session(t)
  const call=await guest()
  const r=await call('start',begin())
  for(let i=0;i<5;i++){advance(45000);await call('keepAlive',{runId:r.runId})}
  const b=result(r,330,[pt('right',8,7),pt('left',2,1),pt('left',1),pt()])
  const receipt=await call('finish',b)
  assert.equal(receipt.score,330)
  assert.equal(receipt.left,3);assert.equal(receipt.right,1)
  assert.deepEqual(await call('finish',b),receipt)
  await assert.rejects(call('keepAlive',{runId:r.runId}),/STATE/)
  const {grant}=await call('create',{runId:r.runId,...profile(11)})
  const credentials={grant,runId:r.runId}
  await call('claim',credentials);await call('claim',credentials)
  assert.equal((await call('rank',credentials)).playCount,1)
  assert.equal((await call('board',{...key('classic'),grant})).total,0)
  const c=await call('replay',begin('classic'))
  await call('finish',result(c,0,Array.from({length:5},()=>pt('right'))))
  await call('claim',{grant,runId:c.runId})
  assert.equal((await call('board',{...key('classic'),grant})).best,0)
  assert.equal((await call('board',{...key(),grant})).best,330)
  assert.equal((await call('board',{...startBody(),grant})).total,0)
  await call('reset')
  await assert.rejects(call('rank',credentials),/REVOKED/)
})

test('MG02 rejects practice, preview, wrong ticket, mode, version, tampering and impossible games',async t=>{
  const {guest}=await session(t),call=await guest()
  for(const field of ['practice','preview','mock'])await assert.rejects(call('start',{...begin(),[field]:true}),/EXHIBITION/)
  const r=await call('start',begin()),b=result(r,250,[pt(),pt(),pt()])
  for(const extra of [{practice:true},{preview:true},{mock:true},{preview:null},{practice:null},{seed:-1},{modeId:'classic'},{rulesVersion:'wrong'},{completed:false},{score:251}]){
    await assert.rejects(call('finish',{...b,...extra}),/EXHIBITION|BINDING|INVALID|MISMATCH/)
  }
  assert.throws(()=>settlementVolley(r,{...b,practice:true}),/EXHIBITION/)
  for(const points of [[pt(),pt()],[pt(),pt(),pt(),pt('right')],[pt(),pt(),pt('right')],[pt(),pt(),pt('left',1,2)],[pt(),pt(),pt('left',-.5)],[pt(),pt(),pt('other')]]){
    await assert.rejects(call('finish',{...b,points}),/INVALID/)
  }
  assert.equal((await call('status',{runId:r.runId})).state,'playing')
  assert.equal((await call('board',key())).total,0)
})

test('MG02 classic full nine points, loss and competition ranking',async t=>{
  const {guest}=await session(t)
  for(const i of [1,2,3]){
    const call=await guest(),r=await call('start',begin('classic'))
    const p=Array.from({length:9},(_,j)=>pt(j<4?'left':'right',i===3?0:2,0))
    await call('finish',result(r,i===3?200:380,p))
    const cred={runId:r.runId,...await call('create',{runId:r.runId,...profile(i)})}
    await call('claim',cred)
    const ranks=await call('rank',cred)
    assert.equal(ranks.me.rank,i===3?3:1)
    assert.equal(ranks.gap,i===3?180:null)
  }
})
