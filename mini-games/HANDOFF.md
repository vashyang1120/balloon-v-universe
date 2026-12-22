# 工程 D → B、A ｜ Test 2

核對工程 B 86b326030f09235947e1a5428c87b15c2b7edf2b 的 play-first/INTEGRATION.md 及 receive、mount。工程 A 分支查到 f397ef3c6009f88550224e102f2b223975f3b948，沿用 Contract v0.1，未假設正式後端支援新 ID。

## B 首頁

直接網址 /mini-games/?mode=B&level=happy&autostart=1 或 /mini-games/?level=classic&autostart=1。可見時載入後自動開局。瀏覽器若擋音訊，第一下敲擊會再次恢復 AudioContext 和音樂，不另外要求按開始。

同源整合時，B 的測試建置須一起提供 mini-games、允許同源腳本與 iframe，並給 #stage 明確寬高。宿主維持全螢幕控制。將下列載入放在 registerGame 定義之後，僅適用兩個部門已整合的測試站。

```html
<script src="/mini-games/shared/register.js"></script>
<script>registerWhack(registerGame)</script>
```

掛載參數為 {root,send,modeId,fullscreen}。await loader 完成後呼叫 port.start(modeId) 一次即可。介面有 pause、resume、nextPlayer、fullscreen(bool)、dispose。D 的返回送 exit 交由 B 確認。原版首次爆槌提示由遊戲內處理。B 換人可呼叫 nextPlayer 再 dispose，重開重新掛載。宿主指令不反送 next，避免遞迴。實測使用 tests/host.cjs 替身，未修改或部署 B 首頁。

獨立頁 window.miniSession 支援 start、pause、resume、restart、home、nextPlayer、getScore、dispose。window 事件 mini-game 的 detail.op 包含 ready、start/replay、pause、resume、home、next、finish。進行中 home 先暫停。host=B 僅供同源 iframe 轉接器。

## A 成績

開局 mock=true，帶 gameId=whack-a-mole、modeId=happy 或 classic、boardId=modeId、rulesVersion、唯一 requestId 與 runId。B 的本機榜可用 whack-a-mole-happy／whack-a-mole-classic。正式隔離鍵至少含 gameId、modeId、rulesVersion，禁止 Test 1 和 Test 2 歡樂分數混榜。

finish 只送一次，completed=true、trusted=false、state=pending、kind=complete、duration=30 秒、score、hitCount、missCount、combo。連擊取最高有效加分連擊，金環不算命中，空敲或爆槌中斷。localEvidence 含 seed、counts、rejected、inputs [秒,x,y,來源,洞,目標 ID,結果]，座標基準 1600×900。A 需以伺服器發局、版本及時間核驗、重播輸入，使用伺服器 evidence 參照與 runId 完成 finish。B 應拒絕舊實例、不同 runId 與重送。前端分數與 localEvidence 不得直接用來認領、上榜或發獎。
