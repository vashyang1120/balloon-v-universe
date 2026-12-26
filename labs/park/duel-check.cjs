// Run the actual five-round game with a virtual clock, then audit its receipts.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const check=require('./rules.js')
const script=new vm.Script(fs.readFileSync(__dirname+'/event23/duel-score.js','utf8'))
let now=100,task,state,receipt
const window={draw:s=>state=s}
script.runInNewContext({window,performance:{now:()=>now},location:{origin:'http://localhost'},
 parent:{postMessage:d=>receipt=structuredClone(d)},cancelAnimationFrame(){},clearTimeout(){task=null},
 setTimeout(fn,ms){task=()=>{now+=ms;fn()}},requestAnimationFrame:fn=>fn()})
const press=window.duel.press
for(let i=0;i<100;i++){
 receipt=null;window.duel.reset();press(0,now);press(1,now)
 let shots=0
 for(let k=0;!receipt&&k<120;k++){
  if(state.phase==='go'){
   const t=now; now+=600
   press(0,t+200);press(1,t+[185,184,215,216,200][(i+shots)%5])
   shots++
  }else if(i%2===1&&state.phase==='wait'&&state.round===3){
   now+=360;press(0,now);press(1,now)
  }else task()
 }
 assert(receipt)
 assert.deepEqual(check(9,'duo',receipt.trace,receipt.scores),receipt.scores)
 if(i%2===0)assert.deepEqual(receipt.scores,[4,4])
 assert.throws(()=>check(9,'duo',receipt.trace,[6,0]))
}
console.log('PASS 100 matches / 500 rounds incl. early shots and 15ms boundaries')
