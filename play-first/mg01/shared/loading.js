// Adapted from AdventureEntry.drawHoles and advLoadRender, Adventure c1b152c.
(()=>{
function drawHoles(g, bar, progress, now, st) {
    const types = ['scorpion', 'orange', 'spike', 'scorpion', 'orange', 'scorpion', 'spike', 'scorpion', 'boss'];
    if(st.mode==='happy'){types[2]='scorpion';types[6]='orange'}
    const index = Math.min(8, Math.floor(progress * 9));
    if (st.holeIndex !== index) { st.holeIndex = index; st.holeSince = now; }
    const age = now - st.holeSince;
    const active = types[index], bursts = st.mode==='classic' && (active === 'orange' || active === 'spike');
    const y = bar.y - 17;
    const step = bar.w / types.length;
    for (let i = 0; i < types.length; i++) {
      const x = Math.round(bar.x + step * (i + 0.5));
      g.fillStyle = '#574168'; g.fillRect(x - 21, y - 4, 42, 10);
      g.fillStyle = '#21152f'; g.fillRect(x - 16, y - 3, 32, 6);
      if (i !== index) continue;
      const h = Math.round(Math.min(age / 90, 1) * 23);
      g.save();
      g.beginPath(); g.rect(x - 23, y - 31, 46, 29); g.clip();
      g.translate(x, y - h);
      if (active === 'spike') {
        g.fillStyle = '#ccc2e1';
        for (let j = 0; j < 5; j++) g.fillRect(-2 - j * 2, j * 4, 4 + j * 4, 4);
      } else {
        g.fillStyle = active === 'scorpion' ? '#7ad6d0' : active === 'boss' ? '#ffab45' : '#ff934e';
        g.fillRect(-11, 1, 22, 19);
        g.fillRect(-15, 7, 30, 9);
        g.fillStyle = '#281f3d'; g.fillRect(-6, 7, 3, 4); g.fillRect(3, 7, 3, 4);
        if (active === 'boss') {
          g.fillStyle = '#ffe16d';
          g.fillRect(-11, -3, 22, 3);
          for (const dx of [-11, -1, 8]) g.fillRect(dx, -7, 3, 4);
        }
      }
      g.restore();
      if (active === 'boss' || age < 95 || age > 320) continue;
      if (bursts && age > 175) {
        g.fillStyle = '#ffda86';
        for (const [dx, dy] of [[-13, -30], [7, -41], [17, -26], [-6, -44], [11, -16]]) {
          g.fillRect(x + dx, y + dy, 4, 4);
        }
      } else {
        const swingY = y - 43 + Math.min(17, Math.round((age - 95) / 5));
        g.fillStyle = '#e3a7ff'; g.fillRect(x + 2, swingY, 21, 9);
        g.fillStyle = '#bd76ef'; g.fillRect(x + 15, swingY + 8, 5, 12);
      }
    }
  }
const games={
 'whack-a-mole':{name:'氣球打地鼠',actor:'scorpion',prop:'hammer',action:chase,draw:drawHoles,
 story:'在小V老師的氣球課上，氣球槌是最受歡迎的造型之一！現在，把我們一起玩過的快樂，也帶進遊戲裡囉！',
 classic:'你知道嗎？橘子皮裡的油會讓氣球更容易破掉喔！難怪氣球槌這麼怕橘子！',
 happy:'你知道嗎？橘子皮裡的油會讓氣球更容易破掉喔！所以真的氣球要離橘子皮遠一點喔！'},
 volleyball:{name:'氣球排球',story:'在氣球課上，我們不只一起做氣球，還會拿著自己做好的氣球排球，一起來場排球大賽！',
 fact:'猜猜看，做一顆氣球排球需要幾條氣球呢？只要三條 260 長條氣球就可以囉！'}
}
const root=document.querySelector('#loading'),cv=root.querySelector('canvas'),ctx=cv.getContext('2d')
const q=new URLSearchParams(location.search),demo=q.get('preview')==='loading'
const config=games[root.dataset.game],mode=q.get('level')==='classic'?'classic':'happy'
const st={mode},bar={x:150,y:350,w:660,h:16}
let count=0,ratio=0,frame,elapsed=0,prev=performance.now(),paused=false,tip=0,stopped=false
const title=root.querySelector('h2'),copy=root.querySelector('p'),pct=root.querySelector('output')
root.querySelector('h1').textContent=config.name+'　'+(mode==='classic'?'⭐ 經典版':'🌈 歡樂版')
const pictures={}
for(const key of [config.actor,config.prop].filter(Boolean)){
 const img=pictures[key]=new Image()
 img.fetchPriority='high'
 img.src='media/t2/'+key+'.webp'
}
function sprite(key,x,y,w,angle){
 const im=pictures[key]
 if(!im?.naturalWidth)return
 ctx.save();ctx.translate(x,y);ctx.rotate(angle)
 ctx.drawImage(im,-w/2,-w*im.naturalHeight/im.naturalWidth/2,w,w*im.naturalHeight/im.naturalWidth)
 ctx.restore()
}
function chase(p,t){
 const x=bar.x+bar.w*p, y=bar.y-76
 // Phase follows distance. A stalled connection never moves the actor forward.
 const phase=p*6, u=phase%1, jump=4*u*(1-u)
 const rise=Math.min(1,p*13), hit=Math.max(0,Math.min(1,(p-.92)/.06))
 const duck=Math.max(0,(p-.975)/.025)
 const depth=1-rise+duck
 const floor=y+7, bodyY=y-52-41*jump+depth*112+2*Math.sin(t*3)
 ctx.save()
 ctx.translate(x,floor)
 ctx.fillStyle='#64477e';ctx.beginPath();ctx.ellipse(0,0,79-22*jump,10,0,0,Math.PI*2);ctx.fill()
 ctx.fillStyle='#120e25';ctx.beginPath();ctx.ellipse(0,0,75-22*jump,7,0,0,Math.PI*2);ctx.fill()
 ctx.restore()
 ctx.save();ctx.beginPath();ctx.rect(0,0,960,floor+3);ctx.clip()
 sprite(config.actor,x,bodyY,146,-.14*Math.sin(u*2*Math.PI)+.022*Math.sin(t*4))
 ctx.restore()
 const swing=.5-.5*Math.cos(p*6*Math.PI)
 const hx=Math.max(58,x-132+33*swing+64*hit)
 const hy=y-114+10*swing+5*Math.sin(t*4)+27*hit
 ctx.save();ctx.translate(hx,hy);ctx.scale(-1,1)
 sprite(config.prop,0,0,110,.56-.44*swing-.98*hit+.06*Math.sin(4*t))
 ctx.restore()
 if(hit>.55){
   ctx.save();ctx.translate(x,y-75);ctx.fillStyle='#ffda68'
   for(let i=0;i<6;i++){
     ctx.rotate(Math.PI/3);ctx.beginPath()
     const r=45+30*hit
     ctx.moveTo(r-9,0);ctx.lineTo(r,-4);ctx.lineTo(r+9,0);ctx.lineTo(r,4);ctx.fill()
   }
   ctx.restore()
 }
}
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
 config.action?.(p,t)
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
