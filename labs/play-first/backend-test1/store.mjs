import {DatabaseSync} from 'node:sqlite'
import {randomBytes,randomUUID,randomInt,createHash,createHmac} from 'node:crypto'
import {scope,migrate,ranking} from './boards.mjs'
import {check,verify,volleyFactor} from './verify.mjs'
const secret=()=>randomBytes(32).toString('base64url')
const hash=s=>createHash('sha256').update(s).digest('hex')
const canonical=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?
  Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x)
export const avatars=['cat1','dog1','boy1','girl1','cat2','dog2']
export function openStore(file,{now=Date.now,idle=120000,pending=1800000,lease=21600000}={}){
  check([idle,pending,lease].every(n=>Number.isSafeInteger(n)&&n>0),'CONFIG')
  const db=new DatabaseSync(file)
  db.exec(`
  PRAGMA busy_timeout=3000;
  PRAGMA journal_mode=WAL;
  CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY,name TEXT,avatar TEXT,UNIQUE(name,avatar));
  CREATE TABLE IF NOT EXISTS guests(id TEXT PRIMARY KEY,expires INTEGER,idle INTEGER,pid TEXT);
  CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY,gid TEXT,req TEXT,game TEXT,mode TEXT,
    version TEXT,seed INTEGER,started INTEGER,state TEXT,deadline INTEGER,digest TEXT,result TEXT,UNIQUE(gid,req));
  CREATE TABLE IF NOT EXISTS scores(seq INTEGER PRIMARY KEY,run TEXT UNIQUE,pid TEXT,game TEXT,
    mode TEXT,version TEXT,score INTEGER,first INTEGER,improved INTEGER);
  CREATE TABLE IF NOT EXISTS tickets(digest TEXT PRIMARY KEY,src TEXT,dest TEXT,pid TEXT,expires INTEGER);
  CREATE INDEX IF NOT EXISTS byBoard ON scores(game,mode,version,pid,score DESC);
  `)
  migrate(db)
  const one=(q,...a)=>db.prepare(q).get(...a)
  const exec=(q,...a)=>db.prepare(q).run(...a)
  function clean(t=now()){
    exec('DELETE FROM guests WHERE expires<=? OR idle<=?',t,t)
    exec('DELETE FROM runs WHERE deadline<=? OR gid NOT IN (SELECT id FROM guests)',t)
    exec('DELETE FROM tickets WHERE expires<=? OR src NOT IN (SELECT id FROM guests) OR dest NOT IN (SELECT id FROM guests)',t)
  }
  function dispatch(op,b,token,t){
    check(b&&typeof b==='object'&&!Array.isArray(b)&&!('playerId' in b),'BAD_BODY')
    if(b.practice||b.preview||(b.mock&&op!=='finish'))check(!['start','replay','finish','claim'].includes(op),'EXHIBITION')
    if(op==='guest'){
      const bearer=secret(),expiresAt=t+lease
      exec('INSERT INTO guests VALUES(?,?,?,NULL)',hash(bearer),expiresAt,t+idle)
      return {bearer,expiresAt,idleMs:idle,pairId:hash(bearer)}
    }
    check(typeof token==='string'&&token.length===43,'REVOKED')
    const gid=hash(token),g=one('SELECT * FROM guests WHERE id=?',gid)
    if(op==='next'){
      exec('DELETE FROM guests WHERE id=?',gid)
      clean(t)
      return {state:'reset'}
    }
    check(g,'REVOKED')
    if(op!=='status')exec('UPDATE guests SET idle=? WHERE id=?',t+idle,gid)
    const grant=pid=>createHmac('sha256',token).update('lab-only:'+pid).digest('base64url')
    const auth=()=>check(g.pid&&b.grant===grant(g.pid),'GRANT')
    if(op==='transfer'){
      auth()
      check(typeof b.pairId==='string'&&one('SELECT id FROM guests WHERE id=? AND pid IS NULL',b.pairId),'PAIR')
      const proof=secret()
      exec('DELETE FROM tickets WHERE src=?',gid)
      exec('INSERT INTO tickets VALUES(?,?,?,?,?)',hash(proof),gid,b.pairId,g.pid,t+60000)
      return {proof,expiresAt:t+60000}
    }
    if(op==='board'){
      const key=scope(b)
      if(g.pid)auth()
      return ranking(db,key,g.pid)
    }
    if(['start','replay'].includes(op)){
      const {gameId,modeId,rulesVersion,requestId}=b
      const key=scope(b)
      if(gameId==='volleyball'){
        volleyFactor(modeId,b.opponentId)
        key.opponentId=b.opponentId
      }
      check(!('seed' in b)&&!('runId' in b),'BINDING')
      check(typeof requestId==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(requestId),'KEY')
      let r=one('SELECT * FROM runs WHERE gid=? AND req=?',gid,requestId)
      if(!r){
        const id=randomUUID()
        exec("INSERT INTO runs VALUES(?,?,?,?,?,?,?,?,'playing',?,NULL,NULL,?)",
          id,gid,requestId,gameId,modeId,rulesVersion,randomInt(100000,1000000),t,g.expires,key.opponentId??null)
        r=one('SELECT * FROM runs WHERE id=?',id)
      }
      check(r.game===gameId&&r.mode===modeId&&r.version===rulesVersion&&r.opponentId===(key.opponentId??null),'CONFLICT')
      return {...key,runId:r.id,seed:r.seed,state:r.state,startedAt:r.started}
    }
    check(typeof b.runId==='string','RUN')
    const r=one('SELECT * FROM runs WHERE gid=? AND id=?',gid,b.runId)
    check(r,'RUN')
    const key=scope({gameId:r.game,modeId:r.mode,rulesVersion:r.version})
    if(r.game==='volleyball')key.opponentId=r.opponentId
    check(!('mode' in b)&&!('board' in b),'BINDING')
    for(const [field,val] of Object.entries({...key,seed:r.seed}))
      check(!(field in b)||b[field]===val,'BINDING')
    const board=[r.game,r.mode,key.boardId],result=JSON.parse(r.result)
    if(op==='keepAlive'){
      check(r.game==='volleyball'&&r.state==='playing','STATE')
      return {state:r.state,runId:r.id}
    }
    if(op==='status')return {...key,runId:r.id,seed:r.seed,state:r.state,result,expiresAt:r.deadline}
    if(op==='finish'){
      const digest=hash(canonical(b))
      if(result){check(digest===r.digest,'CONFLICT');return result}
      check(r.state==='playing','STATE')
      const stats=verify(r,b,t)
      const out={...key,completedAt:t,state:'pending',runId:r.id,gameId:r.game,modeId:r.mode,rulesVersion:r.version,
        board:r.mode,kind:'complete',...stats,expiresAt:Math.min(t+pending,g.expires)}
      exec("UPDATE runs SET state='pending',deadline=?,digest=?,result=? WHERE id=?",out.expiresAt,digest,JSON.stringify(out),r.id)
      return out
    }
    if(op==='skip'){
      check(['pending','discarded'].includes(r.state),'STATE')
      exec("UPDATE runs SET state='discarded',result=NULL,digest=NULL WHERE id=?",r.id)
      return {state:'discarded'}
    }
    check(['pending','claimed'].includes(r.state),'STATE')
    if(op==='create'||op==='recover'){
      const name=typeof b.displayId==='string'&&b.displayId.normalize('NFC').trim(),av=b.baseAvatarKey
      check(name&&/^[\p{L}\p{N}_ -]{1,20}$/u.test(name)&&avatars.includes(av),'PROFILE')
      let pid=one('SELECT id FROM players WHERE name=? AND avatar=?',name,av)?.id
      if(g.pid)check(pid===g.pid,'LOCKED')
      else if(op==='create'){
        check(!pid,'TAKEN')
        pid=randomUUID()
        exec('INSERT INTO players VALUES(?,?,?)',pid,name,av)
      }else{
        check(typeof b.proof==='string'&&pid&&exec('DELETE FROM tickets WHERE digest=? AND dest=? AND pid=? AND expires>?',
          hash(b.proof),gid,pid,t).changes===1,'PROOF_REQUIRED')
      }
      exec('UPDATE guests SET pid=? WHERE id=?',pid,gid)
      return {grant:grant(pid)}
    }
    auth()
    if(op==='claim'&&r.state==='pending'){
      const prev=one('SELECT MAX(score) best FROM scores WHERE game=? AND mode=? AND boardId=? AND pid=?',...board,g.pid).best
      exec('INSERT INTO scores(run,pid,game,mode,boardId,version,score,first,improved,completedAt,opponentId) VALUES(?,?,?,?,?,?,?,?,?,?,?)',
        r.id,g.pid,...board,r.version,result.score,Number(prev===null),Number(prev!==null&&result.score>prev),result.completedAt??null,r.opponentId)
      exec("UPDATE runs SET state='claimed',deadline=? WHERE id=?",g.expires,r.id)
    }
    const rec=one('SELECT * FROM scores WHERE run=? AND pid=?',r.id,g.pid)
    check(rec,'STATE')
    const flags={...key,runId:r.id,completedAt:rec.completedAt,firstCompletion:!!rec.first,newBest:!!rec.improved,currentScore:rec.score}
    if(op==='claim')return {state:'claimed',submissionId:r.id,board:r.mode,slot:null,...flags}
    check(op==='rank','OP')
    return {...ranking(db,key,g.pid),...flags}
  }
  function call(op,b,token){
    const t=now()
    clean(t)
    db.exec('BEGIN IMMEDIATE')
    try{
      const out=dispatch(({leaderboard:'rank',nextPlayer:'next',reset:'next'})[op]||op,b,token,t)
      db.exec('COMMIT')
      return out
    }catch(e){db.exec('ROLLBACK');throw e}
  }
  return {call,clean,close:()=>db.close()}
}
