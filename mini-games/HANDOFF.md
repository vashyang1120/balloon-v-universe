# 工程 D → A、B ｜ 試玩介面

核對工程 A f397ef3c6009f88550224e102f2b223975f3b948 的 labs/play-first/README.md、CONTRACT.md、mock.json、HANDOFF.md，及工程 B 59fa893287511766d8edfff37c0e85c5a4f106eb 的 play-first/index.html。下列為待協商擴充，不能送進正式 API。

共用 shared/session.js 由 adapter 提供 load/home/start/frame/pause/resume/end/dispose。宿主可注入 send，現以 window.addEventListener('mini-game', e => console.log(e.detail)) 觀察。局內僅保留一筆本局。miniSession.getScore() 回傳副本，restart() 開新 run，home() 離開，nextPlayer() 重置，dispose() 結束生命週期。其他遊戲暫回本機封面，未接舊宇宙。

- start / replay 帶唯一 requestId、模擬 runId、gameId=whack-a-mole、modeId=classic 或 happy、boardId=modeId、rulesVersion。榜鍵至少含 gameId 和 boardId，版本不相容另分榜。
- finish 一次，mock=true、trusted=false、state=pending、kind=complete、completed=true。score 為本局展示值，duration 為遊戲秒數，hitCount 計加分敲擊，missCount 計空敲與爆槌，combo 為最高連擊。金環不改連擊。localEvidence 有 seed、counts、rejected 和逐擊 [秒,x,y,輸入來源,洞,目標ID,結果]，座標為 1600×900。
- skip / next 只送本頁，next 後清除本局和輸入。B 負責結算、建立／找回玩家及清除上一位身分，現場沿用 mode=B。
- A v0.1 尚無此正式 gameId。正式接線須改由伺服器發 runId、綁模式與版本、核對時長及重播輸入，finish 只傳 runId 與伺服器 evidence 參照。不能拿 localEvidence 或 score 當認領憑證。B 收 pending 後按原流程認領、查榜，換人撤銷 grant，禁止跨輪次沿用。