// Same-origin loopback only. Never place credentials in URLs or persistent localStorage.
const key='pf-lab-v02',epochKey=key+'-epoch'
const error=(code,retryable=false)=>Object.assign(Error(code),{code,retryable})
export function playFirst({onClear=()=>{},onState=()=>{},transport=fetch}={}){
  if(location.hostname!=='127.0.0.1')throw error('ORIGIN')
  const epoch=()=>localStorage.getItem(epochKey)||'0'
  let retiring
  let s=JSON.parse(sessionStorage.getItem(key)||'null'),generation=0,timer
  function clear(){
    generation++
    clearTimeout(timer)
    s=null
    sessionStorage.removeItem(key)
    onClear()
  }
  function check(){
    if(s&&(s.epoch!==epoch()||Date.now()>=s.until))clear()
    return !!s
  }
  function save(){
    clearTimeout(timer)
    sessionStorage.setItem(key,JSON.stringify(s))
    timer=setTimeout(()=>{if(s)nextPlayer().catch(()=>{})},Math.max(1,s.until-Date.now()))
  }
  async function send(op,b,token){
    let res,data
    try{
      res=await transport('/v2/play-first/'+op,{method:'POST',cache:'no-store',redirect:'error',
        headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
        body:JSON.stringify(b),signal:AbortSignal.timeout(8000)})
      data=await res.json()
    }catch{throw error('OFFLINE',true)}
    if(!res.ok)throw error(data.code,data.retryable)
    return data
  }
  async function nextPlayer(){
    const token=s?.bearer||retiring
    retiring=token
    localStorage.setItem(epochKey,crypto.randomUUID())
    clear()
    if(!token)return {state:'reset'}
    const result=await send('nextPlayer',{},token)
    if(retiring===token)retiring=null
    return result
  }
  async function call(op,b={}){
    if(['next','nextPlayer','reset'].includes(op))return nextPlayer()
    check()
    if(retiring)throw error('RESET_PENDING',true)
    if(op==='guest'&&s)throw error('ACTIVE')
    if(op!=='guest'&&!s)throw error('REVOKED')
    const n=generation,e=epoch(),token=s?.bearer,at=Date.now()
    const stale=()=>generation!==n||epoch()!==e
    const body={...b}
    if(!['guest','start','replay','transfer','board'].includes(op))body.runId??=s?.runId
    if(['claim','rank','leaderboard','transfer','board'].includes(op))body.grant=s?.grant
    onState('waiting',op)
    try{
      const out=await send(op,body,token)
      if(stale())throw error('STALE')
      if(op!=='guest'&&!check())throw error('STALE')
      if(op==='guest'){
        s={...out,epoch:e}
        generation++
        delete out.bearer
      }
      if(out.grant){s.grant=out.grant;delete out.grant}
      if(['start','replay'].includes(op))s.runId=out.runId
      if(op==='skip'&&s.runId===body.runId)delete s.runId
      if(op!=='status')s.until=Math.min(s.expiresAt,at+s.idleMs)
      save()
      onState('success',op)
      return out
    }catch(err){
      if(stale())throw error('STALE')
      if(err.code==='REVOKED')clear()
      onState(err.retryable?'retry':'failure',op,err.code)
      throw err
    }
  }
  const sync=()=>{
    if(s&&s.epoch!==epoch())send('nextPlayer',{},s.bearer).catch(()=>{})
    if(!check())onClear()
  }
  const hide=()=>onClear()
  window.addEventListener('storage',sync)
  window.addEventListener('pageshow',sync)
  window.addEventListener('pagehide',hide)
  if(check())save()
  return {call,nextPlayer,active:check,hasGrant:()=>check()&&!!s.grant,pairId:()=>check()?s.pairId:null,current:()=>check()?s.runId:null,
    dispose(){clearTimeout(timer);generation++;window.removeEventListener('storage',sync)
      window.removeEventListener('pageshow',sync);window.removeEventListener('pagehide',hide)}}
}

export function fromMini(d){
  const modeId=d.modeId??d.mode
  if(!['classic','happy'].includes(modeId)||('mode' in d&&d.mode!==modeId))throw error('RULES')
  const {gameId,rulesVersion,requestId}=d
  return {gameId,modeId,rulesVersion,requestId}
}
export function settlement(r,d){
  const {runId,gameId,modeId,rulesVersion,boardId}=r
  if(d.mock||d.runId!==runId||d.gameId!==gameId||fromMini(d).modeId!==modeId||
      d.rulesVersion!==rulesVersion||d.localEvidence?.seed!==r.seed||
      (d.boardId!==undefined&&d.boardId!==boardId))throw error('BINDING')
  const {score,duration,hitCount,missCount,combo,completed,localEvidence}=d
  return {runId,gameId,modeId,rulesVersion,boardId,score,duration,hitCount,missCount,combo,completed,localEvidence}
}

// D Test 3 labels even server-ticketed events mock:true. Never re-label an
// old round. Start response is captured by the host before the game starts.
export function settlementFromTicket(r,d){
  if(!r?.runId||!Number.isInteger(r.seed)||d?.op!=='finish'||d.ticketed===false||
     d.trusted!==false||d.completed!==true||r.seed!==d.seed||
     !Array.isArray(d.localEvidence?.inputs)||d.localEvidence.inputs.length>900)throw error('BINDING')
  return settlement(r,{...d,mock:false})
}

// Test-only volleyball ledger: no profile, reward or personal data from game.
export function settlementVolley(r,d){
  if(!r?.runId||r.gameId!=='volleyball'||!d||
    ['runId','gameId','modeId','rulesVersion','seed','opponentId'].some(k=>r[k]!==d[k])||
    (d.boardId!==undefined&&d.boardId!==r.boardId))throw error('BINDING')
  if(d.mock||d.practice!==false||d.preview!==false)throw error('EXHIBITION')
  const {runId,gameId,modeId,rulesVersion,boardId,seed}=r
  const {completed,score,points,opponentId,baseScore}=d
  return {runId,gameId,modeId,rulesVersion,boardId,seed,opponentId,completed,baseScore,score,points,practice:false,preview:false}
}
