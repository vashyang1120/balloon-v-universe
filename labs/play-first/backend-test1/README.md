# Play First Backend Test 1 · 工程 A

2026-12-23，僅供隔離測試。從 Survey 1 f397ef3c6009f88550224e102f2b223975f3b948 建立，與當時 main f1d46c8e60332b810f1749419f78ca5b97d79825 比較無落後提交。此目錄獨立於舊 lab，不使用舊 token、狀態列或 Worker。只註冊 MG-01。沒有部署指令、Firebase、正式帳號或發獎路徑。

## 執行

從 repo 根目錄使用 Node 24.14.0。服務與 HTTP 測試無第三方依賴。node:sqlite 可能顯示實驗提示。

```sh
cd labs/play-first/backend-test1
node server.mjs
```

開啟 http://127.0.0.1:8789/ 。根頁是同源測試容器，無正式 UI。於該頁開發者工具執行以下範例。僅使用測試暱稱，重新執行請換暱稱。中途重新整理後重新 import 並建立 adapter，直接 call('status')。

```js
const {playFirst}=await import('/adapter.mjs')
const api=playFirst({onState:console.log,onClear:()=>document.querySelector('main').replaceChildren()})
await api.call('guest')
const r=await api.call('start',{gameId:'whack-a-mole',modeId:'happy',rulesVersion:'happy-test1',requestId:crypto.randomUUID()})
await new Promise(resolve=>setTimeout(resolve,30100))
const result=await api.call('finish',{gameId:r.gameId,modeId:r.modeId,rulesVersion:r.rulesVersion,
  runId:r.runId,score:0,hitCount:0,missCount:0,combo:0,duration:30,completed:true,
  localEvidence:{seed:r.seed,inputs:[]}})
console.log(result)
await api.call('create',{displayId:'測試甲',baseAvatarKey:'cat1'})
await api.call('claim')
console.log(await api.call('leaderboard'))
await api.nextPlayer()
```

第二個終端在同一目錄執行以下測試。每次建立獨立暫存資料庫，不修改手動驗收資料。

```sh
node --test ../test.mjs http.test.mjs
node smoke.mjs
# 瀏覽器測試需另有 Playwright 可由 require 解析，並安裝 Chrome
node --test browser.test.mjs
```

PF_PORT 預設 8789，PF_IDLE_MS 預設 120000，PF_PENDING_MS 預設 1800000，均由啟動環境設定。手動測試 db 固定為啟動目錄 pf-test1.sqlite，含 WAL，已忽略。停止後從原工作目錄再啟動可沿用，換空白工作目錄並以絕對路徑啟動可隔離另一批。禁止使用正式資料。服務限制 loopback、同源 JSON、128 KiB body，不可公開轉送。

[契約與接線](CONTRACT.md) · [兩模式資料](examples.json) · [驗證紀錄](QA.md) · [交接與決策](HANDOFF.md) · [版本](CHANGELOG.md)
