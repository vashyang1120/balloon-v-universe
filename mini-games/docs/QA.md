# Mini Games Framework Test 3 ｜ 驗收報告

遊戲提交 2abff6f69d40b4f35555192c5e8bb90d9bd862da。部署 https://a908fd9d.balloon-v-universe-staging.pages.dev/mini-games/ 。Chrome 線上驗證歡樂版及經典版直啟、返回兩選項、暫停選單、展示模式暫停於 57% 時切換文案。首次線上遊戲讀取曾超過 14 秒。場地請先開啟固定網址暖機一局，保留同頁重玩，避免無痕視窗與跨預覽網域。

## 原版調查與比較

Adventure c1b152cf23fd5e1ded74a772f61bce0610bf0e3a。用 rpg-continent1-universe/main.js 的原始 advLoadRender 與 assets/adventure/entry-reliability.js 的 AdventureEntry 在獨立 Chrome 頁面實際渲染 WHACK 46% 並截圖，未啟動完整冒險或扣幣。rpg-dual-continent-test/main-live.js 同樣使用 drawHoles 與 storyAt。原版以 25/50/75% 分四段描述孩子扮地鼠、老師與孩子互動、遊戲由來。原圖保留當時稱呼。新版採核准的小V老師文案及模式對應橘子皮知識，歡樂版洞口不放尖刺。原版 loading/ 圖檔分飛行屋、狗、橘子及橘子王，WHACK 本身用程式九洞動畫。本次只移植該段，放大沿用現成蠍子與氣球槌。TRIVIA 與 LOADING_TRIVIA 分開，後者含乳膠、環保、柑橘油、小狗提示等。排球從冒險 iframe 載入，minigames/volleyball/main.js 各別處理角色、球場、球和音訊，課堂傳球故事在 AdventureEntry。MG-02 僅保留指定文字設定。YouTube Shorts 無法由網頁工具開啟，未從影片推測或補寫其他故事。

## Chrome 本機結果

- 原版 92 通過、0 失敗。Test 2 槌子、金槌、破裂修復、兩版計分與王戰回歸通過。未改 game.js、scoring.js、schedule.js、hammer.js 或 render.js。
- 1920×1080、1366×768、1280×800、1180×820、1024×768、844×390、667×375 模擬視窗驗證讀取文案邊界及遊戲操作區。實測自然 30 秒結算、同洞連點、暫停恢復、重玩及換人各 10 次（重複局快轉至 29.99 秒）。隱藏分頁以 visibilitychange 模擬。全程只見本機 GET，未接正式資料。
- 強制 ground.webp 失敗，安全返回與重試成功。測試音樂與音效各自開關狀態、繼續沿用局號、重開新局號、返回恰有兩選項。無喇叭實測、實機平板或長時記憶體測量。
- B 測試宿主兩版直接啟動、exit、finish、換人與卸載通過。另測 v0.2 形狀的虛構局號與 seed 綁定、舊版拒絕。未連線 A/B 真實部署。
- Chrome localhost 單次 Resource Timing。比較頁首次 47 請求，4,311,864 bytes，含標頭 4,325,964 bytes，445 ms 可選。測試伺服器快取 600 秒，暖開 81 ms，transferSize 0。暖開直接遊玩 236 ms。整局約 4.52 MB、50 請求，重玩 10 次仍 50。採原版 WebP 未重新壓縮。切勿把本機時間當作遠端承諾。
- 慢速測試依序增加每張 WebP 的回應延遲，實測 4.41 秒進場。MG01-loading.gif 由 82 張正常遊戲讀取截圖依時間串成，WebM 為同段無聲轉檔，並非展示頁循環。
