const assert=require('node:assert/strict');
(async()=>{const b=await require('playwright').chromium.launch({channel:'chrome'});
try{const p=await b.newPage({viewport:{width:667,height:375}});
await p.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href);
let results=await p.evaluate(()=>{
let out=[];for(const n of [0,1,2,3,6,7,8,9,10]){
 choose(n);tap((target+1)%6);for(let i=0;i<5;i++)tap(target);
 claim(mock.players[0]);let first=mock.personalRank.score;start();for(let i=0;i<5;i++)tap(target);claim(mock.players[0]);
 out.push([first,mock.personalRank.score,mock.praise,mock.pendingResult])}
return out});for(let r of results)assert.deepEqual(r,[460,500,'突破個人紀錄！',null]);console.log('9 games PASS')
}finally{await b.close()}})()
