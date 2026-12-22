# 工程 B 交接
基準 f1d46c8e60332b810f1749419f78ca5b97d79825，試玩頁 f9d822490653a383132929da9155f44729240330。Draft PR #53。僅新增 play-first 目錄。官網遊戲頁提供全螢幕及 github.io 入口。大廳 zones.js、lobby-launch.js 定義名稱與路徑，知識學院為區域，知識挑戰為按鈕。三個站內入口 universe/{tetris,rhythm,quiz}/，冒險設定指向 balloon-v-rush/rpg-continent1-universe/。不沿用舊身分交接。

## 工程 A
index.html 第二段 script 的 mock 是獨立同步記憶體介面。guestSession 含暫時 id、best。finish 建立 gameResult 與 pendingResult，欄位 game、score、session。player 為 name、avatar 索引與各遊戲 best。avatar 清單對應 cat1 dog1 boy1 girl1 cat2 dog2。claimResult(player 或 null) 消耗待領取結果，產生 leaderboard、personalRank、nearbyRanks、gap、praise。依個人最高排序，同分依陣列順序。nextPlayer 切換訪客，保留分頁內虛構玩家。未保存訪客可見當次工作階段最高分。正式串接前需按 Play First Contract v0.1 替換索引、身分驗證、非同步領取、防重送、錯誤重試與各遊戲計分規則。此版沒有正式授權能力。

## 效能
本機 file 開啟後 reload，至兩個 animation frame，再由 Playwright 點第一張卡至棋盤可見。單次毫秒數，含自動操作等待，不含網路或人為思考。直接遊戲卡 1 次操作，經子選單 2 次。
|視窗|首頁|點擊及棋盤|合計|
|---|---:|---:|---:|
|1920×1080|45|43|88|
|1366×768|44|41|85|
|1280×800|48|56|104|
|1024×768|47|55|102|
|1180×820|48|56|104|
|844×390|47|56|103|
|667×375|47|56|103|
|390×844|46|57|103|

## 圖像
依序由以下主分支 assets 檔轉 WebP 內嵌。現場圖示使用平台 emoji，外觀因裝置而異。探索地圖是壓縮靜態圖。正式動畫與遊戲未移植。
- assets/ui/btn_tetris_idle.png
- assets/ui/btn_rhythm_idle.png
- assets/ui/btn_quiz_idle.png
- assets/ui/btn_adventure_idle.png
- assets/rpg/v_bust_happy.png
- assets/universe_map_bg.png
- assets/avatars/base/cat1.png
- assets/avatars/base/dog1.png
- assets/avatars/base/boy1.png
- assets/avatars/base/girl1.png
- assets/avatars/base/cat2.png
- assets/avatars/base/dog2.png

