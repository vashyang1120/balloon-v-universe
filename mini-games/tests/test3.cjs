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
 const sharp=require('sharp')
 const base='http://127.0.0.1:'+server.address().port+'/'
 const show=async mode=>{
  await p.goto(base+'?level='+mode+'&preview=loading')
  await p.waitForFunction(()=>Object.values(MiniLoading.images).every(i=>i.naturalWidth))
  await p.waitForFunction(()=>parseInt(document.querySelector('output').value)>=14)
  await p.click('nav button:first-child')
  const value=await p.locator('output').textContent()
  await p.screenshot({path:mode+'-story.png'})
  await p.click('nav button:last-child')
  await p.screenshot({path:mode+'-fact.png'})
  assert.equal(await p.locator('output').textContent(),value)
  assert((await p.locator('#copy p').textContent()).includes(mode==='happy'?'遠一點':'怕橘子'))
  await p.click('nav button:first-child')
  await p.waitForFunction(v=>document.querySelector('output').value!==v,value)
 }
 await show('happy');await show('classic')
 for(const [width,height] of [[1920,1080],[1366,768],[1280,800],[1180,820],[1024,768],[844,390],[667,375]]){
   await p.setViewportSize({width,height})
   assert(await p.evaluate(()=>{const c=document.querySelector('#copy');return c.scrollHeight<=c.clientHeight+1&&c.getBoundingClientRect().bottom<=innerHeight+1}))
   await p.screenshot({path:'preview-'+width+'.png'})
 }
 await p.setViewportSize({width:960,height:540})
 await p.route('**/ground.webp',r=>r.abort())
 await p.goto(base+'?level=happy')
 await p.waitForSelector('#failure:visible')
 await p.click('#safe')
 assert.equal(await p.locator('#failure a').count(),2)
 await p.reload()
 await p.waitForSelector('#failure:visible')
 await p.unroute('**/ground.webp')
 await p.click('#failure button')
 await p.waitForFunction(()=>window.miniSession?.state==='playing')
 console.log('failure / safe return / retry PASS')
 const s=()=>p.evaluate(()=>[miniSession.state,miniSession.run.runId,WAM.Audio.report().music,WAM.Audio.report().effects])
 const id=(await s())[1]
 await p.click('#pause')
 await p.getByText('音樂',{exact:false}).click()
 await p.getByText('音效',{exact:false}).click()
 assert.deepEqual(await s(),['paused',id,false,false])
 await p.screenshot({path:'settings.png'})
 await p.getByText('繼續玩',{exact:true}).click()
 assert.deepEqual(await s(),['playing',id,false,false])
 await p.click('#pause')
 await p.getByText('音樂',{exact:false}).click()
 await p.getByText('音效',{exact:false}).click()
 await p.getByText('重新開始').click()
 assert.notEqual((await s())[1],id)
 assert.deepEqual((await s()).slice(2),[true,true])
 await p.click('#back')
 assert.equal(await p.locator('article button').count(),2)
 await p.getByText('離開遊戲').click()
 assert(await p.evaluate(()=>miniSession.state==='home'&&!miniSession.run))
 console.log('menu PASS')
 const slow=await browser.newPage({viewport:{width:768,height:432}})
 let delay=0
 await slow.route('**/*.webp',async r=>{
   const wait=delay+=245
   await new Promise(ok=>setTimeout(ok,wait))
   await r.continue()
 })
 const start=Date.now()
 await slow.goto(base+'?level=happy',{waitUntil:'commit'})
 const shots=[],times=[],values=[]
 while(Date.now()-start<12000){
  const value=await slow.locator('output').textContent()
  values.push(parseInt(value))
  shots.push(await slow.screenshot())
  times.push(Date.now())
  if(parseInt(value)>=44&&!fs.existsSync('t3live.png'))fs.writeFileSync('t3live.png',shots.at(-1))
  if(await slow.evaluate(()=>window.miniSession?.state==='playing'))break
 }
 await slow.waitForFunction(()=>window.miniSession?.state==='playing')
 console.log('slow',times.at(-1)-start,shots.length,[...new Set(values)])
 assert(new Set(values).size>4&&values.every((v,i)=>!i||v>=values[i-1]))
 const raw=[]
 for(const shot of shots)raw.push(await sharp(shot).removeAlpha().raw().toBuffer())
 await sharp(Buffer.concat(raw),{raw:{width:768,height:432*shots.length,channels:3,pageHeight:432}}).gif({effort:2,delay:times.map((t,i)=>times[i+1]?times[i+1]-t:500),loop:0}).toFile('MG01-loading.gif')
 console.log('gif frames',(await sharp('MG01-loading.gif',{animated:true}).metadata()).pages)
 assert.deepEqual(errors,[])
 console.log('PASS')
} catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
})
