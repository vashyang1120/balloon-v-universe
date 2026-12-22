const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
const server=require('http').createServer((req,res)=>{
 let f=path.join(root,req.url.split('?')[0])
 if(f===root+path.sep)f+='index.html'
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 const data=fs.readFileSync(f)
 res.writeHead(200,{'Cache-Control':'public, max-age=600','Content-Length':data.length,'Content-Type':{'.html':'text/html;charset=utf-8','.js':'application/javascript;charset=utf-8','.mp3':'audio/mpeg','.png':'image/png','.webp':'image/webp'}[path.extname(f)]})
 res.end(data)
})
server.listen(0,'127.0.0.1',async()=>{
let browser
try{
 browser=await chromium.launch({channel:'chrome',headless:true})
 const p=await browser.newPage({hasTouch:true,viewport:{width:960,height:540}})
 p.setDefaultTimeout(12000)
 const errors=[],net=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>net.push(r))
 await p.addInitScript(()=>{
  window.ops=[];window.draws=[];window.art=[]
  addEventListener('mini-game',e=>ops.push(e.detail))
  addEventListener('DOMContentLoaded',()=>{
   const proto=WAM.Renderer.prototype,draw=proto.drawHammerAt,frame=proto.draw
   proto.draw=function(...args){window.g=this.game;window.v=this;return frame.apply(this,args)}
   proto.drawHammerAt=function(ctx,x,y,a,m,t){draws.push([x,y,a,m,t]);return draw.call(this,ctx,x,y,a,m,t)}
   const blit=WAM.Assets.blit
   WAM.Assets.blit=function(ctx,e,...args){if(e.def.path.includes('hammer'))art.push([e.def.path,g.clock.t]);return blit.call(this,ctx,e,...args)}
  })
 })
 const base='http://127.0.0.1:'+server.address().port+'/'
 const direct=base+'?level=happy&autostart=1&mode=B'
 for(const label of ['cold','warm']){
  await p.goto(base+'?level=compare')
  await p.waitForFunction(()=>window.miniSession?.state==='home')
  console.log(label,await p.evaluate(()=>{
    const entries=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].filter(e=>!e.name.endsWith('favicon.ico'))
    const sum=k=>entries.reduce((s,e)=>s+e[k],0)
    return [performance.now(),entries.length,sum('encodedBodySize'),sum('transferSize')]
  }))
 }
 await p.goto(direct)
 await p.waitForFunction(()=>window.miniSession?.state==='playing')
 console.log('direct',await p.evaluate(()=>[performance.now(),miniSession.run]))
 const at=t=>p.waitForFunction(t=>g.clock.t>=t,t)
 const point=i=>p.evaluate(i=>{const c=g.grid.slotCenter(i),r=v.canvas.getBoundingClientRect();return [r.x+r.width*c.x/1600,r.y+r.height*c.y/900]},i)
 const move=async i=>p.mouse.move(...await point(i),{steps:8})
 const hit=async(i,touch=false)=>{const xy=await point(i);if(touch)await p.touchscreen.tap(...xy);else await p.mouse.click(...xy)}
 const score=()=>p.evaluate(()=>g.scoring.score)
 const seek=async t=>{await p.evaluate(t=>{g.clock.t=t;g.clock.lastReal=performance.now();g.update(g.clock.lastReal)},t);await p.waitForTimeout(100)}
 await p.evaluate(()=>{
   window.chunks=[]
   window.rec=new MediaRecorder(v.canvas.captureStream(30),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4000000})
   rec.ondataavailable=e=>chunks.push(e.data)
   rec.start()
 })
 await move(4);await at(.7)
 assert(await p.evaluate(()=>v.mouse.inside&&draws.length>0&&getComputedStyle(v.canvas).cursor==='none'))
 await hit(4);await p.waitForTimeout(450)
 assert.equal(await score(),10)
 assert(await p.evaluate(()=>new Set(draws.map(d=>d[2])).size>2))
 await p.screenshot({path:'hammer.png'})
 for(let i=1;i<=7;i++){
   const [t,h]=await p.evaluate(i=>[g.pending[i].s,g.pending[i].hole],i)
   await at(t+.14)
   if(i!==2)await move(h)
   await at(t+.63)
   const before=await score()
   await hit(h,i===2)
   if(i===2){
     await p.waitForTimeout(120)
     assert(await p.evaluate(()=>!v.mouse.inside&&draws.at(-1)[4]>g.pending[2].s))
   }
   assert.equal(await score(),before+(i>=6?20:10))
   if(i===5){
     await at(9.44)
     const hole=await p.evaluate(()=>g.rings.activeAt(g.clock.t).hole)
     await move(hole);await hit(hole);await p.waitForTimeout(460)
     assert(await p.evaluate(()=>art.some(a=>a[0].includes('hammerGold'))))
     await p.screenshot({path:'gold.png'})
   }
 }
 await p.waitForTimeout(520)
 const video=await p.evaluate(()=>new Promise(resolve=>{
  rec.onstop=()=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks))}
  rec.stop()
 }))
 fs.writeFileSync('MG01-Hammer.webm',Buffer.from(video,'base64'))
 console.log('happy swing',await p.evaluate(()=>[draws.length,g.scoring.counts]))
 assert(await p.evaluate(()=>g.pending.every(t=>t.type!=='spike')&&!g.hammer.isBroken(g.clock.t)&&g.spiritUsed===0))
 await p.mouse.move(0,0);await p.evaluate(()=>v.canvas.dispatchEvent(new PointerEvent('pointerleave',{pointerType:'mouse'})))
 assert(await p.evaluate(()=>!v.mouse.inside))
 await seek(27.45)
 let s=await score()
 await hit('boss');assert.equal(await score(),s+20)
 await p.waitForTimeout(190)
 await hit(await p.evaluate(()=>g.rings.activeAt(g.clock.t).hole))
 await p.waitForTimeout(180);await hit('boss');assert.equal(await score(),s+60)
 await seek(30)
 assert(await p.evaluate(()=>{miniSession.finish({});return ops.filter(e=>e.op==='finish').length===1&&miniSession.getScore().rulesVersion==='happy-test2'}))
 await p.evaluate(()=>{miniSession.nextPlayer();miniSession.start('classic');draws.length=art.length=0})
 await move(4);await hit(await p.evaluate(()=>g.grid.cells.find(c=>!g.targetAtHole(c.index,g.clock.t)).index));await p.waitForTimeout(420)
 assert(await p.evaluate(()=>draws.length&&new Set(draws.map(d=>d[2])).size>2))
 await hit(await p.evaluate(()=>g.grid.cells.find(c=>!g.targetAtHole(c.index,g.clock.t)).index),true);await p.waitForTimeout(100)
 assert(await p.evaluate(()=>!v.mouse.inside))
 await move(3)
 assert(await p.evaluate(()=>v.mouse.inside&&!g.fx.some(f=>f.type==='swing'&&f.source==='touch')))
 const bad=await p.evaluate(()=>g.pending.find(a=>a.type==='orange'&&a.s>2))
 await seek(bad.s+.12);await hit(bad.hole)
 assert(await p.evaluate(()=>miniSession.state==='paused'&&g.hammer.isBroken(g.clock.t)))
 await p.evaluate(()=>miniSession.resume());await p.waitForTimeout(1700)
 console.log('classic',await p.evaluate(()=>[draws.length,[...new Set(art.map(a=>a[0]))],g.scoring.counts]))
 assert(await p.evaluate(()=>!g.hammer.isBroken(g.clock.t)&&['Cracked','Burst','Shards'].every(n=>art.some(a=>a[0].includes(n)))&&draws.at(-1)[3]==='normal'))
 await seek(23)
 await hit(await p.evaluate(()=>g.rings.activeAt(g.clock.t).hole));await p.waitForTimeout(300)
 assert(await p.evaluate(()=>draws.at(-1)[3]==='gold'))
 await seek(27.5);s=await score();await hit('boss');assert.equal(await score(),s+20)
 await p.evaluate(()=>{miniSession.pause();miniSession.home();miniSession.start('happy')})
 assert(await p.evaluate(()=>ops.some(e=>e.op==='home')&&ops.some(e=>e.op==='next')&&g.happy&&!g.scoring.score&&!miniSession.result))
 assert(net.every(r=>r.method()==='GET'&&r.url().startsWith(base)))
 assert.deepEqual(errors,[])
 console.log('PASS')
} catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
})
