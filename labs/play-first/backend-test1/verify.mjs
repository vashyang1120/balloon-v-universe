// D snapshot 7565d0f; rules are static, never evaluate a request.
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const ctx=vm.createContext({})
for(const file of ["config","core","schedule","holes","hammer","goldring","boss","scoring","game"])
  vm.runInContext(readFileSync(new URL('./rules/'+file+'.js',import.meta.url),'utf8'),ctx)
const {WAM}=ctx
export const versions={classic:WAM.CONFIG.VERSION,happy:'happy-test1'}
export function check(ok,code='INVALID'){
  if(!ok) throw Object.assign(new Error(code),{codePF:code})
}
export function simulate(mode,seed,inputs){
  const happy=mode==='happy', C=WAM.CONFIG
  C.BREAK_DURATION=happy?.35:1.5
  C.SPIRIT_MAX_REMINDERS=happy?0:1
  const grid=new WAM.HoleGrid()
  grid.setMode(true)
  const game=new WAM.Game(grid)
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
      return {id:i+1,hole,s,d,e:Math.min(s+d,27),type:[7,14].includes(i)?'orange':i===8?'spike':'scorpion',period:game.periodAt(s).id,hitAt:null}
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
export function verify(run,b,now){
  check(b.gameId===run.game&&b.modeId===run.mode&&b.rulesVersion===run.version&&
    b.localEvidence?.seed===run.seed && b.mock!==true,'BINDING')
  check(now-run.started>=30000,'TOO_EARLY')
  const stats=simulate(run.mode,run.seed,b.localEvidence.inputs)
  for(const k in stats)check(b[k]===stats[k],'MISMATCH')
  return stats
}
