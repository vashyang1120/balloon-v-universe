import {versions,check} from './verify.mjs'

// Each game uses its own validator. Reserved IDs never route.
export const games=Object.freeze({'MG-01':'whack-a-mole','MG-02':'volleyball','MG-03':null,'MG-04':null,'MG-05':null})
const policy=[
  ['volleyball','happy','volleyball-happy-test7','happy'],
  ['volleyball','classic','volleyball-classic-test7','classic'],
  ['whack-a-mole','classic','whack-a-mole-v0.1.4-test-1','classic'],
  ['whack-a-mole','happy','happy-test2','happy'],
  ['whack-a-mole','happy','happy-test1','happy-v1']
]
export function boardFor(game,mode,version){
  const row=policy.find(([g,m,v])=>game===g&&mode===m&&version===v)
  check(row,'RULES')
  return row[3]
}
export function scope(b){
  const {gameId,modeId,rulesVersion}=b
  const boardId=boardFor(gameId,modeId,rulesVersion)
  if(gameId==='whack-a-mole')check(versions[modeId]===rulesVersion,'RULES')
  if(gameId==='volleyball')check(!b.practice&&!b.preview&&!b.mock,'EXHIBITION')
  check(!('mode' in b)&&!('board' in b)&&(!('boardId' in b)||b.boardId===boardId),'BINDING')
  return {gameId,modeId,rulesVersion,boardId}
}
export function migrate(db){
  db.exec('BEGIN IMMEDIATE')
  try{
    if(!db.prepare('PRAGMA table_info(scores)').all().some(x=>x.name==='boardId')){
      db.exec(`ALTER TABLE scores ADD COLUMN boardId TEXT;
        ALTER TABLE scores ADD COLUMN completedAt INTEGER;
        CREATE INDEX scoreScope ON scores(game,mode,boardId,pid,score DESC);`)
      for(const row of db.prepare('SELECT DISTINCT game,mode,version FROM scores').all()){
        let id
        try{id=boardFor(row.game,row.mode,row.version)}catch{continue} // unknown stays quarantined
        db.prepare('UPDATE scores SET boardId=? WHERE game=? AND mode=? AND version=?')
          .run(id,row.game,row.mode,row.version)
      }
    }
    for(const table of ['runs','scores']){
      if(!db.prepare('PRAGMA table_info('+table+')').all().some(x=>x.name==='opponentId'))
        db.exec('ALTER TABLE '+table+' ADD COLUMN opponentId TEXT')
    }
    // Keep older exhibition scores in storage, isolated from the multiplier board.
    db.exec("UPDATE scores SET boardId=mode||'-v6' WHERE game='volleyball' AND boardId=mode AND version IN ('volleyball-classic-test6','volleyball-happy-test6')")
    db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
}
export function ranking(db,key,pid){
  const args=[key.gameId,key.modeId,key.boardId]
  const rows=db.prepare(`WITH attempts AS (
    SELECT *,row_number() OVER(PARTITION BY pid ORDER BY score DESC,seq) choice FROM scores
    WHERE game=? AND mode=? AND boardId=?)
    SELECT rank() OVER(ORDER BY score DESC) rank,score,pid=? mine,
    opponentId,name displayId,avatar baseAvatarKey FROM attempts JOIN players ON players.id=pid
    WHERE choice=1 ORDER BY score DESC,seq`).all(...args,pid).map(({opponentId,...x})=>({...x,mine:!!x.mine,...(opponentId?{opponentId}:{})}))
  const i=rows.findIndex(x=>x.mine)
  const me=rows[i]??null
  const last=db.prepare(`SELECT run runId,score,opponentId,completedAt,version rulesVersion,count(*) OVER() playCount
    FROM scores WHERE game=? AND mode=? AND boardId=? AND pid=?
    ORDER BY completedAt DESC,seq DESC LIMIT 1`).get(...args,pid)
  const higher=me&&rows.findLast(x=>x.score>me.score)
  return {...key,state:rows.length?'ranked':'empty',me,best:me?.score??null,total:rows.length,
    playCount:last?.playCount??0,lastPlay:last?{runId:last.runId,score:last.score,...(last.opponentId?{opponentId:last.opponentId}:{}),
      completedAt:last.completedAt,rulesVersion:last.rulesVersion}:null,
    top3:rows.slice(0,3),rows:i<0?[]:rows.slice(Math.max(i-2,0),i+3),
    gap:higher?higher.score-me.score:null}
}
