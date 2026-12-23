import {mount} from './ui.mjs'
import http from 'node:http'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {openStore} from './store.mjs'
import {check} from './verify.mjs'
export async function serve(file,opts={}){
  const ui=opts.uiRoot?mount(opts.uiRoot):null
  const store=openStore(file,opts)
  const timer=setInterval(()=>store.clean(),30000)
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'self';frame-ancestors 'none'")
    try{
      const host='127.0.0.1:'+server.address().port
      check(req.headers.host===host&&(!req.headers.origin||req.headers.origin==='http://'+host),'ORIGIN')
      if(ui&&req.method==='GET'&&!['/adapter.mjs','/away'].includes(req.url))return ui(req,res)
      if(req.method==='GET'&&['/','/adapter.mjs','/away'].includes(req.url)){
        const js=req.url==='/adapter.mjs'
        res.setHeader('Content-Type',js?'text/javascript':'text/html;charset=utf-8')
        return res.end(js?readFileSync(new URL('./adapter.mjs',import.meta.url)):
          '<!doctype html><title>Play First lab</title><main>Play First v0.3 · localhost</main>')
      }
      const op=req.url.match(/^\/v2\/play-first\/([A-Za-z]+)$/)?.[1]
      check(op&&req.method==='POST'&&req.headers['content-type']?.split(';')[0]==='application/json','REQUEST')
      let size=0,parts=[]
      for await(const part of req){size+=part.length;check(size<=131072,'SIZE');parts.push(part)}
      const body=JSON.parse(Buffer.concat(parts).toString())
      const out=store.call(op,body,req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1])
      res.writeHead(200,{'Content-Type':'application/json'})
      res.end(JSON.stringify(out))
    }catch(e){
      const code=e.codePF||(e instanceof SyntaxError?'JSON':'SERVER')
      const retryable=['SERVER','TOO_EARLY'].includes(code)
      res.writeHead(code==='SERVER'?503:['GRANT','REVOKED','PROOF_REQUIRED','ORIGIN'].includes(code)?403:400,
        {'Content-Type':'application/json'})
      res.end(JSON.stringify({code,retryable}))
    }
  })
  await new Promise((ok,fail)=>server.once('error',fail).listen(opts.port??0,'127.0.0.1',ok))
  return {url:'http://127.0.0.1:'+server.address().port,close:async()=>{
    clearInterval(timer)
    await new Promise(ok=>server.close(ok))
    store.close()
  }}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const env=process.env
  const app=await serve(resolve('pf-test1.sqlite'),{port:Number(env.PF_PORT||8789),
    idle:Number(env.PF_IDLE_MS||120000),pending:Number(env.PF_PENDING_MS||1800000)})
  console.log('TEST ONLY',app.url)
}
