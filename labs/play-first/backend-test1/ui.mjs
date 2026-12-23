import {existsSync,readFileSync,realpathSync,statSync} from 'node:fs'
import {extname,resolve,sep} from 'node:path'
const types=new Map(Object.entries({
  '.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript',
  '.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml',
  '.mp3':'audio/mpeg','.woff2':'font/woff2','.json':'application/json','.jpg':'image/jpeg'
}))
export function mount(path){
  const uiRoot=realpathSync(path)
  const volleyball=[resolve(uiRoot,'../mini-games/volleyball'),resolve(uiRoot,'../../V/volleyball')].find(dir=>existsSync(resolve(dir,'play.html')))
  const prefix='/mini-games/volleyball/'
  if(!statSync(resolve(uiRoot,'index.html')).isFile())throw Error('No play-first/index.html')
  return (req,res)=>{
    const miss=()=>{res.statusCode=404;res.end('Not found')}
    const url=new URL(req.url,'http://127.0.0.1')
    if(url.pathname==='/'||url.pathname==='/play-first'){
      res.writeHead(302,{Location:'/play-first/'+url.search})
      return res.end()
    }
    try{
      const route=url.pathname.startsWith(prefix)&&volleyball?prefix:'/play-first/'
      if(!url.pathname.startsWith(route))return miss()
      const root=route===prefix?realpathSync(volleyball):uiRoot
      const rel=decodeURIComponent(url.pathname.slice(route.length))+(url.pathname.endsWith('/')?'index.html':'')
      if(rel.split(/[\\/]/).some(s=>!s||s.startsWith('.')))return miss()
      const file=realpathSync(resolve(root,rel)),type=types.get(extname(file))
      if(!type||!file.startsWith(root+sep)||!statSync(file).isFile())return miss()
      const buf=readFileSync(file)
      res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; frame-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'")
      res.setHeader('Content-Type',type)
      res.setHeader('Content-Length',buf.length)
      res.end(buf)
    }catch{return miss()}
  }
}
