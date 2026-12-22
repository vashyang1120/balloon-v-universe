process.env.UX_PORT='8187';require('./local.cjs');const url='http://127.0.0.1:8187/play-first/';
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

for(const [w,h] of [[667,375],[844,390],[932,430],[1024,768],[1180,820],[1366,768],[1440,900],[1280,800],[1920,1080],[390,844]]){
 await setup(w,h);await open('?mode=B&entry=B');await shot('B');await go('氣球打地鼠');await shot('choices');await css('.choices .classic');await ready('classic');await shot('playing');
 await p.goBack();const f=p.frameLocator('iframe');await f.getByText('繼續玩',{exact:true}).waitFor();await shot('pause');await touch(f.getByText('繼續玩',{exact:true}));await complete(180,'classic');await wait('result');await shot('result');await submit();await rank('classic');await shot('classic');
 await css('.tabs .happy');await p.locator('.empty button').waitFor();await shot('empty');assert(!/最高/.test(await text()));
 await css('.empty button');await complete(320);await rank('happy');await shot('happy');
 const before=await p.evaluate(()=>JSON.stringify(score));await p.evaluate(()=>{for(let i=0;i<20;i++)switchBoard(i%2?'happy':'classic')});await p.waitForTimeout(400);await rank('happy');await css('.tabs .classic');await rank('classic');assert.match(await p.innerText('.me'),/180 分/);assert.equal(before,await p.evaluate(()=>JSON.stringify(score)));await shot('other');
 await go('再玩一次');await complete(350);await rank('happy');assert.match(await text(),/新紀錄/);await go('再玩一次');await complete(100);await rank('happy');assert.match(await p.innerText('.me'),/350 分/);
 await go('換人玩');await wait('home');await go('⚙ 工作人員');await p.selectOption('#layout','A');await go('套用');await shot('A');await launch();await complete(410);await submit('彩虹',false);await rank('happy');await go('選其他遊戲');await launch('classic');await complete(200,'classic');await rank('classic');assert.match(await p.innerText('.me'),/200 分/);await go('換人玩');await p.goBack();await wait('home');assert(!/彩虹/.test(await text()));
 console.log(w,h,'A1 B2 classic180 happy320 race20 replay350/100 recover410 classic200 PASS')
}
assert.deepEqual(err,[])
}finally{await b.close()}})()
