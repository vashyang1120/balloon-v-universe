process.env.UX_PORT='8190';require('./local.cjs');const url='http://127.0.0.1:8190/play-first/';
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{
fs.mkdirSync('shots',{recursive:true});
let p,err=[],W;
async function setup(w,h){
 if(p)await p.close();W=w;
 p=await b.newPage({hasTouch:w<=1180,viewport:{width:w,height:h}});
 p.setDefaultTimeout(10000);
 p.on('pageerror',e=>{console.log(e.message);err.push(e.message)});
 p.on('request',r=>{if(!r.url().startsWith(url)&&r.url().startsWith('http'))err.push(r.url())})
}
const open=async(q='')=>{await p.goto(url+q);await wait('home')};
const wait=id=>p.locator('[data-page="'+id+'"]').waitFor();
const touch=l=>W<=1180?l.tap():l.click();
const go=s=>touch(p.getByText(s,{exact:true}));
const css=s=>touch(p.locator(s));
const ready=async m=>{await p.waitForFunction(m=>document.querySelector('iframe')?.contentWindow.miniSession?.state==='playing'&&run.external&&run.level===m,m)};
const complete=async(score,m='happy')=>{await ready(m);await p.evaluate(score=>document.querySelector('iframe').contentWindow.miniSession.finish({score,duration:30,hitCount:score/10,missCount:0,combo:2}),score)};
const submit=async(name='彩虹',fresh=true)=>{await go(fresh?'第一次玩':'玩過了');await p.fill('input',name);await css('.pick:first-child');await go(fresh?'保存成績':'找回玩家')};
const shot=async id=>{
 const bad=await p.evaluate(()=>[...document.querySelectorAll('button,input,.rank,.notice,.dual,.choices')].filter(e=>{let r=e.getBoundingClientRect();return r.bottom>innerHeight+1||r.right>innerWidth+1||r.top<0||r.left<0}).map(e=>e.innerText.slice(0,35)));
 if(bad.length){err.push([W,id,bad]);console.log('overflow',W,id,bad)}
 await p.screenshot({path:'shots/'+W+'-'+id+'.png'})
};
const text=()=>p.innerText('body');
const launch=async(m='happy')=>{await css('.duo .'+m);await ready(m)};
const rank=async m=>{await p.locator('.dual[data-mode="'+m+'"] .me').waitFor();assert.equal(await p.evaluate(()=>viewMode),m)};

const card=i=>touch(p.locator('.card').nth(i));
const hit=async(wrong=false)=>{await wait('play');await touch(p.locator('.board button').nth(await p.evaluate(w=>w?(target+1)%6:target,wrong)))};
const finish=async()=>{for(let i=0;i<5;i++)await hit()};
for(let [w,h] of [[667,375],[844,390],[932,430],[1024,768],[1180,820],[1280,800],[1366,768],[1440,900],[1920,1080],[390,844]]){

 await setup(w,h);await open();await shot('general');await card(0);await hit(true);await go('‹ 返回');await shot('general-pause');await go('繼續玩');await finish();
 await wait('result');await shot('general-result');await go('第一次玩');await p.fill('input','彩虹');await shot('name');
 if(w===667||w===390){
 await p.setViewportSize({width:w,height:w===667?185:430});await p.locator('input').focus();await p.waitForTimeout(120);
 assert(await p.evaluate(()=>{const r=document.querySelector('input').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}));await p.screenshot({path:'shots/'+w+'-keyboard.png'});await p.setViewportSize({width:w,height:h})}
 await touch(p.locator('.pick').first());await go('保存成績');await wait('rank');await shot('saved');assert.equal(await p.locator('.notice').count(),1);
 await go('再玩一次');await finish();await wait('rank');await shot('record');assert.equal(await p.locator('.notice').count(),0);assert.match(await p.innerText('body'),/突破/);
 await go('玩其他遊戲');await card(2);await finish();await wait('rank');await go('玩其他遊戲');
 await go('下一位玩家');await card(1);await finish();await go('先不保存，看排名');await wait('rank');await go('探索宇宙');await wait('explore');await go('回首頁');await go('現場');
 if(w===1366){await go('⛶ 全螢幕');await p.waitForFunction(()=>document.fullscreenElement&&!document.body.innerText.includes('全螢幕'));await go('下一位玩家');assert(await p.evaluate(()=>!!document.fullscreenElement));await p.evaluate(()=>document.exitFullscreen());await p.getByText('⛶ 全螢幕').waitFor()}
 console.log(w,h,'general PASS')
}
await open('?case=checkpoint');await card(3);await finish();await submit();await wait('rank');assert.equal(await p.locator('.rank').count(),0);
console.log('checkpoint PASS');assert.deepEqual(err,[])
}finally{await b.close()}})()
