# 氣球小V遊戲宇宙 2.0 ｜ Play First Architecture Survey 1

工程 A · 2026-12-22 · 隔離驗證，待總 PM 審核。從 repo 根目錄用 Node 24 執行 `node --test labs/play-first/test.mjs`。零套件、記憶體 SQLite、無外部請求。測試唯讀匯入既有遊戲規則。參見 [契約](CONTRACT.md)、[範例](mock.json)、[交接](HANDOFF.md)、[版本](CHANGELOG.md)。

## 來源與正式入口

GitHub vashyang1120 名下 main 快照。前兩列已查對同 SHA 的 Pages 成功紀錄。網址為相對於 https://vashyang1120.github.io/ 的路徑。正式大廳已讀取，遊戲路由由原始碼與部署紀錄交叉核對，未操作正式帳號或實玩。

| repo | SHA | 用途 |
|---|---|---|
| balloon-v-universe | [f1d46c8e60332b810f1749419f78ca5b97d79825](https://github.com/vashyang1120/balloon-v-universe/commit/f1d46c8e60332b810f1749419f78ca5b97d79825) | 大廳及前三款 Pages [50867414348](https://github.com/vashyang1120/balloon-v-universe/actions/runs/50867414348)，含 Worker 原始碼 |
| balloon-v-rush | [c1b152cf23fd5e1ded74a772f61bce0610bf0e3a](https://github.com/vashyang1120/balloon-v-rush/commit/c1b152cf23fd5e1ded74a772f61bce0610bf0e3a) | 雙大陸 v125 Pages [50965580538](https://github.com/vashyang1120/balloon-v-rush/actions/runs/50965580538) |
| vparty-tetris | [7f3388562c35ca24572b3fb8cd861f7302f81509](https://github.com/vashyang1120/vparty-tetris/commit/7f3388562c35ca24572b3fb8cd861f7302f81509) | 方塊舊獨立版 |
| vparty-rhythm-game | [eea78b7d213290810856086942c7127083b15ad9](https://github.com/vashyang1120/vparty-rhythm-game/commit/eea78b7d213290810856086942c7127083b15ad9) | 節奏舊獨立版，已不同於歷史盤點 SHA |
| vparty-quiz-game | [93df14f2ca3e19f7ebd34309548df7f65aa84967](https://github.com/vashyang1120/vparty-quiz-game/commit/93df14f2ca3e19f7ebd34309548df7f65aa84967) | 問答舊獨立版 |

## A01–03 現況與相容性

舊版獨立來源見 universe/README.md、universe/docs/GAME-INVENTORY.md。現行 zones.js 的前三款目的地均屬 balloon-v-universe/universe/，不可直接更改舊獨立站。main.js 依 current 玩家組 URL，player-store.js 傳 bvPlayerId 與可選 sandbox。各 index.html 載入 shared/universe-sdk.js 和各自 universe-shell.js，SDK 讀公開 profile。大廳 onboarding 前置建檔／找回與教學，正式成績需要玩家。

| 遊戲及現有入口 | 現行結算與榜 | Play First 首次有效事件提案及限制 |
|---|---|---|
| 方塊 tetris/ | submitScore → finishRun，total 個人最佳 | 非練習局自然 Game Over，驗證分數、行數、等級與時間，退出不算 |
| 節奏 rhythm/ | finishRun，歌曲 ID--難度 | 正常曲終，檢查曲目、命中、準確率、時長，排除試聽 |
| 問答 quiz/ | submitRecord → finishRun，先讀 quiz-progress | 完整 10 題結算，認領後以科目最佳重算 low/middle/high 及 main，不用單局直接覆蓋 |
| 派對島 balloon-v-rush/rpg-continent1-universe/ | 轉 rpg-dual-continent-test/release.html，island-official.js 開場與送分，island-results-live.js 送第二大陸 | 首個正常關卡結算只可保留進度，完整大陸才有 continent-1 或 continent-2 榜 |

新流程：直接選遊戲 → 伺服器訪客 → 結算先顯示本局 → 詢問第一次嗎 → 建立／找回／不保存 → 認領、顯示本人及鄰位 → 再玩、其他遊戲、探索宇宙或換人。已綁定同一人可沿用授權。教學不作為進場條件。暫無可排行成績時明示原因。

sandbox=1 是分頁模擬，不能升格。launch/namespace.js 的 trial 是白名單試營運，成績分區但玩家共用。guest=1 在派對島跳過玩家讀取，沒有正式送分權。新的 guest 是可撤銷、可認領的後端場次，三者不能混用。

現行 backend/worker/src/routes/launch.js 與 launch/score-service.js：SDK 先查 /v1/launch/status，POST /v1/sessions 綁玩家與遊戲、有效六小時，POST /v1/scores 固定 submissionId 重試。CAS 鎖場次，檢查資料與遊玩時間，寫 scores、scoreIndex。拒絕或待審不得先入榜發獎。接受後 leaderboard-service → wallet-service → collection-service，記錄 applied，收藏含稱號及頭像，裝備另行處理。依開局台北日期每日共用 +30，前三款合格挑戰各 +10，派對島無挑戰 +10。這是 main 規則，未查詢正式 Worker 開關。

## A04–06 認領與排名

建議新增隔離 guestRuns，伺服器配發不可預測憑證，僅留摘要。建立時綁環境、遊戲版本、裝置輪次，結算由伺服器載入同一 run 的證據並執行 schema、GAME_RULES、時長與異常審核，封存不可變結果。無證據不能由客戶端宣告 accepted。認領時驗證 guest + 同輪次 player grant，單一交易鎖定 owner 及固定 submissionId、投遞工作。禁止另開正式場次重設時間。消費者沿用原始 startedAt、rewardDate 及既有計分服務，逐項冪等，失敗補投，完成後再讀榜。錢包保留 player+claimKey，收藏用 player+物品鍵。不可直接讓客戶端把任意 playerId 傳入舊端點。

routes/players.js 與 backend/worker/docs/PLAYERS.md 將 displayId + baseAvatarKey 用於建立／resolve。新玩家只需暱稱與頭像，建立交易同時綁定本輪。重名不能自動接管。舊玩家 resolve 只定位候選人，另需可信裝置或家長核發的一次性證明，綁定本輪、玩家與到期時間，驗過才發 grant。無證明保留待認領或跳過。

GET /v1/leaderboards/{gameId}/{boardId}?playerId=…&limit=50 現有 me 可超出前 100，rows 只回榜首。建議在原 getBoard 同一排序快照切本人前後各二名，使用伺服器 owner。保留一般榜同分先達成優先及問答專用比較器。顯示本局與歷史最佳差異，不回傳相鄰者私人欄位。

## A07 雙大陸

舊入口 index.html 除 legacy=1 外會轉址，只轉送 bvPlayerId、guest、sandbox，會丟 island。main-live.js 僅 island=2 選第二大陸。未來直接進 release.html 並顯式選島。原存檔後綴 __c1u__ 或 __c2u__ + prd/sbx + __ + playerId/guest。固定 guest 會跨人重用，且另有場次、背包、guard 等鍵，不能全域替換字串。

新增獨立輪次與島別槽，保存版本、關卡、背包及校驗摘要。第一個有效關卡如 1-1 或 3-1 正常過關後顯示本關結果。認領僅追加候選快照，不搬移官方場次、稱號證據或舊 guest。已有存檔預設續用原檔，候選另存，禁止合併道具或取最大值。無存檔亦需 schema 檢驗與確認後才可匯入新槽。訪客續玩與正式挑戰資格分離。第一大陸 adventure-score-v2-test 七關，第二大陸 island-2-v1 六關，均需完整序列、Boss、分項與時間驗證。超時仍可保留進度，不能重開場次補報舊分。

## A08–10 平板、重試與擴充

共用模式不讀記住玩家、舊 outbox 或固定 guest。換人立即遮蔽、遞增輪次、取消請求與音畫、清記憶體及該輪快取、通知其他分頁、撤銷後端憑證。返回鍵及 pageshow 先驗輪次，舊 callback 丟棄。離線換人銷毀本機金鑰，封鎖私人頁並待撤銷確認，不能刪原玩家存檔。不同人不可共用復原憑證。未建立後端場次時離線僅試玩；已開場僅在原輪次期限內以原鍵重送，退避加抖動，先查狀態。回收逾時暫存，保留最小去重紀錄。

迷你遊樂園建議 registry 用 mini/{slug} + rulesVersion，逐項註冊 schema、驗證器、有效事件、榜別、存檔策略與獎勵資格，預設無獎勵，不自動加入 OFFICIAL_GAME_IDS。共用 run、grant、claim、rank，mini/demo 只在 lab。
