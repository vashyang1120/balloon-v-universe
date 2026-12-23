import test from 'node:test'
import assert from 'node:assert/strict'
import {lab} from './lab.mjs'
const profile={displayId:'小橘',baseAvatarKey:'boy1'}
function setup(){
  let time=0, fail=false
  const receipts=new Map(), proofs=new Map()
  const api=lab({now:()=>time,verify:(_,key)=>receipts.get(key),
    authenticate:(pid,proof,token)=>proofs.get(token+pid)===proof&&!!proof,
    fault:()=>{if(fail)throw Error('offline')}})
  function guest(){
    const {bearer}=api.call('guest')
    const send=(op,b={})=>api.call(op,b,bearer)
    function run(gameId='tetris',requestId='first',island=1,score=100,extra={}){
      const {runId}=send('start',{gameId,requestId,island})
      const evidence='fixture-'+runId
      receipts.set(evidence,{runId,game:gameId,island,score,kind:'complete',board:'total',
        rewardKeys:['daily'],titles:['demo'],...extra})
      return {runId,evidence}
    }
    return {send,run,bearer}
  }
  return {...api,guest,proofs,advance:()=>time+=21600000,fail:x=>fail=x}
}
function bind(g,r,p=profile){
  g.send('finish',r)
  return {runId:r.runId,...g.send('create',{...p,runId:r.runId})}
}
test('first result before identity, reject forgery and wrong guest',()=>{
  const a=setup(),g=a.guest(),r=g.run(),other=a.guest()
  assert.throws(()=>g.send('create',{...profile,...r}),/STATE/)
  assert.throws(()=>g.send('finish',{...r,evidence:other.run().evidence}),/INVALID/)
  assert.equal(g.send('finish',r).score,100)
  assert.equal(a.inspect().players.length,0)
  assert.throws(()=>other.send('status',r),/WRONG_GUEST/)
  const c=bind(g,r)
  assert.throws(()=>g.send('claim',{...c,playerId:'fake'}),/UNTRUSTED/)
  assert.throws(()=>other.send('claim',c),/WRONG_GUEST/)
  assert.throws(()=>g.send('claim',r),/GRANT/)
  assert.throws(()=>g.send('create',{...r,...profile,displayId:'別人'}),/LOCKED/)
})
test('lost response, duplicate start/finish/claim, rollback, daily and title dedupe',()=>{
  const a=setup(),g=a.guest(),r=g.run(),c=bind(g,r)
  assert.deepEqual(g.run(),r)
  assert.throws(()=>g.send('finish',{...r,evidence:'changed'}),/CONFLICT/)
  a.fail(true)
  assert.throws(()=>g.send('claim',c),/offline/)
  assert.equal(a.inspect().jobs.length,0)
  a.fail(false)
  assert.deepEqual(g.send('claim',c),g.send('claim',c))
  const {runId}=g.send('replay',{gameId:'tetris',requestId:'again',island:1})
  const r2=g.run('tetris','again')
  assert.equal(r2.runId,runId)
  g.send('finish',r2)
  g.send('claim',{...c,runId})
  const s=a.inspect()
  assert.deepEqual([s.jobs.length,s.titles.length,s.ledger.length],[2,1,1])
})
test('next invalidates delayed work, recovery needs bound proof',()=>{
  const a=setup(),g=a.guest(),c=bind(g,g.run())
  g.send('next')
  assert.throws(()=>g.send('claim',c),/REVOKED/)
  const h=a.guest(),r=h.run()
  h.send('finish',r)
  const body={...profile,...r,proof:'demo'}
  assert.throws(()=>h.send('recover',body),/PROOF/)
  a.proofs.set(h.bearer+a.inspect().players[0].pid,'demo')
  const auth=h.send('recover',body)
  assert.throws(()=>h.send('claim',{...r,grant:c.grant}),/GRANT/)
  h.send('claim',{...r,...auth})
  assert.equal(a.inspect().players.length,1)
})
test('skip, expiration and no rewards',()=>{
  const a=setup(),g=a.guest(),r=g.run()
  g.send('finish',r);g.send('skip',r)
  assert.throws(()=>g.send('status',r),/WRONG_GUEST/)
  const c=bind(g,g.run('quiz','second'))
  a.advance()
  assert.throws(()=>g.send('claim',c),/EXPIRED/)
  assert.equal(a.inspect().ledger.length,0)
})
test('both islands append only, checkpoint never awards, incomplete boss refused',()=>{
  const a=setup(),g=a.guest()
  for(const i of [1,2]){
    const r=g.run('adventure','stage'+i,i,10,{kind:'checkpoint',board:null,snapshot:'stage'+i})
    const c=bind(g,r)
    g.send('claim',c)
    assert.equal(g.send('rank',c).me,null)
    assert.throws(()=>g.send('finish',g.run('adventure','bad'+i,i)),/INVALID/)
  }
  assert.equal(a.inspect().ledger.length,0)
  for(const i of [1,2]){
    const c=bind(g,g.run('adventure','boss'+i,i,500,{fullValidated:true,board:'continent-'+i,snapshot:'end'}))
    g.send('claim',c)
    assert.equal(g.send('rank',c).total,1)
  }
  assert.deepEqual(a.inspect().slots.map(x=>x.snapshot),['stage1','stage2','end','end'])
})
test('neighbors outside top five, separate game scopes',()=>{
  const a=setup()
  for(let i=0;i<9;i++){
    const g=a.guest(),c=bind(g,g.run('tetris','first',1,100-i),{...profile,displayId:'V'+i})
    g.send('claim',c)
    if(i===8)assert.deepEqual(g.send('rank',c).rows.map(x=>x.rank),[7,8,9])
  }
  for(const game of ['mini/demo','quiz','rhythm']){
    const g=a.guest(),c=bind(g,g.run(game),{...profile,displayId:game})
    g.send('claim',c)
    assert.equal(g.send('rank',c).total,1)
  }
})

