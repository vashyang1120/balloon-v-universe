// 氣球神槍手 · Test 2 — shared tablet, one attempt per player and round.
(() => {
  'use strict';
  const titles = ['神速拔槍','別被騙了','認清目標','搗蛋橘子怪','終極對決'];
  const colors = ['red','blue','yellow','green'];
  const names = {red:'紅',blue:'藍',yellow:'黃',green:'綠'};
  const teams = ['紅隊','藍隊'];
  const pick = list => list[Math.floor(Math.random()*list.length)];
  const jitter = (a,b) => Math.round(a+Math.random()*(b-a));
  const valid = Number.isFinite;
  let s, timeout, frame, generation=0, opened=0, pausedFrom;
  const paint = () => window.draw({...s, scores:[...s.scores], shots:[...s.shots], ready:[...s.ready], best:[...s.best]});
  function stop(){
    ++generation;
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
  }
  function after(ms, fn){
    const ticket = generation;
    timeout = setTimeout(() => {
      if(ticket!==generation) return;
      frame = requestAnimationFrame(() => {if(ticket===generation) fn()});
    },ms);
  }
  function reset(arena=false){
    stop();
    s={phase:'ready',round:1,arena:!!arena,champ:null,streak:0,limit:2500};
    newMatch();
  }
  function newMatch(){
    const rematch=s.phase==='end'&&s.arena&&s.winner===-1;
    Object.assign(s,{scores:[0,0], best:[null,null],ready:[false,false]});
    prepare(1,true,rematch);
  }
  function prepare(round,ready=false,rematch=false){
    stop();
    const target=pick(colors);
    Object.assign(s,{round,title:titles[round-1],target,color:null,monster:false,goAt:0,winner:null,shots:[null,null]});
    if(ready){
      s.ready=[false,false];
      s.phase='ready';
      s.headline='雙人準備';
      s.hint=rematch?'原班人馬，再戰一場！':s.arena && s.champ!==null ? teams[s.champ]+'守擂，另一邊換人！':'兩邊各按一次準備';
      paint();
    }else begin();
  }
  function instruction(){
    return s.round===3||s.round===5 ? '只打'+names[s.target]+'色氣球！' : '看到「射擊！」再按';
  }
  function begin(){
    // Never accept the second ready touch as a shot or punish its compatibility click.
    opened=performance.now()+320;
    const acts=[];
    if(s.round===2) acts.push('feint');
    if(s.round===3) acts.push('wrong');
    if(s.round===4) acts.push('monster');
    if(s.round===5) acts.push(...(Math.random()<.5?['monster','wrong']:['wrong','monster']));
    function wait(first){
      Object.assign(s,{phase:'wait',headline:first?'準備…':'等一下…',hint:instruction(),color:null,monster:false});
      paint();
      after(first?jitter(1500,2700):jitter(550,1450),()=> {
        if(!acts.length) return signal();
        const act=acts.shift();
        s.phase='fake';
        s.monster=act==='monster';
        s.color=act==='wrong'?pick(colors.filter(c=>c!==s.target)):null;
        s.headline=act==='monster'?'橘子怪！':act==='wrong'?'看顏色！':'嘿！';
        paint();
        after(jitter(600,950),()=>wait(false));
      });
    }
    if(s.round===5){s.phase='cinema';s.headline='終極對決';s.hint='';paint();after(2900,()=>{opened=performance.now()+320;wait(true)})}else wait(true);
  }
  function signal(){
    Object.assign(s,{phase:'go',color:s.target,monster:false,headline:'射擊！',hint:'快按！',goAt:performance.now()});
    paint();
    after(s.limit,settle);
  }
  function press(side,stamp){
    if(side!==0&&side!==1) return;
    if(s.phase==='ready'){
      if(s.ready[side])return;
      s.ready[side]=true;
      if(s.ready.every(Boolean))begin();
      else {s.hint='等待'+teams[1-side]+'準備';paint()}
      return;
    }
    if(!['wait','fake','go'].includes(s.phase)||s.shots[side]!==null) return;
    const now=performance.now();
    // DOMHighResTimeStamp or legacy WebKit epoch milliseconds.
    if(!valid(stamp)||stamp<=0) stamp=now;
    if(stamp>1e12) stamp-=performance.timeOrigin;
    stamp=Math.min(stamp,now);
    if(stamp<opened) return;
    if(s.phase!=='go'||stamp<s.goAt) s.shots[side]='early';
    else if(stamp-s.goAt>=s.limit) s.shots[side]='miss';
    else s.shots[side]=Math.round(stamp-s.goAt);
    if(s.shots.every(x=>x!==null))settle();
    else paint();
  }
  function settle(){
    stop();
    s.shots=s.shots.map((x,i)=>{
      if(valid(x))s.best[i]=Math.min(x,s.best[i]??Infinity);
      return x??'miss';
    });
    const [a,b]=s.shots;
    s.winner=-1;
    if(valid(a)&&valid(b)&&Math.abs(a-b)<=15){
      s.scores[0]++;s.scores[1]++;
      s.headline='同時命中！';s.hint='兩隊各得 1 分';
    }else if(valid(a)||valid(b)){
      s.winner=valid(a)&&(!valid(b)||a<b)?0:1;
      s.scores[s.winner]++;
      s.headline=teams[s.winner]+'得分！';
      s.hint='第 '+s.round+' 回合';
    }else{
      s.headline=a==='early'&&b==='early'?'都太早了！':'都沒命中！';
      s.hint='這回合不加分';
    }
    Object.assign(s,{phase:'result',color:null,monster:false});
    paint();
    after(s.winner<0?2350:3100,advance);
  }
  function advance(){
    if(s.round<5) return prepare(s.round+1);
    const [a,b]=s.scores;
    s.winner=a===b?-1:a>b?0:1;
    s.phase='end';
    s.headline=s.winner<0?'平手！':teams[s.winner]+'獲勝！';
    s.hint='再比一次？';
    if(s.arena){
      if(s.winner>=0){
        s.streak=s.winner===s.champ?s.streak+1:1;
        s.champ=s.winner;
        s.hint=teams[s.champ]+'連勝 '+s.streak+' 場，換人挑戰！';
      }else s.hint='原班人馬，再戰一場！';
    }
    paint();
  }
  function pause(){
    if(!['go','wait','fake','cinema','result'].includes(s.phase))return;
    pausedFrom=s.phase;
    stop();
    s.phase='paused';s.headline='暫停';s.hint='兩隊準備好再繼續';
    paint();
  }
  function resume(){
    if(s.phase!=='paused')return;
    if(pausedFrom==='result')advance();
    else prepare(s.round,true);
  }
  window.duel={press,reset,pause,resume,next(){if(s.phase==='end')newMatch()}};
  reset();
})();
// Isolated showcase. No scores stored or submitted.
if(new URLSearchParams(location.search).get('show')==='win'){
 const base={round:1,title:'勝利演出',scores:[0,0],ready:[false,false],best:[null,null],arena:false,shots:[null,null],hint:'按準備看演出',headline:'勝利演出',phase:'ready',winner:null}
 let running=false
 const start=()=>{if(running)return;running=true;let i=0
 function play(){draw({...base,phase:'wait',headline:'準備…',hint:'',winner:null})
 setTimeout(()=>draw({...base,phase:'result',winner:i,shots:i?[290,160]:[160,290],headline:i?'藍隊得分！':'紅隊得分！',hint:'勝利演出'}),920)
 setTimeout(()=>{i=1-i;play()},4400)}
 play()}
 window.duel={press:start,pause(){},resume(){},reset(){location.href=location.pathname}}
 draw(base)
}
