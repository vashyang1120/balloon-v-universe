import {DurableObject} from 'cloudflare:workers'
import {openStore} from './.generated/store.mjs'

// Storage transactions are provided by transactionSync around store construction and calls.
function sqlite(sql){
  return {
    exec(q){
      for(const cmd of q.split(';').map(s=>s.trim()).filter(Boolean)){
        if(['BEGIN IMMEDIATE','COMMIT','ROLLBACK','PRAGMA busy_timeout=3000','PRAGMA journal_mode=WAL'].includes(cmd))continue
        sql.exec(cmd)
      }
    },
    prepare(q){
      return {
        all:(...args)=>sql.exec(q,...args).toArray(),
        get:(...args)=>sql.exec(q,...args).toArray()[0],
        run:(...args)=>{sql.exec(q,...args);return {changes:sql.exec('SELECT changes() AS n').one().n}}
      }
    }
  }
}
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'}
function error(code,status=400){
  return Response.json({code,retryable:code==='SERVER'||code==='TOO_EARLY'},{status,headers})
}
export class PlayFirstTest8 extends DurableObject{
  constructor(ctx,env){
    super(ctx,env)
    this.store=ctx.storage.transactionSync(()=>openStore(sqlite(ctx.storage.sql)))
  }
  async fetch(request){
    try{
      const op=new URL(request.url).pathname.split('/').pop()
      const body=await request.json()
      const auth=request.headers.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1]
      const result=this.ctx.storage.transactionSync(()=>this.store.call(op,body,auth))
      return Response.json(result,{headers})
    }catch(e){
      if(e instanceof SyntaxError)return error('JSON')
      if(!e.codePF){console.error('Test8 storage failure',e.name);return error('SERVER',503)}
      return error(e.codePF,['GRANT','REVOKED','PROOF_REQUIRED','ORIGIN'].includes(e.codePF)?403:400)
    }
  }
}

export default {
 async fetch(req,env){
  const url=new URL(req.url)
  const local=['127.0.0.1','localhost'].includes(url.hostname)
  const allowed=url.protocol==='https:' && url.origin===env.PF_ORIGIN &&
   /^balloon-v-playfirst-test8\.[\w-]+\.workers\.dev$/.test(url.hostname)
  if(env.PF_ENV!=='playfirst-test8'||(!local&&!allowed))return error('ORIGIN',403)
  if(url.pathname.startsWith('/v2/play-first/')){
    if(req.headers.get('Origin')!==url.origin)return error('ORIGIN',403)
    if(req.method!=='POST'||!/^\/v2\/play-first\/[A-Za-z]+$/.test(url.pathname)||
      req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return error('REQUEST')
    if(!req.body)return error('JSON')
    const chunks=[]
    let n=0
    for await(const chunk of req.body){
      n+=chunk.byteLength
      if(n>131072)return error('SIZE',413)
      chunks.push(chunk)
    }
    // One isolated, serialized scoreboard for this test deployment only.
    const stub=env.LAB.get(env.LAB.idFromName('test8'))
    return stub.fetch(url.href,{method:'POST',headers:{'Content-Type':'application/json',Authorization:req.headers.get('Authorization')||''},body:new Blob(chunks)})
  }
  if(!['GET','HEAD'].includes(req.method))return error('REQUEST',405)
  if(url.pathname==='/'||url.pathname==='/play-first'){
    url.pathname='/play-first/'
    return Response.redirect(url.href,302)
  }
  if(url.pathname==='/play-first/')url.pathname='/play-first.html'
  else if(url.pathname.endsWith('/'))url.pathname+='index.html'
  const asset=await env.ASSETS.fetch(new Request(url,req))
  const response=new Response(asset.body,asset)
  response.headers.set('X-Robots-Tag','noindex, nofollow')
  if(/\.(html|js|mjs)$/.test(url.pathname))response.headers.set('Cache-Control','no-store')
  return response
 }
}
