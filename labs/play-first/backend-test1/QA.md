# Backend Test 2 ｜ 2026-12-23

施工前先跑原 a3e05a2 共 21/21。完成後 node --test ../test.mjs http.test.mjs modes.test.mjs browser.test.mjs，包括原案例依新契約調整斷言。

| 驗收 | 測試及結果 |
|---|---|
| 1–3 | 真實 HTTP＋D 逐擊，100/50 → 110/50 → 110/60，再玩歡樂 0，重啟後次數 3/2，最後成績 0/60 |
| 4–5 | 分榜、1/1/3、同分穩序、gap 至嚴格高分。200 人合成榜依列 1、2、50、158、200 查詢，前兩列皆第 1，並列榜首 gap=null |
| 6–9 | 24 次認領只落一筆，Chrome reload 恢復模式，跨頁、換人、斷線、返回、延遲回應、改難度、改榜、換 seed 均有測試 |
| 10–11 | modes.test.mjs 兩版各 40 個種子 × 有無取金環，160 組 D 輸入與 A 重播相符。另測橘子、擴張、Boss、經典爆槌；node d-rules.cjs 單獨 92/92（D 原檔僅改測試路徑及註解） |
| 12–14 | 拒絕過時與未開放版本，空榜及零分，SQLite 兩次重啟、舊榜隔離與經典延續 |
| 15 | Survey 9、HTTP 15、D 對照與 Adapter 4、Chrome 1，合計 29，含舊版回歸。Windows Node 24.14，Chrome + Playwright。未接實體平板及 B/D 完整頁面 |

另跑 node smoke.mjs，真實等待 30171 ms 三局 pending，兩版分別 0、10 分且皆第一；32302 ms 時第三局已逾期（測試期限 2 秒）。HTTP 測試另使用可控時鐘，皆為獨立暫存磁碟資料庫。
