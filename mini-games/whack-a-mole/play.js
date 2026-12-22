(()=>{
const C=WAM.CONFIG, AU=WAM.Audio, assets=WAM.Assets
C.ASSET_BASES=['media/']
const canvas=document.querySelector('canvas'), back=document.querySelector('#back'), overlay=document.querySelector('section'), card=document.querySelector('article')
const query=new URLSearchParams(location.search), site=query.get('mode')==='B'
const hosted=query.get('host')==='B'&&window.parent!==window
const grid=new WAM.HoleGrid()
grid.setMode(true)
const game=new WAM.Game(grid,{onSpirit:key=>session.pause(key),onEnd:finish})
const view=new WAM.Renderer(canvas,grid,game)
view.debug=false
const originalHit=grid.hitTest.bind(grid)
let happy, stats, streak, broken, boss, cueT, timer, ready=false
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
function panel(title,body,buttons,delay=0){
  clearTimeout(timer)
  back.hidden=true
  overlay.hidden=false
  card.innerHTML='<small>迷你遊樂園　★　01</small><h1>'+title+'</h1>'+body
  buttons.forEach(([label,fn],i)=>{
    const el=document.createElement('button')
    if(!i)el.className='primary'
    el.textContent=label
    el.onclick=fn
    el.disabled=!!delay
    card.append(el)
    if(!i)card.append(document.createElement('br'))
  })
  if(delay)timer=setTimeout(()=>card.querySelectorAll('button').forEach(b=>b.disabled=false),delay)
}
function pic(id){if(!assets.get(id))return '';return '<img alt="" src="'+assets.get(id).src+'">'}
function home(){
  C.TITLE='氣球打地鼠'
  happy=game.happy=false
  grid.setMode(true)
  view._fit=null
  view.mouse.inside=false
  AU.bgmStop()
  AU.clearVoices()
  stats=null
  game.reset(WAM.newSeed())
  view.resize()
  view.draw(performance.now())
  const mode=query.get('level')||(site?'happy':'compare')
  const options=[['▶ 歡樂模式',()=>session.start('happy')],['原版挑戰',()=>session.start('classic')]]
  if(mode==='classic')options.reverse()
  panel('氣球打地鼠',pic('hammer')+pic('scorpion')+(mode==='happy'?'<p>看到就敲！</p>':'<p>敲蠍子，搶金環！</p>'),mode==='compare'?options:options.slice(0,1))
  if(hosted)card.replaceChildren()
  ready=true
}
function showBoard(){overlay.hidden=true;back.hidden=false}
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
function finish(){
  const {inputs,...summary}=stats
  session.finish({...summary,score:game.scoring.score,duration:30,
    localEvidence:{seed:game.seed,inputs,counts:game.scoring.counts,rejected:game.rejected}})
}
function goldCues() {
    if (game.state !== 'playing' && game.state !== 'ended') return;
    var t = game.clock.t, h = game.hammer;
    if (t <= cueT) return;
    if (h.goldFrom >= 0) {
      var U = h.goldUntil;
      var nodes = C.GOLD_COUNTDOWN.map(function (sec, i, a) {
        return { at: U - sec, kind: i === a.length - 1 ? 'tickHigh' : 'tick' };
      });
      // 剩 0 秒：氣球排球哨音。第 30 秒與遊戲結束同時 → 由 onEnd 的結束哨音代表，這裡不重複
      if (U < C.GAME_DURATION - 1e-6) nodes.push({ at: U, kind: 'whistle' });
      nodes.forEach(function (n) {
        if (n.at > cueT + 1e-6 && n.at <= t + 1e-6 && n.at > h.goldFrom + 1e-6) {
          if (n.kind === 'whistle') AU.play('whistle'); else AU.tone(n.kind);
        }
      });
    }
    cueT = t;
  }
// Advance long visible frames in bounded steps, keeping the original clock and score logic.
function catchUp(now){
  while(game.state==='playing'&&game.clock.isAdvancing()&&now-game.clock.lastReal>100)
    game.update(game.clock.lastReal+90)
}
function frame(now){
  catchUp(now)
  game.update(now)
  if(game.state==='playing'){
    goldCues()
    const t=game.clock.t
    if(broken&&!game.hammer.isBroken(t))AU.play('reinflate')
    broken=game.hammer.isBroken(t)
    if(!boss&&game.isBossPhase(t))AU.play('bossIntro')
    boss=game.isBossPhase(t)
  }
  view.draw(now)
}
function pause(key){
  hideMouse()
  game.setPause('menu',true,performance.now())
  AU.bgmSetPaused(true)
  AU.setSuspended(true)
  if(hosted&&!game.spiritOpen){if(key!=='host')session.send({op:'exit',runId:session.run.runId,mock:true});return}
  panel('還要繼續玩嗎？',game.spiritOpen?pic('spiritAngry')+'<p>先拿金環，再敲'+C.TARGET_NAMES[key]+'！</p>':'',[['繼續玩',()=>session.resume()],...(hosted?[]:[['回遊戲首頁',()=>session.home()]])],300)
}
function resume(){
  AU.setSuspended(false)
  AU.bgmSetPaused(false)
  game.closeSpirit(performance.now())
  game.setPause('menu',false,performance.now())
  showBoard()
}
function end(r){
  AU.bgmStop()
  AU.play('whistle')
  AU.play('result',C.AUDIO.RESULT_DELAY_AFTER_WHISTLE)
  if(hosted){back.hidden=true;return}
  const buttons=[['再玩一次',()=>session.restart()],['其他遊戲',()=>session.home()]]
  if(site)buttons.push(['下一位玩家',()=>session.nextPlayer()])
  panel(C.TITLE+'　'+r.score+' 分',pic('spiritNormal')+'<p>命中 '+r.hitCount+' 次　最高連擊 '+r.combo+'</p>',buttons,450)
}
async function load(){
  assets.loadAll()
  AU.preload()
  const since=performance.now()
  let last=0,progress=since
  while(!session.events.signal.aborted){
    const statuses=Object.values(assets.report()),audio=AU.report()
    const ms=performance.now()-since
    const count=statuses.filter(s=>s==='ok').length
    if(count!==last){last=count;progress=performance.now()}
    card.querySelector('p').textContent='準備中　'+count+' / '+statuses.length
    if(statuses.every(s=>s==='ok')&&(ms>5000||(!Object.values(audio.sfx).includes('loading')&&audio.bgm==='ok')))return
    if(statuses.includes('failed')||performance.now()-progress>120000)throw Error('load')
    await new Promise(resolve=>setTimeout(resolve,40))
  }
}
function dispose(){
  clearTimeout(timer)
  card.replaceChildren()
  AU.dispose()
  for(const k of Object.keys(assets.images))delete assets.images[k]
  stats=null
  canvas.width=canvas.height=1
  delete window.miniSession
}
const session=window.miniSession=new MiniSession({id:'whack-a-mole',modes:['classic','happy'],version:m=>m==='classic'?C.VERSION:'happy-test2',load,home,start,frame,pause,resume,end,dispose})
for(const name of ['pointerenter','pointermove'])session.listen(canvas,name,track)
for(const name of ['pointerleave','pointercancel'])session.listen(canvas,name,e=>{if(e.pointerType==='mouse')hideMouse()})
session.listen(window,'blur',hideMouse)
session.listen(canvas,'pointerdown',tap)
session.listen(canvas,'contextmenu',e=>e.preventDefault())
session.listen(back,'click',()=>session.pause())
session.listen(window,'keydown',e=>{if(e.key==='Escape')session.pause()})
session.listen(window,'resize',()=>{if(ready){view.resize();view.draw(performance.now())}})
if(query.get('autostart')==='1')session.start(query.get('level')||(site?'happy':''))
session.init().catch(err=>{console.error(err);session.state='failed';session.send({op:'error',mock:true});panel('載入未完成','',[['再試一次',()=>location.reload()]])})
})()
