// v0.3.0 正式成績／排行榜／V幣／管理審核（全部用「假 Firebase」本機模擬；不是真實資料庫，也不是正式環境）
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { app, req, baseEnv, fakeServiceAccount, ORIGIN, newRsaKey, staticJwks, makeIdToken, ADMIN_UID } from "./helpers.js";
import { createFakeRtdb } from "./fake-rtdb.js";
import { _resetMemoryLimiter } from "../src/middleware/rate-limit.js";
import { getQuizDailyChallengeForDate, QUIZ_GRADE_KEYS, QUIZ_SUBJECT_KEYS } from "../src/launch/quiz-rules.js";
import { getTetrisDailyChallengeForDate } from "../src/launch/game-rules.js";
import { RHYTHM_SONGS } from "../src/launch/rhythm-songs.js";
import { taipeiDateKey } from "../src/utils/ids.js";

const sa = await fakeServiceAccount();
const key = await newRsaKey("kid-launch");
const ON = { SCORES_ENABLED: "on", REWARDS_ENABLED: "on" };
beforeEach(() => _resetMemoryLimiter());

function setup(extraEnv = ON, startMs = Date.now()) {
  const db = createFakeRtdb();
  const clock = { t: startMs };
  const a = app({ fetch: db.fetch, now: () => clock.t, jwks: staticJwks(key) });
  const env = baseEnv({ FIREBASE_SERVICE_ACCOUNT_JSON: sa.json, ADMIN_UIDS: ADMIN_UID, ...extraEnv });
  let n = 0;
  const call = async (method, path, body, headers = {}) => {
    const h = { origin: ORIGIN, "cf-connecting-ip": `10.9.${Math.floor(n / 250)}.${(n++ % 250) + 1}`, ...headers };
    const init = { method, headers: h };
    if (body !== undefined) { init.body = JSON.stringify(body); h["content-type"] = "application/json"; }
    const res = await a.fetch(req(path, init), env);
    const text = await res.text();
    let parsed = null;
    try { parsed = text ? JSON.parse(text) : null; } catch { parsed = text; }
    return { status: res.status, body: parsed, headers: res.headers, text };
  };
  const admin = async (method, path, body) => call(method, path, body, { authorization: "Bearer " + (await makeIdToken(key)) });
  return { db, call, clock, admin };
}
const rid = () => crypto.randomUUID();
async function newPlayer(call, name, avatar = "boy1") {
  const r = await call("POST", "/v1/players", { displayId: name, baseAvatarKey: avatar, createRequestId: rid() });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data.player.playerId;
}
async function session(call, playerId, gameId, gameVersion = "test-1") {
  const r = await call("POST", "/v1/sessions", { playerId, gameId, gameVersion });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data.sessionId;
}
function submitBody(playerId, gameId, sessionId, scoreData, submissionId = rid(), gameVersion = "test-1") {
  return { schemaVersion: 1, submissionId, sessionId, playerId, gameId, gameVersion, mode: "production", scoreData };
}
/** 開一場、等 ms、提交 */
async function play(env, playerId, gameId, scoreData, waitMs, opts = {}) {
  const sid = await session(env.call, playerId, gameId);
  env.clock.t += waitMs;
  const body = submitBody(playerId, gameId, sid, scoreData, opts.submissionId);
  const r = await env.call("POST", "/v1/scores", body);
  return { r, body, sid };
}
const TETRIS_OK = { score: 2400, level: 2, lines: 12, peakCombo: 3, difficulty: "normal" };   // 滿足所有方塊今日挑戰條件
function rhythmData(songId = "song005", difficulty = "normal", perfectRatio = 0.9) {
  const total = RHYTHM_SONGS[songId].notes[difficulty];
  const perfect = Math.floor(total * perfectRatio), good = total - perfect - 2, miss = 2;
  const acc = Math.round((perfect + good * 0.5) / total * 100);
  const grade = acc >= 95 ? "S" : acc >= 88 ? "A+" : acc >= 80 ? "A" : acc >= 68 ? "B" : acc >= 55 ? "C" : acc >= 40 ? "D" : "E";
  return { songId, difficulty, score: perfect * 300 + good * 150 + 100, maxCombo: Math.min(60, perfect + good), perfect, good, miss, accuracy: acc, grade };
}
function quizData(gradeBand, subject, correct = 8) {
  // 依原版：連續答對；這裡用「前 correct 題全對、後面全錯」
  let score = 0; for (let k = 1; k <= correct; k++) score += 100 + Math.min((k - 1) * 10, 50);
  return { gradeBand, subject, score, correctCount: correct, totalQuestions: 10, maxCombo: correct, accuracy: Number((correct / 10).toFixed(4)), timeUsedTotal: 42000 };
}
const advData = (extra = {}) => ({ continentId: 1, total: 7350, rank: "B", scoreVersion: "adventure-score-v2-test", complete: true, bossDefeated: true,
  parts: { collect: 2500, explore: 1500, combat: 1600, survival: 1000, efficiency: 700 }, chainBonus: 50,
  stages: ["1-1", "1-2b", "1-3", "2-1", "2-2", "2-3", "2-4"], stageClearSec: { "1-1": 40, "1-2b": 35, "1-3": 50, "2-1": 30, "2-2": 40, "2-3": 45, "2-4": 50 }, ...extra });
