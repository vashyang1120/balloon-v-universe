const fs=require('fs'),sharp=require('sharp'),path=require('path'),crypto=require('crypto')
process.chdir(path.join(__dirname,'..'))
require('../whack-a-mole/js/config.js')
const c=global.WAM.CONFIG,m=require('../manifest.json')
fs.mkdirSync('media/t2',{recursive:true})
;(async()=>{
for(const e of m.media){
 const src='media/'+e.path,data=fs.readFileSync(src)
 if(crypto.createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')!==e.sha)throw Error(src)
 const id=Object.keys(c.IMAGES).find(k=>c.IMAGES[k].path===e.path)
 if(!id){e.use=Object.keys(c.AUDIO.SFX).find(k=>c.AUDIO.SFX[k].path===e.path)||'bgm';e.phase='preload';continue}
 const img=sharp(data),meta=await img.metadata()
 if(id.startsWith('spirit'))img.resize({width:360,withoutEnlargement:true})
 const dest='t2/'+id+'.webp'
 const info=await img.webp({quality:id.startsWith('bg')?84:92,alphaQuality:100,effort:5,smartSubsample:true}).toFile('media/'+dest)
 Object.assign(e,{use:id,phase:['boss','bossHit','spiritNormal'].includes(id)?'after-start':'preload',dest,width:info.width,height:info.height,original:[meta.width,meta.height],webp:info.size})
 console.log(id,info.size)
}
m.version='MG01-Test2'
fs.writeFileSync('manifest.json',JSON.stringify(m,null,2)+'\n')
console.log('total',m.media.reduce((n,e)=>n+(e.webp||e.bytes),0))
})()
