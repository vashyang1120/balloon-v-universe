// Prepare only public game assets and the isolated verifier. Do not copy the repo root.
import {readFileSync,writeFileSync,rmSync,mkdirSync,readdirSync,copyFileSync,existsSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const here=dirname(fileURLToPath(import.meta.url))
const out=resolve(here,'.generated')
const source=file=>readFileSync(resolve(here,'..',file),'utf8')
const save=(name,data)=>writeFileSync(resolve(out,name),data)
const root=resolve(here,'../../../..')
const ui=resolve(process.argv[2]||resolve(root,'play-first'))
const vb=resolve(process.argv[3]||resolve(root,'mini-games/volleyball'))
for(const p of [ui+'/index.html',ui+'/mg01/index.html',vb+'/play.html'])if(!existsSync(p))throw Error('Missing integration file: '+p)
rmSync(out,{recursive:true,force:true})
mkdirSync(resolve(out,'public'),{recursive:true})
function assets(src,dst){
  mkdirSync(dst,{recursive:true})
  for(const f of readdirSync(src,{withFileTypes:true})){
    if(f.name.startsWith('.'))continue
    const a=resolve(src,f.name),b=resolve(dst,f.name)
    if(f.isDirectory())assets(a,b)
    else if(f.isFile()&&/\.(html|css|js|mjs|webp|png|mp3|ogg|wav|woff2|jpg|svg|gif|json)$/i.test(f.name))copyFileSync(a,b)
  }
}
copyFileSync(ui+'/index.html',resolve(out,'public/play-first.html'))
assets(ui+'/mg01',resolve(out,'public/play-first/mg01'))
assets(vb,resolve(out,'public/mini-games/volleyball'))
function replace(text,pattern,replacement){
  if(!text.match(pattern))throw Error('Review Test 8 bridge: '+pattern)
  return text.replace(pattern,()=>replacement)
}
// The worker checks the exact origin before serving this adapter. No production fallback.
save('public/adapter.mjs',replace(source('adapter.mjs'),/location.hostname!=='127\.0\.0\.1'/,
 "location.hostname!=='127.0.0.1'&&location.hostname!=='localhost'&&location.protocol!=='https:'"))
// The same audited rule scripts as Node, statically embedded. No eval or VM in workerd.
const modules=['config','core','schedule','holes','hammer','goldring','boss','scoring','game']
const rules=modules.map(name=>replace(source('rules/'+name+'.js'),/typeof window !== 'undefined' \? window : globalThis/,'ctx')).join('\n')
save('verify.mjs',replace(source('verify.mjs'),/import \{readFileSync\}[\s\S]*?const \{WAM\}=ctx/,'const ctx={}\n;'+rules+'\nconst {WAM}=ctx'))
save('boards.mjs',source('boards.mjs'))
// Node and DO share the dispatch, migration and scoring logic. Only the driver changes.
let store=replace(source('store.mjs'),/import \{DatabaseSync\} from 'node:sqlite'/,'')
store=replace(store,/const db=new DatabaseSync\(file\)/,'const db=file')
save('store.mjs',store)
console.log('Built Test 8 staging files in',out)
