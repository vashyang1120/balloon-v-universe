import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {serve} from './server.mjs'
import {post,startBody,finishBody,profile} from './fixture.mjs'

async function setup(t,opts={}){
  const dir=mkdtempSync(join(tmpdir(),'pf-test-')),file=join(dir,'lab.sqlite')
  let time=0
  const start=()=>serve(file,{now:()=>time,...opts})
  let app=await start()
  t.after(async()=>{await app.close();rmSync(dir,{recursive:true,force:true})})
  async function guest(){
    const {bearer,pairId}=await post(app.url,'guest')
    const send=(op,b)=>post(app.url,op,b,bearer)
    async function round(mode='happy',inputs){
      const r=await send('start',startBody(mode))
      time+=30000
      await send('finish',finishBody(r,inputs))
      return {runId:r.runId}
    }
    return {send,pairId,round}
  }
  return {guest,advance:ms=>time+=ms,restart:async()=>{await app.close();app=await start()},
    sql:fn=>{const db=new DatabaseSync(file);try{return fn(db)}finally{db.close()}}}
}
test('disk restart during round, pending refresh, identity and scores survive restart',async t=>{
  const a=await setup(t),g=await a.guest(),send=g.send
  const b=startBody(),r=await send('start',b)
  await a.restart()
  assert.deepEqual(await send('start',b),r)
  await assert.rejects(send('start',startBody('classic',b.requestId)),/CONFLICT/)
  a.advance(30000)
  const f=finishBody(r),out=await send('finish',f)
  await a.restart()
  assert.deepEqual((await send('status',r)).result,out)
  assert.deepEqual(await send('finish',f),out)
  await assert.rejects(send('finish',{...f,score:999}),/CONFLICT/)
  const c={runId:r.runId,...await send('create',{...profile(1),runId:r.runId})}
  await send('claim',c)
  await a.restart()
  assert.equal((await send('leaderboard',c)).best,10)
})
test('reject unbound seed, forged score, combo, incomplete, mock, too early and public ID',async t=>{
  const a=await setup(t),{send}=await a.guest(),r=await send('start',startBody()),f=finishBody(r)
  await assert.rejects(send('finish',f),/TOO_EARLY/)
  a.advance(30000)
  for(const x of [{score:999},{combo:10},{completed:false},{duration:29},{missCount:5},{hitCount:3}])
    await assert.rejects(send('finish',{...f,...x}),/MISMATCH/)
  for(const x of [{localEvidence:{seed:0}},{mock:true},{modeId:'classic'},{rulesVersion:'v'}])
    await assert.rejects(send('finish',{...f,...x}),/BINDING/)
  await assert.rejects(send('finish',{...f,playerId:'user'}),/BAD_BODY/)
  await assert.rejects(send('finish',{...f,localEvidence:{seed:r.seed,inputs:[[31,0,0,'mouse']]}}),/INVALID/)
  await assert.rejects(send('start',{...startBody(),gameId:'quiz'}),/RULES/)
})
test('two clients, 24 rapid claims and wrong identity',async t=>{
  const a=await setup(t),g=await a.guest(),h=await a.guest(),r=await g.round()
  const c={...r,...await g.send('create',{...r,...profile(1)})}
  await assert.rejects(h.send('claim',c),/RUN/)
  await assert.rejects(g.send('claim',{...c,grant:'wrong'}),/GRANT/)
  await assert.rejects(g.send('claim',{...c,playerId:'x'}),/BAD_BODY/)
  const receipts=await Promise.all(Array.from({length:24},()=>g.send('claim',c)))
  assert.ok(receipts.every(x=>x.firstCompletion&&!x.newBest))
  assert.equal(a.sql(db=>db.prepare('SELECT COUNT(*) n FROM scores').get().n),1)
})
test('skip persists, replay, personal record and independent difficulty',async t=>{
  const a=await setup(t),g=await a.guest(),r=await g.round()
  await g.send('skip',r)
  await a.restart()
  assert.deepEqual(await g.send('status',r),{state:'discarded',result:null,expiresAt:1830000})
  await assert.rejects(g.send('create',{...r,...profile(1)}),/STATE/)
  const x=await g.send('replay',startBody())
  a.advance(30000)
  await g.send('finish',finishBody(x,[]))
  const auth=await g.send('create',{...x,...profile(1)})
  await g.send('claim',{...auth,runId:x.runId})
  const next={...auth,...await g.round()}
  assert.equal((await g.send('claim',next)).newBest,true)
  const low={...auth,...await g.round('happy',[])}
  await g.send('claim',low)
  const rank=await g.send('rank',low)
  assert.deepEqual([rank.currentScore,rank.best,rank.newBest],[0,10,false])
  const classic={...auth,...await g.round('classic',[])}
  assert.ok((await g.send('claim',classic)).firstCompletion)
  assert.equal((await g.send('rank',classic)).best,0)
})
test('trusted device transfer scoped to recipient, expires, prevents rebinding',async t=>{
  const a=await setup(t,{idle:600000}),g=await a.guest(),h=await a.guest(),j=await a.guest()
  const r=await g.round(),auth=await g.send('create',{...r,...profile(1)})
  await g.send('claim',{...r,...auth})
  const x={...await h.round(),...profile(1)},y={...await j.round(),...profile(1)}
  await assert.rejects(h.send('recover',x),/PROOF_REQUIRED/)
  const transfer=()=>g.send('transfer',{...auth,pairId:h.pairId})
  const expired=await transfer()
  a.advance(60000)
  await assert.rejects(h.send('recover',{...x,...expired}),/PROOF_REQUIRED/)
  const ticket=await transfer()
  await assert.rejects(j.send('recover',{...y,...ticket}),/PROOF_REQUIRED/)
  const grant=await h.send('recover',{...x,...ticket})
  assert.equal(a.sql(db=>db.prepare('SELECT count(*) n FROM tickets').get().n),0)
  assert.equal((await h.send('claim',{...x,...grant})).firstCompletion,false)
  await assert.rejects(h.send('create',{...x,...profile(2)}),/LOCKED/)
})
test('nextPlayer revokes previous player, pending and delayed calls',async t=>{
  const a=await setup(t),g=await a.guest(),r=await g.round()
  const c={...r,...await g.send('create',{...r,...profile(1)})}
  await g.send('claim',c)
  const extra=await g.round()
  await g.send('nextPlayer')
  await g.send('next')
  await assert.rejects(g.send('status',extra),/REVOKED/)
  await assert.rejects(g.send('claim',c),/REVOKED/)
  const h=await a.guest(),x=await h.round('happy',[])
  const d={...x,...await h.send('create',{...x,...profile(2)})}
  await h.send('claim',d)
  assert.equal((await h.send('rank',d)).best,0)
  await assert.rejects(h.send('status',r),/RUN/)
  assert.equal(a.sql(db=>db.prepare('SELECT count(distinct pid) n FROM scores').get().n),2)
})
test('configured retention and idle boundaries, polling does not extend idle',async t=>{
  const a=await setup(t,{pending:45000,idle:60000}),g=await a.guest(),r=await g.round()
  a.advance(44999)
  assert.equal((await g.send('status',r)).state,'pending')
  a.advance(1)
  await assert.rejects(g.send('status',r),/RUN/)
  assert.equal(a.sql(db=>db.prepare('SELECT count(*) n FROM runs').get().n),0)
  a.advance(15000)
  await assert.rejects(g.send('status',r),/REVOKED/)
})
test('absolute identity deadline even after activity',async t=>{
  const a=await setup(t,{lease:40000}),g=await a.guest(),r=await g.round()
  const c={...r,...await g.send('create',{...r,...profile(1)})}
  a.advance(10000)
  await assert.rejects(g.send('claim',c),/REVOKED/)
})
test('200 synthetic players, rank windows, score ties, separate games and versions',async t=>{
  const a=await setup(t,{idle:999999})
  const ranks=[1,2,50,158,200],clients=[]
  for(const i of ranks){
    const g=await a.guest(),r=await g.round('happy',[])
    const c={...r,...await g.send('create',{...r,...profile(i)})}
    await g.send('claim',c)
    clients.push({i,g,c})
  }
  a.sql(db=>{
    const row=db.prepare('SELECT game,mode,version FROM scores LIMIT 1').get()
    const insert=db.prepare('INSERT INTO scores(run,pid,game,mode,version,score,first,improved) VALUES(?,?,?,?,?,?,1,0)')
    for(let i=1;i<=200;i++){
      if(!ranks.includes(i))db.prepare('INSERT INTO players VALUES(?,?,?)').run('id'+i,profile(i).displayId,'cat1')
      const pid=db.prepare('SELECT id FROM players WHERE name=?').get(profile(i).displayId).id
      insert.run('s'+i,pid,row.game,row.mode,row.version,201-(i===2?1:i))
      insert.run('g'+i,pid,'other',row.mode,row.version,9999)
      insert.run('v'+i,pid,row.game,row.mode,'different',9999)
    }
  })
  for(const {i,g,c} of clients){
    const b=await g.send('rank',c)
    assert.deepEqual([b.total,b.me.rank,b.top3.length,b.gap],[200,i,3,i===1?null:i===2?0:1])
    assert.deepEqual(b.rows.map(x=>x.rank),[i-2,i-1,i,i+1,i+2].filter(x=>x>=1&&x<=200))
    assert.ok(b.rows.some(x=>x.mine)&&!JSON.stringify(b).includes('pid'))
  }
})

import examples from './examples.json' with {type:'json'}
test('D classic and happy example payloads match pinned replay',()=>{
  for(const {started,finish} of examples.rounds)
    assert.deepEqual(finishBody(started,finish.localEvidence.inputs),finish)
})
test('retention longer than tablet idle never preserves private state',async t=>{
  const a=await setup(t),g=await a.guest(),r=await g.round()
  const c={...r,...await g.send('create',{...r,...profile(10)})}
  a.advance(119999)
  assert.equal((await g.send('status',r)).state,'pending')
  a.advance(1)
  await assert.rejects(g.send('claim',c),/REVOKED/)
  assert.equal(a.sql(db=>db.prepare('SELECT count(*) n FROM runs').get().n),0)
})
