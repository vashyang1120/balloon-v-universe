process.env.UX_PORT='8189';require('./local.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{const browser=await chromium.launch({channel:'chrome'});
const context=await browser.newContext({viewport:{width:1024,height:768},recordVideo:{dir:'video',size:{width:1024,height:768}}});
const p=await context.newPage();
try{
p.on('pageerror',e=>console.log('ERROR',e.message));p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())});
await p.addInitScript(()=>addEventListener('DOMContentLoaded',()=>{if(window.WAM){const proto=WAM.Renderer.prototype,frame=proto.draw;proto.draw=function(...args){window.g=this.game;window.v=this;return frame.apply(this,args)}}}));
p.setDefaultTimeout(6500);
const pause=ms=>p.waitForTimeout(ms),go=async text=>{await pause(600);await p.getByText(text,{exact:true}).click()},shot=async name=>{await p.screenshot({path:'video/'+name+'.png'});console.log(name,await p.evaluate(()=>[screenId,level,score?.score]))};
async function play(mode){
 await p.waitForFunction(()=>document.querySelector('iframe')?.contentWindow.miniSession?.state==='playing');
 const f=p.frames().find(x=>x.url().includes('host=B'));
 assert.equal(await f.evaluate(()=>miniSession.run.modeId),mode);
 await pause(750);await shot(mode+'-game');
 if(mode==='happy'){await f.locator('#back').click();await pause(700);await shot('pause');await f.getByText('繼續玩',{exact:true}).click()}
 const deadline=Date.now()+44000;let last='';
 while(Date.now()<deadline&&await p.locator('iframe').count()){
  const hit=await f.evaluate(()=>{
   if(!window.g||!g.clock)return;
   const target=g.active.find(t=>t.hitAt===null&&t.e>g.clock.t&&t.s+.25<g.clock.t&&(g.happy||t.type==='scorpion'));
   if(!target)return;
   const c=g.grid.slotCenter(target.hole),r=v.canvas.getBoundingClientRect();
   return [r.x+r.width*c.x/1600,r.y+r.height*c.y/900,target.id]
  }).catch(()=>null);
  if(hit&&hit[2]!==last){last=hit[2];await p.mouse.move(hit[0],hit[1],{steps:3});await p.mouse.click(hit[0],hit[1])}
  await pause(180)
 }
}
await p.goto('http://127.0.0.1:8189/play-first/?mode=B&entry=A');await pause(900);await shot('A');
await p.locator('.duo .happy').click();await play('happy');await go('第一次玩');await p.fill('input','彩虹');await p.locator('.pick').first().click();await shot('create');await go('保存成績');await p.locator('.me').waitFor();await shot('happy-rank');await pause(1650);await p.locator('.tabs .classic').click();await pause(1150);await shot('empty');await go('挑戰⭐ 經典版');await play('classic');
await p.locator('.me').waitFor();await shot('classic-rank');await pause(1600);await p.locator('.tabs .happy').click();await pause(1400);await shot('switch');await go('再玩一次');await p.waitForFunction(()=>document.querySelector('iframe')?.contentWindow.miniSession?.state==='playing');assert.equal(await p.evaluate(()=>run.level),'classic');await pause(1100);
let f=p.frames().find(x=>x.url().includes('host=B'));await f.locator('#back').click();await pause(650);await f.getByText('選其他遊戲').click();await go('下一位玩家');await pause(900);await shot('reset');
await go('⚙ 工作人員');await p.selectOption('#layout','B');await go('套用');await pause(900);await shot('B');await p.locator('.card').nth(1).click();await pause(1500);await shot('choices');await p.locator('.choices .happy').click();await pause(2000);await shot('B-playing');await p.frameLocator('iframe').locator('#back').click();await pause(800);await p.frameLocator('iframe').getByText('選其他遊戲').click();await pause(800)
}finally{await context.close();await browser.close();console.log(await p.video().path())}})()
