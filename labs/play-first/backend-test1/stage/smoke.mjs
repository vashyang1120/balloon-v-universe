// Local only. Exercises a real HTTP API and SQLite DO, with synthetic game ledgers.
import assert from 'node:assert/strict'
import {startBody,finishBody} from '../fixture.mjs'
const origin=new URL(process.argv[2]||'http://127.0.0.1:8787').origin
assert(['127.0.0.1','localhost'].includes(new URL(origin).hostname))
let bearer
async function post(op,b={},src=origin){
  const r=await fetch(origin+'/v2/play-first/'+op,{method:'POST',redirect:'error',
    headers:{Origin:src,'Content-Type':'application/json',...(bearer?{Authorization:'Bearer '+bearer}:{})},
    body:JSON.stringify(b)})
  const data=await r.json()
  if(!r.ok)throw Error(op+' '+data.code)
  return data
}
for(const path of ['/play-first/','/adapter.mjs','/play-first/mg01/','/mini-games/volleyball/play.html','/mini-games/volleyball/main.js']){
 const r=await fetch(origin+path)
 assert.equal(r.status,200,path)
 assert((await r.text()).length>120,path)
 if(path==='/adapter.mjs')assert.match(r.headers.get('content-type'),/javascript/)
}
await assert.rejects(post('guest',{},'https://example.org'),/ORIGIN/)
await assert.rejects(post('guest',{pad:'x'.repeat(131072)}),/SIZE/)
console.log('PASS UI, games, origin, body limit')
const guest=await post('guest')
bearer=guest.bearer
const rounds=await Promise.all(['happy','classic'].map(mode=>post('start',startBody(mode))))
for(const r of rounds)await assert.rejects(post('finish',finishBody(r)),/TOO_EARLY/)
const start=(modeId,opponentId)=>post('start',{gameId:'volleyball',modeId,opponentId,
 rulesVersion:'volleyball-'+modeId+'-test7',requestId:crypto.randomUUID()})
await assert.rejects(start('happy','orange_king'),/OPPONENT/)
let grant
for(const [mode,id,score] of [['happy','orange',345],['classic','orange_king',584]]){
 const r=await start(mode,id)
 const points=Array.from({length:mode==='happy'?3:5},(_,i)=>({winner:'left',returns:i?0:1,perfect:i?0:1}))
 const {runId,seed,gameId,modeId,opponentId,rulesVersion}=r
 const b={runId,seed,gameId,modeId,opponentId,rulesVersion,points,score,baseScore:points.length*50+115,completed:true,practice:false,preview:false}
 await assert.rejects(post('finish',{...b,score:score+10}),/MISMATCH/)
 await assert.rejects(post('finish',{...b,practice:true}),/EXHIBITION/)
 assert.equal((await post('finish',b)).score,score)
 grant??=(await post('create',{runId,displayId:'QA'+crypto.randomUUID().slice(0,12),baseAvatarKey:'cat1'})).grant
 await post('claim',{grant,runId});await post('claim',{grant,runId})
 const rank=await post('rank',{grant,runId})
 assert.equal(rank.best,score);assert.equal(rank.me.opponentId,id);assert.equal(rank.playCount,1)
 console.log('PASS MG02',mode,id,score,'and idempotent claim')
}
await new Promise(ok=>setTimeout(ok,30200))
for(const r of rounds){
 const {runId}=r,b=finishBody(r)
 const result=await post('finish',b)
 assert.equal(result.score,b.score)
 await post('claim',{grant,runId})
 assert.equal((await post('rank',{grant,runId})).best,b.score)
 console.log('PASS MG01',r.modeId,b.score)
}
await post('reset')
await assert.rejects(post('status',{runId:rounds[0].runId}),/REVOKED/)
console.log('PASS reset revocation')
