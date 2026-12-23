// Adapted from AdventureEntry.volley and advLoadRender, Adventure c1b152c.
(()=>{

// Precompute small rotating sprites from the actual woven balloon.
const source=new Image(),frames=[];
source.onload=()=>{
 for(let i=0;i<24;i++){
   const c=document.createElement('canvas');c.width=c.height=42;
   const a=c.getContext('2d');a.imageSmoothingQuality='high';a.translate(21,21);a.rotate(i*Math.PI/12);
   a.drawImage(source,-21,-21,42,42);frames.push(c)
 }
}
source.src='assets/volleyball_ball.webp'
function volley(g,b,p,ms){
 const x=Math.round(b.x+b.w*p),y=Math.round(b.y-39-142*Math.abs(Math.sin(3*Math.PI*p)))
 const mid=b.x+b.w/2,floor=b.y-12,top=floor-83;
 g.fillStyle='#a392ce';g.fillRect(b.x,floor,b.w,2);
 g.fillStyle='#c6beef';for(let i=0;i<=9;i++)g.fillRect(mid-26,top+9*i,52,1.5);
 for(let i=-3;i<=3;i++)g.fillRect(mid+i*8,top,1.5,83);
 for(const dx of [-29,26]){
  g.fillStyle='#956cca';g.fillRect(mid+dx-1,top-6,6,89);
  for(let n=0;n<9;n++){g.fillStyle=n%2?'#ff94bb':'#fff4cd';g.fillRect(mid+dx,top-6+n*10,4,9)}
 }
 g.fillStyle='#fff4eb';g.fillRect(mid-29,top,59,4)
 g.save();g.imageSmoothingEnabled=false;
 if(frames.length)g.drawImage(frames[Math.floor(p*96)%24],x-32,y-32,64,64);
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
 const value=Math.floor(p*100+1e-8)+'%'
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
