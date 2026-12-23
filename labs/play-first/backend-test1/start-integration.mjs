import {existsSync} from 'node:fs'
import {serve} from './server.mjs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const port=Number(process.env.PF_PORT||8789)
const uiRoot=process.argv[2]||fileURLToPath(new URL(existsSync(new URL('../../../play-first/index.html',import.meta.url))?'../../../play-first':'../../../../B/play-first',import.meta.url))
const app=await serve(resolve(process.env.PF_TEST_DB||'pf-test1.sqlite'),{uiRoot,port})
console.log('Local test accounts only:',app.url+'/play-first/?mode=B&entry=B')
process.once('SIGINT',()=>app.close())
process.once('SIGTERM',()=>app.close())