import {parkModes} from '../src/launch/park.js'
test("3D shared scores, wallet and activity",async()=>{
 const origin="https://balloon-v-universe.sunlitgnat34.chatgpt.site"
 const e=setup({...ON,ALLOWED_ORIGINS:ORIGIN+","+origin},Date.now())
 const a=await newPlayer(e.call,"星星"), b=await newPlayer(e.call,"月亮")
 const get=async path=>(await e.call("GET","/v1/"+path,undefined,{origin})).body.data
 assert.equal(Object.keys((await get("leaderboards")).games).length,9)
 const runs=[["tetris","total",TETRIS_OK],["quiz","low",quizData("low","math")],["rhythm","song005--normal",rhythmData()],["adventure","continent-1",advData()],["adventure","continent-2",advData({continentId:2,stages:[1,2,3,4,5,6].map(i=>"3-"+i),stageClearSec:Object.fromEntries([1,2,3,4,5,6].map(i=>["3-"+i,80])),scoreVersion:"island-2-v2"})]]
 for(const [g,modes] of Object.entries(parkModes))for(const mode of modes)for(const side of mode.startsWith("duo")?[1,2]:[1])runs.push([g,mode,{side,mode,score:side===1?651:328}])
 let flip=false
 for(const [g,m,d] of runs){
  if(d.side===1)flip=!flip
  const p=(d.side===2?flip:!flip)&&d.side?b:a
  const {r,body}=await play(e,p,g,d,360000)
  assert.equal(r.body.data?.status,"accepted",JSON.stringify(r.body))
  const again=await e.call("POST","/v1/scores",body)
  assert.equal(again.body.data.replayed,true)
  const rows=(await get("leaderboards/"+g+"/"+m)).rows
  let row=rows.find(x=>x.playerId===p);assert.ok(row,g+m)
  if(g!=="quiz")assert.equal(row.score,d.score??d.total)
  if(d.side)assert.equal(row.rank,d.side)
 }
 e.clock.t=Date.now();const act=await e.admin("GET","/v1/admin/activity?from="+taipeiDateKey(new Date())+"&to="+taipeiDateKey(new Date(Date.now()+86400000)))
 assert.equal(act.status,200,JSON.stringify(act.body).slice(0,160)); const rows=act.body.data.rows.filter(x=>x.kind==="completed")
 assert.equal(rows.length,runs.length)
 for(const x of rows)assert.ok((await get("leaderboards/"+x.gameId+"/"+x.boardId)).rows.some(y=>y.playerId===x.playerId&&(x.gameId==="quiz"||y.score===x.score)))
 assert.equal(e.db.get("wallets/"+b).balance,30)
 assert.ok(e.db.get("wallets/"+a).balance>=30)
 const overview=await e.admin("GET","/v1/admin/players/"+a+"/overview")
 assert.equal(new Set(overview.body.data.bests.map(x=>x.gameId)).size,9)
 assert.equal(overview.body.data.wallet.balance,e.db.get("wallets/"+a).balance)
 const guest=await e.call("POST","/v1/sessions",{mode:"guest",gameVersion:"test-1",gameId:"pop"})
 e.clock.t+=30000
 const payload=submitBody(a,"pop",guest.body.data.sessionId,{score:101,side:1,mode:"happy"})
 assert.equal((await e.call("POST","/v1/scores",payload)).body.data.status,"accepted")
 assert.ok((await e.call("POST","/v1/scores",{...payload,playerId:b,submissionId:rid()})).status>=400)
 console.log("Matched completed records",rows.length)
})
