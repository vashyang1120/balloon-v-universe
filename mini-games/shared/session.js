// One active guest round. Only the host can replace mock IDs with server receipts.
class MiniSession {
  constructor(adapter,host=e=>window.dispatchEvent(new CustomEvent('mini-game',{detail:e}))){
    this.a=adapter
    this.send=host
    this.events=new AbortController()
    this.state='loading'
    this.listen(document,'visibilitychange',()=>{if(document.hidden)this.pause();else if(this.queued&&this.state==='home')this.start(this.queued,this.queuedTicket)})
    this.listen(window,'pagehide',e=>e.persisted?this.pause():this.dispose())
  }
  listen(el,type,fn){el.addEventListener(type,fn,{signal:this.events.signal})}
  async init(){
    await this.a.load()
    if(this.events.signal.aborted)return
    this.home()
    this.send({op:'ready',gameId:this.a.id,mock:true})
    if(this.queued)this.start(this.queued,this.queuedTicket)
  }
  start(modeId,ticket){
    if(!this.a.modes.includes(modeId))return false
    if(this.state==='loading'||(this.state==='home'&&document.hidden)){
      this.queuedTicket=ticket
      this.queued=modeId
      return true
    }
    if(!['home','ended'].includes(this.state)||document.hidden)return false
    if(ticket&&(ticket.gameId!==this.a.id||ticket.modeId!==modeId||ticket.rulesVersion!==this.a.version(modeId)||!ticket.runId||!Number.isInteger(ticket.seed)||ticket.seed<0||ticket.seed>4294967295))return false
    this.queued=this.queuedTicket=null
    const op=this.state==='ended'?'replay':'start'
    this.result=null
    this.run={ticketed:!!ticket,gameId:this.a.id,mode:modeId,modeId,boardId:modeId,rulesVersion:this.a.version(modeId),
      runId:ticket?.runId??crypto.randomUUID(),requestId:ticket?.requestId??crypto.randomUUID(),seed:ticket?.seed}
    this.state='playing'
    this.a.start(modeId)
    this.tick()
    this.send({op,...this.run,mock:true})
    return true
  }
  tick(){
    this.a.frame(performance.now())
    if(this.state==='playing')this.raf=requestAnimationFrame(()=>this.tick())
  }
  pause(reason){
    if(this.state!=='playing')return
    cancelAnimationFrame(this.raf)
    this.state='paused'
    const runId=this.run.runId
    this.a.pause(reason)
    this.send({op:'pause',runId,mock:true})
  }
  resume(){
    if(this.state!=='paused'||document.hidden)return
    this.state='playing'
    this.a.resume()
    this.tick()
    if(this.state==='playing')this.send({op:'resume',runId:this.run.runId,mock:true})
  }
  finish(stats){
    if(this.state!=='playing')return
    cancelAnimationFrame(this.raf)
    this.state='ended'
    this.result=structuredClone({...this.run,...stats,completed:true,trusted:false})
    this.a.end(this.getScore())
    this.send({op:'finish',mock:true,state:'pending',kind:'complete',board:this.run.boardId,...this.getScore()})
  }
  getScore(){return structuredClone(this.result)}
  restart(){
    if(this.state==='paused'){
      this.send({op:'skip',runId:this.run.runId,mock:true})
      this.state='ended'
    }
    if(this.state==='ended')this.start(this.run.modeId)
  }
  home(next=false){
    if(this.state==='playing'&&!next)return this.pause()
    cancelAnimationFrame(this.raf)
    if(this.state==='disposed')return
    const prior=this.run
    this.run=this.result=null
    this.state='home'
    this.a.home()
    if(prior)this.send({op:next?'next':'home',runId:prior.runId,mock:true})
  }
  nextPlayer(){this.home(true)}
  dispose(){
    if(this.state==='disposed')return
    cancelAnimationFrame(this.raf)
    this.events.abort()
    this.state='disposed'
    this.run=this.result=null
    this.a.dispose()
  }
}
