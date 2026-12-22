# Mini Games Framework Test 3 ｜ MG-01 氣球打地鼠

工程 D。Test 2 基準 083588726cacc8c8ea530bb4638e1f7c3e039ed0，本次程式 2abff6f69d40b4f35555192c5e8bb90d9bd862da。保留獨立分支與 Draft PR #55。未改 main、正式入口、Adventure、A/B/C 分支或正式玩家資料。

以 localhost 或 HTTPS 靜態伺服器提供 mini-games 目錄。比較頁 ?mode=B&level=compare。⭐ 經典版 ?level=classic，🌈 歡樂版 ?mode=B&level=happy。外部導入見 HANDOFF.md。滑鼠進入畫布後使用原版氣球槌，移出隱藏，觸控在落點揮擊。返回鍵或 Esc 暫停。

| 30 秒一局 | ⭐ 經典版 | 🌈 歡樂版 |
|---|---|---|
| 普通目標 | 30 蠍子、12 橘子、8 尖刺 | 11 蠍子、5 橘子，中央先出 |
| 停留秒數 | 1.5／1.1／0.8 | 前四隻 2.25，後續 1.82，27 秒截斷 |
| 普通槌 | 蠍子 10，其餘爆槌 1.5 秒 | 普通目標 10，王 20 |
| 金槌 | 一般目標 10，王 20 | 一般目標 20，王 40 |
| 失手 | 保留原提醒 | 無扣分、無爆槌或對話 |
| 版本 | whack-a-mole-v0.1.4-test-1 | happy-test2 |

金環仍在 9–17、22–30 秒提供金槌，27 秒進王戰。點擊間隔 100ms，普通目標只能命中一次，王可連擊。歡樂模式九宮格由 1010 加寬至 1080，保留空格邊界 36 邏輯像素容錯。左欄只留分數、時間及槌子狀態。

## 共用模組

shared/loading.js 由 data-game 選設定，沿用派對島深紫星空、金色進度條、九洞探頭及揮擊動畫，使用已快取的蠍子與槌子原圖。index.html 先提供背景、圖像和故事。百分比採必要工作項目計數，14 個依賴腳本與 17 張首幀圖，未按位元組加權。音訊及三張後段圖不阻塞遊戲。正常模式每 8.5 秒才更換文案，不等待整輪。MG-02 僅預留文案，沒有可玩入口。

預覽 ?preview=loading&level=happy 或 ?preview=loading&level=classic 採 18 秒模擬循環，可凍結動畫、切換文案。正式遊戲不使用預覽時間。指定難度自動開始，比較頁才選難度。shared/menu.js 管理繼續、重開、音樂音效及離開。右上返回直接進兩選項確認。

## 重現

在本目錄執行 node whack-a-mole/tests/rules.test.js。Node 24、Chrome 與 playwright 套件可執行 node tests/browser.cjs、node tests/test2.cjs、node tests/host.cjs。截圖和錄影輸出到執行目錄。測試會以本地伺服器提供檔案。原始素材版本與每檔用途見 manifest.json。若需重新壓縮，安裝 sharp 後執行 node tests/pack.cjs，會先驗原檔 Git blob SHA。PNG 原檔只供重建，遊戲只請求 WebP 與原始 MP3。
