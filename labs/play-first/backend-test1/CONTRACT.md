# Play First Contract v0.3 ｜ B、D 共用

本機 POST /v2/play-first/{op}，Content-Type application/json，guest 以外均需 Authorization: Bearer <本輪憑證>。成功 200，錯誤 400/403/503，JSON {code,retryable}。時間戳與期限為 Unix 毫秒，局長及遊戲時鐘為秒。只允許虛構玩家。禁止在 URL 放置證明或傳 playerId。

## v0.3 統一欄位

所有局由伺服器產生 runId、seed，鎖定 gameId、modeId、rulesVersion 與 boardId。start/replay、status、finish、claim、rank 均帶回這四欄。board 為舊版回應別名，不用於請求。送出相異的模式、版本、seed 或 boardId 會拒絕。completedAt 取首次驗分成功的伺服器時間，重送不會更新。v0.2 舊資料無此時間時回 null。新增 board 查詢與 reset 別名。

## 承接 v0.1 至 v0.2

保留 rank、next，別名 leaderboard、nextPlayer。新增 transfer。start/replay 加 modeId 和 rulesVersion；finish 改由 localEvidence 提交待核對的輸入，服務端重算並儲存結算摘要與請求摘要。v0.1 測試 evidence 字串無效。新增榜單欄位。此版無公開接線，舊四款仍由原服務負責。範例見 [examples.json](examples.json)，$ 變數須替換，固定 seed 只供離線重播，HTTP 必須使用當局回應。

| op | JSON body | 回應及語意 |
|---|---|---|
| guest | {} | bearer、pairId、expiresAt、idleMs。新輪次不預載身分 |
| start / replay | gameId, modeId, rulesVersion, requestId | runId, seed, startedAt, state 及三個規則欄位。requestId 限英數、底線、連字號 1–80 字，同鍵同局，新局新鍵 |
| finish | 下方 D 結算物件 | state=pending、runId、gameId、modeId、rulesVersion、board、kind=complete、重算統計、expiresAt。重送相同物件回原收據，實際狀態看 status |
| status | runId | state=playing/pending/discarded/claimed, result 或 null, expiresAt。輪詢不續閒置期限 |
| create | runId, displayId, baseAvatarKey | grant。暱稱 1–20 字母、數字、空白、底線或連字號，NFC 去首尾空白。頭像依 B 順序 cat1 dog1 boy1 girl1 cat2 dog2。僅測試目錄 |
| transfer | grant, pairId（目的 guest 回應） | 原已授權裝置取得 proof, expiresAt。只供該目的輪次使用 60 秒，再發即撤舊 |
| recover | runId, displayId, baseAvatarKey, proof | grant。新裝置須先有待認領結果。同輪已綁相同玩家重送可取回相同 grant，不再消耗票 |
| claim | runId, grant | state=claimed, submissionId=runId, slot=null, board, currentScore, firstCompletion, newBest。首次不另標突破 |
| rank / leaderboard | runId, grant | state=ranked, total, me, top3, rows, gap, best, currentScore, firstCompletion, newBest |
| skip | runId | state=discarded，刪除結果，不能再認領。可 replay |
| board | gameId, modeId, rulesVersion，綁定後需 grant | 不必先玩該模式，空榜 state=empty，未上榜 me、best、gap、lastPlay 為 null，playCount=0 |
| reset / next / nextPlayer | {} | state=reset，刪除整輪訪客、待領、授權與相關移轉票，保留已認領歷史。重送安全 |

榜鍵 gameId + modeId + boardId。版本是否共榜由 boards.mjs 明列。每人取最高，同分並列如 1、1、3，以首次取得該最佳分的交易順序穩定顯示。rows 取本人前後各兩列，top3 為前三列。gap 取上一個嚴格較高分減本人最佳，並列第一回 null。rank 與 board 另回 playCount 及 lastPlay（runId、score、completedAt、rulesVersion），按完成時間倒序，時間相同以交易順序決定。僅統計已認領成績。每列僅回 rank, score, mine, displayId, baseAvatarKey。暱稱與頭像屬測試公開榜資料，不回授權或私人歷史。首次及突破旗標以該次認領交易為準，best 為查詢時最新紀錄。

## 工程 B

```js
// api 已建立訪客。mode=B 只設定現場 UI，難度取選單實際值
const happy={gameId:'whack-a-mole',modeId:'happy',rulesVersion:'happy-test2'}
const classic={gameId:'whack-a-mole',modeId:'classic',rulesVersion:'whack-a-mole-v0.1.4-test-1'}
const [h,c]=await Promise.all([api.call('board',happy),api.call('board',classic)])
// 結算後確認新玩家或 recover；已有授權可直接領取
await api.call('create',{displayId:'測試甲',baseAvatarKey:'cat1'})
await api.call('claim')
const ranking=await api.call('rank')
```

未上榜不顯示虛構名次。最佳分為 0 時仍顯示 0。

從測試同源 /adapter.mjs 匯入 playFirst，見 README。每頁單一實例，重掛前 dispose。call(op,body) 回 Promise。adapter 保管 bearer、grant，不回傳給 UI，自動補目前 runId 及 grant，多局請指定 runId。current() 用於判斷是否有目前局。重新整理先查 status，claimed 再查 rank。結算先呈現本次分數，再詢問是否初玩，確認保存才 claim，skip 可直接 replay。原 gameResult.game 對應 gameId，personalRank=me.rank，nearbyRanks=rows，praise 依 firstCompletion、newBest 選擇。onState 收 waiting/success/failure/retry、op、錯誤碼；等待中停用重複按鈕。onClear 必須同步移除姓名、頭像、榜單、舊結果、對話、遊戲狀態和快取，pagehide 也會呼叫。pageshow 需重新驗證再渲染。下一位按 nextPlayer()，等 reset 才開新輪次。