import {readFileSync} from 'node:fs'
import {GAME_RULES,ADVENTURE_CONTINENTS} from '../../backend/worker/src/launch/game-rules.js'
test('contract JSON replays against lab using real tetris check',()=>{
  const mock=JSON.parse(readFileSync(new URL('./mock.json',import.meta.url)))
  const vars={}
  function subst(x){return JSON.parse(JSON.stringify(x),(_,v)=>typeof v==='string'&&Object.hasOwn(vars,v)?vars[v]:v)}
  const api=lab({now:()=>0,verify:(r,key)=>{
    assert.equal(key,'demo-1')
    const v=GAME_RULES.tetris.check({score:100,lines:1,level:1,peakCombo:1,difficulty:'easy'},
      {serverDurationMs:60000,yyyymmdd:'19700101'})
    assert.equal(v.status,'accepted')
    return {runId:r.runId,game:r.game,kind:'complete',board:v.boards[0].boardId,score:v.boards[0].score}
  }})
  for(const [op,b,expected] of mock.steps){
    const out=api.call(op,subst(b),vars.$token)
    if(op==='guest')vars.$token=out.bearer
    if(op==='start')vars.$run=out.runId
    if(op==='finish')vars.$result=out
    if(op==='create')vars.$grant=out.grant
    if(op==='replay')vars.$again=out.runId
    assert.deepEqual(out,subst(expected))
  }
})
for(const i of [1,2]) test('original rules island '+i+' reject partial, hold short, accept full',()=>{
  const stages=ADVENTURE_CONTINENTS[i].stages
  const data={continentId:i,scoreVersion:i===1?'adventure-score-v2-test':'island-2-v1',
    complete:true,bossDefeated:true,parts:{collect:100,explore:0,combat:0,survival:0,efficiency:0},
    chainBonus:0,total:100,stages,stageClearSec:Object.fromEntries(stages.map(s=>[s,30]))}
  const check=(d,ms=300000)=>GAME_RULES.adventure.check(d,{serverDurationMs:ms})
  assert.equal(check({...data,stages:stages.slice(1)}).status,'rejected')
  assert.equal(check({...data,bossDefeated:false}).status,'rejected')
  assert.equal(check(data,1000).status,'pending_review')
  assert.equal(check(data).status,'accepted')
  assert.equal(check(data).boards[0].boardId,'continent-'+i)
  assert.equal(check(data).challenge.eligible,false)
})
