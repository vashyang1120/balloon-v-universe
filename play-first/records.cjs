process.env.UX_PORT='8188';require('./local.cjs');const url='http://127.0.0.1:8188/play-first/';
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

await setup(1024,768);
for(let c of ['158','first','tie','empty','slow','retry','rank','review','late','claimed','expired','taken','recover','guest','skip']){
 await open('?mode=B&case='+c);await launch();await complete(120);
 if(c==='guest')await go('先不保存，看排名');else if(c==='skip'){await go('先不保存，繼續玩');await ready('happy');console.log('skip PASS');continue}else await submit('雲朵',c!=='recover');
 if(c==='late'){
  await p.getByText('保存中…').waitFor();await p.waitForTimeout(170);await go('下一位玩家');await launch();await complete(230);await wait('result');await p.waitForTimeout(2600);
  assert(await p.evaluate(()=>screenId==='result'&&!player&&!grant&&score.score===230));console.log('late PASS');continue
 }
 if(c==='retry')await p.getByText(/自動重試/).waitFor();
 if(c==='slow')await p.getByText('保存中…').waitFor();
 if(c==='review')await wait('review');
 if(['slow','retry','review'].includes(c))await shot(c+'-busy');
 if(c==='rank'){await wait('retry');await shot('read-fail');await go('再試一次')}
 const state=['taken','recover'].includes(c)?'identify':['expired','claimed'].includes(c)?'error':'rank';
 await wait(state);await shot(c);const body=await text();
 if(state==='rank')assert(body.includes('120'));
 if(c==='158'){assert.match(await p.innerText('.me'),/158/);assert.match(body,/157 名/);assert.match(body,/159 名/);assert.match(body,/再拿 5 分/)}
 if(c==='first')assert.match(await p.innerText('.me'),/第 1 名/);
 if(c==='tie')assert.match(body,/同分/);
 if(c==='empty'){await css('.tabs .classic');await p.locator('.empty button').waitFor();assert.match(await text(),/還沒有人/);await shot('empty-board')}
 if(c==='guest')assert.match(body,/尚未保存/);
 if(state==='identify'){assert(await p.evaluate(()=>score.score===120));await go('返回');await go('先不保存，看排名');await wait('rank')}
 if(state==='error')assert(await p.evaluate(()=>!run&&!grant&&!player));
 console.log(c,state,'PASS')
}
await open('?mode=B');
for(let n=1;n<=10;n++){
 const m=n%2?'happy':'classic';
 await launch(m);await complete(70+n,m);await submit('夥伴'+n);await rank(m);
 for(let k=0;k<3;k++){await go('再玩一次');await complete(k===1?60:100,m);await rank(m);assert((await p.innerText('.me')).includes('夥伴'+n))}
 await css('.tabs .'+(m==='happy'?'classic':'happy'));await go('換人玩');await p.goBack();await wait('home');assert(await p.evaluate(()=>!player&&!grant&&!score&&!run&&!session&&!roundRank&&!viewMode&&!document.body.innerText.includes('夥伴')));
 console.log(n,'player 4 rounds PASS')
}
assert.deepEqual(err,[])
}finally{await b.close()}})()
