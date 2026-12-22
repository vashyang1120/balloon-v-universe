const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome'});try{
fs.mkdirSync('shots',{recursive:true});
const url=require('url').pathToFileURL(process.cwd()+'/index.html').href;
let errors=[],p,click,card,go,wait,shot,hit,finish,submit,open;
async function setup(width,height){
 if(p)await p.close();
 p=await b.newPage({viewport:{width,height},hasTouch:width<1300});p.setDefaultTimeout(5000);
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())});
 click=l=>width<1300?l.tap():l.click();go=s=>click(p.getByText(s,{exact:true}));card=i=>click(p.locator('.card').nth(i));
 wait=id=>p.locator('[data-page="'+id+'"]').waitFor();
 open=async(q='')=>{await p.goto(url+q);await wait('home')};
 hit=async(wrong=false)=>{await wait('play');await click(p.locator('.board button').nth(await p.evaluate(w=>w?(target+1)%6:target,wrong)))};
 finish=async(wrong=false)=>{if(wrong)await hit(true);for(let i=0;i<5;i++)await hit()};
 submit=async(name,fresh=true)=>{await go(fresh?'第一次玩':'玩過了');await p.fill('input',name);await click(p.locator('.pick').first());await go(fresh?'保存成績':'找回玩家')};
 shot=async id=>{
 let bad=await p.evaluate(()=>[...document.querySelectorAll('button,input,.rank,.notice')].filter(e=>{let r=e.getBoundingClientRect();return r.bottom>innerHeight+1||r.right>innerWidth+1||r.top<0||r.left<0}).map(e=>e.innerText));
 if(bad.length)errors.push([width,id,bad]);
 await p.screenshot({path:'shots/'+width+'-'+id+'.png'})
 }
}
for(let [w,h] of [[667,375],[844,390],[1024,768],[1180,820],[1280,800],[1366,768],[1920,1080],[390,844]]){
 await setup(w,h);await open();await shot('A');await card(0);await hit(true);await go('‹ 返回');await shot('pause');await go('繼續玩');await finish();
 await wait('result');await shot('result');await go('第一次玩');await p.fill('input','彩虹');await shot('name');
 if(w===667||w===390){
 await p.setViewportSize({width:w,height:w===667?185:430});await p.locator('input').focus();await p.waitForTimeout(120);
 assert(await p.evaluate(()=>{const r=document.querySelector('input').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}));await p.screenshot({path:'shots/'+w+'-keyboard.png'});await p.setViewportSize({width:w,height:h})}
 await click(p.locator('.pick').first());await go('保存成績');await wait('rank');await shot('saved');assert.equal(await p.locator('.notice').count(),1);
 await go('再玩一次');await finish();await wait('rank');await shot('record');assert.equal(await p.locator('.notice').count(),0);assert.match(await p.innerText('body'),/突破/);
 await go('玩其他遊戲');await card(2);await finish();await wait('rank');await go('玩其他遊戲');await go('現場');await shot('B');await card(1);await wait('play');await shot('game');await p.goBack();await wait('paused');await go('繼續玩');await finish();await submit('彩虹',false);await wait('rank');await shot('B-rank');await go('下一位玩家');await p.goBack();await wait('home');assert(!/彩虹/.test(await p.innerText('body')));
 if(w===1366){await go('⛶ 全螢幕');await p.waitForFunction(()=>document.fullscreenElement&&!document.body.innerText.includes('全螢幕'));await go('下一位玩家');assert(await p.evaluate(()=>!!document.fullscreenElement));await p.evaluate(()=>document.exitFullscreen());await p.getByText('⛶ 全螢幕').waitFor()}
 console.log(w,h,'flow',JSON.stringify(errors))
}
await setup(1024,768);await open('?mode=B');
for(let n=1;n<=10;n++){
 await card(1);await finish();await submit('夥伴'+n);await wait('rank');
 for(let k=0;k<3;k++){await go('再玩一次');await finish(k===1);await wait('rank');assert((await p.innerText('.me')).includes('夥伴'+n))}
 await go('下一位玩家');await p.goBack();await wait('home');assert(await p.evaluate(()=>!player&&!grant&&!score&&!run&&!session&&!document.body.innerText.includes('夥伴')));
 console.log(n,'player 4 rounds OK')
}
assert.deepEqual(errors,[])
}finally{await b.close()}})()
