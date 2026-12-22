// Shared menu owns game controls only. Identity and ranking stay with the host.
class MiniMenu{
 constructor(session,audio,panel,hosted){
  this.session=session
  this.audio=audio
  this.panel=panel
  this.hosted=hosted
  this.music=this.effects=true
  this.button=document.querySelector('#pause')
  session.listen(this.button,'click',()=>session.pause('menu'))
 }
 show(reason,body){
  const s=this.session
  const buttons=[['繼續玩',()=>s.resume()]]
  if(reason==='menu'){
    if(!this.hosted)buttons.push(['重新開始',()=>s.restart()])
    for(const [key,name] of [['music','音樂'],['effects','音效']]){
      const label=()=>name+(this[key]?' ✓':' ✕')
      buttons.push([label(),e=>{
        this[key]=!this[key]
        this.audio.controls(this.music,this.effects)
        e.currentTarget.textContent=label()
        e.currentTarget.setAttribute('aria-pressed',this[key])
      }])
    }
  }
  if(!body)buttons.push(['離開遊戲',()=>{
    if(this.hosted)s.send({op:'exit',runId:s.run.runId,mock:true})
    else s.home()
  }])
  this.panel('還要繼續玩嗎？',body,buttons,300)
 }
}
