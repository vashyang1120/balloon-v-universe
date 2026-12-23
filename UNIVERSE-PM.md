# 遊戲宇宙 2.0 ｜ Integration Test 1
2026-12-23　總 PM 驗收工作台 · 隔離測試，未合併正式版

[線上展示，僅模擬分數](https://9f4b1a8a.balloon-v-universe-staging.pages.dev/play-first/?mode=B&entry=B&mock=1) · [讀取小劇場](https://b25eac5b.balloon-v-universe-staging.pages.dev/mini-games/?preview=loading&level=happy)

## 分工與交接
- A #56 · 1e7f5ee。Node 24、SQLite 同源服務，31 項測試通過。20 局真實計時自動觸控驗分通過。仍缺公開隔離 HTTPS 後端。禁止將本機服務公開轉送。
- B · 98b8719，從 #53 的 7ffc0c6 分支整合 A 和 D。入口 B 定案。5 局瀏覽器整合含同分、跨視窗授權、重送及返回。回報有內嵌圖片 CSP 警告，需真機再查。找回測試玩家需原裝置授權，尚未驗收現場換機便利性。
- C · [Test 4 互動模型](https://chatgpt.com/library?file_id=libfile_31d32002998c8191a08e5b9b3ea5c555&account_id=personal) · [工程包](https://chatgpt.com/library?file_id=libfile_aa63bbe9d1b08191b514a72796534b30&account_id=personal)。材質及 B2 魔法書待製作人視覺驗收。實機效能未測，暫不製作下一棟。
- D #55 · fece6b1 動畫，6a681d1 補 staging 測試。92 項規則通過。首次測試資源 4,518,320 bytes。排球目前只完成調查。細節見 REVISION1.md。

## 本機驗分
整合分支根目錄執行 node labs/play-first/backend-test1/start-integration.mjs ./play-first 。若使用 ZIP，解壓至可寫入目錄，從 A、B、D 同層執行 node A/run.mjs 。開啟 http://127.0.0.1:8789/play-first/?mode=B&entry=B 。只用虛構暱稱。結束按 Ctrl+C。SQLite 資料在工作目錄保存，勿提交。線上展示請勿輸入真實身分。
## 下次驗收
1. 開通獨立受控測試部署，再驗證線上認領、跨裝置及離線換人。
2. 實機平板測量首次載入、連續換人、返回與全螢幕。
3. 製作人檢查牆面、植栽、書頁金光與讀取追逐。未核准不發布。

## 工程檔案
[Universe-Integration-1.zip](https://chatgpt.com/library?file_id=libfile_45c3b7ed4e4081919d6f47785390107a&account_id=personal) · [魔法書影片](https://chatgpt.com/library?file_id=libfile_9c6b6b09a1ac8191bc90cd5a4b1f4bdb&account_id=personal)。私人檔案需原帳號存取。以上 ZIP 為本機工作包，後續 GitHub 文件及 staging 測試補件以分支為準。

## 2026-12-23 製作人複核 R2（優先於前述 R1）
- B 方案 B 符合現場需求方向，仍待實體平板及活動測試。
- D 取消蠍子與槌子大圖追逐，移除載入前的 CSS 浮動圖。保留進度條上方的原有逐格像素洞口和小槌，不變更遊戲內槌子。未來各小遊戲讀取畫面統一使用符合玩法的像素演出。舊 ZIP 與 GIF 僅供回溯。
- C 電腦視覺初步認可，待平板檢視。測試分支 dev/academy-t4-tablet，路徑 /mini-games/academy/。

## 2026-12-23 製作人驗收與工程 D MG-02 Test 1
- 美術 C Academy Test 4 材質版平板實測流暢。工程 D MG-01 讀取動畫 R2（1225e909）製作人確認 OK。
- MG-02 氣球排球獨立預覽 94ea549，https://9627551b.balloon-v-universe-staging.pages.dev/mini-games/volleyball/ 。歡樂版自動跑跳先得 3 分，經典版手動先得 5 分。本機 Chromium 兩種模式結算與重玩通過，待製作人試玩。分數暫不寫入，後續接入 B 選單與 A 雙難度分榜。未發布正式版。

## 2026-12-23 MG-02 氣球排球 Test 5 製作人驗收通過
- 工程 D 經典版集氣、主動預約、縮圈與流星殺球，以及美術 C 小V專屬立繪通過。基準 dev/mg02-volleyball-test5 @ 2cf6fd2aa03eeef47d94f8e73aefbf3f1903fca0。
- [驗收版](https://cf54be04.balloon-v-universe-staging.pages.dev/mini-games/volleyball/play?level=classic) 保留五分制，歡樂版維持原設定。練習和展示模式不得計入排名。
- 下一步由 B 接入快速遊玩選單、A 接入雙難度分榜。此次只記錄驗收，未合併或正式發布。

## Integration Test 2 · MG02 Test 6
整合基準 27df234、2cf6fd2。僅供獨立測試，待製作人驗收。
- A 雙模式隔離榜核對逐球帳，未進行物理重演。僅在本機測試 API，禁止視為正式可用的排名。
- B /play-first/?mock=1 先選遊戲與難度，再完成遊戲及模擬分榜。使用虛構暱稱。練習與預覽不送榜。
- C 專屬蠍子怪透明立繪。D 經典版毒蠍突襲、縮圈防禦及救球。直接測試 /mini-games/volleyball/play?level=classic&practice=defense。
