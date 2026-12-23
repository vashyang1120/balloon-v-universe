# 工程 A Backend Test 3 • 同源整合

承接 PR #56 Backend Test 2 的 v0.3，留用原 SQLite 結構、計分與伺服器驗分規則。限本機虛構玩家。

從 Node 24 專案根目錄執行：

```sh
node labs/play-first/backend-test1/start-integration.mjs ./play-first
```

亦可在 A、B、D 並列交付包的上層執行 `node A/run.mjs`。開啟 http://127.0.0.1:8789/play-first/?mode=B&entry=B ，遊戲、介面與 /adapter.mjs 同源，API 為 POST /v2/play-first/{op}。如需隔離多個測試批次，指定 PF_TEST_DB 為新的本機 SQLite 路徑，PF_PORT 改埠號。預設從工作目錄開啟 pf-test1.sqlite，請在空白目錄開始。不可放入公開的前端靜態路徑。不要輸入真實玩家資料。

API 延續 CONTRACT.md。新增 api.active()、hasGrant() 及 pairId()。找回既有測試玩家需在已授權分頁為目的 pairId 呼叫 transfer，再於目的端以 60 秒內 proof 執行 recover。不可僅用公開暱稱頭像認領。開局前先 await api.call('start', ...) 取得 r，呼叫 D 的 port.start(r.modeId,r)。結算使用 await api.call('finish',settlementFromTicket(r,d))。d 為當局未受信任的 finish 事件；D Test 3 原版即使帶伺服器票仍標 mock，故此轉接器驗證整組 runId、版本、難度及原始 seed，明確 ticketed:false 直接拒收。後端仍逐擊重算，禁止替換局號或回填未持票試玩的成績。

## 驗收

從本文所在目錄執行，需安裝 Playwright 和 Chrome，可用 PF_CHROMIUM 指定 Chromium 路徑。

```sh
node --test ../test.mjs http.test.mjs modes.test.mjs browser.test.mjs integration.test.mjs
node d-rules.cjs
node integration-d.mjs
```

第三條也接受 D 的 mini-games 資料夾路徑。31/31 與 92/92 通過。Chromium 同源 20 個遊戲 iframe、各模式各 10 局，使用真實 30 秒遊戲時鐘及自動觸控事件，無改分、無跳結算。20 局全部經 HTTP 驗分、建立虛構身分、認領、上榜、撤銷，兩榜各 10 人。使用暫存記憶體 SQLite，重啟持久化另由 HTTP 回歸測試覆蓋。本測試單獨驗 A+D，B 的實際操作另行驗收。

## 雲端

現有 wrangler.jsonc 的共用 staging API 僅允許 https://balloon-v-universe-staging.pages.dev 。本測試後端與該 Worker 獨立，拒絕外部 Origin；未更改正式或既有 staging、Firebase、Pages 或 CORS。此環境未提供 Cloudflare 帳戶連線、CLI 設定或部署憑證。Node 同步 SQLite 交易及驗分器 node:vm 不能原封部署成 D1。公開 HTTPS 測試仍需獨立具持久磁碟的隔離 Node 測試服務或另行移植至 Worker，並配合服務端存取控制、限流、精確來源與 adapter 驗證。不可公開轉送現有 loopback 服務。
