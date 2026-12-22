# Play First Contract v0.2 ｜ B、D 共用

本機 POST /v2/play-first/{op}，Content-Type application/json，guest 以外均需 Authorization: Bearer <本輪憑證>。成功 200，錯誤 400/403/503，JSON {code,retryable}。時間戳與期限為 Unix 毫秒，局長及遊戲時鐘為秒。只允許虛構玩家。禁止在 URL 放置證明或傳 playerId。

## v0.1 差異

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
| next / nextPlayer | {} | state=reset，刪除整輪訪客、待領、授權與相關移轉票，保留已認領歷史。重送安全 |

榜鍵 gameId + modeId + rulesVersion。每人取最高，同分依首次取得該分的認領順序。名次逐一遞增。rows 包含本人前後各二人，top3 另回，gap 為上一名最佳分減本人最佳分，榜首 null，同分 0。每列僅回 rank, score, mine, displayId, baseAvatarKey。暱稱與頭像屬測試公開榜資料，不回授權或私人歷史。首次及突破旗標以該次認領交易為準，best 為查詢時最新紀錄。

## 工程 B

從測試同源 /adapter.mjs 匯入 playFirst，見 README。每頁單一實例，重掛前 dispose。call(op,body) 回 Promise。adapter 保管 bearer、grant，不回傳給 UI，自動補目前 runId 及 grant，多局請指定 runId。current() 用於判斷是否有目前局。重新整理先查 status，claimed 再查 rank。結算先呈現本次分數，再詢問是否初玩，確認保存才 claim，skip 可直接 replay。原 gameResult.game 對應 gameId，personalRank=me.rank，nearbyRanks=rows，praise 依 firstCompletion、newBest 選擇。onState 收 waiting/success/failure/retry、op、錯誤碼；等待中停用重複按鈕。onClear 必須同步移除姓名、頭像、榜單、舊結果、對話、遊戲狀態和快取，pagehide 也會呼叫。pageshow 需重新驗證再渲染。下一位按 nextPlayer()，等 reset 才開新輪次。

## 工程 D

MG-01A 使用 whack-a-mole / classic / whack-a-mole-v0.1.4-test-1，MG-01B 使用 whack-a-mole / happy / happy-test1。boardId 對應 modeId，後端自行決定。MiniSession.start 需先等 start/replay 回應，取代本機 UUID 與 WAM.newSeed()，再啟動遊戲。保留同一 requestId 供重試。原 mock 事件只能本機用，不可將已玩完的舊局改標上傳。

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
