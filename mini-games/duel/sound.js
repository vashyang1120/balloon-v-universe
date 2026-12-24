// MG05 audio. Keep events tied to transitions so repeated renders never replay a hit.
window.audioDuel=(()=>{
  const names=['west','heart','leak','boing','cheer','pop','bell'];
  const root=new URL('.',document.currentScript.src), assets={}, clips={}, beds={}, live=new Set();
  for(const n of names)assets[n]=fetch(new URL(n+'.mp3',root)).then(r=>r.arrayBuffer()).catch(()=>null);
  let ac,out,muted=false,current=null;
  function unlock(){
    try{
      if(!ac){
        ac=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
        const limiter=ac.createDynamicsCompressor();
        limiter.threshold.value=-10;limiter.ratio.value=5;limiter.knee.value=7;
        out=ac.createGain();out.gain.value=muted?0:1;out.connect(limiter);limiter.connect(ac.destination);
        for(const n of names)assets[n].then(bytes=>bytes&&ac.decodeAudioData(bytes)).then(buf=>{if(buf){clips[n]=buf;mix()}}).catch(()=>{});
      }
      if(ac.state!=='running')ac.resume().catch(()=>{});
    }catch{}
  }
  function play(n,level=1,rate=1,pan=0,delay=0,loop=false){
    if(!ac||!clips[n])return;
    const src=ac.createBufferSource(),gain=ac.createGain();
    src.buffer=clips[n];src.playbackRate.value=rate;src.loop=loop;
    gain.gain.value=level;src.connect(gain);
    if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;gain.connect(p);p.connect(out)}else gain.connect(out);
    live.add(src);src.onended=()=>live.delete(src);
    src.start(ac.currentTime+delay);return {src,gain};
  }
  function bed(n,level,rate){
    if(!beds[n]&&level)beds[n]=play(n,0,rate,0,0,true);
    if(beds[n]){let b=beds[n];b.gain.gain.setTargetAtTime(level,ac.currentTime,.045);b.src.playbackRate.setTargetAtTime(rate,ac.currentTime,.12)}
  }
  function mix(){
    if(!ac||!current)return;
    const {phase:p,round}=current;
    bed('west',({ready:.66,wait:.22,fake:.08,go:.015,cinema:.65,result:.43,end:.73})[p]||0,1);
    bed('heart',['wait','cinema'].includes(p)?.72:0,1.02+.08*round);
  }
  function change(s,prev){
    current=s;
    if(!ac)return;
    const p=s.phase;
    if(p!==prev?.phase){
      mix();
      if(p==='paused'){for(const src of live)if(!src.loop)src.stop();return}
      if(p==='fake') play('boing',.76,s.monster?.77:s.color?1.24:1);
      if(p==='go')play('bell',.93);
      if(p==='result'&&s.scores?.some((v,i)=>v>prev?.scores[i]))play('cheer',.38,1.16,0,.24);
      if(p==='result'&&s.winner>=0){play('boing',.24,2.1,0,.51);play('pop',.54,.66,0,1.36);play('bell',.28,1.7,0,2.2)}
      if(p==='end')play('cheer',.94,.97);
      if(p==='cinema')play('boing',.36,.55);
    }
    for(let i=0;i<2;i++){
      let shot=s.shots?.[i],pan=i?.44:-.44;
      if(p==='ready'&&s.ready?.[i]&&!prev?.ready?.[i])play('pop',.36,i?1.65:1.44,pan);
      if(shot==null||prev?.shots?.[i]!=null)continue;
      if(shot==='early')play('leak',.95,i?1.1:.92,pan);
      else if(typeof shot==='number'){play('pop',.94,i?1.08:.94,pan);play('pop',.18,.73,-pan,.085)}
      else if(shot==='miss')play('boing',.45,.69,pan);
    }
  }
  function mute(v){muted=!!v;if(out)out.gain.setTargetAtTime(muted?0:1,ac.currentTime,.014)}
  return {unlock,change,mute};
})();
