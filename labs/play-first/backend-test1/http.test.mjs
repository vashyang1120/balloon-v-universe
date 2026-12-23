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
  const skipped=await g.send('status',r)
  assert.deepEqual([skipped.state,skipped.result,skipped.expiresAt],['discarded',null,1830000])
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
    const insert=db.prepare('INSERT INTO scores(run,pid,game,mode,version,score,first,improved,boardId) VALUES(?,?,?,?,?,?,1,0,?)')
    for(let i=1;i<=200;i++){
      if(!ranks.includes(i))db.prepare('INSERT INTO players VALUES(?,?,?)').run('id'+i,profile(i).displayId,'cat1')
      const pid=db.prepare('SELECT id FROM players WHERE name=?').get(profile(i).displayId).id
      insert.run('s'+i,pid,row.game,row.mode,row.version,201-(i===2?1:i),row.mode)
      insert.run('g'+i,pid,'other',row.mode,row.version,9999,row.mode)
      insert.run('v'+i,pid,row.game,row.mode,'different',9999,'incompatible')
    }
  })
  for(const {i,g,c} of clients){
    const b=await g.send('rank',c)
    assert.deepEqual([b.total,b.me.rank,b.top3.length,b.gap],[200,i===2?1:i,3,i<=2?null:1])
    assert.deepEqual(b.rows.map(x=>x.rank),[i-2,i-1,i,i+1,i+2].filter(x=>x>=1&&x<=200).map(n=>n===2?1:n))
    assert.ok(b.rows.some(x=>x.mine)&&!JSON.stringify(b).includes('pid'))
  }
})

import examples from './examples.json' with {type:'json'}
test('D classic and happy example payloads match pinned replay',()=>{
  for(const {started,finish} of examples.rounds)
    assert.deepEqual({...finishBody(started,finish.localEvidence.inputs),boardId:started.modeId},finish)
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

import {reference} from './d-reference.mjs'
import {settlement} from './adapter.mjs'
async function player(a,n){
  const {send}=await a.guest()
  let auth,first=true
  async function play(mode,points){
    const r=await send(first?'start':'replay',startBody(mode))
    const d=reference(mode,r.seed)
    let last=-1
    for(const x of d.targets){
      if(d.result().score>=points)break
      if(x.type!=='scorpion'||x.s-last<.15)continue
      d.hit(x.s+.12,x.hole)
      last=x.s
    }
    assert.equal(d.result().score,points)
    a.advance(30000)
    const result=await send('finish',settlement(r,{...r,...d.result()}))
    if(first)auth=await send('create',{runId:r.runId,...profile(n)})
    first=false
    const body={...auth,runId:r.runId,modeId:mode,boardId:r.boardId}
    const receipt=await send('claim',body)
    assert.equal(receipt.completedAt,result.completedAt)
    assert.deepEqual(await send('claim',body),receipt)
    return send('rank',body)
  }
  return {play,board:mode=>send('board',{...auth,...startBody(mode)})}
}
test('100/50 same identity, independent improvements, last play and restart',async t=>{
  const a=await setup(t,{idle:900000}),p=await player(a,1)
  const happy=await p.play('happy',100),classic=await p.play('classic',50)
  assert.deepEqual([happy.best,classic.best,happy.me.displayId===classic.me.displayId],[100,50,true])
  assert.equal((await p.play('happy',110)).newBest,true)
  assert.equal((await p.board('classic')).best,50)
  assert.equal((await p.play('classic',60)).newBest,true)
  assert.equal((await p.board('happy')).best,110)
  await p.play('happy',0)
  await a.restart()
  const h=await p.board('happy'),c=await p.board('classic')
  assert.deepEqual([h.best,h.playCount,h.lastPlay.score,c.best,c.playCount,c.lastPlay.score],[110,3,0,60,2,60])
  assert.ok(c.lastPlay.completedAt<h.lastPlay.completedAt)
})
test('empty, zero, tied positions 1/1/3, stable order and isolated competitors',async t=>{
  const a=await setup(t,{idle:900000}),p=await player(a,1),q=await player(a,2),z=await player(a,3)
  const empty=await z.board('classic')
  assert.deepEqual([empty.state,empty.me,empty.total,empty.best,empty.rows.length],['empty',null,0,null,0])
  assert.equal((await z.play('classic',0)).firstCompletion,true)
  await p.play('happy',100)
  await q.play('happy',100)
  assert.equal((await z.board('classic')).me.rank,1)
  const r=await z.play('happy',0)
  assert.deepEqual(r.rows.map(x=>x.rank),[1,1,3])
  assert.equal(r.gap,100)
  await p.play('happy',100)
  await a.restart()
  assert.deepEqual((await z.board('happy')).rows,r.rows)
  assert.equal((await q.board('happy')).me.rank,1)
  assert.equal((await q.board('happy')).gap,null)
})
test('mode, board, seed and version locked through claim, no future games',async t=>{
  const a=await setup(t),{send}=await a.guest()
  for(const change of [{modeId:'B'},{rulesVersion:'happy-test1'},{boardId:'classic'},
    ...['MG-02','MG-03','MG-04','MG-05'].map(gameId=>({gameId}))])
    await assert.rejects(send('start',{...startBody(),...change}),/RULES|BINDING/)
  const r=await send('start',startBody())
  a.advance(30000)
  await assert.rejects(send('finish',{...finishBody(r),boardId:'other'}),/BINDING/)
  await send('finish',finishBody(r))
  const auth=await send('create',{...profile(5),runId:r.runId})
  for(const change of [{modeId:'classic'},{mode:'classic'},{boardId:'other'},{seed:42},{rulesVersion:'happy-test1'}])
    await assert.rejects(send('claim',{runId:r.runId,...auth,...change}),/BINDING/)
  await send('reset')
  await assert.rejects(send('status',r),/REVOKED/)
})
test('migrate v0.2 scores exactly once, keep classic, archive old happy, quarantine unknown',async t=>{
  const a=await setup(t)
  a.sql(db=>db.exec(`DROP TABLE scores;
    CREATE TABLE scores(seq INTEGER PRIMARY KEY,run TEXT UNIQUE,pid TEXT,game TEXT,
      mode TEXT,version TEXT,score INTEGER,first INTEGER,improved INTEGER);
    INSERT INTO players VALUES('old','舊測試','dog1');
    INSERT INTO scores VALUES
      (1,'a','old','whack-a-mole','classic','whack-a-mole-v0.1.4-test-1',50,1,0),
      (2,'b','old','whack-a-mole','happy','happy-test1',100,1,0),
      (3,'c','old','whack-a-mole','happy','unknown',999,0,1);`))
  await a.restart()
  await a.restart()
  const g=await a.guest()
  assert.equal((await g.send('board',startBody('classic'))).total,1)
  assert.equal((await g.send('board',startBody('happy'))).total,0)
  assert.deepEqual(a.sql(db=>db.prepare('SELECT boardId FROM scores ORDER BY seq').all().map(x=>x.boardId)),['classic','happy-v1',null])
})
