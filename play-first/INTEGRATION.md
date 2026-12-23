# B · Play First Integration Test 1

此文件取代 UX Test 3 舊版交接。以 B 的 Universe-Play-First-Test3.zip、A 的 Backend Test 3 與 D 的 Test 3 Revision 1 建立。從交付包最外層執行 `node A/run.mjs`，瀏覽器開啟 http://127.0.0.1:8789/play-first/ 。只用虛構姓名與頭像。本版只有氣球打地鼠連接隔離後端，未接正式身分、獎勵或任何正式榜。

- 預設入口 B，選遊戲再選難度。載入失敗時可選模擬版，靜態預覽可直接用 `?mock=1`。模擬版不會送分，其他遊戲為舊互動原型。
- 由同源 /adapter.mjs 取回伺服器開局資料，經 D 的 register.js、MiniSession.start 送入實際遊戲。結算透過 settlementFromTicket 核對本局、提交輸入，驗分通過後才顯示認領畫面。按下暫不保存會放棄待領結果。排行榜採伺服器排名，同分並列，切榜不改本局。mock 亦按並列排名處理。
- 找回限跨裝置測試。新裝置完成一局選「玩過了」，輸入原化名與頭像，按找回並複製配對碼。原裝置保留已登入的頁面，透過「選其他遊戲」回首頁，選「工作人員」→「授權其他裝置」，貼上配對碼，再將短效授權碼於 60 秒內貼回新裝置。舊授權已清除時無法靠公開暱稱認領。
- `python B/sync.py` 由 D/mini-games 更新打地鼠資源至 B/play-first/mg01，僅限交付包目錄。更新前請保留既有 D 版本。
- 在具備 Playwright 與 Chromium 的環境，以 CHROME 指定執行檔，執行 `node B/real.cjs` 和 `node B/cross.cjs`，都使用暫時 SQLite。原 Test 3 的測試及文件僅屬前版記錄。

實測歡樂與經典各 30 秒，觸控產生 10 及 0 分，均由後端驗分並新建玩家、上榜、重新整理恢復、切榜、換人。每個頁面測到十次換人按鍵，其中只有第一次清除已授權帳號。另以多視窗重送、跨裝置授權與同分測試查核。啟動測試的 chromium 需要有效字型設定，軟體渲染器於 reload 曾回報內嵌 data:image 的 CSP 訊息，未影響名次與流程。未含正式玩家、公開 API、實機 iPad 或實機網路中斷驗收。
