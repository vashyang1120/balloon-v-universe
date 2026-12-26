const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const check=require('./rules.js')
const shots=[[100,115],['early',200],[400,'miss'],['miss','miss'],[216,200]]
assert.deepEqual(check(9,'duo',shots,[2,3]),[2,3])
for(const t of [shots.slice(1),shots.concat([[2,3]]),[[1,2501],...shots.slice(1)]])assert.throws(()=>check(9,'duo',t,[2,3]))
assert.throws(()=>check(9,'duo',shots,[2,4]))
const race=[[[1,0,100,false],[1,1,190,false]],[],[],[]]
assert.deepEqual(check(10,'duo',race,[1,1]),[1,1])
for(const bad of [[1,0,120,false],[1,1,191,false],[3,0,1,false],[2,1,1,true]])assert.throws(()=>check(10,'duo',[[race[0][0],bad],[],[],[]],[1,1]))
assert.deepEqual(check(10,'classic',[[[0,1,0,true]],[],[],[]],[5]),[5])
let all=[3,4,4,5].map(n=>Array.from({length:n},(_,j)=>[j,1,100,false]))
assert.deepEqual(check(10,'happy',all,[160]),[160])
assert.throws(()=>check(10,'happy',[[],[],[],[]],[0]))
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
const memory=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}}
const location=new URL('http://localhost/labs/park/event23/index.html?sandbox=1&from=lobby-t2')
const ctx={crypto,URL,URLSearchParams,location,setTimeout,console,localStorage:memory(),sessionStorage:memory(),params:location.searchParams,keep(){},home(){},seat(){throw Error('unexpected guest')},seats:[],lobbyTrial:true}
ctx.window=ctx
vm.createContext(ctx)
const run=js=>vm.runInContext(js,ctx)
for(const f of ['../../zones.js','../../identity.js','../../player-store.js','connect.js','event23/store.js'])run(read(f))
async function test(){
 const store=ctx.PlayerStore
 assert(store.sandbox)
 ctx.db=run('activityBook(sessionStorage)')
 for(const key of ['cat1','dog1']){
 const result=await store.createPlayer('小宇',key)
 assert.equal(result.status,'created')
 store.remember(result.data)
 ctx.sessionStorage.setItem('park.t2.player',result.data.playerId)
 await run('loadPark()')
 const id=ctx.seats[0]
 assert.equal(ctx.db.get(id).lobbyKey,key)
 ctx.db.record([id],'10-duo',[key==='cat1'?7:5])
 }
 const list=ctx.db.roster()
 assert.equal(list.length,2)
 let db=ctx.db=run('activityBook(sessionStorage)')
 ctx.sessionStorage.setItem('park.t2.player',list[0].lobbyId)
 await run('loadPark()')
 assert.equal(ctx.seats[0],list[0].id)
 let next=db.guest()
 db.record([ctx.seats[0],next],'10-duo',[6,8])
 db.record([next],'10-classic',[55])
 db.record([list[0].id,next],'9-duo',[2,3])
 assert.equal(db.rows('10-duo').map(x=>x.points).join(','),'8,7,5')
 db.join(next,list[0].id)
 assert.equal(db.rows('10-duo').map(x=>x.points).join(','),'8,5')
 assert.equal(db.rows('10-classic')[0].points,55)
 assert.equal(db.rows('9-duo')[0].points,3)
 assert.equal(db.rows('10-happy').length,0)
 assert.equal(ctx.localStorage.getItem('balloonV.event.2.3.book'),null)
 console.log('PASS sandbox identity, equal names, reload, swap, claim, boards, trace checks')
}
test().catch(e=>{console.error(e);process.exitCode=1})
