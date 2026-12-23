# Play First Contract v0.1

工程 B 可直接匯入 [mock.json](mock.json)。steps 每列為 [op, body, response]，依序替換 $token、$run、$result（完整 finish 回應）、$grant、$again。時間從測試時鐘 0 起算。alternatives 取代 create 或整段認領。範例代碼見 test.mjs 的 JSON 回放測試。

傳輸提案 POST /v2/play-first/{op}，JSON，除了 guest 全用 Authorization Bearer（$token），禁止 URL 憑證，Cache-Control no-store。lab 對應 call(op,body,bearer)，無 HTTP 服務。ID 都是 opaque string，時間為 Unix 毫秒。回應失敗 {code:string,retryable:boolean}，lab 以 Error.message 代表 code。

| op | body 必填 | 成功回應與 UI |
|---|---|---|
| guest | {} | bearer, expiresAt；每輪獨立，實驗 6 小時 |
| start / replay | gameId, requestId，冒險另傳 island 1 或 2 | runId, state=playing, rewardDate；相同請求同鍵，真正新局換鍵 |
| finish | runId, evidence（綁定本局的伺服器證據參照） | runId, state=pending, score, kind=checkpoint 或 complete, board 可為 null；先顯示本局，之後問是否初玩 |
| status | runId | state=playing/pending/claimed，結算後有 result；finish 重送回原結果，最新狀態看 status |
| create | runId, displayId, baseAvatarKey | grant；暱稱即可，lab 頭像 boy1/girl1，正式沿用目錄 |
| recover | 同 create 加 proof | grant；另行核驗，不能顯示候選人錢包 |
| claim | runId, grant | state=claimed, submissionId, slot, board；後兩者可空，重送回原收據 |
| rank | runId, grant | ranked 有 total, me, rows；每列 rank, score, mine。unranked 時 me=null, rows=[] |
| skip | runId | discarded，不保存，仍可 replay |
| next | {} | reset；清空頁面並重新 guest，舊 token 不可重用 |

gameId 為 tetris、rhythm、quiz、adventure，另有 lab 專用 mini/demo。requestId 用 1–80 位英數或連字號。其他遊戲重新 start；探索宇宙不隱式認領。grant 僅限同輪已綁玩家。若要切換先 next。正式接線需要在 start 額外協商版本；evidence 不能直接填分數、獎勵或玩家。

| 狀況 | 處理 |
|---|---|
| OFFLINE / 429 / 5xx | 留在本輪，先 status，再原鍵重試，切勿顯示已保存 |
| TAKEN / PROFILE / PROOF_REQUIRED | 改暱稱或找回，無法驗證可略過 |
| EXPIRED / REVOKED / WRONG_GUEST / GRANT / LOCKED / UNTRUSTED_ID | 停止、遮蔽、重置，不自動改綁 |
| INVALID / CONFLICT / GAME / KEY / ISLAND / STATE | 不入帳，查狀態或開始新局 |
| pending_review / applying | 正式整合預留，分別顯示待審或排名更新中；輪詢至 accepted 或 rejected，不預發獎勵 |

pending 指已結算待認領，與風控 pending_review 分開。網路錯誤與待審由未來 HTTP adapter 處理。
