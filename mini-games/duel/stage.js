const $=q=>document.querySelector(q),buttons=document.querySelectorAll('.fire'),ctx=$('canvas').getContext('2d'),town=new Image(),art=new Image(),colors={red:['紅','#ff2042'],blue:['藍','#026dfe'],green:['綠','#09b44f'],yellow:['黃','#ffd815']}
ctx.scale(ctx.canvas.width/1672,ctx.canvas.height/941)
let state,muted=false,since=0,hit=[-5000,-5000]
const unlock=()=>window.audioDuel?.unlock()
$('#mute').onclick=()=>{unlock();muted=!muted;audioDuel.mute(muted);$('#mute').textContent=muted?'音效關':'音效開'}
function option(txt,fn){let b=document.createElement('button');b.textContent=txt;b.onclick=()=>{unlock();fn()};$('#options').append(b)}
function show(t){return typeof t==='number'?(t/1000).toFixed(3)+' 秒':t==='early'?'搶跑！':t==='miss'?'沒打到':'等待中'}
window.draw=s=>{
let p=s.phase,prev=state;state=s;if(prev?.phase!==p)since=performance.now()
$('main').className=p;$('#red').textContent=s.scores[0];$('#blue').textContent=s.scores[1]
$('#menu').textContent=(s.arena?'擂台 '+s.streak+' 勝':'第 '+s.round+' / 5 關')+'　'+s.title+(['wait','fake','go','cinema'].includes(p)?'　暫停':'')
$('#monster').hidden=!s.monster||p!=='fake'
$('#goal').innerHTML=[3,5].includes(s.round)&&['wait','fake','go'].includes(p)?'<span><i style="background:'+colors[s.target][1]+'"></i>只打'+colors[s.target][0]+'球</span>':''
let start=!location.search.includes('show=win')&&p==='ready'&&s.round===1&&s.champ===null&&!s.ready.some(Boolean)
$('h1').textContent=start?'氣球神槍手':s.headline
$('#hint').textContent=start?'一人一邊，按準備\n看到「射擊！」再按一次':p==='end'?s.hint+'\n下方是本場最快反應':s.hint
$('#options').replaceChildren()
if(location.search.includes('show=win'))option('開始對決',()=>location.href=location.pathname);if(start)option(s.arena?'改玩五回合':'切換擂台賽',()=>duel.reset(!s.arena))
if(p==='paused'){option('繼續',()=>duel.resume());option('重新開始',()=>duel.reset(s.arena))}
if(p==='end'){option(s.arena?'下一位挑戰':'再比一次',()=>duel.next());option('回首頁',()=>duel.reset(false))}
buttons.forEach((b,i)=>{
let shot=s.shots[i];b.disabled=false
b.innerHTML=(p==='end'?(s.best[i]===null?'未命中':show(s.best[i])):p==='ready'?(s.ready[i]?'已準備':'準備'):shot!=null?show(shot):p==='paused'?'暫停':'射擊')+(p==='ready'?'<small>'+(i?'L':'A')+'</small>':'')
if(typeof shot==='number'&&prev?.shots[i]==null)hit[i]=performance.now()
if(shot==null)hit[i]=-5000
})
window.audioDuel?.change(s,prev)
}
function press(i,e){unlock();window.duel?.press(i,e.timeStamp)}
buttons.forEach((b,i)=>b.onpointerdown=e=>{e.preventDefault();if(!e.button)press(i,e)})
onkeydown=e=>{if(!e.repeat&&['KeyA','KeyL'].includes(e.code))press(+(e.code==='KeyL'),e)}
$('#menu').onclick=()=>state?.phase==='paused'?duel.resume():window.duel?.pause()
document.onvisibilitychange=()=>{if(document.hidden)window.duel?.pause()}
function camera(g,d){
g.fillStyle='#211024';g.fillRect(0,0,1672,941)
for(let i=0;i<2;i++){
let f=Math.min(1,Math.max(0,(d-i*480)/650)),eyes=d<1690,x=eyes?(i?1296:377):(i?1192:484),y=eyes?225:425,w=(eyes?600:690)-110*f
g.save();g.translate((1-f)*1672*(i?-1:1),70+i*410)
g.drawImage(art,x-w/2,y-w*.115,w,w*.23,0,0,1672,388)
g.fillStyle=i?'#61dbff':'#ff5a36';g.fillRect(0,380,1672,8);g.restore()
}
g.textAlign='center';g.font='900 65px V';g.lineWidth=12;g.strokeStyle='#47132d';g.strokeText('終極對決',836,479);g.fillStyle='#ffe785';g.fillText('終極對決',836,479)
}
function frame(t){
requestAnimationFrame(frame)
let g=ctx,s=state;if(!s)return
g.drawImage(town,0,0,1672,941)
if(s.phase==='cinema'){camera(g,t-since);return}
g.save();let a=t*.0002%1;g.translate(1910*a-100,700-40*Math.abs(Math.sin(a*27)));g.rotate(a*33);g.strokeStyle='#8b4328b0';g.lineWidth=3
for(let k=0;k<18;k++){g.beginPath();g.ellipse(Math.sin(k)*8,Math.cos(k)*10,42+k*.45,14+k%6,k*1.36,0,7);g.stroke()}g.restore()
g.save();paintCowboys(g,art,s,t);g.restore()
for(let i=0;i<2;i++){
let x=727+i*218,y=319,h=t-hit[i],tip=paintCowboys.tips?.[i]
if(['go','fake'].includes(s.phase)&&s.color&&h>1000&&typeof s.shots[i]!=='number'||s.color&&h<205&&h>=0){
g.save();g.translate(x,y);let c=g.createRadialGradient(-34,-53,3,0,0,108);c.addColorStop(0,'white');c.addColorStop(.26,colors[s.color][1]);c.addColorStop(.78,colors[s.color][1]);c.addColorStop(1,'#791836')
g.fillStyle=c;g.strokeStyle='#fff6cc';g.lineWidth=5;g.beginPath();g.ellipse(0,0,77,95,0,0,7);g.fill();g.stroke();g.restore()}
if(h>=130&&h<790){
let u=(h-130)/660;g.save();if(tip&&u<.15){g.strokeStyle='#fff9ab';g.lineWidth=12;g.beginPath();g.moveTo(tip.x,tip.y);g.lineTo(x,y);g.stroke()}
g.globalAlpha=1-u
for(let j=0;j<36;j++){let r=Math.sqrt(u)*(125+j%6*27);g.save();g.translate(x+r*Math.cos(j*4),y+r*Math.sin(j*4)+u*u*175);g.rotate(j+u*7);g.fillStyle=['#ffd540','#ff456c','#00ffe1','white'][j%4];g.fillRect(-6,-14,12,28);g.restore()}g.restore()}
}}
town.src='town.webp';art.src='cowboys.webp'
Promise.all([town.decode(),art.decode(),$('#monster').decode()]).then(()=>{let js=document.createElement('script');js.src='game.js';document.body.append(js);requestAnimationFrame(frame)}).catch(()=>{$('#hint').textContent='載入失敗';option('重新載入',()=>location.reload())})
