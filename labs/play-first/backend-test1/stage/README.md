# Play First Test 8 獨立測試 Worker

此目錄只供封閉測試，與既有 Pages、正式或預備環境的 Worker、玩家、錢包及排名皆不共用。從專案根目錄執行以下指令，使用 Node 24。需同一份整合分支上的 play-first 與 mini-games/volleyball。

```sh
cd labs/play-first/backend-test1/stage
node build.mjs
npx --yes wrangler@4.50.0 dev --local --ip 127.0.0.1 --port 8787
```

開啟 http://127.0.0.1:8787/play-first/ ，不要加 mock=1。另一個終端在同一目錄執行以下檢查。smoke 僅接受回送位址，用合成玩家與測試成績寫入本機 SQLite，等待打地鼠實際 30 秒結算時間。若要隔離每輪測試，在 dev 加入 --persist-to 並指定新的空目錄。

```sh
node smoke.mjs
npx --yes wrangler@4.50.0 deploy --dry-run --outdir .generated/check
```

build.mjs 也接受兩個依序指定的來源目錄，分別是 play-first 和 mini-games/volleyball。它取用現有的賽局規則與資料庫邏輯，把 Node 專用的 sqlite 和 VM 載入方式換成 Durable Object SQL 與靜態規則模組。每次重建都覆寫 .generated，該目錄不入庫。SQL 橋接只適用目前的固定陳述式與交易型態，變更 store 或 rules 後須重跑兩組測試。測試版保留 Test 7 的排球規則版本。

## 雲端交接

預設 PF_ORIGIN 為空，拒絕所有遠端請求。先核對測試帳戶、專用 Worker 名稱尚未被其他專案使用、儲存與費用限制、Access 限制及測後清除計畫。僅在授權的隔離帳戶設定自己的 workers.dev 精確來源，無尾斜線。預先設定存取限制後才開放測試。下列指令會建立或更新專用 Worker，請將 ACCOUNT 改成實際子網域。

```sh
npx --yes wrangler@4.50.0 deploy --var 'PF_ENV:playfirst-test8' --var 'PF_ORIGIN:https://balloon-v-playfirst-test8.ACCOUNT.workers.dev'
```

此 Worker 自行提供遊戲頁和 /v2/play-first/ API，單獨發布靜態頁無法啟用 SQLite。請用該 Worker 的 /play-first/ 進行驗收。無跨站放行、無正式伺服器回退。Access 控管需另外設定，Origin 檢查不能代替身分驗證。僅可用測試化名，排球依客戶端逐分資料核算，無法獨立證明每球。單一 SQLite Durable Object 供少量測試，沒有資料自動清除排程。切換玩家會撤銷工作階段，已登記的成績仍保留。本機測試與 dry-run 均不能證明雲端已部署。
