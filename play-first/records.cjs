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

await setup(1024,768);
for(let c of ['158','first','tie','slow','retry','rank','review','late','claimed','expired','taken','recover','checkpoint','guest']){
 await open('?mode=B&case='+c);
 if(c==='checkpoint'){await go('一般');await card(3)}else await card(1);
 await finish();
 if(c==='guest')await go('先不保存，看排名');else await submit('雲朵',c!=='recover');
 if(c==='late'){
  await p.getByText('保存中…').waitFor();await p.waitForTimeout(160);await go('下一位玩家');await card(1);await finish();await wait('result');await p.waitForTimeout(2600);
  assert(await p.evaluate(()=>screenId==='result'&&!player&&!grant&&score.score===500));console.log('late PASS');continue
 }
 if(c==='retry')await p.getByText(/自動重試/).waitFor();
 if(c==='slow')await p.getByText('保存中…').waitFor();
 if(c==='review')await wait('review');
 if(['slow','retry','review'].includes(c))await shot(c+'-busy');
 if(c==='rank'){await wait('retry');await shot('read-fail');await go('再試一次')}
 const state=['taken','recover'].includes(c)?'identify':['expired','claimed'].includes(c)?'error':'rank';
 await wait(state);await shot(c);const body=await p.innerText('body');
 if(state==='rank')assert(body.includes('500'));
 if(c==='158'){assert.match(await p.innerText('.me'),/158/);assert.match(body,/157 名/);assert.match(body,/159 名/);assert.match(body,/差 5 分/)}
 if(c==='first')assert.match(await p.innerText('.me'),/第 1 名/);
 if(c==='tie')assert.match(body,/同分/);
 if(c==='guest')assert.match(body,/尚未保存/);
 if(c==='checkpoint')assert.equal(await p.locator('.rank').count(),0);
 if(state==='identify'){assert(await p.evaluate(()=>score.score===500));await go('返回');await go('先不保存，看排名');await wait('rank')}
 if(state==='error')assert(await p.evaluate(()=>!run&&!grant&&!player));
 console.log(c,state,'PASS')
}
if(fs.existsSync('session.js')){
for(const mode of ['happy','classic']){
 await open('?mode=B&level='+mode);
 await p.addScriptTag({content:fs.readFileSync('session.js','utf8')});
 await p.evaluate(()=>registerGame('whack-a-mole',async({send})=>{
  const noop=()=>{};
  const d=new MiniSession({id:'whack-a-mole',version:m=>'test-'+m,load:noop,home:noop,start:noop,frame:noop,end:noop,dispose:noop,pause:noop,resume:noop},send);
  await d.init();window.demoSession=d;
  return {start:m=>d.start(m),pause:()=>d.pause(),resume:()=>d.resume(),nextPlayer:()=>d.nextPlayer(),dispose:()=>d.dispose(),fullscreen:noop}
 }));
 await card(1);await wait('play');await go('‹ 返回');await go('繼續玩');
 await p.evaluate(()=>demoSession.finish({score:330,duration:30}));await wait('result');assert.match(await p.innerText('body'),/330/);
 await submit('雲朵');await wait('rank');assert.equal(await p.evaluate(()=>score.board),'whack-a-mole-'+mode);
 await go('再玩一次');await wait('play');await p.evaluate(()=>demoSession.finish({score:450}));await wait('rank');
 await go('下一位玩家');assert(await p.evaluate(()=>demoSession.state==='disposed'&&!run));console.log('D',mode,'PASS')
}}
assert.deepEqual(errors,[])
}finally{await b.close()}})()
