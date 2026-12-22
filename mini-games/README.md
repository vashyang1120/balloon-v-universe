# Mini Games Framework Test 2 ｜ MG-01 氣球打地鼠

工程 D。Test 1 基準 7565d0ff11f1fc9bb10b9ff7f2a673c858861704，本次程式 73084bf25116480becf81138b95166aa53e90296。保留獨立分支與 Draft PR #55。未改 main、正式入口、Adventure、A/B/C 分支或正式玩家資料。

以 localhost 或 HTTPS 靜態伺服器提供 mini-games 目錄。比較頁 ?mode=B&level=compare。原版 ?level=classic，現場歡樂 ?mode=B。外部導入見 HANDOFF.md。滑鼠進入畫布後使用原版氣球槌，移出隱藏，觸控在落點揮擊。返回鍵或 Esc 暫停。

| 30 秒一局 | 原版挑戰 | 歡樂模式 |
|---|---|---|
| 普通目標 | 30 蠍子、12 橘子、8 尖刺 | 11 蠍子、5 橘子，中央先出 |
| 停留秒數 | 1.5／1.1／0.8 | 前四隻 2.25，後續 1.82，27 秒截斷 |
| 普通槌 | 蠍子 10，其餘爆槌 1.5 秒 | 普通目標 10，王 20 |
| 金槌 | 一般目標 10，王 20 | 一般目標 20，王 40 |
| 失手 | 保留原提醒 | 無扣分、無爆槌或對話 |
| 版本 | whack-a-mole-v0.1.4-test-1 | happy-test2 |

金環仍在 9–17、22–30 秒提供金槌，27 秒進王戰。點擊間隔 100ms，普通目標只能命中一次，王可連擊。歡樂模式九宮格由 1010 加寬至 1080，保留空格邊界 36 邏輯像素容錯。左欄只留分數、時間及槌子狀態。

## 重現

在本目錄執行 node whack-a-mole/tests/rules.test.js。Node 24、Chrome 與 playwright 套件可執行 node tests/browser.cjs、node tests/test2.cjs、node tests/host.cjs。截圖和錄影輸出到執行目錄。測試會以本地伺服器提供檔案。原始素材版本與每檔用途見 manifest.json。若需重新壓縮，安裝 sharp 後執行 node tests/pack.cjs，會先驗原檔 Git blob SHA。PNG 原檔只供重建，遊戲只請求 WebP 與原始 MP3。