## 工程 D

```js
import {fromMini,settlement} from '/adapter.mjs'
// event 是 MiniSession 開局事件。請將此段放在遊戲時鐘起跑前
const r=await api.call('start',fromMini(event))
// D 必須改用 r.runId、r.seed、r.boardId，遊玩結束後才呼叫
const finish=d=>api.call('finish',settlement(r,d))
```

D Test 2 已用 modeId。舊事件只有 mode 時 fromMini 僅接受 happy 或 classic，兩欄互斥時拒絕。不得傳入 URL 的 mode=B。下方為直接組裝的等價範例。

MG-01A 使用 whack-a-mole / classic / whack-a-mole-v0.1.4-test-1，MG-01B 使用 whack-a-mole / happy / happy-test2。boardId 對應 modeId，後端自行決定。MiniSession.start 需先等 start/replay 回應，取代本機 UUID 與 WAM.newSeed()，再啟動遊戲。保留同一 requestId 供重試。原 mock 事件只能本機用，不可將已玩完的舊局改標上傳。

```js
// r 為開局回應。d 是以 r.seed 實際跑完的 D 結算資料
const {score,duration,hitCount,missCount,combo,completed,localEvidence}=d
const {gameId,modeId,runId,rulesVersion}=r
const pending=await api.call('finish',{gameId,modeId,runId,rulesVersion,
  score,duration,hitCount,missCount,combo,completed,localEvidence})
```

localEvidence={seed,inputs}。inputs 最多 900 筆，依非遞減遊戲秒 0≤t<30，格式 [t,x,y,source,slot,targetId,outcome]，末三欄可省略。座標 1600×900，source=touch/mouse/pen。停頓不計時，拒絕的敲擊也保留。後端忽略自報目標、結果、counts、rejected；依時序重建目標、金環、Boss、爆槌與冷卻。加分命中累計 hitCount、最高連擊，空敲與爆槌增 missCount 並中斷連擊，金環不重設。要求實際經過至少 30 秒、duration=30、completed=true，逐欄比對，失配不產生待領分數。

## 失敗、斷線及重試

- OFFLINE、SERVER、TOO_EARLY 可重試。先 status，再用原 requestId、相同 finish 內容或同一 claim 重試，建議 1/2/4 秒退避。adapter 8 秒逾時，無自動補送。未取得後端局號只能試玩。離線保留輸入於當頁，切人即丟棄。
- STALE 丟棄延遲回應。REVOKED、GRANT、LOCKED、RUN 不可跨輪接手。RUN 同時涵蓋逾時、無此局及非本人。RESET_PENDING 先重試 nextPlayer，ACTIVE 避免重建訪客。
- PROFILE、TAKEN、PAIR、PROOF_REQUIRED 請改名或重新取得證明，可不保存。不得以公開榜資料代替證明。
- RULES、KEY、INVALID、BINDING、MISMATCH、CONFLICT、STATE、BAD_BODY、REQUEST、JSON、SIZE、ORIGIN、OP 應檢查版本、格式與流程，禁止自動改分重送。CONFIG 為啟動參數錯誤。

## MG-02 Test 6 增補（僅本機隔離測試）

沿用 guest、start/replay、finish、claim、rank、board 與換人機制。gameId 為 volleyball，modeId 為 happy 或 classic，rulesVersion 為 volleyball-happy-test6 或 volleyball-classic-test6。兩個模式及 MG-01 各自獨立。開局後將伺服器回應 r 傳給同源球場。僅在比賽持續進行中每 45 秒傳 keepAlive {runId}，結算或退出即停。場次結束調用 api.call('finish', settlementVolley(r,d))，d 必須包含原始 gameId、modeId、rulesVersion、runId、seed、completed:true、practice:false、preview:false、score 及 points。練習、預覽不得開局或送分。

points 依每球先後順序排列，每筆包含 winner（left 為玩家，right 為電腦）、returns（有效回擊含完美）、perfect（完美回擊次數）。每球加 min(45, 10×returns+5×perfect)，每贏一球加 50，全場獲勝加 100。歡樂版先得 3、經典版先得 5，到達目標即終局。後端核對終局、逐球計算、票據及版本，回傳 left、right、target、score、verification='rally-ledger'。這項驗證以客戶端逐球資料為依據，無法獨立證明實際操作或物理結果，不授予正式排名及獎勵。

執行 node --test volleyball.test.mjs 可回歸。整合啟動程式另提供 /mini-games/volleyball/ 同源路徑，來源為 play-first 同層 mini-games/volleyball 或工作包 V/volleyball。

## MG-02 Test 7（取代 Test 6，新舊榜隔離）

start / replay 用 volleyball-happy-test7 或 volleyball-classic-test7，增加 opponentId。兩模式均可選 scorpion ×1、orange ×1.3，僅 classic 可選 orange_king ×1.6。選定後與場次綁定，重送同一 requestId 不可換對手。finish 事件沿用原逐球資料，另傳 opponentId、baseScore 原分、score 加成後分數。伺服器重算原分後一次以整數倍率換算，Math.round(baseScore × 13 / 10) 等，不能逐球取整。回應含 multiplier，例 265 分對橘子怪為 345 分。測試只查核票據與逐球資料，不重演物理。

每模式僅一榜。board 不必帶 opponentId。me、rows、top3 均顯示創下該最高分的對手，lastPlay 另記最近對手。相同最高分保留最先取得的紀錄。同分並列。舊 Test 6 資料保留並移至對應 -v6 榜，不開放舊規則開局或結算。升級前請備份並結束舊試玩場次。MG-01 既有排行榜不變。
