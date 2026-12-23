// Adapted from AdventureEntry.volley and advLoadRender, Adventure c1b152c.
(()=>{

function volley(g,b,p,ms){
 const tile=5,x=Math.round((b.x+b.w*p)/tile)*tile
 const y=b.y-30-Math.round(4*Math.abs(Math.sin(3*Math.PI*p))*8)*tile
 g.fillStyle='#a392ce';g.fillRect(b.x,b.y-9,b.w,4)
 g.fillStyle='#ebdcff';g.fillRect(475,b.y-105,10,96)
 for(let i=0;i<6;i++)g.fillRect(465,b.y-105+15*i,30,5)
 const colors=['','#fff4be','#ff7d93','#60d7f7','#53377b']
 const rows=['000444000','004111400','041133340','421133334','422133114','422211114','042221140','004222400','000444000']
 g.save();g.translate(x,y);g.rotate(Math.floor(p*32)*Math.PI/2)
 rows.forEach((row,j)=>[...row].forEach((c,i)=>{if(c!=='0'){g.fillStyle=colors[c];g.fillRect(i*tile-22,j*tile-22,tile,tile)}}))
 g.restore()
}
const games={
 volleyball:{draw:volley,name:'氣球排球',story:'在氣球課上，我們不只一起做氣球，還會拿著自己做好的氣球排球，一起來場排球大賽！',
 fact:'猜猜看，做一顆氣球排球需要幾條氣球呢？只要三條 260 長條氣球就可以囉！'}
}
const root=document.querySelector('#loading'),cv=root.querySelector('canvas'),ctx=cv.getContext('2d')
const q=new URLSearchParams(location.search),demo=q.get('preview')==='loading'
const config=games[root.dataset.game],mode=q.get('level')==='classic'?'classic':'happy'
const st={mode},bar={x:150,y:350,w:660,h:16}
let count=0,ratio=0,frame,elapsed=0,prev=performance.now(),paused=false,tip=0,stopped=false
const title=root.querySelector('h2'),copy=root.querySelector('p'),pct=root.querySelector('output')
root.querySelector('h1').textContent=config.name+'　'+(mode==='classic'?'⭐ 經典版':'🌈 歡樂版')
const pictures={} // MG-01 uses only the original pixel-art volley.
function paint(now){
 if(stopped)return
 if(!paused)elapsed+=now-prev
 prev=now
 if(demo)ratio=(elapsed%18000)/18000
 cv.parentElement.classList.add('painted')
 const t=elapsed/1000,p=ratio
 ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,960,540)
 for(let i=0;i<52;i++){
   const x=i*157.3%960,y=15+i*83.7%315
   ctx.fillStyle='rgba(255,240,200,'+(.37+.29*Math.sin(t*1.3+i))+')'
   ctx.fillRect(x,y,2,2)
   if(i%7===0){ctx.fillRect(x-4,y,10,2);ctx.fillRect(x,y-4,2,10)}
 }
 const {x,y,w,h}=bar
 ctx.beginPath();ctx.roundRect(x,y,w,h,8)
 ctx.fillStyle='rgba(255,255,255,.17)';ctx.fill()
 ctx.save();ctx.clip()
 const grad=ctx.createLinearGradient(x,0,x+w,0)
 grad.addColorStop(0,'#ffb347');grad.addColorStop(1,'#ffe066')
 ctx.fillStyle=grad;ctx.fillRect(x,y,w*p,h)
 ctx.restore();ctx.strokeStyle='#ffffff70';ctx.stroke()
 config.draw?.(ctx,bar,p,elapsed,st)
 const value=Math.floor(p*100)+'%'
 if(pct.textContent!==value)pct.textContent=value
 const fact=(Math.floor(elapsed/8500)+tip)%2
 const text=fact?(config[mode]||config.fact):config.story
 if(copy.dataset.current!==text){
   title.textContent=fact?'氣球小知識':'遊戲背後的故事'
   copy.dataset.current=text
   copy.textContent=text
   if(text.includes('！')&&text.indexOf('！')<text.length-1){const split=text.indexOf('！')+1;copy.replaceChildren(text.slice(0,split),document.createElement('br'),text.slice(split))}
 }
 if(!paused)frame=requestAnimationFrame(paint)
}
function stop(){stopped=true;cancelAnimationFrame(frame)}
function fail(){stop();window.loadFailure()}
window.MiniLoading={
 demo,images:pictures,
 script(){count++;ratio=count/(root.dataset.scripts*1+17)},
 progress(n,total){ratio=(count+n)/(Number(root.dataset.scripts)+total)},
 finish(){if(!demo){stop();root.hidden=true}},
 fail,stop
}
if(demo){
 const controls=root.querySelector('nav')
 controls.hidden=false
 controls.children[0].onclick=e=>{
   paused=!paused;prev=performance.now();cancelAnimationFrame(frame)
   e.target.textContent=paused?'繼續':'暫停';paint(prev)
 }
 controls.children[1].onclick=()=>{tip++;cancelAnimationFrame(frame);paint(performance.now())}
}
paint(prev)
})()
