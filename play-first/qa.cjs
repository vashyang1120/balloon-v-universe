const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
let b=await chromium.launch({channel:'chrome'});try{
fs.mkdirSync('shots',{recursive:true});
for(let [width,height] of [[1920,1080],[1366,768],[1280,800],[1024,768],[1180,820],[844,390],[667,375],[390,844]]){
let p=await b.newPage({viewport:{width,height},hasTouch:width<1300});p.setDefaultTimeout(2500);
p.on('pageerror',e=>console.log(e.message));p.on('request',r=>{if(r.url().startsWith('http'))throw Error('network')});
let click=async l=>width<1300?l.tap():l.click(),go=s=>click(p.getByText(s,{exact:true})),card=i=>click(p.locator('.card').nth(i)),hit=async()=>click(p.locator('.board button').nth(await p.evaluate(()=>target)));
let shot=async id=>{let overflow=await p.evaluate(()=>[...document.querySelectorAll('button,input')].filter(e=>{let r=e.getBoundingClientRect();return r.bottom>innerHeight+1||r.right>innerWidth+1||r.top<0}).map(e=>e.innerText));if(overflow.length)console.log(width,id,overflow);if(['A','B','rank'].includes(id)||width===667)await p.screenshot({path:'shots/'+width+'-'+id+'.png'})};
await p.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href);
await shot('A');await go('現場');await shot('B');await card(1);await shot('play');await hit();await go('‹ 返回');await go('繼續玩');for(let i=0;i<4;i++)await hit();
await shot('result');await go('第一次玩');await shot('create');await p.fill('input','測試');await click(p.locator('.pick').nth(2));await go('保存成績');await shot('remind');await go('看排行榜');await shot('rank');await go('下一位玩家');assert(await p.evaluate(()=>!mock.player));
await card(0);for(let i=0;i<5;i++)await hit();await go('玩過了');await p.fill('input','測試');await click(p.locator('.pick').nth(2));await go('找回玩家');await go('再玩一次');await p.goBack();await go('繼續玩');for(let i=0;i<5;i++)await hit();await go('先不保存，看排名');await go('探索宇宙');await shot('map');await go('回首頁');
if(width===1366){await go('⛶ 全螢幕');await p.waitForFunction(()=>document.fullscreenElement&&!document.body.innerText.includes('全螢幕'));await p.evaluate(()=>document.exitFullscreen());await p.getByText('⛶ 全螢幕').waitFor()}
await p.reload();await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));let ready=await p.evaluate(()=>performance.now());await card(0);await p.locator('.board').waitFor();console.log(width,Math.round(ready),Math.round(await p.evaluate(()=>performance.now())-ready));await p.close()
}
}finally{await b.close()}})()
