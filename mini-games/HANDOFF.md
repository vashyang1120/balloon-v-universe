# Test 3 ｜ 工程 A、B 對接

核對 A 的 a3e05a2（Play First Contract v0.2）與 B 的 86b3260。身分及頭像由宿主共用，分數、最佳成績、榜與版本以 gameId + modeId + rulesVersion 隔離。D 不存個人資料或自行建榜。

| gameId | mode 與 modeId | rulesVersion |
|---|---|---|
| whack-a-mole | happy | happy-test2 |
| whack-a-mole | classic | whack-a-mole-v0.1.4-test-1 |

A v0.2 目前只列 happy-test1，不能代換。驗分器需支援 Test 2 的歡樂排程、寬 1080、橘子與王加倍後再接。B 需先取得 A 回覆，再 port.start(modeId, ticket)，ticket 包含 gameId、modeId、runId、seed、rulesVersion，可帶 requestId。錯版啟動回 false。無 ticket 僅可本機試玩。切勿回填已玩完的局號。

finish 事件額外提供 mode、boardId、trusted=false、mock=true。交給 A 時依 v0.2 只取 gameId、modeId、runId、rulesVersion、score、duration、hitCount、missCount、combo、completed 和 localEvidence 的 seed、inputs。超過 900 筆須拒送，不得裁切證據。A 驗分通過後才能認領。B 按 runId 去重並負責個人最佳、顯示排行、換人與撤銷授權。本次只測虛構 ticket，未接 API。

## B 首頁


直接網址 /mini-games/?mode=B&level=happy&autostart=1 或 /mini-games/?level=classic&autostart=1。可見時載入後自動開局。瀏覽器若擋音訊，第一下敲擊會再次恢復 AudioContext 和音樂，不另外要求按開始。

同源整合時，B 的測試建置須一起提供 mini-games、允許同源腳本與 iframe，並給 #stage 明確寬高。宿主維持全螢幕控制。將下列載入放在 registerGame 定義之後，僅適用兩個部門已整合的測試站。

```html
<script src="/mini-games/shared/register.js"></script>
<script>registerWhack(registerGame)</script>
```

掛載參數為 {root,send,modeId,fullscreen}。await loader 完成後呼叫 port.start(modeId, ticket) 一次即可。介面有 pause、resume、nextPlayer、fullscreen(bool)、dispose。D 的返回送 exit 交由 B 確認。原版首次爆槌提示由遊戲內處理。B 換人可呼叫 nextPlayer 再 dispose，重開重新掛載。宿主指令不反送 next，避免遞迴。實測使用 tests/host.cjs 替身，未修改或部署 B 首頁。

獨立頁 window.miniSession 支援 start、pause、resume、restart、home、nextPlayer、getScore、dispose。window 事件 mini-game 的 detail.op 包含 ready、start/replay、pause、resume、home、next、finish。進行中 home 先暫停。host=B 僅供同源 iframe 轉接器。


宿主模式由 B 決定離開與重開，避免沿用前局授權。D 的暫停選單可控制音訊，宿主返回送 exit。獨立試玩在暫停選單重開會先 skip 舊局，不送 finish。載入失敗可以重試，iframe 返回會讓待掛載 Promise 拒絕，B 應回到選單。
