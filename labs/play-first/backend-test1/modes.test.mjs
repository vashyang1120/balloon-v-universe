import test from 'node:test'
import assert from 'node:assert/strict'
import {reference} from './d-reference.mjs'
import {simulate,versions} from './verify.mjs'
import {fromMini,settlement} from './adapter.mjs'

for(const mode of ['happy','classic'])test('D play.js vs A: '+mode+' 40 seeds with and without gold',()=>{
  for(let seed=123400;seed<123440;seed++)for(const gold of [false,true]){
    const d=reference(mode,seed)
    const actions=d.targets.map(x=>[x.s+.16,x.hole]).filter(([t])=>t<27)
    if(gold)for(const ring of d.rings)actions.push([ring.from+.04,ring.hole])
    actions.push([27.5,4],[27.52,4],[28.4,4])
    for(const a of actions.sort((a,b)=>a[0]-b[0]))d.hit(...a)
    const {localEvidence,...stats}=d.result()
    assert.deepEqual(simulate(mode,seed,localEvidence.inputs),stats)
    if(mode==='happy'){
      assert.equal(d.targets.length,16)
      assert.equal(d.targets.filter(x=>x.type==='orange').length,5)
      assert.ok(d.targets.every(x=>['orange','scorpion'].includes(x.type)))
      assert.equal(stats.missCount,0)
    }
  }
})
test('orange, gold orange, boss, gold boss, wide hit and classic break',()=>{
  for(const gold of [false,true]){
    const d=reference('happy',123456)
    d.hit(1,4,-210) // extended reach
    assert.equal(d.result().score,10)
    if(gold)d.hit(9.2,d.rings[0].hole)
    const orange=d.targets[7]
    d.hit(orange.s+.2,orange.hole)
    assert.equal(d.result().score,gold?30:20)
    if(gold)d.hit(22.2,d.rings[1].hole)
    d.hit(28,4)
    assert.equal(d.result().score,gold?70:40)
    assert.equal(simulate('happy',123456,d.result().localEvidence.inputs).score,gold?70:40)
  }
  const d=reference('classic',123456)
  d.hit(28,4)
  assert.equal(d.result().missCount,1)
  assert.equal(d.result().score,0)
})
test('D adapter never treats B as a difficulty',()=>{
  assert.throws(()=>fromMini({mode:'B'}),/RULES/)
  assert.equal(fromMini({mode:'classic'}).modeId,'classic')
  const r={gameId:'whack-a-mole',modeId:'happy',boardId:'happy',rulesVersion:versions.happy,runId:'a',seed:123456}
  const d={...r,...reference('happy',r.seed).result()}
  assert.equal(settlement(r,d).boardId,'happy')
  assert.throws(()=>settlement(r,{...d,modeId:'classic'}),/BINDING/)
})
