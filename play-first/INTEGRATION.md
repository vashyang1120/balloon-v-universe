# A 與 D 介面交接
## 工程 D
來源 PR #55，083588726cacc8c8ea530bb4638e1f7c3e039ed0。從工程 D 的 Test 2 交付核對並重用 register.js、session.js、遊戲核心、WebP 與音效，保留其 Git blob。測試分支 play-first/mg01/ 單獨提供同源整合副本。僅在副本 whack-a-mole/play.js 統一名稱，沿用 D 的 panel 和讀取進度，暫停畫面可繼續或送 exit。未改碰撞、排程、規則或計分。D 的音訊可能需第一次觸控才解鎖。
- registerWhack 綁定 registerGame。選玩法後才建立 iframe，await loader 後 start 一次。重玩採全新掛載。D 內的返回、Esc、切分頁與宿主返回都走 D 暫停，不疊加 B 的確認視窗。
- B 記錄 start 的外部 runId、modeId、rulesVersion，核對當前局與事件來源。完成後直接使用 D 完成事件中的本次分數，作為不可信的試玩展示資料。重新開局及換人會撤銷舊事件上下文。D 不負責 B 的暱稱及榜單。
## 工程 A
核對 dev/universe-v2-play-first-backend-test1 的 a3e05a2048d0747fff5ee6b853035e4c42ec71e4，Contract v0.2。v0.3 尚待交付。未連接真實或隔離 Worker。
- gameId 為 whack-a-mole。happy 對應 happy-test2。classic 對應 whack-a-mole-v0.1.4-test-1。start/replay 傳入三個欄位。以三者組合僅供本機分區，未指定正式 boardId。
- 模擬資料採 guest、start/replay、finish、create/recover、claim、rank、skip、next。舊版 evidence 暫只在本機產生。正式須改用 A 的種子、localEvidence 重算、授權 proof、憑證保管及可信收據。未驗證不得發獎。
- 本次結果及榜單查詢分離。otherBoard 是測試用另一榜查詢，v0.3 需定義正式查詢方式。切榜不呼叫 claim，不改 run.level、score、個人最高或重玩目的地。等待中的回應以 epoch、局物件和查詢序號過濾。無紀錄用 null，實際 0 分可保存。模擬榜單為本人與虛構對手，無跨裝置同步。依 v0.2 同分先取得者在前，名次遞增，分差為 0。保留個人前後各一列與前三名顯示。
- 本機 grant 僅同輪重用。換人撤銷，清畫面、排序、暱稱、頭像、guestBest、待認領與當局結果。保留模擬帳號資料供本分頁找回。已登入不重問。離線重試查 status 再用原局重送。保留等待確認與讀榜重試情境。

