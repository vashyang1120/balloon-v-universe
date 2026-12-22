# 工程 B · Play First UX Test 2
可回溯 Test 1 為 59fa893287511766d8edfff37c0e85c5a4f106eb，Test 2 試玩頁 6857632ef47cbae052eaea4253a915291e8bd8d7。固定預覽 https://b2ae3664.balloon-v-universe-staging.pages.dev/play-first/ ，現場加 ?mode=B。維持原 PR #53，未合併。只動 play-first。沿用 Test 1 staging 建置設定。
## 操作改動
遊戲卡一鍵開始。新建後自動保存直接進榜，移除一次點擊。首次提醒併入榜下方。已有身分時自動結算入榜。換人清除身分、待領取成績、近期局、訪客最高和畫面，不退出全螢幕。記憶體保留模擬帳號供找回，重整全部消失。測試頁允許快速切換，正式規劃改由工作人員設定。
## 自驗
Windows Chrome 159，Node 24。八種視窗均通過一般新建、保存、重玩破紀錄、已登入換遊戲、現場找回、返回確認、換人再按返回。主要按鈕及榜列邊界均在視窗。完整紀錄見 ZIP 的 qa.log、records.log、shots。
|尺寸|輸入|結果|
|---|---|---|
|1920×1080|滑鼠|通過|
|1366×768|滑鼠、全螢幕與換人後退出|通過|
|1280×800|觸控模擬|通過|
|1024×768|觸控模擬及現場連續十人|通過|
|1180×820|觸控模擬|通過|
|844×390|觸控模擬|通過|
|667×375|含縮至 185 高度輸入|通過|
|390×844|含縮至 430 高度輸入|通過|
現場 10 人每人初玩及重玩 3 次，共 40 局。每輪檢查個人列，換人後返回確認無舊資料。另測 14 個情境及工程 D 兩個 session 模式。慢速為 2400ms mock，late 模擬換人後仍收到舊成功回應。第 158 名顯示 157、158、159 及 5 分差。無實體鍵盤、平板、Safari 或真實網路壓力驗證。
## 大廳
探索採靜態壓縮地圖。未載入正式大廳與模型。正式整合建議點擊探索後才建立隔離容器，等待 ready 才轉交必要狀態，離開後釋放音訊與事件。需要另一輪驗證小V、蓬蓬與 Eric 點擊放大。正式程式未改動。
## 素材
原一般封面、六張頭像、地圖、小V沿用 Test 1。新增派對島素材取自 vashyang1120/balloon-v-rush c1b152cf23fd5e1ded74a772f61bce0610bf0e3a，轉為 WebP 內嵌。
- assets/adventure/ui/items/item_balloon260_bundle.png
- assets/enemies/scorpion/scorpion_walk_01.png
- assets/adventure/ui/items/item_balloon_hammer.png
- minigames/volleyball/assets/volleyball_ball.png
- minigames/whack-a-mole/assets/whack_hole_back.png
- minigames/volleyball/assets/court/volleyball_arena_bg.png
- assets/enemies/orange/orange_idle_01.png
- assets/bosses/orange-king/orange_king_idle_01.png
## 後續美術需求
- 碰碰樂目前借用排球和長條氣球，需獨立碰撞氣球封面。
- 打地鼠使用原蠍子、洞口、氣球槌。原版及歡樂版待核定差異識別。
- 排球採原球及球場，網子是暫用 CSS。待核定正式網與對打構圖。
- 找朋友借用正式貓狗頭像，找碴借用橘子與橘子王，需各自的配對、局部差異圖。
- 迷你遊樂園及更多遊戲為現有圖像合成，待補專屬群像和入口美術。正式按鈕及示範局內圖示另行統一。

