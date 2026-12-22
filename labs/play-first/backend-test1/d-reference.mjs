// Test only. D 0835887 play.js start/tap/track/schedule/hitTest/catchUp verbatim.
// Substitute clock, seed, sound and canvas. No dependency on backend scoring adapter.
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const ctx=vm.createContext({})
for(const name of ["config","core","schedule","holes","hammer","goldring","boss","scoring","game"])
  vm.runInContext(readFileSync(new URL('./rules/'+name+'.js',import.meta.url),'utf8'),ctx)
export function reference(mode,seed){
const WAM=ctx.WAM,C=WAM.CONFIG,grid=new WAM.HoleGrid(),game=new WAM.Game(grid)
const originalHit=grid.hitTest.bind(grid)
let happy,stats,streak,broken,boss,cueT,ms=0
const performance={now:()=>ms},view={mouse:{}},session={state:'playing'}
const silent=()=>{},AU=new Proxy({},{get:()=>silent}),showBoard=silent,assets={loadAll:silent}
const canvas={getBoundingClientRect:()=>({left:0,top:0,width:1600,height:900})}
WAM.newSeed=()=>seed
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

function start(mode){
  happy=mode==='happy'
  game.happy=happy
  grid.setMode(true,happy)
  view._fit=null
  view.mouse.inside=false
  assets.loadAll(true)
  C.TITLE=happy?'歡樂模式':'原版挑戰'
  game.reset(WAM.newSeed())
  if(happy)happySchedule()
  stats={hitCount:0,missCount:0,combo:0,inputs:[]}
  streak=cueT=0
  broken=boss=false
  AU.clearVoices()
  AU.unlock()
  AU.bgmStart()
  showBoard()
  game.start(performance.now())
}
function track(e){
  if(session.state!=='playing')return
  const mouse=e.pointerType==='mouse'
  if(mouse!==view.mouse.inside){
    game.fx=game.fx.filter(f=>f.type!=='swing')
    view.mouse.inside=mouse
  }
  if(mouse){
    const rect=canvas.getBoundingClientRect()
    view.mouse.x=(e.clientX-rect.left)*1600/rect.width
    view.mouse.y=(e.clientY-rect.top)*900/rect.height
  }
}
function hideMouse(){view.mouse.inside=false}
function tap(e){
  if(session.state!=='playing'||e.button!==0)return
  e.preventDefault()
  track(e)
  AU.unlock()
  AU.bgmSetPaused(false)
  const rect=canvas.getBoundingClientRect()
  const x=(e.clientX-rect.left)*1600/rect.width,y=(e.clientY-rect.top)*900/rect.height
  catchUp(performance.now())
  if(game.state!=='playing')return
  const r=game.requestHit({kind:'point',x,y},e.pointerType,performance.now())
  if(game.state==='ended')return
  stats.inputs.push([game.clock.t,x,y,e.pointerType,r.slot,r.targetId,r.outcome||r.reason])
  if(!r.ok)return
  if(['empty','break'].includes(r.outcome)){
    streak=0
    stats.missCount++
    AU.play(r.outcome==='empty'?'hammerSwing':'balloonPop')
  }else if(r.outcome==='ring')AU.play('ringGet')
  else{
    stats.hitCount++
    stats.combo=Math.max(stats.combo,++streak)
    AU.play('hammerHit')
    if(r.outcome==='scorpion')AU.play('scorpionHurt')
    if(r.outcome==='bossHit')AU.play('bossHurt')
    if(happy){
      AU.play('uiClick')
      const pop=game.fx.at(-1)
      pop.big=pop.goldText=true
    }
  }
}

function catchUp(now){
  while(game.state==='playing'&&game.clock.isAdvancing()&&now-game.clock.lastReal>100)
    game.update(game.clock.lastReal+90)
}
start(mode)
const targets=structuredClone(game.pending)
const rings=structuredClone(game.rings.rings)
function hit(t,hole,offset=0){
  const h=grid.cells[hole].hit
  ms=t*1000
  tap({button:0,preventDefault:silent,pointerType:'touch',clientX:h.x+h.w/2+offset,clientY:h.y+h.h/2})
  if(game.spiritOpen)game.closeSpirit(ms)
}
function result(){
  const {inputs,...summary}=stats
  return {score:game.scoring.score,...summary,duration:30,completed:true,localEvidence:{seed,inputs}}
}
return {hit,result,targets,rings}
}
