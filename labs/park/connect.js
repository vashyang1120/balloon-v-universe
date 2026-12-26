// Loaded only in the sandbox build. Never import the activity device's book.
const root233 = new URL('../../../',location.href)
const bridgeKeys=['cat1','dog1','boy3','girl3','cat2','dog2']
const parkStore=window.PlayerStore
const debugReturn=()=>new URL('index.html?sandbox=1&miniPark=t2',root233).href
function lobbyBack(){location.assign(debugReturn())}
function parkPortrait(p){
 if(!p.lobbyKey)return p.avatar===null?'<span class="blank" aria-label="未選頭像"></span>':face(p.avatar)
 const src=new URL(PlayerIdentity.avatarSrc(p.lobbyKey),root233)
 return '<img class="face" alt="大廳頭像" src="'+src.href+'">'
}
async function loadPark(){
 if(!parkStore?.sandbox||!lobbyTrial)throw Error('請由測試大廳進入')
 const selectedId=sessionStorage.getItem('park.t2.player')
 sessionStorage.removeItem('park.t2.player')
 const ids=new Set(parkStore.getRemembered().map(entry=>entry.playerId))
 if(selectedId)ids.add(selectedId)
 const players=await Promise.all([...ids].map(id=>parkStore.loadPlayerData(id)))
 for(const item of players){
  if(item.status!=='ok')continue
  const person=db.lobbyLink(item.data)
  if(item.data.playerId===selectedId)seats=[person.id]
 }
 if(selectedId&&!seats.length)throw Error('找不到這位測試玩家，請回大廳重新選擇')
 seats.length||seat()
 keep();home()
 const g=params.get('game')
 if(['6','7','8','9','10'].includes(g))choose(Number(g))
}
function pickLobby(i,id){
 const p=db.get(id)
 if(!p?.lobbyKey||seats.includes(id))return
 seats[i]=id;afterPick()
}
async function createSandboxPlayer(){
 if(pending)return
 const input=getEl('alias23'),message=getEl('msg23')
 const name=input.value.trim(),avatar=bridgeKeys[selected],i=slot,guest=seat(i)
 if(!name||!avatar||guest.avatar!==null){message.textContent='請取綽號並選擇頭像';return}
 pending=true
 try{
  const response=await parkStore.createPlayer(name,avatar)
  if(!input.isConnected)return
  if(response.status!=='created'){message.textContent='這個名字與頭像已有人使用，請換一個組合';return}
  parkStore.remember(response.data)
  const target=db.lobbyLink(response.data)
  db.join(guest.id,target.id);seats[i]=target.id;keep()
  if(!i)parkStore.setCurrentPlayerId(response.data.playerId)
  formFrom()
 }catch{message.textContent='無法建立測試身分，請檢查綽號或重試'}finally{pending=false}
}
