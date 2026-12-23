// Offline lab only. One SQLite transaction per command, no network or production imports.
import { DatabaseSync } from 'node:sqlite'
import { randomUUID as id } from 'node:crypto'
import { isDeepStrictEqual as equal } from 'node:util'

function check(ok, code) { if (!ok) throw Error(code) }
const day = t => new Date(t + 28800000).toISOString().slice(0,10)
export function lab({verify, authenticate, now = Date.now, file = ':memory:', fault = ()=>{}}) {
  const db = new DatabaseSync(file)
  db.exec("CREATE TABLE IF NOT EXISTS state(k INTEGER PRIMARY KEY, data TEXT)")
  db.prepare('INSERT OR IGNORE INTO state VALUES(1,?)').run(JSON.stringify({
    guests:{}, players:[], runs:{}, ledger:[], titles:[], slots:[], jobs:[]
  }))
  function read() { return JSON.parse(db.prepare('SELECT data FROM state').get().data) }
  function call(op, b={}, token) {
    db.exec('BEGIN IMMEDIATE')
    try {
      const s=read(), t=now()
      const result=dispatch(s,t,op,b,token)
      db.prepare('UPDATE state SET data=? WHERE k=1').run(JSON.stringify(s))
      db.exec('COMMIT')
      return structuredClone(result)
    } catch(e) { db.exec('ROLLBACK'); throw e }
  }
  function dispatch(s,t,op,b,token) {
    check(!('playerId' in b),'UNTRUSTED_ID')
    if(op==='guest') {
      const bearer=id()
      s.guests[bearer]={expiresAt:t+21600000, requests:{}}
      return {bearer,expiresAt:t+21600000}
    }
    check(typeof token==='string','REVOKED')
    const g=Object.hasOwn(s.guests,token) && s.guests[token]
    check(g,'REVOKED')
    if(op==='next') {
      delete s.guests[token]
      for(const [key,x] of Object.entries(s.runs)) if(x.token===token) {
        if(!x.owner) delete s.runs[key]
        else { delete x.token; delete x.evidence }
      }
      return {state:'reset'}
    }
    check(t<g.expiresAt,'EXPIRED')
    if(op==='start'||op==='replay') {
      check(['tetris','rhythm','quiz','adventure','mini/demo'].includes(b.gameId),'GAME')
      check(/^[a-z0-9-]{1,80}$/i.test(b.requestId||''),'KEY')
      const key='req:'+b.requestId
      if(g.requests[key]) {
        check(equal(g.requests[key].body,b),'CONFLICT')
        return g.requests[key].response
      }
      if(b.gameId==='adventure') check([1,2].includes(b.island),'ISLAND')
      const runId=id()
      s.runs[runId]={token,game:b.gameId,island:b.island,started:t,state:'playing'}
      const response={runId,state:'playing',rewardDate:day(t)}
      g.requests[key]={body:b,response}
      return response
    }
    const r=Object.hasOwn(s.runs,b.runId)&&s.runs[b.runId]
    check(r&&r.token===token,'WRONG_GUEST')
    if(op==='finish') {
      if(r.result) { check(equal(r.evidence,b.evidence),'CONFLICT'); return r.result }
      // Trusted adapter, never accept a client verdict. Fixture receipts are run-bound.
      const v=verify({...r,runId:b.runId},b.evidence)
      check(v && v.runId===b.runId && v.game===r.game && Number.isSafeInteger(v.score)&&v.score>=0,'INVALID')
      if(r.game==='adventure') {
        check(v.snapshot && v.island===r.island && ['checkpoint','complete'].includes(v.kind),'INVALID')
        if(v.kind==='complete') check(v.fullValidated && v.board==='continent-'+r.island,'INVALID')
        else check(!v.board,'INVALID')
      } else check(v.kind==='complete'&&v.board,'INVALID')
      r.evidence=b.evidence
      r.verified=v
      r.state='pending'
      return r.result={runId:b.runId,state:'pending',score:v.score,kind:v.kind,board:v.board||null}
    }
    if(op==='status') return {result:r.result,state:r.state}
    check(r.state==='pending'||r.state==='claimed','STATE')
    if(op==='skip') {
      check(!r.owner,'LOCKED')
      delete s.runs[b.runId]
      return {state:'discarded'}
    }
    if(op==='create'||op==='recover') {
      const name=b.displayId?.normalize('NFC').trim(), avatar=b.baseAvatarKey
      check(name&&name.length<=20&&['boy1','girl1'].includes(avatar),'PROFILE')
      let p=s.players.find(x=>x.name===name&&x.avatar===avatar)
      if(g.pid) {
        check(p?.pid===g.pid,'LOCKED')
        return {grant:g.grant}
      }
      if(op==='create') {
        check(!p,'TAKEN')
        p={pid:id(),name,avatar}
        s.players.push(p)
      } else check(p&&authenticate(p.pid,b.proof,token)===true,'PROOF_REQUIRED')
      g.pid=p.pid
      g.grant=id()
      return {grant:g.grant}
    }
    check(g.pid&&g.grant===b.grant,'GRANT')
    const pid=g.pid, v=r.verified
    if(op==='claim') {
      if(r.owner) { check(r.owner===pid,'LOCKED'); return r.receipt }
      r.owner=pid
      r.state='claimed'
      let slot=null
      if(r.game==='adventure') {
        slot=id()
        s.slots.push({slot,pid,island:r.island,snapshot:v.snapshot,mode:'candidate'})
      }
      if(v.board) {
        s.jobs.push({submissionId:b.runId,pid,board:v.board})
        // Demonstrate uniqueness only. No real amounts, eligibility or catalog minted here.
        for(const key of v.rewardKeys||[]) {
          const k=day(r.started)+'/'+key
          if(!s.ledger.some(x=>x.pid===pid&&x.k===k)) s.ledger.push({pid,k})
        }
        for(const title of v.titles||[]) if(!s.titles.some(x=>x.pid===pid&&x.title===title)) s.titles.push({pid,title})
      }
      fault()
      return r.receipt={state:'claimed',submissionId:b.runId,slot,board:v.board||null}
    }
    check(op==='rank'&&r.owner===pid,'STATE')
    if(!v.board) return {state:'unranked',me:null,rows:[]}
    const rows=db.prepare(`WITH best AS (
      SELECT json_extract(value,'$.owner') p,max(json_extract(value,'$.verified.score')) score
      FROM state,json_each(data,'$.runs')
      WHERE json_extract(value,'$.game')=? AND json_extract(value,'$.verified.board')=?
      AND json_extract(value,'$.state')='claimed' GROUP BY p)
      SELECT row_number() OVER(ORDER BY score DESC,p) rank,score,p=? mine FROM best ORDER BY rank`).all(r.game,v.board,pid)
      .map(x=>({...x,mine:!!x.mine}))
    const i=rows.findIndex(x=>x.mine)
    return {state:'ranked',me:rows[i],rows:rows.slice(Math.max(0,i-2),i+3),total:rows.length}
  }
  return {call,inspect:read,close:()=>db.close()}
}
