const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
const server=require('http').createServer((req,res)=>{
 if(req.url==='/host'){res.setHeader('Content-Type','text/html');return res.end('<div style="height:480px;width:854px" id="stage"></div><script src="/shared/register.js"></script>')}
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
 const p=await browser.newPage()
 await p.goto('http://127.0.0.1:'+server.address().port+'/host')
 for(const modeId of ['classic','happy']){
 const result=await p.evaluate(async modeId=>{
   let load
   registerWhack((id,fn)=>load=fn)
   const ops=[],port=await load({root:document.querySelector('#stage'),modeId,send:e=>ops.push(e)})
   const win=document.querySelector('iframe').contentWindow
   const s=win.miniSession
   const ticket={gameId:'whack-a-mole',modeId,runId:'fixture-'+modeId,seed:123456,rulesVersion:modeId==='classic'?'whack-a-mole-v0.1.4-test-1':'happy-test2'}
   if(port.start(modeId,{...ticket,rulesVersion:'happy-test1'}))throw Error('accepted old version')
   if(!port.start(modeId,ticket))throw Error('valid ticket rejected')
   port.pause();port.resume();port.fullscreen(true)
   win.document.querySelector('#back').click()
   const paused=s.state
   port.resume()
   const old=win.WAM.Game.prototype.update
   win.WAM.Game.prototype.update=function(t){this.clock.t=30;old.call(this,t)}
   await new Promise(r=>setTimeout(r,220))
   if(ops.at(-1).localEvidence.seed!==ticket.seed||ops.at(-1).mode!==modeId||ops.at(-1).runId!==ticket.runId)throw Error('wrong binding')
   port.nextPlayer()
   const clear=s.run===null&&s.result===null
   port.dispose()
   return [paused,clear,ops.map(e=>e.op),ops[0].modeId,ops.at(-1).runId===ops[0].runId,!document.querySelector('iframe')]
 },modeId)
 console.log(result)
 assert.deepEqual(result,['paused',true,['start','exit','finish'],modeId,true,true])
 }
 console.log('PASS')
} catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
})
