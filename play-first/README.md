# 氣球小V遊戲宇宙 2.0 · Play First UX Test 3
測試分支 dev/universe-v2-play-first-ux-test1，Draft PR #53。不得合併或發布。Test 2 基準 86b326030f09235947e1a5428c87b15c2b7edf2b。本版試玩頁 9f388dba6f388518bc1284fb67a353e63815b3a4。

## 開啟
從驗收 ZIP 解壓後，進入 play-first 目錄，使用 Node.js 24 執行 node serve.cjs，再開啟 http://127.0.0.1:8186/ 。原始碼及截圖皆可離線取得。遊戲使用同源 iframe，需要 HTTP，直接雙擊 HTML 無法載入 MG-01。雲端使用 /play-first/ 路徑。
- ?mode=B&entry=A 為現場首頁直接點 🌈 歡樂版 或 ⭐ 經典版。
- ?mode=B&entry=B 先點氣球打地鼠，再點一張玩法卡。entry 與首頁的 mode 是不同設定。工作人員可切換入口。
- 一般首頁點「迷你遊樂園」可看六張活動卡。MG-01 是實際 30 秒遊戲，其他遊戲仍為短互動示範。
- 第一次玩完以測試化名及六張圖之一保存。原分頁可用相同組合找回，也可用「星星」＋第一格貓咪。沒有真實驗證，不輸入私人資料。重整清除。
- 排名上方可切榜。未玩模式按「挑戰」直接進入該玩法。「再玩一次」只重玩剛結束的局別。選其他遊戲返回剛才的卡片頁，換人玩返回指定模式首頁。
- case=158、first、tie、empty、slow、retry、rank、review、late、taken、recover、claimed、expired、checkpoint。例 ?mode=B&entry=A&case=158 。測試均以本機模擬。empty 測試首筆上榜，切另一模式看空榜。late 在保存中換人。checkpoint 僅用於派對島示範。
## 測試
在 play-first 目錄安裝環境依賴 Node 24、Playwright 與 Chrome。分別執行 node qa.cjs、node records.cjs、node regression.cjs。node video.cjs 另需 Playwright 對應錄影執行檔。各腳本自行啟動本機伺服器，使用 8187 至 8190 連接埠。詳見 QA.md。

## 固定試玩網址
- https://4063b143.balloon-v-universe-staging.pages.dev/play-first/?mode=B&entry=A
- https://4063b143.balloon-v-universe-staging.pages.dev/play-first/?mode=B&entry=B

