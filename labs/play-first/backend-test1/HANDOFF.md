# 工程 A → 總 PM、B、D

僅送審。子目錄 labs/play-first/backend-test1 自含執行服務，見 README、CONTRACT、examples.json、QA。B 與 D 只需 HTTP 與 adapter，不依賴資料表。

- 工程 B 參照 dev/universe-v2-play-first-ux-test1 @ 59fa893287511766d8edfff37c0e85c5a4f106eb 的 play-first/HANDOFF.md。替換同步 mock，按契約處理等待與換人。現有 root 只提供測試容器。整合頁需由隔離同源服務提供，不能直接從 GitHub Pages 呼叫本機，也不能將此測試授權帶入正式 SDK。
- 工程 D 參照 dev/universe-v2-mini-games-mg01-test1 @ 7565d0ff11f1fc9bb10b9ff7f2a673c858861704 的 mini-games/shared/session.js、HANDOFF、play.js。rules/ 逐檔保留該提交 mini-games/whack-a-mole/js 的九個純規則檔，verify.mjs 對照 play.js 的 happySchedule 和觸控擴張。D 更新時須同步規則與版本、錄製實際遊戲輸入重驗。未改 D 或 B 分支。
- 伺服器按 seed、模式、版本、經過時間、座標與輸入重算，可拒絕只改 score 的資料。seed 可見，無法證明人手操作、真實暫停、未自動產生操作或未預算排程。浮點邊界與低幀率可能引起差異。只適合測試榜，正式高分需評估伺服器即時事件、異常審核與版本相容性。離線重新整理會失去未送出的輸入，已送達的結果由 status 復原。
- 既有正式玩家規則不變。測試跨裝置原型由目的裝置顯示 pairId，可信舊裝置驗明目的後以 grant 產出 60 秒單次票，再由目的端提交；目的與玩家均受限。可用雙向 QR，須讓家長確認接收裝置，避免轉傳。此版只有 API，沒有正式發證或 QR 畫面。共用平板不應提供移轉按鈕。無舊裝置時可評估事前核發家長保管的復原卡，遺失時不得只憑暱稱頭像放行。無需兒童聯絡資料或密碼。
- SQLite 按玩家、訪客、局、成績、移轉票拆列。Bearer 與移轉票只存摘要，grant 由輪次憑證及綁定身分導出。認領使用 BEGIN IMMEDIATE 與唯一 run。切人刪除輪次，服務端保留公開成績。客戶端用 sessionStorage 供 reload，localStorage 僅廣播世代。此測試源須獨立，尚無正式 XSS 防護、HTTPS、安全 cookie、限流、跨節點資料庫或大榜壓測。公開榜僅測試暱稱頭像。正式化前要評估暱稱審核、列舉風險及資料最小化。
- 離線換人先清畫面，原頁記憶體保留僅供重送撤銷的憑證，連線恢復重試 nextPlayer。離線關頁無法保證即時伺服器撤銷，最遲靠閒置到期；凍結分頁也需恢復後重新驗證。正式共用裝置建議再加伺服器裝置輪次與強制閒置遮罩，實測 iPad、Android、背景計時及 BFCache。測試期間不要放入真實資料。
- 四款既有遊戲、冒險候選存檔和發獎均沒有接入本服務。沿用 Survey 1 規格，不能把問答年級聚合或派對島關卡直接送到 MG 榜。測試分數無 V 幣、稱號或正式存檔效力。
