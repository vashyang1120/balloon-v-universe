const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname);
const server=require('http').createServer((req,res)=>{
 const name=decodeURIComponent(req.url.split('?')[0].replace(/^\/play-first\//,'/'));
 let f=path.resolve(root,'.'+name+(name.endsWith('/')?'index.html':''));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':{'.html':'text/html;charset=utf-8','.js':'application/javascript;charset=utf-8','.mp3':'audio/mpeg','.png':'image/png','.webp':'image/webp'}[path.extname(f)]||'application/octet-stream'});
 fs.createReadStream(f).pipe(res)
}).listen(Number(process.env.UX_PORT||8186),'127.0.0.1');server.unref()
