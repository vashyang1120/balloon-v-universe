# 氣球小V遊戲宇宙 2.0 · Play First UX Test 2
工程 B，Draft PR #53。只供試玩。Test 1 可回溯至 59fa893287511766d8edfff37c0e85c5a4f106eb。Test 2 頁面提交 6857632ef47cbae052eaea4253a915291e8bd8d7。

## 試玩
- 開啟 /play-first/ 或離線開啟 index.html。現場入口 /play-first/?mode=B。右上快速切換供測試，跨模式先重置。正式版預計由工作人員控制。迷你遊樂園和更多遊戲只切換卡片，不改變現場換人時的預設首頁。
- 點主遊戲一次，依提示答對五次。每次錯誤扣 40，最低 100。四大遊戲、五個迷你遊戲全為短版點選原型。打地鼠敲蠍子。原版和歡樂版只示範分榜與介面，沒有導入工程 D 的正式 30 秒玩法。
- 第一次填化名及頭像後自動保存並顯示榜單。再玩或換遊戲沿用身分。下一位後可用「星星」＋第一格貓咪，或本頁之前保存過的組合測試找回。僅供模擬，請勿填真實資料。關閉或重整清空。
- 破紀錄測法為第一局先點錯一次再答對五次，第二局全對，第三局再點錯一次。可看到 460 → 500 → 460，以及 500 的個人最佳。
- 工作人員選單切換結算情境及打地鼠版本。參數 level=classic 或 happy。case 可用 first、158、tie、slow、retry、rank、review、late、taken、recover、claimed、expired、checkpoint。例 /play-first/?mode=B&case=158 。checkpoint 僅派對島生效。late 在顯示保存中時點下一位。
- 本機檔案自含所有素材。CSP connect-src 'none'。沒有正式登入、獎勵或資料庫操作。staging 僅複製 index.html。
## 自驗
Node 24、Playwright 套件、Chrome 159。於本目錄執行 node qa.cjs 和 node records.cjs。session.js 為工程 D 的原始測試依賴，僅 records.cjs 動態注入。截圖存入 shots。驗收說明見 HANDOFF.md、INTEGRATION.md。

