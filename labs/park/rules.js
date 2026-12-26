// Recompute local results for sandbox QA. This is not an authoritative server.
function parkCheck(game, mode, trace, scores) {
  const requireValid = ok => { if (!ok) throw Error('本局紀錄不一致，未列入測試榜') }
  const duo = mode === 'duo'
  requireValid(Array.isArray(scores) && scores.length === (duo ? 2 : 1) &&
    scores.every(v => Number.isSafeInteger(v) && v >= 0))
  const out = duo ? [0,0] : [0]
  if (game === 9) {
    requireValid(duo && Array.isArray(trace) && trace.length === 5)
    for (const shots of trace) {
      requireValid(Array.isArray(shots) && shots.length === 2 &&
        shots.every(v => ['miss','early'].includes(v) || (Number.isInteger(v) && v>=0 && v<=2500)))
      const [a,b] = shots.map(v => Number.isInteger(v) ? v : Infinity)
      if (Math.abs(a-b)<=15) { out[0]++; out[1]++ }
      else if (a<b) out[0]++
      else if (b<a) out[1]++
    }
  } else if (game === 10) {
    requireValid(['happy','classic','duo'].includes(mode) && Array.isArray(trace) && trace.length===4)
    const limits = mode==='classic' ? [5,6,7,8] : [3,4,4,5]
    trace.forEach((events,level)=>{
      const seen=new Map()
      requireValid(Array.isArray(events)&&events.length<=2*limits[level])
      for(const event of events){
        requireValid(Array.isArray(event)&&event.length===4)
        const [target,side,stamp,hint]=event
        requireValid(Number.isInteger(target)&&target>=0&&target<limits[level]&&
          (side===0||side===1)&&Number.isFinite(stamp)&&stamp>=0&&typeof hint==='boolean')
        if(duo)requireValid(!hint)
        if(seen.has(target)){
          const first=seen.get(target)
          requireValid(duo&&first&&side!==first.side&&Math.abs(stamp-first.stamp)<=90)
          seen.set(target,null)
        }else seen.set(target,{side,stamp})
        if(duo)out[side]++
        else out[0]+=hint?5:10
      }
      if(mode==='happy')requireValid(seen.size===limits[level])
    })
  } else throw Error('不支援的玩法')
  requireValid(out.every((n,i)=>scores[i]===n))
  return out
}
if(typeof module!=='undefined')module.exports=parkCheck
