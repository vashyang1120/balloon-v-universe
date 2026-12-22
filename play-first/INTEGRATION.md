# 工程 A / D 對接
## 工程 A
已讀 f397ef3c6009f88550224e102f2b223975f3b948 的 labs/play-first/CONTRACT.md、mock.json、HANDOFF.md。index.html 中 simulator() 提供非同步 call(op, body, bearer)，request() 以 epoch 隔離延遲回應。guest 後 start 或 replay 以新 requestId 開局。冒險示範為 island 1，迷你遊戲用 mini/demo。finish 僅傳 runId 與 evidence 參照。本機 evidence() 存展示分數，絕不可視為可信憑證。
- create / recover 帶 displayId、baseAvatarKey 與 runId，recover 的 demo proof 只模擬成功或失敗。正式需取得真實核驗證明。頭像採既有六款，lab 僅兩款。grant 保留同一輪；跨局自動認領是假設，需 v0.2 確認。
- claim 使用 runId、grant，重送同一收據。暫時失敗先 status 再重送，最多三次。rank 失敗僅讀榜。pending_review 由延時模擬輪詢，未確認不顯示排名。CONFLICT、EXPIRED 停止認領並清除。skip 不入帳。next 立即清空 UI、撤銷工作階段，異步回應也要通過 epoch 檢查。真實 v0.2 需處理撤銷離線佇列、跨裝置競態與最後拒絕狀態。
- rows 和 me 遵守 rank、score、mine。podium、gap、previous、展示暱稱與頭像是 B 的展示擴充，需 A 提供或由 adapter 補全。榜為本機虛構對手加自己；換人後不顯示舊玩家。先比個人最高，同分共用名次再跳號。guest preview 僅試算。checkpoint 的 board 為 null，無名次。正式榜別、獎勵、分數、時間、證據都交由 A。此版不發 HTTP。
## 工程 D
已讀分支 dev/universe-v2-mini-games-mg01-test1，shared/session.js 核對 7565d0ff11f1fc9bb10b9ff7f2a673c858861704。測試注入同檔 MiniSession 搭配替身渲染器，執行 happy、classic 的 start、pause、resume、finish、再開局及 dispose。未載入原遊戲畫布與音訊。
- registerGame('whack-a-mole', async ({root,send,modeId,fullscreen})=>port)。loader 建立掛載點與資源，回傳 start(modeId)、pause()、resume()、nextPlayer()、dispose()、fullscreen(bool)。全螢幕由宿主控制。離場請先送 exit 要求宿主暫停，確認後 dispose，再玩由宿主重新掛載。
- 以 send 送 MiniSession 的 start/replay 建立外部 run 對應。finish 需 completed、非負整數 score 與相同 runId，只採一次，忽略舊 instance。skip/exit 暫停，next 清空。外部 gameId=whack-a-mole，modeId=classic/happy；本機分榜 whack-a-mole-classic / whack-a-mole-happy。正式版還需 boardId、rulesVersion、可信重播驗證。localEvidence 與展示分數不能送正式 claim。

