import {versions,simulate} from './verify.mjs'
export function startBody(modeId='happy',requestId=crypto.randomUUID()){
  return {gameId:'whack-a-mole',modeId,rulesVersion:versions[modeId],requestId}
}
export function finishBody({gameId,modeId,rulesVersion,runId,seed},inputs=[[1,800,450,'touch']]){
  return {gameId,modeId,rulesVersion,runId,...simulate(modeId,seed,inputs),localEvidence:{seed,inputs}}
}
export const profile=n=>({displayId:'測試'+n,baseAvatarKey:'cat1'})
export async function post(url,op,body={},token){
  const r=await fetch(url+'/v2/play-first/'+op,{method:'POST',headers:{'Content-Type':'application/json',
    ...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)})
  const data=await r.json()
  if(!r.ok)throw Object.assign(new Error(data.code),data)
  return data
}
