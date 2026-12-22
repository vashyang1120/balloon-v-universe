# Mini Games Framework Test 1 ｜ MG-01 氣球打地鼠

工程 D 獨立預覽。Universe 基準 f1d46c8e60332b810f1749419f78ca5b97d79825，Adventure c1b152cf23fd5e1ded74a772f61bce0610bf0e3a。staging/build.mjs 只在 hubFiles 增加 mini-games，正式入口、Worker、Firebase、其他部門分支均未更動。

在靜態 HTTP 伺服器或 HTTPS Pages 開啟 index.html。可用 localhost。觸控或滑鼠點封面開始，敲蠍子得分，搶金環後能敲橘子、尖刺及橘子王。右上返回或 Esc 暫停，切離分頁後需主動繼續。

- ?level=classic 開啟原版挑戰
- ?mode=B 預設歡樂模式並提供換人
- ?mode=B&level=compare 同頁選兩種模式

## D01 原版核對

rpg-dual-continent-test/main-live.js 的 C1U_WHACK 透過 iframe 使用 minigames/whack-a-mole/index.html。冒險外層負責 1-2 配方驗證、製槌、關卡遊玩次數與 20 金幣入場。原始 config 的 0/200/400 分級列有金幣與氣球，冒險傳奇槌王為 660 分。此版只取遊戲核心，忽略 tier，無外層、無存檔、無獎勵。manifest.json 記錄來源 Git blob SHA，audio.js 增加解鎖和清理，play.js 取代 main、input 和長對話。原始圖像及音檔逐位元組核對。

| 規則 | 原版挑戰 | 歡樂模式樣本 |
|---|---|---|
| 普通目標 | 30 蠍子、12 橘子、8 尖刺 | 13 蠍子、2 橘子、1 尖刺 |
| 停留與同時數 | 1.5／1.1／0.8 秒，上限 2／3／4 | 前四隻 2.25 秒，後續 1.82 秒，27 秒截止，上限 2 |
| 點擊 | 整格 | 空格邊界向鄰近有效目標放寬 36/1600 畫寬 |
| 爆槌 | 1.5 秒，首次提醒 | 0.35 秒，免對話 |
| 命中 | 原特效 | 放大金字、加確認音，第一隻固定中央 |

兩版都是 30 秒，金環 9–17、22–30 秒，普通有效目標 10 分，27 秒起金槌敲王每擊 20 分。最短間隔 100ms，普通目標只計一次。保留原時鐘，較慢繪製時以多次小步更新追上前景時間。

## 自驗

在 mini-games 下執行 node whack-a-mole/tests/rules.test.js。瀏覽器測試需 Node 24、playwright 套件及 Chrome，執行 node tests/browser.cjs，輸出截圖到目前目錄。見 docs/QA.md、HANDOFF.md。