"""Build sandbox from a separate, read-only 2.3.3 export (bc9933c)."""
from pathlib import Path
from shutil import copytree
import sys
root=Path(__file__).resolve().parent
src=Path(sys.argv[1]).resolve()
if root==src or root in src.parents or src in root.parents: raise ValueError('Use a separate empty build destination')
if '2.3.3' not in (src/'event23/index.html').read_text(): raise ValueError('Expected 2.3.3')
for folder in ('event23','mini-games','assets','play-first'):
 if (root/folder).exists():raise FileExistsError(folder)
for folder in ('event23','mini-games','assets','play-first'):
 copytree(src/folder,root/folder,ignore=lambda base,files: [f for f in files if f.endswith(('.cjs','.md')) or Path(base)==src/'play-first' and f not in ('mg01','posters','learn.js')])
def change(name,*edits):
 path=root/'event23'/name
 s=path.read_text()
 for old,new in edits:
  if old not in s: raise ValueError((name,old))
  s=s.replace(old,new,1)
 path.write_text(s)
change('index.html',('活動試營運 2.3.3','大廳整合 T2'),
 ('<script src="../event23/store.js', ''.join('<script src="'+k+'.js"></script>' for k in ('../../../zones','../../../identity','../../../player-store','../rules','../connect'))+'<script src="../event23/store.js'),
 ('const face=i=>','const face=i=>parkPortrait({lobbyKey:bridgeKeys[i]});const oldFace=i=>'))
change('store.js',('balloonV.event.2.3.book','bvUniverseSandbox_parkT2'),
 ('return {roster:',"""function lobbyLink(entry){
  const key=entry.displayAvatarKey||entry.baseAvatarKey
  if(!entry.playerId||!entry.id||!PlayerIdentity.isBuiltinAvatar(key))throw Error('Unknown sandbox identity')
  let person=Object.values(book.persons).find(p=>p.lobbyId===entry.playerId)
  if(!person){const id=++book.serial;person=book.persons[id]={id,best:{},lobbyId:entry.playerId}}
  Object.assign(person,{name:entry.id,avatar:0,lobbyKey:key});save();return person
 }
 return {lobbyLink,roster:"""))
change('duel-score.js',('let s, timeout','let trace=[],s, timeout'),('const rematch=', 'trace=[];const rematch='),('const [a,b]=s.shots;', 'trace.push([...s.shots]);const [a,b]=s.shots;'),("scores:[a,b]","scores:[a,b],trace"))
change('spot.html',('let chosen=[]','let trace=[[],[],[],[]],chosen=[]'),('duo=pair;wins=', 'trace=[[],[],[],[]];duo=pair;wins='),('wins[side]++;prev.side','trace[level].push([i,side,stamp,false]);wins[side]++;prev.side'),('solved.add(i);points+=','trace[level].push([i,side,stamp,clues.has(i)]);solved.add(i);points+='),('scores:duo?wins:[points]','trace,scores:duo?wins:[points]'),('if(active)start(false,true)',"if(active)parent.postMessage({type:'spot-mode',mode:'duo'},location.origin)"))
change('activity.js',("==='lobby-t1'","==='lobby-t2'"),("const trialStorage=()=>lobbyTrial?sessionStorage:localStorage","const trialStorage=()=>sessionStorage"),
 ("const prof=p=>","const prof=parkPortrait;const oldProf=p=>"),
 ("+exploreButton('home')","+btn('回大廳','lobbyBack()')"),
 ("+btn(existing?'我要新建 ID':'我有找回碼','signup('+i+','+!existing+',true)')",""),
 ("'submit23()'","'createSandboxPlayer()'"),
 ("'restoreSide('","'pickLobby('"),
 ('已經取過名字？選自己，再輸入找回碼','選擇這個分頁的大廳測試玩家'),
 ('活動排行榜','測試排行榜'),('僅這台平板','僅本分頁'),
 ('finishLocal(m,scores)',"""if(game===9||game===10){
  try{parkCheck(game,m,e.data.trace,scores)}
  catch{release();panel('paper','<strong>本局紀錄不一致，未列入測試榜</strong>'+btn('回樂園','home()'));return}
 }
 finishLocal(m,scores)"""))
p=root/'event23/activity.js'
s=p.read_text()
s=s[:s.index('const universeURL=')]+"""function exploreButton(){return ''}
seats=[]
loadPark().catch(()=>panel('paper','<strong>請從測試大廳重新進入</strong>'+btn('回大廳','lobbyBack()')))
"""
s=s[:s.index('async function digest23')]+s[s.index('document.body.insertAdjacentHTML'):]
s=s[:s.index('function restoreSide')]+s[s.index('function exploreButton'):]
p.write_text(s)
