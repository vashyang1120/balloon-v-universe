// D snapshot 0835887; rules are static, never evaluate a request.
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const ctx=vm.createContext({})
for(const file of ["config","core","schedule","holes","hammer","goldring","boss","scoring","game"])
  vm.runInContext(readFileSync(new URL('./rules/'+file+'.js',import.meta.url),'utf8'),ctx)
const {WAM}=ctx
export const versions={classic:WAM.CONFIG.VERSION,happy:'happy-test2'}
export function check(ok,code='INVALID'){
  if(!ok) throw Object.assign(new Error(code),{codePF:code})
}
export function simulate(mode,seed,inputs){
  const happy=mode==='happy', C=WAM.CONFIG
  const grid=new WAM.HoleGrid()
  grid.setMode(true,happy)
  const game=new WAM.Game(grid)
  game.happy=happy
  const originalHit=grid.hitTest.bind(grid)
  // D play.js happy schedule and hit slop
  function happySchedule(){
    const rand=WAM.createRng(game.seed)
    let prev=-1
    game.pending=Array.from({length:16},(_,i)=>{
      const s=0.25+i*1.65,d=i<4?2.25:1.82
      let hole=4
      if(i)do{hole=Math.floor(rand()*9)}while(hole===prev||game.rings.rings.some(r=>r.hole===hole&&s+d+.15>r.from&&s<r.to+.15))
      prev=hole
      return {id:i+1,hole,s,d,e:Math.min(s+d,27),type:[4,7,8,11,14].includes(i)?'orange':'scorpion',period:game.periodAt(s).id,hitAt:null}
    })
  }
  grid.hitTest=(x,y,b)=>{
    const slot=originalHit(x,y,b),t=game.clock.t
    if(!happy||slot==='boss'||game.targetAtHole(slot,t)||game.rings.ringAtHole(slot,t))return slot
    const ring=game.rings.activeAt(t)
    const candidates=game.active.filter(a=>a.hitAt===null&&a.e>t)
    if(ring)candidates.unshift(ring)
    for(const a of candidates){
      const h=grid.cells[a.hole].hit
      if(x>=h.x-36&&x<h.x+h.w+36&&y>=h.y-36&&y<h.y+h.h+36)return a.hole
    }
    return slot
  }
  game.reset(seed)
  if(happy) happySchedule()
  game.start(0)
  let last=0,hitCount=0,missCount=0,combo=0,streak=0
  check(Array.isArray(inputs)&&inputs.length<=900)
  for(const row of inputs){
    check(Array.isArray(row)&&row.length>=4&&row.length<=7)
    const [t,x,y,source]=row
    check([t,x,y].every(Number.isFinite)&&t>=last&&t<30&&x>=0&&x<=1600&&y>=0&&y<=900)
    check(['touch','mouse','pen'].includes(source))
    while(t-last>.09) game.update((last+=.09)*1000)
    last=t
    game.update(t*1000)
    const r=game.requestHit({kind:'point',x,y},source,t*1000)
    if(game.spiritOpen)game.closeSpirit(t*1000)
    if(!r.ok||r.outcome==='ring')continue
    if(['empty','break'].includes(r.outcome)){streak=0;missCount++}
    else {hitCount++;combo=Math.max(combo,++streak)}
  }
  return {score:game.scoring.score,duration:30,completed:true,hitCount,missCount,combo}
}
// The test board verifies rally arithmetic, not an authoritative physics replay.
export function volleyFactor(mode,id){
  check(id==='scorpion'||id==='orange'||(id==='orange_king'&&mode==='classic'),'OPPONENT')
  return id==='scorpion'?10:id==='orange'?13:16
}
function verifyVolley(run,b){
  check(run.opponentId===b.opponentId,'BINDING')
  check(b.modeId===run.mode&&b.gameId===run.game&&b.rulesVersion===run.version&&b.seed===run.seed,'BINDING')
  check(b.practice===false&&b.preview===false&&!b.mock,'EXHIBITION')
  const target=run.mode==='happy'?3:5
  check(b.completed===true&&Array.isArray(b.points)&&b.points.length>=target&&b.points.length<target*2)
  let left=0,right=0,score=0
  for(const p of b.points){
    check(left<target&&right<target&&p&&['left','right'].includes(p.winner))
    check(Number.isSafeInteger(p.returns)&&Number.isSafeInteger(p.perfect)&&p.perfect>=0&&p.returns>=p.perfect)
    score+=Math.min(45,10*p.returns+5*p.perfect)
    if(p.winner==='left'){left++;score+=50}else right++
  }
  check(Math.max(left,right)===target)
  if(left===target)score+=100
  const baseScore=score
  const tenths=volleyFactor(run.mode,run.opponentId)
  score=Math.round(baseScore*tenths/10)
  check(b.baseScore===baseScore&&score===b.score&&(!('multiplier' in b)||b.multiplier===tenths/10),'MISMATCH')
  return {score,baseScore,multiplier:tenths/10,completed:true,left,right,target,verification:'rally-ledger'}
}
export function verify(run,b,now){
  if(run.game==='volleyball')return verifyVolley(run,b)
  check(b.gameId===run.game&&b.modeId===run.mode&&b.rulesVersion===run.version&&
    b.localEvidence?.seed===run.seed && b.mock!==true,'BINDING')
  check(now-run.started>=30000,'TOO_EARLY')
  const stats=simulate(run.mode,run.seed,b.localEvidence.inputs)
  for(const k in stats)check(b[k]===stats[k],'MISMATCH')
  return stats
}
