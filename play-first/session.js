// One active guest round. Only the host can replace mock IDs with server receipts.
class MiniSession {
  constructor(adapter,host=e=>window.dispatchEvent(new CustomEvent('mini-game',{detail:e}))){
    this.a=adapter
    this.send=host
    this.events=new AbortController()
    this.state='loading'
    this.listen(document,'visibilitychange',()=>{if(document.hidden)this.pause()})
    this.listen(window,'pagehide',e=>e.persisted?this.pause():this.dispose())
  }
  listen(el,type,fn){el.addEventListener(type,fn,{signal:this.events.signal})}
  async init(){
    await this.a.load()
    if(!this.events.signal.aborted)this.home()
  }
  start(modeId){
    if(!['home','ended'].includes(this.state)||document.hidden)return
    const op=this.state==='ended'?'replay':'start'
    this.result=null
    this.run={gameId:this.a.id,modeId,boardId:modeId,rulesVersion:this.a.version(modeId),
      runId:crypto.randomUUID(),requestId:crypto.randomUUID()}
    this.state='playing'
    this.send({op,...this.run,mock:true})
    this.a.start(modeId)
    this.tick()
  }
  tick(){
    this.a.frame(performance.now())
    if(this.state==='playing')this.raf=requestAnimationFrame(()=>this.tick())
  }
  pause(reason){
    if(this.state!=='playing')return
    cancelAnimationFrame(this.raf)
    this.state='paused'
    this.a.pause(reason)
  }
  resume(){
    if(this.state!=='paused'||document.hidden)return
    this.state='playing'
    this.a.resume()
    this.tick()
  }
  finish(stats){
    if(this.state!=='playing')return
    cancelAnimationFrame(this.raf)
    this.state='ended'
    this.result=structuredClone({...this.run,...stats,completed:true,trusted:false})
    this.send({op:'finish',mock:true,state:'pending',kind:'complete',board:this.run.boardId,...this.getScore()})
    this.a.end(this.getScore())
  }
  getScore(){return structuredClone(this.result)}
  restart(){if(this.state==='ended')this.start(this.run.modeId)}
  home(next=false){
    if(this.state==='playing')return this.pause()
    if(this.state==='disposed')return
    if(this.run)this.send({op:next?'next':'skip',runId:this.run.runId,mock:true})
    this.run=this.result=null
    this.state='home'
    this.a.home()
  }
  nextPlayer(){this.home(true)}
  dispose(){
    cancelAnimationFrame(this.raf)
    this.events.abort()
    this.state='disposed'
    this.run=this.result=null
    this.a.dispose()
  }
}
