/* =========================================================
   《氣球排球》幾何原型 MVP v0.1
   - 原生 JavaScript + Canvas 2D，無外部依賴
   - 不使用 localStorage / Firebase / 任何共用玩家資料
   ========================================================= */
'use strict';

(() => {

// =========================================================
// 【可調參數設定區】所有數值都可在這裡調整
// 單位：位置 = 像素（1280×720 邏輯座標），速度 = 像素/秒，時間 = 秒
// =========================================================
const CONFIG = {
  VERSION: 'v0.2.4-test-1',
  BUILD_TIME: '2026-11-09 04:30',

  // ---- 場地 ----
  WORLD_W: 1280,              // 邏輯寬度
  WORLD_H: 720,               // 邏輯高度（16:9）
  GROUND_Y: 640,              // 地板高度（y 往下為正）
  NET_X: 640,                 // 球網中心 x
  NET_W: 16,                  // 球網寬度
  NET_H: 210,                 // 球網高度（從地板往上）
  CEILING_Y: 0,               // 天花板（球碰到會反彈，不會飛出畫面）

  // ---- 角色（玩家與電腦共用）----
  CHAR_RADIUS: 52,            // 角色碰撞半徑基準（圓形）；實際半徑 = 基準 × CHARACTER_SIZE
  // 角色大小倍率：同時放大「碰撞範圍」與「圖片」（v0.2.0-test-3：依使用者指定）
  CHARACTER_SIZE: { v: 1.15, scorpion: 1.15, orange: 1.15, orange_king: 1.30 },
  CHAR_MOVE_SPEED: 430,       // 水平移動速度（放開即停，無滑行）
  CHAR_JUMP_SPEED: 1060,      // 跳躍初速度
  CHAR_GRAVITY: 2700,         // 角色重力
  JUMP_BUFFER: 0.10,          // 落地前提早按跳躍的緩衝時間
  PLAYER_START_X: 220,        // 玩家每球開始位置
  CPU_START_X: 1060,          // 電腦每球開始位置

  // ---- 排球 ----
  BALL_RADIUS: 39,            // 排球碰撞半徑（原本 30，×1.3 = 39；圖片同步放大）
  BALL_GRAVITY: 900,          // 球重力（街機風格，比真實氣球快）
  BALL_MAX_SPEED: 1300,       // 球速上限
  BALL_WALL_RESTITUTION: 0.9, // 撞左右牆／天花板反彈係數
  BALL_NET_RESTITUTION: 0.7,  // 撞球網反彈係數

  // ---- 普通碰球（沒按擊球鍵時）----
  BOUNCE_RESTITUTION: 0.85,   // 普通碰球反彈係數
  BOUNCE_CARRY: 0.45,         // 角色本身速度帶給球的比例
  BOUNCE_MIN_UP: 520,         // 從上方或側面碰到時，至少給球的向上速度（方便接球）
  BOUNCE_FORWARD_BIAS: 110,   // 普通碰球額外往對方場地推的水平速度
  TOUCH_COOLDOWN: 0.13,       // 同一角色連續碰球的冷卻（防止每影格重複加速）

  // ---- 主動擊球（Space / 擊球鍵）----
  HIT_ACTIVE_TIME: 0.20,      // 按下後擊球判定持續時間（容錯時間）
  HIT_REACH: 38,              // 擊球判定比身體多出的距離
  HIT_LOB_POWER: 960,         // 地面／側面擊球力量（高吊球）
  HIT_SPIKE_POWER: 1180,      // 空中由上往下扣球力量
  HIT_NET_CLEARANCE: 28,      // 扣球時自動保留的過網高度餘裕
  // 重新觸發條件：必須放開擊球鍵再按下（程式邏輯固定，不需參數）

  // ---- 發球 ----
  SERVE_HEIGHT: 140,          // 球停在發球者頭頂上方的距離
  SERVE_VX: 430,              // 發球水平初速度（自動朝向對方）
  SERVE_VY: -640,             // 發球垂直初速度（負值往上）
  SERVE_AIM_VX: 70,           // 玩家發球時按方向鍵可增減的水平速度
  CPU_SERVE_DELAY: 0.9,       // 電腦發球準備時間
  CPU_SERVE_RANDOM_VX: 50,    // 電腦發球水平隨機幅度
  CPU_SERVE_RANDOM_VY: 50,    // 電腦發球垂直隨機幅度

  // ---- 電腦 AI（目前使用中的參數；開賽時由 AI_PROFILES 依對手覆寫）----
  AI: {
    REACTION_TIME: 0.14,      // 重新判斷間隔（反應延遲）
    PREDICT_ERROR: 42,        // 一般落點預測誤差（像素）
    BIG_MISTAKE_CHANCE: 0.14, // 嚴重判斷失誤機率
    BIG_MISTAKE_ERROR: 130,   // 嚴重失誤時的誤差（像素）
    CONTACT_OFFSET: 20,       // 站在球的後方多少像素（讓球往網的方向彈）
    DEADZONE: 10,             // 到達目標的容許範圍
    HOME_X: 1010,             // 防守待命位置
    JUMP_CHANCE: 0.55,        // 符合條件時起跳機率
    JUMP_TRIGGER_DX: 80,      // 球在多近的水平距離內考慮起跳
    JUMP_TRIGGER_MIN_Y: 280,  // 球的高度範圍（y）在此區間才起跳
    JUMP_TRIGGER_MAX_Y: 470,
    HIT_CHANCE: 0.65,         // 球進入範圍時主動擊球機率
    AIM_FORWARD_CHANCE: 0.45, // 擊球時按「往前」的機率
    AIM_BACK_CHANCE: 0.20,    // 擊球時按「往後（高吊）」的機率
    PREDICT_MAX_TIME: 3.0,    // 預測最長秒數
    HARD_BALL_DELAY: 0,       // v0.2.4：困難球（落點離自己很遠）額外反應延遲（秒）；0 ＝ 沒有
  },

  // ---- 比賽流程 ----
  POINT_PAUSE: 1.2,           // 得分後停頓時間
  TARGET_SCORE: 5,            // 先到 5 分獲勝（不需領先 2 分）

  // ---- 系統 ----
  PHYSICS_HZ: 60,             // 固定物理更新頻率
  MAX_STEPS_PER_FRAME: 5,     // 單一畫面最多補算幾步（避免背景回來暴衝）
  MAX_FRAME_DT: 0.1,          // 單一畫面最大時間差
  MAX_DPR: 2,                 // 最高繪圖解析度倍率
};

// =========================================================
// 【三位電腦對手與難度】v0.2.0
// 三位共用同一套 AI 程式，只有下面的「決策參數」不同。
// 不會改變任何物理（重力、球速、移動速度、跳躍、擊球力量都一樣）。
// 橘子怪（中級）＝ v0.1 試玩時的電腦參數，（到 v0.2.2 為止）。
// v0.2.3（v0.3.86 #06）：玩家回饋中級、高級太難 → 只調決策參數；蠍子怪不變，橘子怪中幅降低、橘子王小幅降低。
//   修改前：橘子怪 反應 0.14／誤差 42／嚴重失誤 0.14／起跳 0.55／擊球 0.65／往前 0.45／高吊 0.20
//           橘子王 反應 0.10／誤差 26／嚴重失誤 0.08（誤差 110）／擊球 0.82／往前 0.60／高吊 0.08

// =========================================================
const AI_PROFILES = {
  scorpion: {
    name: '蠍子怪',
    level: '初級',
    desc: '反應比較慢，常常判斷錯誤，第一次玩也有機會贏！',
    reward: '基本獎勵級距',
    ai: {
      REACTION_TIME: 0.24,      // 反應延遲（秒）：越大越慢
      PREDICT_ERROR: 70,        // 落點預測誤差（像素）
      BIG_MISTAKE_CHANCE: 0.24, // 嚴重判斷失誤機率
      BIG_MISTAKE_ERROR: 150,   // 嚴重失誤時的誤差（像素）
      CONTACT_OFFSET: 20,
      DEADZONE: 14,             // 移動決策：離目標多近就停（越大越不精準）
      HOME_X: 1010,
      JUMP_CHANCE: 0.30,        // 跳躍時機：起跳機率
      JUMP_TRIGGER_DX: 80,
      JUMP_TRIGGER_MIN_Y: 280,
      JUMP_TRIGGER_MAX_Y: 470,
      HIT_CHANCE: 0.30,         // 主動擊球使用頻率
      AIM_FORWARD_CHANCE: 0.20, // 攻擊方向：往前壓的機率
      AIM_BACK_CHANCE: 0.35,    // 攻擊方向：高吊（好接）的機率
      PREDICT_MAX_TIME: 3.0,
      HARD_BALL_DELAY: 0,
    },
  },
  orange: {
    name: '橘子怪',
    level: '中級',
    desc: '反應正常，會接球也會進攻。',
    reward: '進階獎勵級距',
    ai: {
      // v0.2.4（volleyball-reward-ai-v1.1）：基礎難度再小幅降低（移動、跳躍、擊球頻率不變）
      //   修改前（v0.2.3）：反應 0.17／誤差 54／嚴重失誤 0.19（誤差 130）／困難球延遲 0
      REACTION_TIME: 0.18,
      PREDICT_ERROR: 60,
      BIG_MISTAKE_CHANCE: 0.20,
      BIG_MISTAKE_ERROR: 138,
      HARD_BALL_DELAY: 0.03,
      CONTACT_OFFSET: 20,
      DEADZONE: 10,
      HOME_X: 1010,
      JUMP_CHANCE: 0.50,
      JUMP_TRIGGER_DX: 80,
      JUMP_TRIGGER_MIN_Y: 280,
      JUMP_TRIGGER_MAX_Y: 470,
      HIT_CHANCE: 0.60,
      AIM_FORWARD_CHANCE: 0.36,
      AIM_BACK_CHANCE: 0.25,
      PREDICT_MAX_TIME: 3.0,
    },
  },
  orange_king: {
    name: '橘子王',
    level: '高級',
    desc: '反應很快、落點很準，常常強力進攻！',
    reward: '高級獎勵級距',
    ai: {
      REACTION_TIME: 0.12,
      PREDICT_ERROR: 38,
      BIG_MISTAKE_CHANCE: 0.12,
      BIG_MISTAKE_ERROR: 120,
      CONTACT_OFFSET: 22,
      DEADZONE: 8,
      HOME_X: 1010,
      JUMP_CHANCE: 0.80,
      JUMP_TRIGGER_DX: 80,
      JUMP_TRIGGER_MIN_Y: 280,
      JUMP_TRIGGER_MAX_Y: 470,
      HIT_CHANCE: 0.78,
      AIM_FORWARD_CHANCE: 0.50,
      AIM_BACK_CHANCE: 0.12,
      PREDICT_MAX_TIME: 3.0,
      HARD_BALL_DELAY: 0,
    },
  },
};
// 勝利／輸球獎勵（只用來在「獨立測試網址」的結算畫面顯示，不發放任何東西）
// 冒險比賽的實際發放由冒險主線計算（rpg-continent2 VB_CONFIG.reward），兩邊數字相同
const REWARD_PREVIEW = {
  win: { scorpion: { b260: 6, round: 2, coins: 42 }, orange: { b260: 8, round: 4, coins: 50 }, orange_king: { b260: 12, round: 8, coins: 80 } },
  lose: { b260: 4, round: 0 },
  losePerPoint(score) { return score <= 0 ? 0 : score <= 2 ? 3 : score <= 5 ? 5 : 7; },
};
for (const id of Object.keys(REWARD_PREVIEW.win)) { const w = REWARD_PREVIEW.win[id]; AI_PROFILES[id].reward = `勝利：260×${w.b260}・圓氣球×${w.round}・金幣${w.coins}`; }

// =========================================================
// 【長回合疲勞】v0.2.4（volleyball-reward-ai-v1.1）
// 同一球裡，玩家每「成功把球送過網到電腦場地」一次＝ 1 次有效回擊（按鍵、跳躍、空按、同一次碰撞的多個畫面都不算）
// 疲勞程度 0～1：回擊次數 < startAt → 0；從 startAt 開始每多一次增加一格，到 fullAt 達到上限 1（不會再增加）
// 疲勞只會讓電腦「判斷變慢、落點猜得比較不準、比較容易嚴重判斷錯誤、遠的球比較晚出發」
//   ・不改移動速度、跳躍、擊球力量、球的物理、比分；電腦仍然會追球、會擊球
// 每一球開始發球時歸零（不會跨球累積）
// =========================================================
const FATIGUE_CONFIG = {
  HARD_BALL_DX: 260,          // 落點離電腦目前位置超過這個距離＝困難球
  scorpion: {                 // 初級：第 3 次開始、第 6 次到上限、效果較明顯
    enabled: true, startAt: 3, fullAt: 6,
    reactionAdd: 0.10,        // 反應延遲最多 +0.10 秒
    predictErrorAdd: 36,      // 落點預測誤差最多 +36 像素
    bigMistakeAdd: 0.12,      // 嚴重判斷失誤機率最多 +12%
    hardBallDelayAdd: 0.10,   // 困難球額外延遲最多 +0.10 秒（困難球救援能力衰減上限）
  },
  orange: {                   // 中級：第 4 次開始、第 7 次到上限、效果較輕
    enabled: true, startAt: 4, fullAt: 7,
    reactionAdd: 0.05,
    predictErrorAdd: 18,
    bigMistakeAdd: 0.06,
    hardBallDelayAdd: 0.05,
  },
  orange_king: { enabled: false },  // 高級：本次不加入疲勞
};
function fatigueOf(opponentId, returns) {
  const F = FATIGUE_CONFIG[opponentId];
  if (!F || !F.enabled || returns < F.startAt) return 0;
  return Math.min(1, (returns - F.startAt + 1) / (F.fullAt - F.startAt + 1));
}

const selection7=new URLSearchParams(location.search);
const requested7=selection7.get('opponent');
const chosen7=requested7==='orange'||(requested7==='orange_king'&&selection7.get('level')!=='happy')?requested7:'scorpion';
const OPPONENT_ORDER=[chosen7];
const king7=chosen7==='orange_king', citrus7=chosen7==='orange';
const factor7=king7?16:citrus7?13:10;
const score7=()=>Math.round(pointsMG*factor7/10);
const move7=king7?'王級重砲':citrus7?'橘旋飛球':'毒蠍突襲';
const tint7=king7?'#ff4524':citrus7?'#ff9625':'#b245ff';
const DIFFICULTY_ID = { scorpion: 'beginner', orange: 'intermediate', orange_king: 'advanced' };

// =========================================================
// 【角色圖片顯示設定】CHARACTER_VISUAL_CONFIG
// 只影響畫面，不影響任何物理、碰撞、擊球或 AI。
//
// scale    ：原圖縮放倍率。同一角色五個動作共用 → 切換時大小一致
// anchorX/Y：原圖中的對齊點（原圖像素，已依透明範圍實際量測）
//   feet   ＝ 身體重心的水平位置 + 腳底最低點 → 對到地面站立點（碰撞圓正下方）
//   center ＝ 身體重心 → 對到碰撞圓中心（撲球用）
// bottomY  ：人物最低點（撲球時用來避免畫到地板下）
// facing   ：原圖朝向。1 = 朝右，-1 = 朝左，0 = 正面（不鏡像）
// offsetX/Y：遊戲畫面上的微調（遊戲像素；向右／向下為正；鏡像時 X 自動反轉）
// =========================================================
const CHARACTER_VISUAL_CONFIG = {
  DIVE_POSE_TIME: 0.35,      // 成功主動擊球後，撲球姿勢停留秒數（純視覺）
  TURN_BACK_DELAY: 0.15,     // 停止移動後，幾秒轉回面向球網（純視覺；避免來回小步時一直翻面）
  KEEP_ABOVE_GROUND: true,   // 撲球圖片不會畫到地板下方（純視覺）
  PRESCALE: 2.5,             // 圖片預先縮小到「顯示大小 × 這個倍率」，兼顧清晰與手機記憶體
  CHARACTERS: {
    v: {
      folder: 'v', prefix: 'v',
      scale: 0.14, offsetX: 0, offsetY: 0,      // 基準身高約 165（實際再乘 CONFIG.CHARACTER_SIZE）
      geometry: ['#9b6be0', '#5d3a9a'],
      poses: {
        idle: { anchor: 'feet',   anchorX: 601, anchorY: 1207, bottomY: 1207, facing:  1, offsetX: 0, offsetY: 0 },
        jump: { anchor: 'feet',   anchorX: 613, anchorY: 1131, bottomY: 1131, facing:  1, offsetX: 0, offsetY: 0 },
        dive: { anchor: 'center', anchorX: 647, anchorY: 580,  bottomY: 1072, facing:  1, offsetX: 0, offsetY: 0 },
        win:  { anchor: 'feet',   anchorX: 595, anchorY: 1180, bottomY: 1180, facing:  1, offsetX: 0, offsetY: 0 },
        lose: { anchor: 'feet',   anchorX: 602, anchorY: 1204, bottomY: 1204, facing:  1, offsetX: 0, offsetY: 0 },
      },
    },
    scorpion: {
      folder: 'scorpion', prefix: 'scorpion',
      scale: 0.36, offsetX: 0, offsetY: 0,      // 原圖 512px；待機約 123×126
      geometry: ['#e86fb5', '#9b2f73'],
      poses: {
        idle: { anchor: 'feet',   anchorX: 240, anchorY: 430, bottomY: 430, facing:  1, offsetX: 0, offsetY: 0 },
        jump: { anchor: 'feet',   anchorX: 247, anchorY: 428, bottomY: 428, facing:  1, offsetX: 0, offsetY: 0 },
        dive: { anchor: 'center', anchorX: 227, anchorY: 279, bottomY: 406, facing:  1, offsetX: 0, offsetY: 0 },
        win:  { anchor: 'feet',   anchorX: 242, anchorY: 441, bottomY: 441, facing:  1, offsetX: 0, offsetY: 0 },
        lose: { anchor: 'feet',   anchorX: 265, anchorY: 415, bottomY: 415, facing: -1, offsetX: 0, offsetY: 0 },
      },
    },
    orange: {
      folder: 'orange', prefix: 'orange',
      scale: 0.165, offsetX: 0, offsetY: 0,     // 待機約 131×131
      geometry: ['#ff9a3c', '#b85d10'],
      poses: {
        idle: { anchor: 'feet',   anchorX: 586, anchorY: 1002, bottomY: 1002, facing:  1, offsetX: 0, offsetY: 0 },
        jump: { anchor: 'feet',   anchorX: 598, anchorY: 1000, bottomY: 1000, facing:  1, offsetX: 0, offsetY: 0 },
        dive: { anchor: 'center', anchorX: 618, anchorY: 623,  bottomY: 997,  facing:  1, offsetX: 0, offsetY: 0 },
        win:  { anchor: 'feet',   anchorX: 591, anchorY: 1019, bottomY: 1019, facing:  1, offsetX: 0, offsetY: 0 },
        lose: { anchor: 'feet',   anchorX: 603, anchorY: 983,  bottomY: 983,  facing:  1, offsetX: 0, offsetY: 0 },
      },
    },
    orange_king: {
      folder: 'orange_king', prefix: 'orange_king',
      scale: 0.15, offsetX: 0, offsetY: 0,      // 待機約 171×176（魔王體型較大）
      geometry: ['#ff7a1a', '#8a3d00'],
      poses: {
        idle: { anchor: 'feet',   anchorX: 662, anchorY: 1206, bottomY: 1206, facing:  1, offsetX: 0, offsetY: 0 },
        jump: { anchor: 'feet',   anchorX: 631, anchorY: 1165, bottomY: 1165, facing:  1, offsetX: 0, offsetY: 0 },
        dive: { anchor: 'center', anchorX: 636, anchorY: 661,  bottomY: 1128, facing:  1, offsetX: 0, offsetY: 0 },
        win:  { anchor: 'feet',   anchorX: 648, anchorY: 1202, bottomY: 1202, facing:  1, offsetX: 0, offsetY: 0 },
        lose: { anchor: 'feet',   anchorX: 671, anchorY: 1162, bottomY: 1162, facing:  1, offsetX: 0, offsetY: 0 },
      },
    },
  },
};

// =========================================================
// 【球場美術設定】COURT_VISUAL_CONFIG（v0.2.1）
// 只影響畫面，不影響任何物理。所有位置都以遊戲世界座標（1280×720）為準。
// visible*：原圖中「實際看得到的範圍」（依透明通道量測，原圖像素）
// 縮放倍率由物理尺寸自動算出，不用手填：
//   地面：可見寬度 → 球場寬 1280；可見上緣 → 物理地板 GROUND_Y
//   球網：可見頂端（粉紅氣球頭）→ 物理網頂 NET_TOP；可見底部 → 地板；網柱中心 → NET_X
// offsetX / offsetY：遊戲世界像素微調（向右／向下為正）
// =========================================================
const COURT_VISUAL_CONFIG = {
  background: {
    file: 'assets/court/volleyball_arena_bg.webp',      // 實際 1672×941（16:9，無透明）
    offsetX: 0, offsetY: 0,
    extendMirror: true,     // 寬螢幕側邊以水平鏡像延伸
  },
  ground: {
    file: 'assets/court/volleyball_court_ground.webp',  // 實際 2172×724，透明
    visibleLeft: 36, visibleRight: 2135,               // 可見寬 2100 → 縮放 0.6095
    visibleTop: 311,                                   // 平台上緣（平坦部分）→ 對齊物理地板
    visibleBottom: 487,                                // 平台底部
    // v0.2.3（#05）：站立線＝球場白線中間。原本把「平台後緣」(311) 對到地板，角色腳底和網柱底座看起來站在平台後方的邊緣；
    //   場地兩條白線在原圖 y 323～325 與 371～373，中間 ≈ 348 → (348 − 311) × 0.6095 ≈ 23 遊戲像素。
    //   只把地面圖往上移 23 像素；物理地板 GROUND_Y、角色、球網、球的位置與碰撞全部不變。
    offsetX: 0, offsetY: -23,
  },
  net: {
    file: 'assets/court/volleyball_net.webp',           // 實際 1254×1254，透明，側視網柱
    visibleLeft: 573, visibleRight: 679,               // 最寬處（網頂氣球）
    visibleTop: 120,                                   // 網頂氣球最高點 → 對齊物理網頂
    visibleBottom: 1143,                               // 底座最低點 → 對齊地板
    centerX: 625.5,                                    // 網柱中心 → 對齊 NET_X
    postWidth: 76,                                     // 網柱寬（縮放後約 15.6，物理網寬 16）
    offsetX: 0, offsetY: 0,
  },
  PRESCALE: 2.5,            // 球網圖先縮小到「顯示大小 × 這個倍率」，清晰又省記憶體
};

// 【正式排球圖片】只影響畫面；碰撞仍是半徑 BALL_RADIUS 的圓
const BALL_VISUAL_CONFIG = {
  file: 'assets/volleyball_ball.webp',
  centerX: 618,          // 原圖中球的可見中心（依透明範圍量測）
  centerY: 643,
  visibleRadius: 481,    // 原圖中球的可見半徑（約 937×988 的平均）
  sizeFactor: 1.08,      // 顯示半徑 = 碰撞半徑 × 這個倍率（球體凹凸邊緣看起來才不會比實際小）
  spinFactor: 1,         // 旋轉視覺倍率
};

// 【音訊設定】檔案不存在或載入失敗會自動略過，不影響遊戲
const AUDIO_CONFIG = {
  BASE: 'assets/audio/',
  BGM: {
    menu: { file: 'bgm/volleyball_menu_bgm.mp3', volume: 0.38 },
    game: { file: 'bgm/volleyball_game_bgm.mp3', volume: 0.42 },
  },
  BGM_FADE: 0.6,          // BGM 淡入淡出秒數
  SFX_MASTER: 0.9,
  SFX: {                  // volume：個別音量；minGap：同一音效最短間隔（秒），防止連發
    ball_bounce:   { volume: 0.80, minGap: 0.08 },
    ball_hit:      { volume: 0.85, minGap: 0.08 },
    player_jump:   { volume: 0.55, minGap: 0.12 },
    ball_ground:   { volume: 0.85, minGap: 0.30 },
    ball_net:      { volume: 0.40, minGap: 0.35 },
    score:         { volume: 0.75, minGap: 0.30 },
    victory:       { volume: 0.80, minGap: 1.00 },
    defeat:        { volume: 0.80, minGap: 1.00 },
    ui_click:      { volume: 0.60, minGap: 0.05 },
    serve_whistle: { volume: 0.40, minGap: 0.50 },
  },
  NET_MIN_IMPACT: 140,    // 球撞網的速度低於此值不出聲（避免球在網頂滾動時一直響）
};

// 【手機按鈕設定】按鈕直接疊在畫面上，不縮小球場
const TOUCH_CONFIG = {
  BUTTON_VH: 0.235,       // 按鈕直徑 = 可視高度 × 這個比例
  BUTTON_MIN: 66,         // 最小直徑（px）
  BUTTON_MAX: 118,        // 最大直徑（px）
  GAP_RATIO: 0.16,        // 按鈕間距 = 直徑 × 這個比例
  HIT_RADIUS: 0.80,       // 觸控判定半徑 = 直徑 × 這個比例（按鈕本身半徑為 0.5，所以判定範圍比外觀大）
  EDGE: 12,               // 距離螢幕邊緣（px，另加安全區域）
};

// 衍生常數
const STEP = 1 / CONFIG.PHYSICS_HZ;
const NET_LEFT = CONFIG.NET_X - CONFIG.NET_W / 2;
const NET_RIGHT = CONFIG.NET_X + CONFIG.NET_W / 2;
const NET_TOP = CONFIG.GROUND_Y - CONFIG.NET_H;
const BR = CONFIG.BALL_RADIUS;
// 角色碰撞半徑因角色而異：每個角色身上有 c.r（半徑）與 c.groundY（站在地上時的中心高度）

// =========================================================
// 狀態
// =========================================================
const STATE = {
  TITLE: 'TITLE',
  SERVE_READY: 'SERVE_READY',
  RALLY: 'RALLY',
  POINT_SCORED: 'POINT_SCORED',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
};

const game = {
  state: STATE.TITLE,
  pausedFrom: null,
  server: 'left',          // 'left' = 玩家，'right' = 電腦
  score: { left: 0, right: 0 },
  pointTimer: 0,
  pointWinner: null,
  ballEventId: 0,          // 每次有人碰球／發球就 +1（AI 用來判斷新的一球）
  opponent: 'orange',      // 目前對手（scorpion / orange / orange_king）
  ticks: 0,
  winner: null,
  // v0.2.4 長回合疲勞：本球的有效回擊次數（每次發球歸零）
  rallyReturns: 0,
  lastToucher: null,       // 'left' / 'right' / null（發球後還沒有人碰）
  returnCounted: false,    // 玩家這一次碰球送過網，是否已經算過
};

const params = new URLSearchParams(location.search);

const little=params.get('level')==='happy';
if(little) CONFIG.TARGET_SCORE=3;
const hosted6=params.get('hosted')==='1'&&parent!==window&&!params.has('preview')&&!params.has('practice')&&!params.has('debug');
const mode6=little?'happy':'classic',rules6='volleyball-'+mode6+'-test7';
let ticket6=null,sent6=false,points6=[],stats6={returns:0,perfect:0};
function post6(op,data={}){
 if(hosted6)parent.postMessage({op,runId:ticket6?.runId,...data},location.origin)
}
function boot6(){
 if(!hosted6){if(!MiniLoading.demo)prepareMatch();return}
 document.getElementById('btnAgain').hidden=true;
 addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==parent)return;
  const m=e.data||{},t=m.ticket;
  if(m.op==='start'&&!ticket6&&t?.runId&&t.gameId==='volleyball'&&t.modeId===mode6&&t.rulesVersion===rules6&&t.opponentId===chosen7){
    ticket6=t;prepareMatch();return
  }
  if(!ticket6||m.runId&&m.runId!==ticket6.runId)return;
  if(m.op==='pause')pauseGame();if(m.op==='resume')resumeGame()
 });
 post6('ready')
}
function finish6(){
 if(!hosted6||!ticket6||sent6)return;
 sent6=true;post6('finish',{gameId:'volleyball',modeId:mode6,rulesVersion:rules6,seed:ticket6.seed,opponentId:chosen7,baseScore:pointsMG,score:score7(),completed:true,practice:false,preview:false,points:points6})
}

let pointsMG=0, perfectMG=false, perfectFX=0, returnsMG=0, bonusMG=0;
// Assisted rallies. Each defender needs to reach the actual ball.
let cutMG=null,usedMG=false,boostMG=false,boomMG=0;
// Classic only. Charge is earned once at the net, never on serve or on a meteor.
let classicCharge=0,classicArmed=false,classicActive=false,classicMeteor=false;
let classicSave=false,classicTap=false,incomingSpike=false,spikeHit=false;
let chargeNote='',chargeTime=0;
const portrait=new Image();
if(!little)portrait.src='meteor.webp';
// MG02 Test 6 • Scorpion counter. Independent from player charge and scoring.
const defense7=!little||citrus7;
const drill=defense7&&params.get('practice')==='defense';
const venomArt=new Image();
if(defense7)venomArt.src=chosen7+'-spike.webp';
let venom=null,venomUsed=false,venomCount=0,blockTap=false,shieldGlow=0;
const blockEnd7=little?2.05:1.70;
const blockWindow=t=>t>=1.14&&t<=blockEnd7;
function aura7(){
 if(!defense7||game.state!==STATE.RALLY||venomUsed&&venom?.phase!=='warning'||!venom&&venomCount<2)return;
 const g=ctx,t=performance.now()/250;
 g.save();g.translate(cpu.x,cpu.y);
 const radius=cpu.r*1.65+13*Math.sin(t*2);
 const glow=g.createRadialGradient(0,0,0,0,0,radius*1.55);
 glow.addColorStop(0,tint7);glow.addColorStop(.62,tint7+'ad');glow.addColorStop(1,tint7+'00');
 g.fillStyle=glow;g.fillRect(-240,-240,480,480);
 for(let i=0;i<6;i++){
  g.rotate(Math.PI/3);g.beginPath();g.strokeStyle=i%2?'#fff59b':tint7;g.lineWidth=king7?11:6;
  g.arc(0,0,radius+i%2*10,t,t+(citrus7?.89:.52));g.stroke()
 }
 g.restore()
}
function challenge(){
 if(!defense7||practice||venom||venomUsed||classicActive||classicMeteor||game.state!==STATE.RALLY)return;
 if(!drill&&++venomCount<3)return;
 venomUsed=true;venomCount=0;blockTap=false;
 venom={phase:'warning',quiet:0,t:0,block:false,trail:[],sx:ball.x,sy:ball.y};
 sfx('serve_whistle',.6);
}
// Resolve against the displayed cue before advancing the simulation.
// Keep the first result on the same cut-in and swallow repeat taps.
function judgeCue(q,pressed,dt,valid,end=1.70){
 if(!q.result){
   if(pressed || q.t>end){
     q.result=valid(q.t)?'hit':q.t>end?'late':'early';
   }else{
     q.t+=dt;
     if(q.t<=end)return false;
     q.result='late';
   }
   q.hold=.50;
   if(q.result==='hit'){sfx('ball_hit',.85);sfx('ui_click',.9,.075)}
   else sfx('ball_net',.85);
   return false;
 }
 q.hold-=dt;
 return q.hold<=0;
}
function cueBadge(g,q,x,y){
 const ok=q.result==='hit';
 g.save();g.translate(x,y);
 const k=1+.16*Math.max(0,(q.hold-.32)/.18);g.scale(k,k);
 g.beginPath();g.arc(0,0,93,0,Math.PI*2);
 g.fillStyle=ok?'#066350':'#96273c';g.fill();g.lineWidth=10;
 g.strokeStyle=ok?'#78ffdb':'#ffb499';g.stroke();
 g.beginPath();g.strokeStyle='white';g.lineWidth=19;g.lineCap='round';g.lineJoin='round';
 if(ok){g.moveTo(-44,0);g.lineTo(-12,32);g.lineTo(46,-35)}
 else{g.moveTo(-32,-32);g.lineTo(32,32);g.moveTo(-32,32);g.lineTo(32,-32)}
 g.stroke();g.restore();
}
function cueText(q,success){
 return q.result==='hit'?success:q.result==='early'?'太早了！':'太晚了！';
}
function defenseInput(e){
 if(!['warning','aim'].includes(venom?.phase)||game.state!==STATE.RALLY)return;
 if(e.type==='pointerdown'&&(e.button!==0||e.target.closest('#btnPause,#btnMute')))return;
 if(e.type==='keydown'&&e.code!=='Space')return;
 e.preventDefault();e.stopImmediatePropagation();
 if(venom.phase==='warning'||venom.quiet>0){venom.quiet=.18;return}
 if(!e.repeat)blockTap=true;
}
addEventListener('pointerdown',defenseInput,true);addEventListener('keydown',defenseInput,true);
function defendStep(dt){
 const a=venom;
 if(game.state!==STATE.RALLY)return false;
 shieldGlow=Math.max(0,shieldGlow-dt);
 if(!a)return false;
 a.quiet=Math.max(0,a.quiet-dt);
 if(a.phase==='warning'){
   if((a.t+=dt)>=.60){clearAllInputs();blockTap=false;a.phase='aim';a.t=0}
   return true
 }
 if(a.phase==='aim'){
   const tapped=blockTap;blockTap=false;
   if(!judgeCue(a,tapped,dt,blockWindow,blockEnd7))return true;
   a.block=a.result==='hit';
   a.phase='attack';a.t=0;a.x=a.block?Math.max(85,Math.min(452,player.x-68)):(player.x<275?player.x+165:player.x-175);
   a.start=Math.max(812,Math.min(1140,cpu.x));
   incomingSpike=true;classicSave=false;perfectMG=false;
   game.lastToucher='right';game.returnCounted=false;
   clearAllInputs();player.prevHit=false;game.ballEventId++;
   return true;
 }
 a.t+=dt;
 const prev=ball.x;
 if(a.phase==='attack'){
   if(a.t<.26){
     const u=a.t/.26;
     ball.x=a.sx+(a.start-a.sx)*u;ball.y=a.sy+(154-a.sy)*u;
     if(cpu.onGround){cpu.onGround=false;cpu.vy=-995}
     cpuCtrl.left=cpu.x>a.start+12;cpuCtrl.right=cpu.x<a.start-12;
     cpuCtrl.jump=cpuCtrl.hit=false;updateCharacter(cpu,dt,true,false);
     updateCharacter(player,dt,true,true);
     return true;
   }
   if(!a.launched){a.launched=true;cpu.poseDir=-1;cpu.poseTimer=.32;sfx('ball_hit')}
   const flight=king7?.65:citrus7?.79:.87,u=Math.min(1,(a.t-.26)/flight);
   a.trail.push([ball.x,ball.y]);if(a.trail.length>11)a.trail.shift();
   ball.x=a.start+(a.x-a.start)*u;ball.y=154+(CONFIG.GROUND_Y-BR-154)*u**3+(citrus7?52*Math.sin(u*2*Math.PI):0);
   ball.vx=(a.x-a.start)/flight;ball.vy=3*(CONFIG.GROUND_Y-BR-154)*u*u/flight;ball.spin-=dt*19;
   cpuCtrl.left=cpuCtrl.right=false;updateCharacter(cpu,dt,false,false);
   updateCharacter(player,dt,!a.block,true);
   if(a.block&&u>=.86){
     a.phase='save';a.t=0;a.bx=ball.x;a.by=ball.y;a.trail=[];
     shieldGlow=.85;player.poseTimer=.23;player.poseDir=1;player.hitTimer=0;
     game.lastToucher='left';game.returnCounted=false;game.ballEventId++;
     classicSave=true;incomingSpike=false;sfx('ball_bounce');
     if(little){venom=null;arcMG('left',false)}
     return true;
   }
   if(!a.block&&ball.x<NET_LEFT-BR){
     resolveCharacter(player);
     if(game.lastToucher==='left'){venom=null;return true}
   }
   if(u>=1){venom=null;scorePoint('right')}
   return true;
 }
 const f=Math.min(1,a.t/.96);
 ball.x=a.bx+(950-a.bx)*f;ball.y=a.by+(430-a.by)*f-970*f*(1-f);
 ball.vx=(950-a.bx)/.96;ball.vy=(430-a.by-970*(1-2*f))/.96;
 ball.spin+=dt*17;countReturn(prev);
 updateAI(dt);updateCharacter(cpu,dt,true,true);updateCharacter(player,dt,true,true);
 if(ball.x>NET_RIGHT+BR)resolveCharacter(cpu);
 if(f===1||game.lastToucher==='right')venom=null;
 return true;
}
function drawDefense(){
 if(!defense7||game.state!==STATE.RALLY)return;
 if(shieldGlow>0)bannerText('完美防禦！',180,'#095581',40);
 const a=venom;if(!a)return;
 if(a.phase==='warning'){bannerText('⚠ '+move7+'！準備防禦',228,'#562151',49);return}
 const g=ctx;g.save();
 if(a.phase==='aim'){
   const t=a.t,go=blockWindow(t),cx=260,cy=354;
   g.fillStyle='#15102f99';g.fillRect(0,0,1280,720);
   const grad=g.createLinearGradient(0,0,1280,0);
   grad.addColorStop(0,'#0a2b55');grad.addColorStop(.57,'#511769');grad.addColorStop(1,tint7);
   g.fillStyle=grad;g.strokeStyle='#e99cff';g.lineWidth=10;
   g.beginPath();g.moveTo(0,126);g.lineTo(1280,191);g.lineTo(1280,615);g.lineTo(0,548);g.closePath();g.fill();g.stroke();
   for(let i=0;i<28;i++){
    const y=208+i*12,x=1280-((i*351+850*t)%1700);
    g.fillStyle='#ffffff1c';g.fillRect(x,y,240,i%4+1)
   }
   const art=venomArt.naturalWidth?venomArt:sprites.chars[chosen7]?.images.jump;
   if(art){const k=Math.min(510/art.naturalWidth,465/art.naturalHeight);
    g.drawImage(art,1024-art.naturalWidth*k/2+Math.max(0,1-t/.22)*480,359-art.naturalHeight*k/2,art.naturalWidth*k,art.naturalHeight*k)}
   g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
   function text6(msg,x,y,size,color){
     g.font='900 '+size+'px system-ui';g.strokeStyle='#200e41';g.lineWidth=10;g.strokeText(msg,x,y);g.fillStyle=color;g.fillText(msg,x,y)
   }
   text6((king7?'橘子王':citrus7?'橘子怪':'蠍子怪')+'出招！',602,252,37,'#ffb9ec');text6(move7,602,336,74,'#fff095');
   if(a.result){
     cueBadge(g,a,cx,cy);
     text6(cueText(a,'防禦成功！'),602,434,55,a.result==='hit'?'#86ffe3':'#ffb499');
     g.restore();return
   }
   text6(isTouchDevice?(go?'點一下防禦！':'兩圈重合時點！'):(go?'按空白鍵防禦！':'重合時按空白鍵'),602,434,43,go?'#75fff7':'white');
   g.translate(cx,cy);
   g.beginPath();g.arc(0,0,97,0,Math.PI*2);g.fillStyle='#092f59';g.fill();
   g.strokeStyle='#ffe05a';g.lineWidth=11;g.stroke();
   const r=go?97:117+95*Math.max(0,1-(t-.17)/.97);
   g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.strokeStyle=go?'#fff078':'#5ffffa';g.lineWidth=go?19:9;g.stroke();
   g.beginPath();g.moveTo(0,-62);g.lineTo(54,-43);g.quadraticCurveTo(55,35,0,66);g.quadraticCurveTo(-55,35,-54,-43);g.closePath();
   g.fillStyle='#278bd2';g.fill();g.lineWidth=6;g.strokeStyle='white';g.stroke();text6('守',0,0,53,'white');
 }else if(a.phase==='attack'&&a.block){
   g.beginPath();g.arc(player.x,player.y,146,-1.6,.9);g.strokeStyle='#66fffb';g.lineWidth=12;g.stroke();
 }
 g.restore()
}

const practice=!little&&params.get('practice')==='meteor';
const gauge=document.querySelector('#charge');
function classicToggle(){
 if(venom||little||classicCharge<100||cutMG||![STATE.SERVE_READY,STATE.RALLY].includes(game.state))return;
 classicArmed=!classicArmed;sfx('ui_click');
}
function chargeUI(){
 if(little)return;
 el.controls.style.visibility=(classicActive||venom?.phase==='aim')?'hidden':'';gauge.hidden=venom?.phase==='aim'||!!cutMG||![STATE.SERVE_READY,STATE.RALLY,STATE.POINT_SCORED].includes(game.state);
 const ready=classicCharge===100;
 const label=classicArmed?(isTouchDevice?'已預約 ✓':'已預約 · X 取消'):ready?isTouchDevice?'預約殺球':'★ 流星殺球 [X]':chargeTime>0&&!isTouchDevice?chargeNote+'  '+classicCharge+'%':'集氣  '+classicCharge+'%';
 if(gauge.textContent!==label){
   gauge.textContent=label;gauge.style.setProperty('--energy',classicCharge+'%');
   gauge.classList.toggle('full',ready);gauge.setAttribute('aria-pressed',String(classicArmed));
 }
}
gauge.addEventListener('click',()=>{gauge.blur();classicToggle()});
window.addEventListener('pointerdown',e=>{
 if(little||!classicActive||game.state!==STATE.RALLY||e.button!==0||e.target.closest('#btnPause,#btnMute'))return;
 e.preventDefault();e.stopImmediatePropagation();classicTap=true;
},{capture:true});
function classicContact(c,activeHit){
 if(c===cpu){
   incomingSpike=spikeHit;classicSave=false;classicMeteor=false;shot=null;boomMG=0;
 }else{
   classicSave=incomingSpike;incomingSpike=false;
   if(activeHit&&classicArmed&&classicCharge===100&&game.state===STATE.RALLY){
     classicCharge=0;classicArmed=false;classicActive=true;classicTap=false;
     cutMG={t:0};sfx('ball_bounce',.65);
   }
 }
 spikeHit=false;
}
function classicTiming(dt){
 chargeTime=Math.max(0,chargeTime-dt);
 if(!classicActive||game.state!==STATE.RALLY)return false;
 const tapped=classicTap;classicTap=false;
 if(!judgeCue(cutMG,tapped,dt,windowMG))return true;
 const hit=cutMG.result==='hit';
 classicActive=false;cutMG=null;
 if(!hit){chargeNote='普通回擊';chargeTime=.9;return true}
 classicMeteor=true;boomMG=.68;
 // Lift from actual contact into an overhead strike. The AI can still defend.
 const tx=cpu.x<950?1170:900;
 shot={meteor:true,jump:true,x0:Math.min(ball.x,520),y0:Math.min(ball.y,236),
   fromX:ball.x,fromY:ball.y,x1:tx,t:0,trail:[]};
 player.poseTimer=0;player.vy=-830;player.onGround=false;
 ball.vx=0;ball.vy=0;game.ballEventId++;sfx('player_jump');
 return true;
}
function classicFlight(dt){
 const q=shot,prev=ball.x;q.t+=dt;
 if(q.t<.20){
   const f=q.t/.20;
   ball.x=q.fromX+(q.x0-q.fromX)*f;ball.y=q.fromY+(q.y0-q.fromY)*f;
   return false;
 }
 if(!q.fired){
   q.fired=true;player.poseDir=1;player.poseTimer=.30;
   sfx('ball_hit');sfx('ball_bounce',.55,.04);game.ballEventId++;
 }
 q.trail.push([ball.x,ball.y]);if(q.trail.length>13)q.trail.shift();
 const duration=.58, f=Math.min(1,(q.t-.20)/duration);
 ball.x=q.x0+(q.x1-q.x0)*f;
 ball.y=q.y0+(CONFIG.GROUND_Y-BR-q.y0)*f*f*f*f;
 ball.vx=(q.x1-q.x0)/duration;ball.vy=4*(CONFIG.GROUND_Y-BR-q.y0)*f**3/duration;
 ball.spin+=dt*22;countReturn(prev);
 if(ball.x>NET_RIGHT+BR)resolveCharacter(cpu);
 return classicMeteor&&f===1;
}

const windowMG=t=>t>=1.28&&t<=(little?2.11:1.70);
function specialMG(dt){
 boomMG=Math.max(0,boomMG-dt);
 if(!little)return classicTiming(dt);if(game.state!==STATE.RALLY)return false;
 if(!cutMG&&!usedMG&&armedMG&&game.rallyReturns>=1&&player.y<460&&player.vy<0){
   usedMG=true;cutMG={t:0,ready:!playerCtrl.hit};sfx('ball_bounce',.65);
 }
 if(!cutMG)return false;
 const q=cutMG;q.t+=dt;
 if(!playerCtrl.hit)q.ready=true;
 if(q.ready&&playerCtrl.hit){
   q.ready=false;
   if(windowMG(q.t)){boostMG=true;cutMG=null;return false}
 }
 if(q.t>=2.22)cutMG=null;
 return true;
}
function cutArtMG(){
 const g=ctx;
 if(boomMG>0){
   g.save();g.globalAlpha=Math.min(1,boomMG*4);
   const k=1-boomMG/.68;
   g.translate(shot.x0,shot.y0);g.strokeStyle='#fff599';g.lineWidth=7;
   for(let i=0;i<16;i++){g.rotate(Math.PI/8);g.beginPath();g.moveTo(50+90*k,0);g.lineTo(65+140*k,0);g.stroke()}
   g.restore();
 }
 if(!cutMG)return;
 const t=cutMG.t,go=windowMG(t),enter=cutMG.result?1:1-Math.pow(1-Math.min(1,t/.19),3);
 g.save();g.fillStyle='rgba(16,9,54,.54)';g.fillRect(0,0,1280,720);
 g.translate(-1280*(1-enter),0);
 const grad=g.createLinearGradient(0,0,1250,250);
 ['#ff5471','#bb3178','#5222ac','#1a145c'].forEach((v,i)=>grad.addColorStop(i/3,v));
 g.beginPath();g.moveTo(-10,207);g.lineTo(1290,109);g.lineTo(1290,514);g.lineTo(-10,611);g.closePath();
 g.fillStyle=grad;g.fill();g.strokeStyle='#ffe86a';g.lineWidth=12;g.stroke();g.clip();
 for(let i=0;i<42;i++){
  const x=(i*339+t*950)%1650-360,y=145+(i*71)%470;
  g.fillStyle=i%3?'#ffffff22':'#ffda5e44';g.beginPath();g.moveTo(x,y);g.lineTo(x+300,y-39);g.lineTo(x,y+3+i%8);g.fill()
 }
 const v=sprites.chars.v?.images.jump;
 const hasArt=!little&&portrait.naturalWidth>0;
 if(!hasArt&&v)g.drawImage(v,-140+enter*24,164,790,790);
 g.textAlign='center';g.lineJoin='round';
 function label(s,x,y,size,col){g.font='900 '+size+'px sans-serif';g.lineWidth=10;g.strokeStyle='#28104f';g.strokeText(s,x,y);g.fillStyle=col;g.fillText(s,x,y)}
 g.save();g.translate(hasArt?634:616,340);g.rotate(-.076);label('小V 必殺技',0,-64,39,'white');label('流星殺球',0,24,76,'#fff07d');label(cutMG.result?cueText(cutMG,'殺球成功！'):go?(isTouchDevice?'點一下！':'按空白鍵！'):t>1.28?'繼續回擊':isTouchDevice?'兩圈重合時點！':'重合時按空白鍵',0,100,45,cutMG.result?(cutMG.result==='hit'?'#86ffe3':'#ffb499'):'white');g.restore();
 g.restore(); // free the timing rings from the diagonal portrait mask
 if(hasArt){
   g.save();g.translate(-560*(1-enter),0);g.shadowColor='#29104099';g.shadowBlur=12;
   g.drawImage(portrait,-27,151,560,560*2/3);g.restore()
 }
 if(cutMG.result){cueBadge(g,cutMG,1032,342);return}
 g.save();g.translate(1032,342);
 const radius=go?102: t>2.11?92:226-(little?124:104)*Math.max(0,(t-.23)/1.05);
 g.fillStyle='#180f48dd';g.beginPath();g.arc(0,0,105,0,Math.PI*2);g.fill();
 function ring(r,col,w){
   g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.strokeStyle='#261349';g.lineWidth=w+6;g.stroke();
   g.strokeStyle=col;g.lineWidth=w;g.stroke()
 }
 ring(102,'#ffd44b',10);
 g.shadowColor=go?'#ffbe00':'#29eaff';g.shadowBlur=16;
 ring(radius,go?'#fff76b':'#51faff',go?18:10);
 g.fillStyle='#fff';
 for(let i=0;i<8;i++){
   g.rotate(Math.PI/4);g.beginPath();g.moveTo(radius-7,0);g.lineTo(radius+14,-10);g.lineTo(radius+14,10);g.fill()
 }
 g.shadowBlur=0;
 if(sprites.ball.img)g.drawImage(sprites.ball.img,-80,-80,160,160);
 g.restore()
}

let armedMG=false,shot=null,smashFX=0;
function hintMG(){
 if(!little)return false;
 if(game.state===STATE.SERVE_READY)return game.server==='left';
 return game.state===STATE.RALLY&&ball.vx<0&&ball.x<NET_LEFT-BR&&ball.y<536&&!armedMG;
}
function assistMG(){
 playerCtrl.left=playerCtrl.right=playerCtrl.jump=false;
 if(game.state!==STATE.RALLY)return;
 if(playerCtrl.hit&&!player.prevHit&&hintMG()){
   armedMG=true;perfectMG=shot.t/shot.duration<.72;
 }
 const f=shot.t/shot.duration;
 const x=ball.vx<0?shot.x0+(shot.x1-shot.x0)*Math.max(.81,f):275;
 playerCtrl.left=x<player.x-8;playerCtrl.right=x>player.x+8;
 playerCtrl.jump=armedMG&&player.onGround&&f>=.63&&f<.81;
}
function arcMG(side,serve){
 const left=side==='left',c=left?player:cpu;
 const jump=!serve&&!c.onGround&&c.y<495;
 const power=jump&&left&&perfectMG;
 const pace=Math.min(1,game.rallyReturns*.28);
 let x1,duration,h;
 if(!left){
   // Leave the whole descending half playable, including on a jumping counter.
   x1=125+Math.random()*220;duration=((jump?1.98:2.22)-.24*pace)/(citrus7?1.2:1);h=jump?235:295;
 }else if(serve){
   x1=935+Math.random()*130;duration=1.85;h=284;
 }else{
   // Aim into open space. A well-timed hit has more angle and pace.
   const reach=(power?135:jump?105:86)+pace*78+Math.random()*45;
   x1=cpu.x<970?Math.min(1200,970+reach):Math.max(770,970-reach);
   duration=(power?1.01:jump?1.16:1.36)-pace*.48;
   h=jump?145:252;
 }
 const meteor=left&&boostMG;
 if(meteor){
   x1=cpu.x<970?1200:770;duration=.52;h=126;
   boomMG=.68;boostMG=false;perfectMG=true;
 }
 const y1=left&&!serve?425:490;
 // Guarantee full ball clearance across both edges, even on a late dig.
 for(const x of [NET_LEFT-BR-5,NET_RIGHT+BR+5]){
   const u=(x-ball.x)/(x1-ball.x);
   if(u>0&&u<1)h=Math.max(h,(ball.y+(y1-ball.y)*u-(NET_TOP-BR-22))/(4*u*(1-u)));
 }
 shot={meteor,t:0,duration,x0:ball.x,x1,y0:ball.y,y1,h,serve,jump,
    reaction:serve?0:.11+Math.random()*.13,trail:[]};
 armedMG=false;
 const vx=(x1-ball.x)/duration,vy=(y1-ball.y-4*h)/duration;
 if(serve){serveBall(side,vx,vy);if(!left)challenge();return}
 ball.vx=vx;ball.vy=vy;
 c.hitFlash=.18;c.hitUsed=true;c.poseDir=left?1:-1;c.lookDir=c.poseDir;
 c.poseTimer=jump?.24:CHARACTER_VISUAL_CONFIG.DIVE_POSE_TIME;
 if(jump&&left)smashFX=.42;
 sfx('ball_hit');if(jump)sfx('ball_bounce',.48,.035);
 markTouch(c);if(!left)challenge();game.ballEventId++;
}
function assistedStep(dt){
 const prev=ball.x,q=shot;
 if(q.jump){q.trail.push([ball.x,ball.y]);if(q.trail.length>(q.meteor?14:8))q.trail.shift()}
 q.t+=dt;const f=q.t/q.duration;
 ball.x=q.x0+(q.x1-q.x0)*f;
 const edge=CONFIG.WORLD_W-BR;
 if(ball.x>edge)ball.x=edge-(ball.x-edge)*.16;
 if(ball.x<BR)ball.x=BR+(BR-ball.x)*CONFIG.BALL_WALL_RESTITUTION;
 ball.y=q.y0+(q.y1-q.y0)*f-4*q.h*f*(1-f);
 ball.vy=(q.y1-q.y0+4*q.h*(2*f-1))/q.duration;
 ball.spin+=ball.vx*dt*.02;countReturn(prev);
 if(ball.vy>0){
   if(ball.vx<0&&armedMG&&ball.y>=player.y-player.r-BR)arcMG('left',false);
   else if(ball.vx>0){
     const dx=ball.x-cpu.x,dy=ball.y-cpu.y;
     if(Math.hypot(dx,dy)<cpu.r+BR+20)arcMG('right',false);
   }
 }
 if(ball.y+BR>=CONFIG.GROUND_Y){ball.y=CONFIG.GROUND_Y-BR;return true}
 return false;
}
window.mgScore=score7;
window.mgState=()=>({cueResult:venom?.phase==="aim"?venom.result||null:cutMG?.result||null,defense:venom?.phase==="aim"?venom.result||(blockWindow(venom.t)?"tap":"wait"):venom?.phase||null,charge:classicCharge,armed:classicArmed,special:cutMG?cutMG.result||(windowMG(cutMG.t)?"tap":"wait"):null,meteor:!!shot?.meteor,state:game.state,left:game.score.left,right:game.score.right,target:CONFIG.TARGET_SCORE,
  mode:little?'happy':'classic',server:game.server,opponentId:chosen7,baseScore:pointsMG,score:score7(),ready:matchAssetsReady,
  ball:{x:ball.x,y:ball.y,vx:ball.vx,vy:ball.vy},player:{x:player.x,y:player.y},
  cue:hintMG(),canHit:game.state===STATE.RALLY&&(little?hintMG():inHitRange(player)),returns:returnsMG,bonus:bonusMG});
window.mgStart=(id=chosen7)=>{
 if(!matchAssetsReady||starting||game.state!==STATE.TITLE)return false;
 chooseOpponent(id);return true;
};

let debugOn = params.get('debug') === '1';
const forceTouch = params.get('touch') === '1';

// =========================================================
// v0.2.2：冒險主線整合（只有 ?embed=adventure 時才啟用；直接開啟獨立測試網址時完全不變）
//   ・冒險主線用 iframe 開啟本頁：?embed=adventure&session=<sessionId>&opponent=<scorpion|orange|orange_king>
//   ・本頁只負責：顯示對手、進行比賽、記錄比分、判斷勝負、用 postMessage 回傳結果
//   ・本頁不讀寫冒險背包、金幣、V幣、解鎖或任何玩家資料（獎勵與場次全部由冒險主線計算）
//   ・物理、操作、AI 完全沒有修改
// =========================================================
const EMBED = false;
const EMBED_SESSION = EMBED ? String(params.get('session') || '') : '';
const EMBED_OPPONENT = EMBED ? String(params.get('opponent') || '') : '';
const embedState = { matchId: null, resultSent: false };
function embedPost(type, extra) {
  if (!EMBED) return;
  try { window.parent.postMessage(Object.assign({ source: 'balloonVolleyball', type, sessionId: EMBED_SESSION, version: CONFIG.VERSION }, extra || {}), location.origin); } catch (e) { /* 忽略 */ }
}

// =========================================================
// 輸入：鍵盤與觸控共用同一套指令
// =========================================================
const keyInput = { left: false, right: false, jump: false, hit: false };
const touchInput = { left: false, right: false, jump: false, hit: false };
const playerCtrl = { left: false, right: false, jump: false, hit: false };
const cpuCtrl = { left: false, right: false, jump: false, hit: false };

const KEY_MAP = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'jump',
  Space: 'hit',
};

// 快速點按鎖存：即使在兩個物理步之間按下又放開，也保證被讀到一次
const pressLatch = { jump: false, hit: false };

function mergePlayerInput() {
  playerCtrl.left = keyInput.left || touchInput.left;
  playerCtrl.right = keyInput.right || touchInput.right;
  playerCtrl.jump = keyInput.jump || touchInput.jump || pressLatch.jump;
  playerCtrl.hit = keyInput.hit || touchInput.hit || pressLatch.hit;
  pressLatch.jump = false;
  pressLatch.hit = false;
}

function clearAllInputs() {
  for (const k of ['left', 'right', 'jump', 'hit']) {
    keyInput[k] = false;
    touchInput[k] = false;
    playerCtrl[k] = false;
    cpuCtrl[k] = false;
  }
  pressLatch.jump = false;
  pressLatch.hit = false;
  activePointers.clear();
  updateTouchButtonsVisual();
}

// =========================================================
// 實體
// =========================================================
function makeCharacter(side, ctrl) {
  return {
    side,
    facing: side === 'left' ? 1 : -1,  // 對方場地的方向
    ctrl,
    x: side === 'left' ? CONFIG.PLAYER_START_X : CONFIG.CPU_START_X,
    y: 0,
    r: CONFIG.CHAR_RADIUS,
    groundY: CONFIG.GROUND_Y - CONFIG.CHAR_RADIUS,
    vx: 0,
    vy: 0,
    onGround: true,
    jumpBuffer: 0,
    prevJump: false,
    prevHit: false,
    hitTimer: 0,
    hitUsed: false,
    hitFlash: 0,
    touchCooldown: 0,
    aimOverride: null,   // AI 用：'fwd' / 'back' / null
    poseTimer: 0,        // 純視覺：撲球姿勢剩餘顯示時間
    poseDir: 1,          // 純視覺：撲球方向（1 = 右，-1 = 左）
    lookDir: side === 'left' ? 1 : -1, // 純視覺：目前面向的方向
    lookHold: 0,         // 純視覺：停下後多久轉回面向球網
    minX: 0,
    maxX: 0,
  };
}

// 設定角色大小（碰撞半徑、站立高度、可移動範圍）
function applyCharacterSize(c, id) {
  const k = CONFIG.CHARACTER_SIZE[id] || 1;
  c.r = CONFIG.CHAR_RADIUS * k;
  c.groundY = CONFIG.GROUND_Y - c.r;
  c.minX = c.side === 'left' ? c.r : NET_RIGHT + c.r;
  c.maxX = c.side === 'left' ? NET_LEFT - c.r : CONFIG.WORLD_W - c.r;
  c.y = Math.min(c.y || c.groundY, c.groundY);
  if (c.onGround) c.y = c.groundY;
  c.x = Math.max(c.minX, Math.min(c.maxX, c.x));
}

const player = makeCharacter('left', playerCtrl);
const cpu = makeCharacter('right', cpuCtrl);
const chars = [player, cpu];
applyCharacterSize(player, 'v');
applyCharacterSize(cpu, 'orange');

const ball = { x: 0, y: 0, vx: 0, vy: 0, held: true, spin: 0 };

// =========================================================
// 回合重置
// =========================================================
function resetCharacter(c) {
  c.x = c.side === 'left' ? CONFIG.PLAYER_START_X : CONFIG.CPU_START_X;
  c.y = c.groundY;
  c.vx = 0;
  c.vy = 0;
  c.onGround = true;
  c.jumpBuffer = 0;
  c.hitTimer = 0;
  c.hitUsed = false;
  c.hitFlash = 0;
  c.touchCooldown = 0;
  c.aimOverride = null;
  c.poseTimer = 0;
  c.poseDir = c.facing;
  c.lookDir = c.facing;   // 每球開始時面向球網
  c.lookHold = 0;
  // 讓「目前仍按住」的鍵不會在新回合被當成剛按下（防止按住連續發球）
  c.prevJump = c.ctrl.jump;
  c.prevHit = c.ctrl.hit;
}

function placeBallForServe() {
  const s = game.server === 'left' ? player : cpu;
  ball.x = s.x;
  ball.y = s.groundY - s.r - BR - CONFIG.SERVE_HEIGHT;
  ball.vx = 0;
  ball.vy = 0;
  ball.held = true;
}

function startServe() {
  venom=null;venomUsed=blockTap=false;shieldGlow=0;if(drill)game.server="left";stats6={returns:0,perfect:0};
 classicActive=classicMeteor=classicSave=classicTap=incomingSpike=spikeHit=classicArmed=false;
 if(practice){classicCharge=100;classicArmed=true;game.server='left'}

  cutMG=null;usedMG=boostMG=false;boomMG=0;armedMG=false;shot=null;smashFX=0;
  perfectMG=false;perfectFX=0;bonusMG=0;
  resetCharacter(player);
  resetCharacter(cpu);
  resetAI();
  placeBallForServe();
  game.pointWinner = null;
  game.rallyReturns = 0;          // v0.2.4：新的一球 → 疲勞歸零
  game.lastToucher = null;
  game.returnCounted = false;
  game.ballEventId++;
  game.state = STATE.SERVE_READY;
  ai.serveTimer = CONFIG.CPU_SERVE_DELAY;
  sfx('serve_whistle');
}

// 套用對手：只更換 AI 決策參數與外觀，不動物理
function setOpponent(id) {
  if (!AI_PROFILES[id]) id = 'orange';
  game.opponent = id;
  Object.assign(CONFIG.AI, AI_PROFILES[id].ai);
  if(little)Object.assign(CONFIG.AI,{REACTION_TIME:.28,PREDICT_ERROR:48,BIG_MISTAKE_CHANCE:.30,BIG_MISTAKE_ERROR:180,JUMP_CHANCE:0,HIT_CHANCE:.55});
  applyCharacterSize(cpu, id);
}

function startMatch(opponentId) {
  venomCount=0;points6=[];
  classicCharge=0;chargeTime=0;
  pointsMG=returnsMG=0;
  if (EMBED && embedState.resultSent) return;           // 冒險比賽：一張排球只比一場（不能在這裡直接再戰）
  if (opponentId) setOpponent(opponentId);
  if (EMBED) {
    embedState.matchId = 'm-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e9).toString(36);
    embedPost('started', { matchId: embedState.matchId, opponentId: game.opponent });
  }
  game.score.left = 0;
  game.score.right = 0;
  game.server = 'left';     // 每場第一球固定由玩家發球
  game.winner = null;
  game.pointTimer = 0;
  game.pausedFrom = null;
  clearAllInputs();
  // 開始按鍵（例如 Space）若仍按住，不會立刻發球
  player.prevHit = true;
  showOverlay(null);
  startServe();
  resetClock();
  audio.playBgm('game');
}

function goToTitle() {
  if(hosted6&&ticket6){pauseGame();post6('exit');return}
  if(game.state!==STATE.TITLE){location.href='./';return}
  game.state = STATE.TITLE;
  game.pausedFrom = null;
  game.score.left = 0;
  game.score.right = 0;
  game.server = 'left';
  clearAllInputs();
  resetCharacter(player);
  resetCharacter(cpu);
  resetAI();
  placeBallForServe();
  showOverlay('title');
  
}

// =========================================================
// 發球
// =========================================================
function serveBall(side, vx, vy) {
  ball.held = false;
  ball.vx = vx;
  ball.vy = vy;
  game.lastToucher = null;        // 發球不算回擊
  game.returnCounted = false;
  game.ballEventId++;
  game.state = STATE.RALLY;
}

function playerServe() {
  if(drill&&little){ball.x=cpu.x;ball.y=330;return arcMG('right',true)}
  if(drill){ball.x=cpu.x;ball.y=330;serveBall('right',-350,-240);challenge();return}
  if(practice)return practiceFeed();
  if(little)return arcMG('left',true);
  let vx = CONFIG.SERVE_VX;
  if (playerCtrl.right) vx += CONFIG.SERVE_AIM_VX;
  if (playerCtrl.left) vx -= CONFIG.SERVE_AIM_VX;
  serveBall('left', vx, CONFIG.SERVE_VY);
}

function practiceFeed(){
 ball.x=980;ball.y=330;
 const t=1.40;
 serveBall('right',(player.x-ball.x)/t,(player.y-75-ball.y)/t-CONFIG.BALL_GRAVITY*t/2);
}
function cpuServe() {
  if(practice)return practiceFeed();
  if(little)return arcMG('right',true);
  const vx = -(CONFIG.SERVE_VX + (Math.random() * 2 - 1) * CONFIG.CPU_SERVE_RANDOM_VX);
  const vy = CONFIG.SERVE_VY + (Math.random() * 2 - 1) * CONFIG.CPU_SERVE_RANDOM_VY;
  serveBall('right', vx, vy);challenge();
}

// =========================================================
// 角色更新（玩家與電腦相同規則）
// 回傳：這一步是否「剛按下」擊球鍵
// =========================================================
function updateCharacter(c, dt, canMove, allowActiveHit) {
  const ctrl = c.ctrl;
  const jumpEdge = ctrl.jump && !c.prevJump;
  const hitEdge = ctrl.hit && !c.prevHit;
  c.prevJump = ctrl.jump;
  c.prevHit = ctrl.hit;

  // 水平：直接設定速度 → 反應快、放開立即停
  const dir = canMove ? (ctrl.right ? 1 : 0) - (ctrl.left ? 1 : 0) : 0;
  c.vx = dir * CONFIG.CHAR_MOVE_SPEED * (little?(c===cpu?Math.max(.23,citrus7?.73-.07*game.rallyReturns:.66-.081*game.rallyReturns):1.22):1);
  // 純視覺：移動時面向移動方向；停下一小段時間後轉回面向球網（看著對手）
  if (dir !== 0) { c.lookDir = dir; c.lookHold = CHARACTER_VISUAL_CONFIG.TURN_BACK_DELAY; }
  else if ((c.lookHold -= dt) <= 0) c.lookDir = c.facing;

  // 跳躍：只在按下瞬間觸發（含落地前短暫緩衝），長按不會連跳
  if (canMove && jumpEdge) c.jumpBuffer = CONFIG.JUMP_BUFFER;
  else c.jumpBuffer = Math.max(0, c.jumpBuffer - dt);
  if (c.onGround && c.jumpBuffer > 0) {
    c.vy = -CONFIG.CHAR_JUMP_SPEED;
    c.onGround = false;
    c.jumpBuffer = 0;
    sfx('player_jump', c === player ? 1 : 0.55);
  }

  c.vy += CONFIG.CHAR_GRAVITY * dt;
  c.x += c.vx * dt;
  c.y += c.vy * dt;

  if (c.y >= c.groundY) {
    c.y = c.groundY;
    c.vy = 0;
    c.onGround = true;
  }
  // 左右邊界與球網（角色永遠留在自己半場）
  if (c.x < c.minX) c.x = c.minX;
  if (c.x > c.maxX) c.x = c.maxX;

  // 主動擊球判定
  if (allowActiveHit && hitEdge) {
    c.hitTimer = little && c===player ? .70 : CONFIG.HIT_ACTIVE_TIME;
    c.hitUsed = false;
  } else {
    c.hitTimer = Math.max(0, c.hitTimer - dt);
    if (c.hitTimer === 0) c.aimOverride = null;
  }
  c.touchCooldown = Math.max(0, c.touchCooldown - dt);
  c.hitFlash = Math.max(0, c.hitFlash - dt);
  c.poseTimer = Math.max(0, c.poseTimer - dt); // 純視覺計時，不影響擊球判定

  return hitEdge;
}

// =========================================================
// 球物理
// =========================================================
function clampBallSpeed() {
  const sp = Math.hypot(ball.vx, ball.vy);
  if (sp > CONFIG.BALL_MAX_SPEED) {
    const k = CONFIG.BALL_MAX_SPEED / sp;
    ball.vx *= k;
    ball.vy *= k;
  }
}

function resolveWalls() {
  if (ball.x < BR) {
    ball.x = BR;
    if (ball.vx < 0) ball.vx = -ball.vx * CONFIG.BALL_WALL_RESTITUTION;
  } else if (ball.x > CONFIG.WORLD_W - BR) {
    ball.x = CONFIG.WORLD_W - BR;
    if (ball.vx > 0) ball.vx = -ball.vx * CONFIG.BALL_WALL_RESTITUTION;
  }
  if (ball.y < CONFIG.CEILING_Y + BR) {
    ball.y = CONFIG.CEILING_Y + BR;
    if (ball.vy < 0) ball.vy = -ball.vy * CONFIG.BALL_WALL_RESTITUTION;
  }
}

function resolveNet(prevX) {
  // 球網是一個矩形：x ∈ [NET_LEFT, NET_RIGHT]，y ∈ [NET_TOP, GROUND]
  const cx = Math.max(NET_LEFT, Math.min(ball.x, NET_RIGHT));
  const cy = Math.max(NET_TOP, Math.min(ball.y, CONFIG.GROUND_Y));
  let dx = ball.x - cx;
  let dy = ball.y - cy;
  let d = Math.hypot(dx, dy);
  if (d >= BR) return;

  let nx, ny;
  if (d < 1e-6) {
    // 球心已進入網內（理論上子步進可避免），依前一位置推回原側
    nx = prevX < CONFIG.NET_X ? -1 : 1;
    ny = 0;
    ball.x = nx < 0 ? NET_LEFT - BR : NET_RIGHT + BR;
  } else {
    nx = dx / d;
    ny = dy / d;
    ball.x = cx + nx * BR;
    ball.y = cy + ny * BR;
  }
  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    ball.vx -= (1 + CONFIG.BALL_NET_RESTITUTION) * vn * nx;
    ball.vy -= (1 + CONFIG.BALL_NET_RESTITUTION) * vn * ny;
    sfxNet(-vn);
  }
  // 防止球停在網頂上不動：給一點往外滾的水平速度
  if (ny < -0.7 && Math.abs(ball.vx) < 60) {
    const side = ball.x < CONFIG.NET_X ? -1 : (ball.x > CONFIG.NET_X ? 1 : (Math.random() < 0.5 ? -1 : 1));
    ball.vx = side * 120;
  }
}

function aimOf(c) {
  if (c.aimOverride) return c.aimOverride;
  const fwd = c.facing > 0 ? c.ctrl.right : c.ctrl.left;
  const back = c.facing > 0 ? c.ctrl.left : c.ctrl.right;
  if (fwd && !back) return 'fwd';
  if (back && !fwd) return 'back';
  return null;
}

// 主動擊球：依接觸位置決定基本方向，方向鍵微調
function doActiveHit(c, nx, ny) {
  perfectMG=c===player && c.hitTimer >= (little?.55:.1);
  const f = c.facing;
  const aim = aimOf(c);
  const relY = (ball.y - c.y) / (c.r + BR);
  let vx, vy;

  if (!(little && c===cpu) && !c.onGround && relY < -0.15) {
    // 空中、球在上方 → 扣球（往下壓）
    spikeHit=c===cpu;
    const P = CONFIG.HIT_SPIKE_POWER;
    vx = f * P * 0.86;
    let vyWanted = P * 0.42;
    if (aim === 'fwd') { vx *= 1.08; vyWanted = P * 0.55; }
    if (aim === 'back') { vx *= 0.75; vyWanted = P * 0.20; }
    // 自動過網：如果壓太低會撞網，就把角度抬高到剛好過網
    const distToNet = (CONFIG.NET_X - ball.x) * f - CONFIG.NET_W / 2;
    if (distToNet > 0) {
      const t = distToNet / Math.abs(vx);
      const yAllowed = NET_TOP - BR - CONFIG.HIT_NET_CLEARANCE;
      const vyMax = (yAllowed - ball.y - 0.5 * CONFIG.BALL_GRAVITY * t * t) / t;
      vy = Math.min(vyWanted, vyMax);
    } else {
      vy = vyWanted;
    }
  } else {
    // 地面或側面 → 往前上方高吊
    const P = CONFIG.HIT_LOB_POWER;
    vx = f * P * 0.62;
    vy = -P * 0.78;
    if (aim === 'fwd') { vx = f * P * 0.80; vy = -P * 0.60; }
    if (aim === 'back') { vx = f * P * 0.38; vy = -P * 0.92; }
  }

  ball.vx = vx;
  ball.vy = vy;
  clampBallSpeed();
  // 確保球不在角色體內
  ball.x = c.x + nx * (c.r + BR + 0.5);
  ball.y = c.y + ny * (c.r + BR + 0.5);
  c.hitUsed = true;          // 一次判定最多擊中一次
  c.hitFlash = 0.18;
  // 純視覺：撲球方向 = 實際出球方向（球速水平分量）；幾乎垂直時沿用最後面向
  c.poseDir = Math.abs(ball.vx) > 1 ? Math.sign(ball.vx) : c.lookDir;
  c.lookDir = c.poseDir;
  c.poseTimer = CHARACTER_VISUAL_CONFIG.DIVE_POSE_TIME;
  sfx('ball_hit');
  c.touchCooldown = CONFIG.TOUCH_COOLDOWN;
  markTouch(c,true);
  game.ballEventId++;
}

// 普通碰球：圓對圓反彈
function doNormalBounce(c, nx, ny) {
  perfectMG=false;
  const carry = CONFIG.BOUNCE_CARRY;
  const cvx = c.vx * carry;
  const cvy = c.vy * carry;
  let rvx = ball.vx - cvx;
  let rvy = ball.vy - cvy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    rvx -= (1 + CONFIG.BOUNCE_RESTITUTION) * vn * nx;
    rvy -= (1 + CONFIG.BOUNCE_RESTITUTION) * vn * ny;
  }
  ball.vx = rvx + cvx;
  ball.vy = rvy + cvy;
  if (ny < 0.35) {
    // 從上方或側面碰到：保證球會往上彈，新手也能形成來回
    ball.vy = Math.min(ball.vy, -CONFIG.BOUNCE_MIN_UP);
  }
  ball.vx += c.facing * CONFIG.BOUNCE_FORWARD_BIAS;
  clampBallSpeed();
  ball.x = c.x + nx * (c.r + BR + 0.5);
  ball.y = c.y + ny * (c.r + BR + 0.5);
  c.touchCooldown = CONFIG.TOUCH_COOLDOWN;
  markTouch(c);
  game.ballEventId++;
  sfx('ball_bounce');
}

// v0.2.4：記下最後碰球的一方（只供疲勞計數；不影響任何物理）
function markTouch(c,activeHit=false) {
  if(!little){classicContact(c,activeHit);if(c===cpu)challenge()}
  game.lastToucher = c === player ? 'left' : 'right';
  game.returnCounted = false;
}
// 有效回擊：玩家最後碰的球，球心從玩家場地越過網子中線到電腦場地 → 計 1 次（同一次送球只算一次）
function countReturn(prevX) {
  if (game.state !== STATE.RALLY || game.lastToucher !== 'left' || game.returnCounted) return;
  if (prevX <= CONFIG.NET_X && ball.x > CONFIG.NET_X) {
    game.returnCounted = true;
    game.rallyReturns++;

    if(!little&&!classicMeteor){
      const gain=classicSave?35:perfectMG?25:15;
      chargeNote=(classicSave?'救殺':perfectMG?'完美':'回擊')+' +'+Math.min(100-classicCharge,gain);
      classicCharge=Math.min(100,classicCharge+gain);chargeTime=1.1;
      classicSave=false;
    }
    stats6.returns++;if(perfectMG)stats6.perfect++;
    returnsMG++;
    if(bonusMG<45){
      const earned=Math.min(45-bonusMG,perfectMG?15:10);
      bonusMG+=earned;pointsMG+=earned;
      if(perfectMG&&earned===15)perfectFX=.58;
    }
    perfectMG=false;

  }
}

function inHitRange(c) {
  const dx = ball.x - c.x;
  const dy = ball.y - c.y;
  if(little&&c===player&&(ball.vy<0||ball.x>=NET_LEFT))return false;
  if (Math.hypot(dx, dy) > (c.r + BR + CONFIG.HIT_REACH)*(little&&c===player?1.5:1)) return false;
  if (dy > c.r * (little&&c===player?1.10:.6)) return false;                       // 球在腳下太低
  if ((ball.x - CONFIG.NET_X) * c.facing > BR) return false; // 球已在對方場地
  return true;
}

function resolveCharacter(c) {
  const dx = ball.x - c.x;
  const dy = ball.y - c.y;
  const d = Math.hypot(dx, dy);
  const nx = d > 1e-6 ? dx / d : 0;
  const ny = d > 1e-6 ? dy / d : -1;

  // 主動擊球優先，同一步不會再做普通碰撞
  if (c.hitTimer > 0 && !c.hitUsed && inHitRange(c)) {
    doActiveHit(c, nx, ny);
    return;
  }

  // In happy mode standing under the ball cannot play the rally by itself.
  if(little&&c===player)return;
  if (d >= c.r + BR) return;

  const rvn = (ball.vx - c.vx) * nx + (ball.vy - c.vy) * ny;
  if (c.touchCooldown <= 0 && rvn < 0) {
    doNormalBounce(c, nx, ny);
  } else {
    // 冷卻中：只推出、移除「往角色裡面」的速度分量，不額外加速 → 不會震動或暴衝
    ball.x = c.x + nx * (c.r + BR + 0.5);
    ball.y = c.y + ny * (c.r + BR + 0.5);
    const vn = ball.vx * nx + ball.vy * ny;
    if (vn < 0) {
      ball.vx -= vn * nx;
      ball.vy -= vn * ny;
    }
  }
}

// 回傳 true = 球落地
function stepBall(dt) {
  const speed = Math.hypot(ball.vx, ball.vy) + CONFIG.BALL_GRAVITY * dt;
  const subSteps = Math.max(1, Math.ceil((speed * dt) / (BR * 0.4)));
  const h = dt / subSteps;
  for (let i = 0; i < subSteps; i++) {
    const prevX = ball.x;
    ball.vy += CONFIG.BALL_GRAVITY * h;
    ball.x += ball.vx * h;
    ball.y += ball.vy * h;
    ball.spin += ball.vx * h * 0.02;

    resolveWalls();
    resolveNet(prevX);
    resolveCharacter(player);
    if(classicActive){resolveNet(prevX);return false;}
    resolveCharacter(cpu);if(venom)return false;
    resolveNet(prevX); // 角色把球推向網時再確認一次
    clampBallSpeed();
    countReturn(prevX);

    if (ball.y + BR >= CONFIG.GROUND_Y) {
      ball.y = CONFIG.GROUND_Y - BR;
      return true;
    }
  }
  return false;
}

// =========================================================
// 計分
// =========================================================
function scorePoint(winner) {
  if (game.state !== STATE.RALLY) return;   // 只有對打中才能得分（防重複計分）
  points6.push({...stats6,winner});game.score[winner]++;
  if(winner==='left')pointsMG+=50;
  game.pointWinner = winner;
  game.pointTimer = CONFIG.POINT_PAUSE;
  game.state = STATE.POINT_SCORED;
  ball.vx = 0;
  ball.vy = 0;
  sfx('ball_ground');
  if (game.score[winner] < CONFIG.TARGET_SCORE) sfx('score', 1, 0.35); // 晚一點播，避免和落地聲疊在一起
}

function afterPoint() {
  const w = game.pointWinner;
  if (game.score[w] >= CONFIG.TARGET_SCORE) {
    game.winner = w;
    if(w==='left')pointsMG+=100;
    game.state = STATE.GAME_OVER;
    clearAllInputs();
    showGameOver();finish6();
    audio.onGameOver(w === 'left');
    // 冒險主線整合：回傳比賽結果（冒險主線負責驗證與發獎）
    if (EMBED && !embedState.resultSent) {
      embedState.resultSent = true;
      embedPost('result', {
        matchId: embedState.matchId, opponentId: game.opponent, difficulty: DIFFICULTY_ID[game.opponent] || '',
        playerScore: game.score.left, cpuScore: game.score.right, targetScore: CONFIG.TARGET_SCORE,
        winner: w === 'left' ? 'player' : 'cpu', completed: true,
      });
    }
    // 預留未來整合：冒險主遊戲可監聽此事件取得結果（目前不連接任何系統）
    try {
      window.dispatchEvent(new CustomEvent('balloonVolleyball:result', {
        detail: { winner: w === 'left' ? 'player' : 'cpu', score: { player: game.score.left, cpu: game.score.right } },
      }));
    } catch (e) { /* 忽略 */ }
    return;
  }
  game.server = w;   // 得分方取得發球權
  startServe();
}

// =========================================================
// 電腦 AI（與玩家使用同一套角色規則，只透過按鍵指令操作）
// =========================================================
const ai = {
  thinkTimer: 0,
  targetX: CONFIG.AI.HOME_X,
  predContactX: null,
  predLandX: null,
  error: 0,
  seenEvent: -1,
  jumpRolled: -1,
  hitRolled: -1,
  serveTimer: 0,
  fatigue: 0,          // v0.2.4：目前這顆來球的疲勞程度（0～1）
  fatigueReturns: 0,   // 判斷疲勞時用的回擊次數
  bigMistake: false,   // 這顆來球是否擲到嚴重判斷失誤（統計用）
  hardDelay: 0,        // 這顆來球的困難球額外延遲（秒）
};

function resetAI() {
  ai.thinkTimer = 0;
  ai.targetX = CONFIG.AI.HOME_X;
  ai.predContactX = null;
  ai.predLandX = null;
  ai.error = 0;
  ai.seenEvent = -1;
  ai.jumpRolled = -1;
  ai.hitRolled = -1;
  ai.serveTimer = CONFIG.CPU_SERVE_DELAY;
  ai.fatigue = 0;
  ai.fatigueReturns = 0;
  ai.bigMistake = false;
  ai.hardDelay = 0;
}

// v0.2.4：這顆來球算第幾次回擊（玩家剛碰到、還沒過網的球，算成「即將送過來的那一次」）
function incomingReturns() {
  return game.rallyReturns + (game.lastToucher === 'left' && !game.returnCounted ? 1 : 0);
}
// 疲勞後的實際決策參數（疲勞 0 時與原本參數完全相同）
function aiEff() {
  const A = CONFIG.AI, F = FATIGUE_CONFIG[game.opponent], f = ai.fatigue;
  if (!(f > 0) || !F || !F.enabled) return { REACTION_TIME: A.REACTION_TIME, PREDICT_ERROR: A.PREDICT_ERROR, BIG_MISTAKE_CHANCE: A.BIG_MISTAKE_CHANCE };
  return {
    REACTION_TIME: A.REACTION_TIME + F.reactionAdd * f,
    PREDICT_ERROR: A.PREDICT_ERROR + F.predictErrorAdd * f,
    BIG_MISTAKE_CHANCE: Math.min(0.6, A.BIG_MISTAKE_CHANCE + F.bigMistakeAdd * f),
  };
}

// 簡化的軌跡預測（重力、牆、球網），不考慮角色
function predictBall() {
  let x = ball.x, y = ball.y, vx = ball.vx, vy = ball.vy;
  const h = 1 / 120;
  const contactY = cpu.groundY - cpu.r - BR; // 球剛好碰到站立電腦頭頂的高度
  let contactX = null;
  for (let t = 0; t < CONFIG.AI.PREDICT_MAX_TIME; t += h) {
    const px = x;
    vy += CONFIG.BALL_GRAVITY * h;
    x += vx * h;
    y += vy * h;
    if (x < BR) { x = BR; vx = Math.abs(vx) * CONFIG.BALL_WALL_RESTITUTION; }
    if (x > CONFIG.WORLD_W - BR) { x = CONFIG.WORLD_W - BR; vx = -Math.abs(vx) * CONFIG.BALL_WALL_RESTITUTION; }
    if (y < BR) { y = BR; vy = Math.abs(vy) * CONFIG.BALL_WALL_RESTITUTION; }
    if (y > NET_TOP && x + BR > NET_LEFT && x - BR < NET_RIGHT) {
      vx = -vx * CONFIG.BALL_NET_RESTITUTION;
      x = px < CONFIG.NET_X ? NET_LEFT - BR : NET_RIGHT + BR;
    }
    if (contactX === null && vy > 0 && y >= contactY && x > NET_RIGHT) contactX = x;
    if (y + BR >= CONFIG.GROUND_Y) return { contactX, landX: x };
  }
  return { contactX, landX: null };
}

function rollError() {
  const A = CONFIG.AI, E = aiEff();
  ai.bigMistake = false;
  if (Math.random() < E.BIG_MISTAKE_CHANCE) { ai.bigMistake = true; return (Math.random() < 0.5 ? -1 : 1) * A.BIG_MISTAKE_ERROR; }
  return (Math.random() + Math.random() - 1) * E.PREDICT_ERROR * 1.5;
}
// 困難球額外延遲：只看「落點離電腦目前位置多遠」（基礎值＋疲勞增加量）；沒有困難球設定時不做任何計算
function hardBallDelay() {
  const A = CONFIG.AI, F = FATIGUE_CONFIG[game.opponent];
  const add = (A.HARD_BALL_DELAY || 0) + (F && F.enabled && ai.fatigue > 0 ? F.hardBallDelayAdd * ai.fatigue : 0);
  if (!(add > 0)) return 0;
  const p = predictBall();
  const x = p.contactX !== null ? p.contactX : p.landX;
  if (x === null || x <= NET_RIGHT) return 0;
  return Math.abs(x - cpu.x) > FATIGUE_CONFIG.HARD_BALL_DX ? add : 0;
}

function updateAI(dt) {
  if(little&&game.state===STATE.RALLY){
    cpuCtrl.jump=cpuCtrl.hit=false;
    const forward=ball.vx>0;
    const dest=forward?shot.x1:934+(shot.x1-240)*.55;
    const moving=!forward||shot.t>=shot.reaction;
    cpuCtrl.left=moving&&cpu.x>dest+6;cpuCtrl.right=moving&&cpu.x<dest-6;
    if(forward){
      const f=shot.t/shot.duration;
      if(shot.serve&&cpu.onGround&&f>.63&&f<.67)cpuCtrl.jump=true;
      if(!shot.serve&&f>.81&&Math.abs(ball.x-cpu.x)>65){
        cpu.poseDir=Math.sign(dest-cpu.x)||-1;cpu.poseTimer=.17;
      }
    }
    return;
  }
  const A = CONFIG.AI;
  const c = cpu;
  // 跳躍／擊球都是「按一下」：每步先放開，需要時才按下一步
  cpuCtrl.jump = false;
  cpuCtrl.hit = false;
  cpuCtrl.left = false;
  cpuCtrl.right = false;

  if (game.state === STATE.SERVE_READY) {
    if (game.server === 'right') {
      ai.serveTimer -= dt;
      if (ai.serveTimer <= 0) cpuServe();
    } else {
      steerTo(A.HOME_X);
    }
    return;
  }
  if (game.state !== STATE.RALLY) return;

  if (game.ballEventId !== ai.seenEvent) {
    ai.seenEvent = game.ballEventId;
    ai.fatigueReturns = incomingReturns();
    ai.fatigue = fatigueOf(game.opponent, ai.fatigueReturns);
    ai.error = rollError();
    ai.hardDelay = hardBallDelay();
    ai.thinkTimer = aiEff().REACTION_TIME + ai.hardDelay; // 新的一球：先反應延遲再判斷
  }

  ai.thinkTimer -= dt;
  if (ai.thinkTimer <= 0) {
    ai.thinkTimer = aiEff().REACTION_TIME * (0.7 + Math.random() * 0.6);
    const p = predictBall();
    ai.predContactX = p.contactX;
    ai.predLandX = p.landX;
    if (p.contactX !== null) {
      ai.targetX = p.contactX + A.CONTACT_OFFSET + ai.error;
    } else if (p.landX !== null && p.landX > NET_RIGHT) {
      ai.targetX = p.landX + A.CONTACT_OFFSET + ai.error * 0.5;
    } else {
      ai.targetX = A.HOME_X;
    }
    ai.targetX = Math.max(c.minX, Math.min(c.maxX, ai.targetX));
  }
  steerTo(ai.targetX);

  const onMySide = ball.x > CONFIG.NET_X;

  // 起跳判斷：每一球最多擲一次骰
  // 起跳高度區間原本是依「半徑 52 的角色＋半徑 30 的球」調的；角色或球變大時，整個區間跟著上移
  const jumpShift = (c.groundY - c.r - BR) - (CONFIG.GROUND_Y - 2 * 52 - 30);
  if (c.onGround && ai.jumpRolled !== game.ballEventId && onMySide &&
      Math.abs(ball.x - c.x) < A.JUMP_TRIGGER_DX &&
      ball.y > A.JUMP_TRIGGER_MIN_Y + jumpShift && ball.y < A.JUMP_TRIGGER_MAX_Y + jumpShift && ball.vy > -200) {
    ai.jumpRolled = game.ballEventId;
    if (Math.random() < A.JUMP_CHANCE) cpuCtrl.jump = true;
  }

  // 主動擊球判斷：每一球最多擲一次骰
  if (ai.hitRolled !== game.ballEventId && c.hitTimer <= 0 && onMySide) {
    const d = Math.hypot(ball.x - c.x, ball.y - c.y);
    if (d < c.r + BR + CONFIG.HIT_REACH * 0.8 && ball.y < c.y + c.r * 0.5) {
      ai.hitRolled = game.ballEventId;
      if (Math.random() < A.HIT_CHANCE) {
        cpuCtrl.hit = true;
        const r = Math.random();
        c.aimOverride = r < A.AIM_FORWARD_CHANCE ? 'fwd' : (r < A.AIM_FORWARD_CHANCE + A.AIM_BACK_CHANCE ? 'back' : null);
      }
    }
  }
}

function steerTo(x) {
  const dx = x - cpu.x;
  cpuCtrl.right = dx > CONFIG.AI.DEADZONE;
  cpuCtrl.left = dx < -CONFIG.AI.DEADZONE;
}

// =========================================================
// 固定步長更新
// =========================================================
function fixedUpdate(dt) {
  game.ticks++;
  mergePlayerInput();
  if(defendStep(dt)||specialMG(dt))return;
  smashFX=Math.max(0,smashFX-dt);perfectFX=Math.max(0,perfectFX-dt);if(little)assistMG();

  switch (game.state) {
    case STATE.SERVE_READY: {
      updateAI(dt);
      const pEdge = updateCharacter(player, dt, game.server !== 'left', false);
      updateCharacter(cpu, dt, game.server !== 'right', false);
      // 發球準備時：擊球鍵只執行發球，不會同時啟動主動擊球
      if (game.server === 'left' && pEdge && game.state === STATE.SERVE_READY) playerServe();
      if (ball.held) placeBallForServe();
      break;
    }
    case STATE.RALLY: {
      updateAI(dt);
      updateCharacter(player, dt, true, true);
      updateCharacter(cpu, dt, true, true);
      if (little?assistedStep(dt):classicMeteor?classicFlight(dt):stepBall(dt)) scorePoint(ball.x < CONFIG.NET_X ? 'right' : 'left');
      break;
    }
    case STATE.POINT_SCORED: {
      updateCharacter(player, dt, true, false);
      updateCharacter(cpu, dt, false, false);
      game.pointTimer -= dt;
      if (game.pointTimer <= 0) afterPoint();
      break;
    }
    default:
      break; // TITLE / PAUSED / GAME_OVER：不更新物理
  }
}

// =========================================================
// 暫停
// =========================================================
function canPause() {
  return game.state === STATE.SERVE_READY || game.state === STATE.RALLY || game.state === STATE.POINT_SCORED;
}

function pauseGame() {
  if (!canPause()) return;
  blockTap=classicTap=false;game.pausedFrom = game.state;
  game.state = STATE.PAUSED;
  clearAllInputs();
  showOverlay('pause');post6('paused');
  audio.pauseBgm();
}

function resumeGame() {
  if (game.state !== STATE.PAUSED) return;
  if (rotateBlocking()) return;
  clearAllInputs();
  // 恢復時：仍按住的鍵不會被當成剛按下（不會自動擊球／發球）
  for (const c of chars) { c.prevHit = true; c.prevJump = true; }
  game.state = game.pausedFrom || STATE.SERVE_READY;
  game.pausedFrom = null;
  showOverlay(null);
  resetClock();
  audio.resumeBgm();post6('resumed');
}

// =========================================================
// 音訊（v0.2.0）：BGM＋音效。任何檔案缺失或失敗都只會略過，不影響遊戲
// =========================================================
const audio = (() => {
  let actx = null;
  let master = null, sfxBus = null;
  let unlocked = false;
  let muted = false;
  let wanted = null;        // 目前應該播放的 BGM（menu / game / null）
  let current = null;       // 實際正在播放的 BGM
  let paused = false;
  let afterJingleTimer = null;
  const buffers = {};       // 音效名稱 -> AudioBuffer
  const sfxStatus = {};     // 音效名稱 -> loading / ok / failed
  const lastPlay = {};
  const playCount = {};
  const bgm = {};           // menu/game -> { el, gain, status }
  let sfxReady = Promise.resolve();

  function log(msg) { console.warn('[氣球排球][音訊] ' + msg); }

  function loadSfx() {
    const jobs = [];
    for (const name of Object.keys(AUDIO_CONFIG.SFX)) {
      sfxStatus[name] = 'loading';
      jobs.push(fetch(AUDIO_CONFIG.BASE + name + '.mp3')
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .then(data => new Promise((ok, bad) => actx.decodeAudioData(data, ok, bad)))
        .then(buf => { buffers[name] = buf; sfxStatus[name] = 'ok'; })
        .catch(e => { sfxStatus[name] = 'failed'; log(`音效 ${name}.mp3 無法使用，已略過（${e && e.message || e}）`); }));
    }
    sfxReady = Promise.all(jobs);
  }

  function makeBgm(name) {
    const cfg = AUDIO_CONFIG.BGM[name];
    const el = new Audio();
    el.loop = true;
    el.preload = 'auto';
    el.src = AUDIO_CONFIG.BASE + cfg.file;
    const item = { el, gain: null, status: 'loading' };
    el.addEventListener('canplay', () => { if (item.status === 'loading') item.status = 'ok'; });
    el.addEventListener('error', () => { item.status = 'failed'; log(`背景音樂 ${cfg.file} 無法載入，已略過`); });
    try {
      const src = actx.createMediaElementSource(el);
      item.gain = actx.createGain();
      item.gain.gain.value = 0;
      src.connect(item.gain).connect(master);
    } catch (e) {
      item.gain = null;   // 無法接入 Web Audio：改用元素音量（部分裝置不支援淡入淡出）
    }
    bgm[name] = item;
  }

  function setGain(item, target, seconds) {
    const vol = target;
    if (item.gain) {
      const g = item.gain.gain, t = actx.currentTime;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(vol, t + seconds);
    } else {
      item.el.volume = Math.max(0, Math.min(1, vol));
    }
  }

  function fadeOut(name) {
    const item = bgm[name];
    if (!item) return;
    setGain(item, 0, AUDIO_CONFIG.BGM_FADE);
    clearTimeout(item.stopTimer);
    item.stopTimer = setTimeout(() => { if (current !== name || paused) item.el.pause(); }, AUDIO_CONFIG.BGM_FADE * 1000 + 50);
  }

  function fadeIn(name, restart) {
    const item = bgm[name];
    if (!item || item.status === 'failed') return;
    clearTimeout(item.stopTimer);
    if (restart) { try { item.el.currentTime = 0; } catch (e) { /* 忽略 */ } }
    const p = item.el.play();
    if (p && p.catch) p.catch(e => log(`背景音樂無法播放（${e && e.name}）`));
    setGain(item, AUDIO_CONFIG.BGM[name].volume, AUDIO_CONFIG.BGM_FADE);
  }

  // 切換 BGM：先淡出舊的再淡入新的，確保不會兩首同時大聲播放
  function apply(restart) {
    if (!unlocked) return;
    if (current && current !== wanted) fadeOut(current);
    if (wanted && !paused) fadeIn(wanted, restart || current !== wanted);
    current = wanted;
  }

  function unlock() {
    if (unlocked) { if (wanted==='game'&&bgm.game?.el.paused&&!paused&&!document.hidden)apply(false); if (actx && actx.state === 'suspended' && !document.hidden) actx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { unlocked = true; return; }
    try {
      actx = new AC();
      master = actx.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(actx.destination);
      sfxBus = actx.createGain();
      sfxBus.gain.value = AUDIO_CONFIG.SFX_MASTER;
      sfxBus.connect(master);
      if (actx.state === 'suspended') actx.resume();
      
      makeBgm('game');
      loadSfx();
    } catch (e) {
      log('瀏覽器無法啟動音訊，遊戲將以靜音進行');
      actx = null;
    }
    unlocked = true;
    if (actx) apply(true);
  }

  function play(name, vol = 1, delay = 0) {
    if (!actx || muted || document.hidden) return;
    const buf = buffers[name];
    const cfg = AUDIO_CONFIG.SFX[name];
    if (!buf || !cfg) return;   // 缺少的音效安全略過
    const t = actx.currentTime + delay;
    if (lastPlay[name] !== undefined && t - lastPlay[name] < cfg.minGap) return; // 防止連發
    lastPlay[name] = t;
    playCount[name] = (playCount[name] || 0) + 1;
    const src = actx.createBufferSource();
    src.buffer = buf;
    const g = actx.createGain();
    g.gain.value = cfg.volume * vol;
    src.connect(g).connect(sfxBus);
    src.start(t);
  }

  return {
    unlock,
    play,
    ready() { return sfxReady; },   // 音效全部處理完（成功或失敗都算）
    playBgm(name) {
      clearTimeout(afterJingleTimer);
      paused = false;
      const restart = wanted !== name;
      wanted = name;
      apply(restart);
    },
    pauseBgm() {
      if (!unlocked || !current) return;
      paused = true;
      fadeOut(current);
    },
    resumeBgm() {
      if (!unlocked) return;
      if (actx && actx.state === 'suspended') actx.resume();
      paused = false;
      if (current) fadeIn(current, false);
    },
    onGameOver(playerWon) {
      if (current) fadeOut(current);
      current = null;
      wanted = null;
      play(playerWon ? 'victory' : 'defeat');
      // 結算音樂播完後，輕輕接回選單音樂
      clearTimeout(afterJingleTimer);
      afterJingleTimer = setTimeout(() => {
        if (game.state === STATE.GAME_OVER) { wanted = 'menu'; apply(true); }
      }, 4200);
    },
    suspend() {
      if (actx && actx.state === 'running') actx.suspend();
      for (const k of Object.keys(bgm)) bgm[k].el.pause();
    },
    wake() {
      // 只恢復選單畫面的音樂；比賽中由玩家按「繼續」時恢復
      if (!unlocked || paused) return;
      if (actx && actx.state === 'suspended') actx.resume();
      if (current) fadeIn(current, false);
    },
    setMuted(m) {
      muted = !!m;
      if (master) master.gain.value = muted ? 0 : 1;
      for (const k of Object.keys(bgm)) if (!bgm[k].gain) bgm[k].el.muted = muted;
    },
    isMuted() { return muted; },
    stats() {
      const b = {};
      for (const k of Object.keys(bgm)) b[k] = { status: bgm[k].status, playing: !bgm[k].el.paused, gain: bgm[k].gain ? +bgm[k].gain.gain.value.toFixed(3) : bgm[k].el.volume };
      return { unlocked, ctx: actx ? actx.state : null, muted, wanted, current, paused, sfx: { ...sfxStatus }, playCount: { ...playCount }, bgm: b };
    },
  };
})();

function sfx(name, vol, delay) { audio.play(name, vol, delay); }
function sfxNet(impact) {
  if (impact < AUDIO_CONFIG.NET_MIN_IMPACT) return; // 小碰撞（例如在網頂滾動）不出聲
  sfx('ball_net', Math.min(1, 0.4 + impact / 900));
}

// =========================================================
// 繪圖
// =========================================================
const canvas = document.getElementById('court');
const ctx = canvas.getContext('2d');
let viewScale = 1;    // 遊戲世界 → 螢幕的縮放
let viewOX = 0;       // 遊戲世界左上角在螢幕上的位置（CSS px）
let viewOY = 0;
let viewW = 1280, viewH = 720;
let dpr = 1;

// 開發者切換：?playerVisual=geometry（所有角色與排球改用幾何圖形）／?playerVisual=sprite（預設）
const visualMode = (params.get('playerVisual') || 'sprite').toLowerCase() === 'geometry' ? 'GEOMETRY' : 'SPRITE';
// 開發者切換：?courtVisual=geometry（原本幾何球場）／?courtVisual=art（預設，正式球場美術）
const courtMode = (params.get('courtVisual') || 'art').toLowerCase() === 'geometry' ? 'GEOMETRY' : 'ART';

// ---------- 圖片載入 ----------
const sprites = { chars: {}, ball: { status: 'idle', img: null } };

function prescale(img, targetW, targetH) {
  // 逐步縮小（每次最多一半），避免大圖一次縮太多產生鋸齒；縮好後原圖可被釋放，節省手機記憶體
  let src = img, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  while (w / 2 >= targetW) {
    const c = document.createElement('canvas');
    c.width = Math.round(w / 2); c.height = Math.round(h / 2);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, c.width, c.height);
    src = c; w = c.width; h = c.height;
  }
  const out = document.createElement('canvas');
  out.width = Math.max(1, targetW); out.height = Math.max(1, targetH);
  const g = out.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, out.width, out.height);
  return out;
}

function loadImage(url) {
  return new Promise((ok, bad) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => ok(img);
    img.onerror = () => bad(new Error('載入失敗'));
    img.src = url;
  });
}

function charImagePath(id, pose) {
  const c = CHARACTER_VISUAL_CONFIG.CHARACTERS[id];
  const file = pose === 'dive' ? 'dive_right' : pose;
  return `assets/characters/${c.folder}/${c.prefix}_volleyball_${file}.webp`;
}

// 回傳 Promise：該角色五張圖全部處理完（成功或失敗）時完成
function loadCharacter(id) {
  if (visualMode !== 'SPRITE') return Promise.resolve();
  const set = sprites.chars[id];
  if (set) return set.promise;
  const cfg = CHARACTER_VISUAL_CONFIG.CHARACTERS[id];
  const entry = { status: 'loading', images: {}, loaded: 0, failed: [], promise: null };
  sprites.chars[id] = entry;
  const k = cfg.scale * (CONFIG.CHARACTER_SIZE[id] || 1) * CHARACTER_VISUAL_CONFIG.PRESCALE;
  entry.promise = Promise.all(Object.keys(cfg.poses).map(pose =>
    loadImage(charImagePath(id, pose)).then(img => {
      const p = cfg.poses[pose];
      p.srcW = img.naturalWidth; p.srcH = img.naturalHeight;
      try { entry.images[pose] = prescale(img, Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k)); }
      catch (e) { entry.images[pose] = img; }
      entry.loaded++;
    }).catch(() => {
      entry.failed.push(pose);
      console.error(`[氣球排球] 角色圖片載入失敗：${charImagePath(id, pose)}　→ 此角色改用幾何圖形顯示`);
    })
  )).then(() => { entry.status = entry.failed.length ? 'failed' : 'ready'; });
  return entry.promise;
}

// 球場美術：每張圖獨立載入，任何一張失敗只會讓那一部分回到幾何外觀（只記錄一次錯誤）
const courtArt = { background: { status: 'idle' }, ground: { status: 'idle' }, net: { status: 'idle' } };
function loadCourt() {
  if (courtMode !== 'ART') return;
  for (const part of Object.keys(courtArt)) {
    const C = COURT_VISUAL_CONFIG[part];
    courtArt[part].status = 'loading';
    loadImage(C.file).then(img => {
      C.srcW = img.naturalWidth; C.srcH = img.naturalHeight;
      let draw = img;
      if (part === 'net') {
        // 只保留可見範圍並預先縮小（原圖 1254px，實際顯示約 22×210）
        const s = netScale() * COURT_VISUAL_CONFIG.PRESCALE;
        const sw = C.visibleRight - C.visibleLeft + 1, sh = C.visibleBottom - C.visibleTop + 1;
        try {
          const crop = document.createElement('canvas');
          crop.width = sw; crop.height = sh;
          crop.getContext('2d').drawImage(img, C.visibleLeft, C.visibleTop, sw, sh, 0, 0, sw, sh);
          draw = prescale(crop, Math.round(sw * s), Math.round(sh * s));
          C.cropped = true;
        } catch (e) { draw = img; C.cropped = false; }
      }
      courtArt[part].img = draw;
      courtArt[part].status = 'ready';
    }).catch(() => {
      courtArt[part].status = 'failed';
      console.error(`[氣球排球] 球場圖片載入失敗：${C.file}　→ 改用幾何外觀`);
    });
  }
}

function groundScale() { const G = COURT_VISUAL_CONFIG.ground; return CONFIG.WORLD_W / (G.visibleRight - G.visibleLeft); }
function netScale() { const N = COURT_VISUAL_CONFIG.net; return CONFIG.NET_H / (N.visibleBottom - N.visibleTop); }

function loadBall() {
  if (visualMode !== 'SPRITE') return;
  sprites.ball.status = 'loading';
  loadImage(BALL_VISUAL_CONFIG.file).then(img => {
    const B = BALL_VISUAL_CONFIG;
    const k = (BR * B.sizeFactor / B.visibleRadius) * CHARACTER_VISUAL_CONFIG.PRESCALE;
    B.srcW = img.naturalWidth; B.srcH = img.naturalHeight;
    try { sprites.ball.img = prescale(img, Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k)); }
    catch (e) { sprites.ball.img = img; }
    sprites.ball.status = 'ready';
  }).catch(() => {
    sprites.ball.status = 'failed';
    console.error(`[氣球排球] 排球圖片載入失敗：${BALL_VISUAL_CONFIG.file}　→ 改用幾何排球`);
  });
}

// ---------- 姿勢 ----------
function charId(c) { return c === player ? 'v' : game.opponent; }

// 依目前狀態決定姿勢（只讀取，不修改任何遊戲資料）
function poseOf(c) {
  if (game.state === STATE.GAME_OVER) return game.winner === c.side ? 'win' : 'lose';
  if (c.poseTimer > 0) return 'dive';
  if (!c.onGround) return 'jump';
  return 'idle';
}

function wantDir(c, pose) {
  if (pose === 'dive') return c.poseDir;
  if (pose === 'win' || pose === 'lose') return c.facing; // 比賽結束時面向球網
  return c.lookDir;
}

// ---------- 背景與球場（只改外觀，不改尺寸）----------
function worldBounds() {
  return {
    l: -viewOX / viewScale,
    r: (viewW - viewOX) / viewScale,
    t: -viewOY / viewScale,
    b: (viewH - viewOY) / viewScale,
  };
}

const BG_BALLOONS = [
  [90, 250, 22, '#ff8fb8'], [205, 300, 16, '#ffd84a'], [470, 210, 14, '#9fd8ff'],
  [800, 240, 18, '#c9a8ff'], [1010, 200, 15, '#ff8fb8'], [1190, 270, 20, '#8ee6b8'],
];

function drawBackground() {
  if (courtArt.background.status === 'ready') drawArtBackground();
  else drawGeomSky();
  if (courtArt.ground.status === 'ready') drawArtGround();
  else drawGeomFloor();
}

// 正式背景：等比例鋪滿可視高度，寬螢幕只向左右延伸
function drawArtBackground() {
  const C = COURT_VISUAL_CONFIG.background, img = courtArt.background.img;
  const B = worldBounds();
  const s = Math.max(CONFIG.WORLD_W / C.srcW, (B.b - B.t) / C.srcH);
  const w = C.srcW * s, h = C.srcH * s;
  const x0 = (CONFIG.WORLD_W - w) / 2 + C.offsetX, y0 = (B.t + B.b - h) / 2 + C.offsetY;
  const span = C.extendMirror ? 1 : 0;
  for (let i = -span; i <= span; i++) {
    const x = x0 + i * w;
    if (x > B.r || x + w < B.l) continue;
    const flipX = i % 2 !== 0;
    ctx.save();
    ctx.translate(x + (flipX ? w : 0), y0);
    ctx.scale(flipX ? -1 : 1, 1);
    ctx.drawImage(img, 0, 0, w + (i === 0 ? 0 : 0.5), h);
    ctx.restore();
  }
}
// 正式地面：可見上緣對齊物理地板，可見寬度剛好橫跨球場
function drawArtGround() {
  const C = COURT_VISUAL_CONFIG.ground, img = courtArt.ground.img;
  const s = groundScale();
  const sw = C.visibleRight - C.visibleLeft, sh = C.visibleBottom - C.visibleTop;
  ctx.drawImage(img, C.visibleLeft, C.visibleTop, sw, sh,
    0 + C.offsetX, CONFIG.GROUND_Y + C.offsetY, sw * s, sh * s);
}

function drawGeomSky() {
  const W = CONFIG.WORLD_W, G = CONFIG.GROUND_Y;
  const B = worldBounds();
  const sky = ctx.createLinearGradient(0, B.t, 0, G);
  sky.addColorStop(0, '#7cc8ff');
  sky.addColorStop(0.65, '#c8ecff');
  sky.addColorStop(1, '#fff3dc');
  ctx.fillStyle = sky;
  ctx.fillRect(B.l, B.t, B.r - B.l, G - B.t);

  // 遠方小氣球（純裝飾）
  for (const [x, y, r, col] of BG_BALLOONS) {
    ctx.strokeStyle = 'rgba(120,120,140,.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, y + r); ctx.quadraticCurveTo(x + 6, y + r + 26, x - 2, y + r + 50); ctx.stroke();
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.86, r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.18, r * 0.28, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 雲
  ctx.fillStyle = 'rgba(255,255,255,.88)';
  for (const [cx, cy, s] of [[180, 160, 1], [380, 250, 0.7], [900, 180, 1.1], [1080, 300, 0.7], [-160, 220, 0.9], [1430, 200, 0.9]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 34 * s, 0, Math.PI * 2);
    ctx.arc(cx + 38 * s, cy - 12 * s, 40 * s, 0, Math.PI * 2);
    ctx.arc(cx + 80 * s, cy, 32 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGeomFloor() {
  const W = CONFIG.WORLD_W, G = CONFIG.GROUND_Y;
  const B = worldBounds();
  // 地板（延伸到整個螢幕）
  const floor = ctx.createLinearGradient(0, G, 0, B.b);
  floor.addColorStop(0, '#f6cf7e');
  floor.addColorStop(1, '#e5ad55');
  ctx.fillStyle = floor;
  ctx.fillRect(B.l, G, B.r - B.l, B.b - G);
  ctx.fillStyle = '#d9a446';
  ctx.fillRect(B.l, G, B.r - B.l, 7);
  // 左右半場顏色
  ctx.fillStyle = 'rgba(155,107,224,.20)';
  ctx.fillRect(0, G + 7, CONFIG.NET_X, B.b - G - 7);
  ctx.fillStyle = 'rgba(255,140,40,.18)';
  ctx.fillRect(CONFIG.NET_X, G + 7, W - CONFIG.NET_X, B.b - G - 7);
  // 球場外（左右延伸區）稍微變暗
  ctx.fillStyle = 'rgba(120,70,20,.16)';
  if (B.l < 0) ctx.fillRect(B.l, G, -B.l, B.b - G);
  if (B.r > W) ctx.fillRect(W, G, B.r - W, B.b - G);
  // 邊線
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(4, G + 22); ctx.lineTo(W - 4, G + 22);
  ctx.stroke();

  // 球場左右邊界：氣球柱（只在螢幕比 16:9 寬時看得到；位置在球場外，不影響碰撞）
  drawBalloonColumn(-24, ['#ff8fb8', '#ffd84a', '#9fd8ff']);
  drawBalloonColumn(W + 24, ['#9fd8ff', '#ffd84a', '#ff8fb8']);
}

function drawBalloonColumn(x, cols) {
  const B = worldBounds();
  if (x + 30 < B.l || x - 30 > B.r) return;
  const G = CONFIG.GROUND_Y;
  for (let i = 0, y = G - 22; y > B.t - 30; i++, y -= 40) {
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(x - 7, y - 8, 5, 8, -0.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawNet() {
  if (courtArt.net.status === 'ready') drawArtNet();
  else drawGeomNet();
}

// 正式球網：網頂氣球最高點＝物理網頂，底座＝地板，網柱中心＝NET_X（等比例，不拉伸）
function drawArtNet() {
  const C = COURT_VISUAL_CONFIG.net, img = courtArt.net.img;
  const s = netScale();
  const sw = C.visibleRight - C.visibleLeft + 1, sh = C.visibleBottom - C.visibleTop + 1;
  const x = CONFIG.NET_X - (C.centerX - C.visibleLeft) * s + C.offsetX;
  const y = NET_TOP + C.offsetY;
  if (C.cropped) ctx.drawImage(img, x, y, sw * s, sh * s);
  else ctx.drawImage(img, C.visibleLeft, C.visibleTop, sw, sh, x, y, sw * s, sh * s);
}

function drawGeomNet() {
  // 網柱（外觀；碰撞仍是原本的矩形）
  ctx.fillStyle = '#ffffff';
  roundRect(NET_LEFT, NET_TOP, CONFIG.NET_W, CONFIG.NET_H, 4);
  ctx.fill();
  ctx.strokeStyle = '#7a63a8';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(122,99,168,.55)';
  ctx.lineWidth = 1.5;
  for (let y = NET_TOP + 14; y < CONFIG.GROUND_Y; y += 14) {
    ctx.beginPath();
    ctx.moveTo(NET_LEFT, y);
    ctx.lineTo(NET_RIGHT, y);
    ctx.stroke();
  }
  // 網頂氣球
  ctx.fillStyle = '#ff5a8a';
  ctx.beginPath();
  ctx.arc(CONFIG.NET_X, NET_TOP - 2, CONFIG.NET_W * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.6)';
  ctx.beginPath();
  ctx.ellipse(CONFIG.NET_X - 4, NET_TOP - 6, 3, 5, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawShadow(x, w) {
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath();
  ctx.ellipse(x, CONFIG.GROUND_Y + 4, w, w * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
}

// 幾何角色（保留給除錯比較與圖片失敗時使用）
function drawCharacter(c, body, dark) {
  const R = c.r, k = c.r / CONFIG.CHAR_RADIUS;
  drawShadow(c.x, R * 0.9);
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(c.x - 20 * k, c.y + R - 4 * k, 16 * k, 9 * k, 0, 0, Math.PI * 2);
  ctx.ellipse(c.x + 20 * k, c.y + R - 4 * k, 16 * k, 9 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(c.x, c.y, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = dark;
  ctx.stroke();
  const ang = Math.atan2(ball.y - c.y, ball.x - c.x);
  const ex = Math.cos(ang) * 4, ey = Math.sin(ang) * 4;
  for (const off of [-16, 16]) {
    const bx = c.x + (off + c.facing * 6) * k;
    const by = c.y - 14 * k;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(bx, by, 11 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(bx + ex * k, by + ey * k, 5 * k, 0, Math.PI * 2);
    ctx.fill();
  }
  drawSwing(c);
}

// 主動擊球判定中的揮擊提示（沿用原本效果）
function drawSwing(c) {
  if (c.hitTimer > 0 || c.hitFlash > 0) {
    if (c.poseTimer > 0 && c.hitFlash <= 0) return;
    ctx.strokeStyle = c.hitFlash > 0 ? 'rgba(255,240,120,.95)' : 'rgba(255,255,255,.8)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    const a0 = c.facing > 0 ? -Math.PI * 0.75 : -Math.PI * 0.25;
    ctx.arc(c.x, c.y, c.r + 14, a0 - 0.6, a0 + 0.6);
    ctx.stroke();
  }
}

// 圖片角色。回傳 false 代表無法用圖片畫（呼叫端改畫幾何）
function drawCharSprite(c) {
  if (visualMode !== 'SPRITE') return false;
  const id = charId(c);
  const set = sprites.chars[id];
  if (!set || set.status !== 'ready') return false;
  const cfg = CHARACTER_VISUAL_CONFIG.CHARACTERS[id];
  const pose = poseOf(c);
  const pc = cfg.poses[pose];
  const img = set.images[pose];
  if (!img || !pc.srcW) return false;

  const s = cfg.scale * (CONFIG.CHARACTER_SIZE[id] || 1);   // 圖片與碰撞同比例放大
  const flip = pc.facing === 0 ? 1 : wantDir(c, pose) * pc.facing; // 正面圖不鏡像
  const tx = c.x + (cfg.offsetX + pc.offsetX) * (pc.facing === 0 ? 1 : wantDir(c, pose));
  let top = (pc.anchor === 'feet' ? c.y + c.r : c.y) + cfg.offsetY + pc.offsetY - pc.anchorY * s;
  if (CHARACTER_VISUAL_CONFIG.KEEP_ABOVE_GROUND && pose === 'dive') {
    const bottom = top + pc.bottomY * s;
    if (bottom > CONFIG.GROUND_Y) top -= bottom - CONFIG.GROUND_Y;
  }

  drawShadow(c.x, c.r * 0.8);
  ctx.save();
  ctx.translate(tx, 0);
  ctx.scale(flip, 1);   // 以對齊點為中心鏡像 → 鏡像後位置不偏移
  ctx.drawImage(img, -pc.anchorX * s, top, pc.srcW * s, pc.srcH * s);
  ctx.restore();
  drawSwing(c);
  return true;
}

function drawChar(c) {
  if (drawCharSprite(c)) return;
  const g = CHARACTER_VISUAL_CONFIG.CHARACTERS[charId(c)].geometry;
  drawCharacter(c, g[0], g[1]);
}

function drawBall() {
 if(venom?.phase==='attack'){
   ctx.save();venom.trail.forEach(([x,y],i)=>{ctx.globalAlpha=(i+1)*.06;ctx.fillStyle=i%2?tint7:'#fff396';ctx.beginPath();ctx.arc(x,y,BR*(i+1)/12,0,Math.PI*2);ctx.fill()});ctx.restore()
 }
  if((little||classicMeteor)&&shot?.jump&&game.state===STATE.RALLY){
    ctx.save();ctx.lineCap="round";
    shot.trail.forEach(([x,y],i)=>{
      ctx.globalAlpha=.055*(i+1);ctx.fillStyle=shot.meteor?(i%2?"#ff7318":"#ffe42e"):ball.vx>0?"#fff794":"#e3fcff";
      ctx.beginPath();ctx.arc(x,y,BR*(i+1)/10,0,Math.PI*2);ctx.fill()
    });ctx.restore();
  }

  if(hintMG()){
    ctx.save();ctx.beginPath();ctx.arc(ball.x,ball.y,BR+20+4*Math.sin(game.ticks*.19),0,Math.PI*2);
    ctx.lineWidth=9;ctx.strokeStyle='#ffbd00';ctx.shadowColor='#ffe453';ctx.shadowBlur=18;ctx.stroke();
    ctx.lineWidth=3;ctx.strokeStyle='#fffde6';ctx.stroke();ctx.restore();
  }

  drawShadow(ball.x, BR * (0.5 + 0.5 * (ball.y / CONFIG.GROUND_Y)));
  ctx.save();
  ctx.translate(ball.x, ball.y);
  ctx.rotate(ball.spin * BALL_VISUAL_CONFIG.spinFactor);
  if (visualMode === 'SPRITE' && sprites.ball.status === 'ready') {
    const B = BALL_VISUAL_CONFIG;
    const k = BR * B.sizeFactor / B.visibleRadius;   // 以可見球體校準，不受透明邊界影響
    ctx.drawImage(sprites.ball.img, -B.centerX * k, -B.centerY * k, B.srcW * k, B.srcH * k);
  } else {
    ctx.fillStyle = '#ffd84a';
    ctx.beginPath();
    ctx.arc(0, 0, BR, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#c9961a';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-BR, 0);
    ctx.quadraticCurveTo(0, -BR * 0.5, BR, 0);
    ctx.moveTo(0, -BR);
    ctx.quadraticCurveTo(BR * 0.5, 0, 0, BR);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHUD() {
  ctx.save();ctx.font='bold 21px sans-serif';ctx.textAlign='center';ctx.fillStyle='#44296e';ctx.fillText((little?'歡樂':'經典')+'版 · '+score7()+' 積分',640,132);ctx.restore();
  if(boomMG>0)bannerText("★ 流星殺球！",180,"#ab2800",46);else if(smashFX>0)bannerText('跳躍殺球！',185,'#ad3d00',38);else if(perfectFX>0)bannerText('★ 完美回擊 +15',180,'#be7600',36);
  const W = CONFIG.WORLD_W;
  const oppName = AI_PROFILES[game.opponent].name;
  ctx.fillStyle = 'rgba(58,36,112,.86)';
  roundRect(W / 2 - 210, 12, 420, 74, 26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,216,74,.9)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#d9c2ff';
  ctx.fillText('小V', W / 2 - 145, 49);
  ctx.fillStyle = '#ffc48a';
  ctx.fillText(oppName, W / 2 + 145, 49);
  ctx.font = 'bold 52px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${game.score.left}`, W / 2 - 55, 51);
  ctx.fillText(':', W / 2, 47);
  ctx.fillText(`${game.score.right}`, W / 2 + 55, 51);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = 'rgba(70,50,120,.85)';
  ctx.fillText(`先得 ${CONFIG.TARGET_SCORE} 分獲勝・${AI_PROFILES[game.opponent].level}`, W / 2, 104);

  const st = game.state === STATE.PAUSED ? game.pausedFrom : game.state;
  if (st === STATE.SERVE_READY) {
    const text = game.server === 'left' ? (little?(isTouchDevice?'點一下發球！':'按空白鍵發球'):isTouchDevice ? '按「擊」發球' : '按 Space 發球') : `${oppName}準備發球…`;
    bannerText(text, 182, game.server === 'left' ? '#7b4cc9' : '#e07a1f');
  }
  if (st === STATE.POINT_SCORED && game.pointWinner) {
    bannerText(game.pointWinner === 'left' ? '小V 得分！' : `${oppName}得分！`, 250,
      game.pointWinner === 'left' ? '#7b4cc9' : '#e07a1f', 46);
  }
}

function bannerText(text, y, color, size = 30) {
  ctx.font = `bold ${size}px sans-serif`;
  const w = ctx.measureText(text).width + 48;
  ctx.fillStyle = color;
  roundRect(CONFIG.WORLD_W / 2 - w / 2, y - size * 0.85, w, size * 1.7, size * 0.6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, CONFIG.WORLD_W / 2, y);
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---- 除錯資訊（只讀取，不改變任何狀態）----
const fpsMeter = { frames: 0, ticks: 0, acc: 0, fps: 0, tps: 0 };

function drawDebug() {
  ctx.save();
  ctx.lineWidth = 2;
  for (const c of chars) {
    ctx.strokeStyle = '#00e676';
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = c.hitTimer > 0 ? '#ff1744' : 'rgba(255,23,68,.35)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r + BR + CONFIG.HIT_REACH, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.strokeStyle = '#2979ff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ball.x, ball.y);
  ctx.lineTo(ball.x + ball.vx * 0.1, ball.y + ball.vy * 0.1);
  ctx.stroke();
  if (ai.predLandX !== null) {
    ctx.fillStyle = '#ff1744';
    ctx.fillRect(ai.predLandX - 3, CONFIG.GROUND_Y - 20, 6, 20);
  }
  if (ai.predContactX !== null) {
    ctx.strokeStyle = '#ff9100';
    ctx.beginPath();
    ctx.moveTo(ai.predContactX, cpu.groundY - cpu.r - BR - 15);
    ctx.lineTo(ai.predContactX, cpu.groundY - cpu.r - BR + 15);
    ctx.stroke();
  }
  ctx.strokeStyle = '#d500f9';
  ctx.beginPath();
  ctx.moveTo(ai.targetX, CONFIG.GROUND_Y);
  ctx.lineTo(ai.targetX, CONFIG.GROUND_Y + 30);
  ctx.stroke();

  const sp = id => (sprites.chars[id] ? `${sprites.chars[id].status} ${sprites.chars[id].loaded}/5` : '-');
  const A = CONFIG.AI;
  const au = audio.stats();
  const lines = [
    `DEBUG  ${CONFIG.VERSION}`,
    `state: ${game.state}${game.pausedFrom ? ' (from ' + game.pausedFrom + ')' : ''}   server: ${game.server === 'left' ? 'player' : 'cpu'}`,
    `ball: x=${ball.x.toFixed(1)} y=${ball.y.toFixed(1)}  vx=${ball.vx.toFixed(1)} vy=${ball.vy.toFixed(1)} |v|=${Math.hypot(ball.vx, ball.vy).toFixed(0)}`,
    `AI land: ${ai.predLandX === null ? '-' : ai.predLandX.toFixed(0)}  contact: ${ai.predContactX === null ? '-' : ai.predContactX.toFixed(0)}  target: ${ai.targetX.toFixed(0)}`,
    `opponent: ${game.opponent} (${AI_PROFILES[game.opponent].level})  react=${A.REACTION_TIME} err=${A.PREDICT_ERROR} miss=${A.BIG_MISTAKE_CHANCE} hit=${A.HIT_CHANCE} jump=${A.JUMP_CHANCE}`,
    `rally returns: ${game.rallyReturns}  fatigue: ${ai.fatigue.toFixed(2)} (n=${ai.fatigueReturns})  hardDelay=${ai.hardDelay.toFixed(2)}${ai.bigMistake ? '  BIG-MISTAKE' : ''}`,
    `player hit: ${player.hitTimer.toFixed(2)}${player.hitUsed ? ' used' : ''}  cpu hit: ${cpu.hitTimer.toFixed(2)}  input: ${['left', 'right', 'jump', 'hit'].filter(k => playerCtrl[k]).join(',') || '-'}`,
    `visual: ${visualMode}  V: ${sp('v')} ${poseOf(player)}${player.lookDir > 0 ? '→' : '←'}  CPU: ${sp(game.opponent)} ${poseOf(cpu)}${cpu.lookDir > 0 ? '→' : '←'}  ball: ${sprites.ball.status}`,
    `audio: ${au.unlocked ? (au.ctx || 'none') : 'locked'}  bgm=${au.current || '-'}${au.muted ? ' (muted)' : ''}   court: ${courtMode} bg=${courtArt.background.status} ground=${courtArt.ground.status} net=${courtArt.net.status}`,
    `FPS: ${fpsMeter.fps}  physics: ${fpsMeter.tps}/s  scale: ${viewScale.toFixed(2)}   (Shift+D 切換除錯)`,
  ];
  ctx.fillStyle = 'rgba(0,0,0,.6)';
  ctx.fillRect(10, 120, 700, lines.length * 20 + 12);
  ctx.fillStyle = '#b9f6ca';
  ctx.font = '15px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, 18, 126 + i * 20));
  ctx.restore();
}

function render() {
  ctx.setTransform(viewScale * dpr, 0, 0, viewScale * dpr, viewOX * dpr, viewOY * dpr);
  drawBackground();
  drawNet();
  drawChar(player);
  aura7();drawChar(cpu);
  drawBall();
  if (game.state !== STATE.TITLE) drawHUD();
  if(params.get('preview')==='meteor'&&game.state===STATE.SERVE_READY){
    const saved=cutMG;cutMG={t:(performance.now()%(little?2110:1700))/1000};cutArtMG();cutMG=saved;
  }else if(game.state===STATE.RALLY)cutArtMG();
  chargeUI();
  if(!little&&!cutMG&&!venom&&classicArmed&&game.state===STATE.RALLY)
    bannerText(isTouchDevice?'球靠近時按「擊」':'球靠近時按空白鍵',690,'#371959',26);
  if(practice&&game.state===STATE.SERVE_READY)bannerText(isTouchDevice?'按「擊」開始餵球':'按空白鍵開始餵球',690,'#371959',24);
  drawDefense();
  if(drill&&game.state===STATE.SERVE_READY)bannerText(isTouchDevice?(little?'防禦練習 · 點一下開始':'防禦練習 · 按「擊」開始'):'防禦練習 · 按空白鍵開始',690,'#451957',27);
  if(!little&&!drill&&game.state===STATE.SERVE_READY&&!practice)bannerText(isTouchDevice?'滿氣後點「擊」上方預約殺球':'滿氣後按 X 預約，再按空白鍵擊球',695,'#371959',24);
  if (debugOn) drawDebug();
}

// =========================================================
// 主迴圈（固定 60Hz 物理 + requestAnimationFrame 繪圖）
// =========================================================
let lastTime = null;
let accumulator = 0;

function resetClock() {
  lastTime = null;
  accumulator = 0;
}

function frame(now) {
  if (lastTime === null) lastTime = now;
  let dt = (now - lastTime) / 1000;
  lastTime = now;
  if (dt > CONFIG.MAX_FRAME_DT) dt = CONFIG.MAX_FRAME_DT;
  if (dt < 0) dt = 0;

  accumulator += dt;
  let steps = 0;
  while (accumulator >= STEP && steps < CONFIG.MAX_STEPS_PER_FRAME) {
    fixedUpdate(STEP);
    accumulator -= STEP;
    steps++;
  }
  if (steps >= CONFIG.MAX_STEPS_PER_FRAME) accumulator = 0; // 丟棄過多累積，不補跑

  fpsMeter.frames++;
  fpsMeter.ticks += steps;
  fpsMeter.acc += dt;
  if (fpsMeter.acc >= 0.5) {
    fpsMeter.fps = Math.round(fpsMeter.frames / fpsMeter.acc);
    fpsMeter.tps = Math.round(fpsMeter.ticks / fpsMeter.acc);
    fpsMeter.frames = 0;
    fpsMeter.ticks = 0;
    fpsMeter.acc = 0;
  }

  updateControlsVisibility();
  render();
  requestAnimationFrame(frame);
}

// =========================================================
// 介面
// =========================================================
const el = {
  stage: document.getElementById('stage'),
  game: document.getElementById('game'),
  title: document.getElementById('overlayTitle'),
  cards: document.getElementById('cards'),
  pause: document.getElementById('overlayPause'),
  over: document.getElementById('overlayOver'),
  overTitle: document.getElementById('overTitle'),
  overScore: document.getElementById('overScore'),
  overVs: document.getElementById('overVs'),
  reward: document.getElementById('rewardBox'),
  btnPause: document.getElementById('btnPause'),
  btnMute: document.getElementById('btnMute'),
  controls: document.getElementById('controls'),
  rotate: document.getElementById('rotateHint'),
  version: document.getElementById('versionTag'),
};

let overlayShown = 'title';
function showOverlay(which) {
  overlayShown = which;
  el.title.classList.toggle('hidden', which !== 'title');
  el.pause.classList.toggle('hidden', which !== 'pause');
  el.over.classList.toggle('hidden', which !== 'over');
  el.btnPause.classList.toggle('hidden', which !== null);
  updateControlsVisibility();
}

// ---------- 選角畫面 ----------
let selectedIndex = 0;
let starting = false;

function titleOrder() { return (EMBED && OPPONENT_ORDER.includes(EMBED_OPPONENT)) ? [EMBED_OPPONENT] : OPPONENT_ORDER; }
function buildCards() {
  el.cards.innerHTML = '';
  titleOrder().forEach((id, i) => {
    const p = AI_PROFILES[id];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `card card-${id}`;
    card.dataset.opponent = id;
    card.innerHTML = `
      <span class="card-level lv-${Math.max(0, OPPONENT_ORDER.indexOf(id))}">${p.level}</span>
      <span class="card-img"><img alt="${p.name}" draggable="false"></span>
      <span class="card-name">${p.name}</span>
      <span class="card-desc">${p.desc}</span>
      <span class="card-reward">🎁 ${p.reward}</span>
      <span class="card-loading">載入中…</span>`;
    const img = card.querySelector('img');
    img.onerror = () => { img.replaceWith(Object.assign(document.createElement('span'), { className: 'card-fallback', textContent: '●' })); };
    if (CHARACTER_VISUAL_CONFIG.CHARACTERS[id].poses.idle.facing === 1) img.classList.add('flip'); // 面向左邊的小V
    img.src = charImagePath(id, 'idle');
    // 冒險比賽的賽前畫面：卡片只顯示對手資料，開賽改由「🏐 開始比賽」主按鈕（避免和主按鈕重複）
    if (!EMBED) card.addEventListener('click', (e) => { e.preventDefault(); chooseOpponent(id); });
    else { card.tabIndex = -1; card.setAttribute('aria-disabled', 'true'); }
    card.addEventListener('pointerenter', () => { selectedIndex = i; highlightCard(); });
    el.cards.appendChild(card);
  });
  highlightCard();
}

function highlightCard() {
  el.cards.querySelectorAll('.card').forEach((c, i) => c.classList.toggle('focus', i === selectedIndex));
}

let matchAssetsReady=false;
function prepareMatch(){
 const start=document.getElementById('btnEmbedStart');
 const controls=start?[start]:Array.from(el.cards.querySelectorAll('button'));
 const label=el.title.querySelector('.sub'),original=label?.textContent;
 const began=performance.now();
 function update(){
   const art=[...(visualMode==='SPRITE'?[sprites.ball,...['v',...titleOrder()].map(id=>sprites.chars[id])]:[]),...(courtMode==='ART'?Object.values(courtArt):[])];
   const {sfx,bgm}=audio.stats();
   const states=[...art.map(x=>x?.status),...Object.values(sfx),...Object.values(bgm).map(x=>x.status)];
   const ready=states.filter(x=>x==='ready'||x==='ok').length;
   matchAssetsReady=art.every(x=>x?.status==='ready') && (ready===states.length||performance.now()-began>1500||states.includes('failed'));
   const failed=!matchAssetsReady&&(art.some(x=>x?.status==='failed')||performance.now()-began>45000);
   controls.forEach(b=>{b.disabled=!matchAssetsReady;b.style.opacity=matchAssetsReady?'1':'.55'});
   MiniLoading.progress(ready,states.length||1);
   if(matchAssetsReady){
     MiniLoading.finish();chooseOpponent(chosen7);return
   }
   if(start)start.textContent=matchAssetsReady?'🏐 開始比賽':'載入圖片與音效 '+ready+' / '+states.length;
   if(failed){MiniLoading.fail();return;
     const retry=document.createElement('button');retry.className='mid-btn';retry.textContent='素材未載入完整，點此重試';
     retry.onclick=()=>location.reload();(start||el.cards).before(retry);return;
   }
   if(label)label.textContent=matchAssetsReady?original:'正在準備球場、選手和音樂…';
   if(!matchAssetsReady)setTimeout(update,150);
 }
 audio.unlock();update();
}
function chooseOpponent(id) {
 if(!matchAssetsReady)return;
  if (starting || game.state !== STATE.TITLE) return;
  audio.unlock();
  sfx('ui_click');
  starting = true;
  const card = el.cards.querySelector(`[data-opponent="${id}"]`);
  if (card) card.classList.add('loading');
  // 所有必要素材就緒才允許開賽。
  
  Promise.all([loadCharacter('v'), loadCharacter(id)]).then(() => {
    if (card) card.classList.remove('loading');
    starting = false;
    if (game.state === STATE.TITLE) startMatch(id);
  });
}

// ---------- 結算畫面 ----------
function showGameOver() {
  const playerWon = game.winner === 'left';
  const p = AI_PROFILES[game.opponent];
  el.overTitle.textContent = playerWon ? '小V 獲勝！' : `${p.name} 獲勝！`;
  el.overTitle.classList.toggle('lose', !playerWon);
  el.overVs.textContent = `小V vs ${p.name}（${p.level}）`;
  el.overScore.textContent = `${game.score.left} : ${game.score.right}`;
  if (EMBED) {   // 冒險比賽：獎勵由冒險主線結算（回到小V的家後顯示）
    el.reward.innerHTML = `
    <div class="rw-title">比賽完成！</div>
    <div class="rw-row"><span>本場結果已送回冒險</span><b class="ok">✔</b></div>
    <div class="rw-row"><span>獎勵會在回到小V的家後發放</span><b>${p.level}</b></div>`;
    showOverlay('over');
    return;
  }
  el.reward.textContent='本局積分 '+score7()+'（×'+(factor7/10)+'）'+'　・　有效回擊 '+returnsMG+' 次';
  showOverlay('over');return;

}

function bindButton(id, fn, click = true) {
  const b = document.getElementById(id);
  b.addEventListener('click', (e) => {
    e.preventDefault();
    b.blur();
    audio.unlock();
    if (click) sfx('ui_click');
    fn();
  });
}

bindButton('btnResume', resumeGame);
bindButton('btnPauseTitle', () => { if (EMBED) { embedPost('exit', { matchId: embedState.matchId, completed: false }); goToTitle(); return; } goToTitle(); });
bindButton('btnAgain', () => { if (hosted6||EMBED) return; startMatch(game.opponent); });
bindButton('btnChange', () => { if (EMBED) { embedPost('close', { matchId: embedState.matchId, completed: embedState.resultSent }); return; } goToTitle(); });
bindButton('btnPause', () => {
  if (game.state === STATE.PAUSED) resumeGame();
  else pauseGame();
});
bindButton('btnMute', () => {
  audio.setMuted(!audio.isMuted());
  updateMuteButton();
}, false);

function updateMuteButton() {
  const m = audio.isMuted();
  el.btnMute.textContent = m ? '🔇' : '🔊';
  el.btnMute.setAttribute('aria-label', m ? '取消靜音' : '靜音');
  el.btnMute.classList.toggle('muted', m);
}

// 第一次與頁面互動時才啟動音訊（符合瀏覽器自動播放限制）
for (const ev of ['pointerdown', 'keydown', 'touchend']) {
  window.addEventListener(ev, () => audio.unlock(), { capture: true, passive: true });
}

// ---- 鍵盤 ----
window.addEventListener('keydown', (e) => {
  if(!little&&e.code==='KeyX'){e.preventDefault();if(!e.repeat)classicToggle();return}
  if(classicActive&&game.state===STATE.RALLY&&e.code==='Space'){
    e.preventDefault();if(!e.repeat)classicTap=true;return;
  }
  // 選角畫面：← → 選擇，Enter／Space 確認
  if (game.state === STATE.TITLE) {
    if (document.querySelector('#loading:not([hidden])'))return;
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault();
      if (!e.repeat) {
        const ord = titleOrder();
        selectedIndex = (selectedIndex + (e.code === 'ArrowRight' ? 1 : ord.length - 1)) % ord.length;
        highlightCard();
      }
      return;
    }
    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) chooseOpponent(titleOrder()[selectedIndex] || titleOrder()[0]);
      return;
    }
  }
  const cmd = KEY_MAP[e.code];
  if (cmd) {
    e.preventDefault(); // 阻止方向鍵與 Space 捲動頁面
    if (!e.repeat) {    // 自動連發的 keydown 不當作新按鍵
      keyInput[cmd] = true;
      if (cmd === 'jump' || cmd === 'hit') pressLatch[cmd] = true;
    }
    return;
  }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    e.preventDefault();
    if (game.state === STATE.PAUSED) resumeGame();
    else pauseGame();
    return;
  }
  if (e.code === 'KeyM') {
    audio.setMuted(!audio.isMuted());
    updateMuteButton();
    return;
  }
  if (e.code === 'KeyD' && e.shiftKey) {
    debugOn = !debugOn;
    return;
  }
  if (e.code === 'Enter') {
    if (game.state === STATE.GAME_OVER) { e.preventDefault(); if (EMBED) return; sfx('ui_click'); startMatch(game.opponent); }
    else if (game.state === STATE.PAUSED) { e.preventDefault(); resumeGame(); }
  }
}, { passive: false });

window.addEventListener('keyup', (e) => {
  const cmd = KEY_MAP[e.code];
  if (cmd) {
    e.preventDefault();
    keyInput[cmd] = false;
  }
}, { passive: false });

// =========================================================
// 觸控（多點）v0.2.0：按鈕疊在畫面上，每根手指只對應「最近的一顆」按鈕
// =========================================================
const activePointers = new Map(); // pointerId -> {x, y}
const ctrlButtons = Array.from(document.querySelectorAll('.ctrl-btn'));
const ctrlPads = Array.from(document.querySelectorAll('.ctrl-pad'));
let btnGeom = [];   // [{ el, cmd, x, y, r }]：按鈕中心與觸控判定半徑（螢幕 CSS px）

function buttonAt(x, y) {
  let best = null, bestD = Infinity;
  for (const b of btnGeom) {
    const d = Math.hypot(x - b.x, y - b.y);
    if (d <= b.r && d < bestD) { best = b; bestD = d; }
  }
  return best;
}

function recomputeTouch() {
  const next = { left: false, right: false, jump: false, hit: false };
  for (const p of activePointers.values()) {
    const b = buttonAt(p.x, p.y);
    if (b) { next[b.cmd] = true; b.pressed = true; }
  }
  if (next.jump && !touchInput.jump) pressLatch.jump = true;
  if (next.hit && !touchInput.hit) pressLatch.hit = true;
  touchInput.left = next.left;
  touchInput.right = next.right;
  touchInput.jump = next.jump;
  touchInput.hit = next.hit;
  updateTouchButtonsVisual();
}

function updateTouchButtonsVisual() {
  const on = new Set();
  for (const p of activePointers.values()) {
    const b = buttonAt(p.x, p.y);
    if (b) on.add(b.el);
  }
  for (const b of ctrlButtons) b.classList.toggle('active', on.has(b));
}

function pointerXY(e) {
  // 以 #stage 為原點（與按鈕定位一致）
  const r = el.stage.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

for (const pad of ctrlPads) {
  pad.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    activePointers.set(e.pointerId, pointerXY(e));
    recomputeTouch();
  }, { passive: false });
}

window.addEventListener('pointermove', (e) => {
  if (!activePointers.has(e.pointerId)) return;
  activePointers.set(e.pointerId, pointerXY(e));
  recomputeTouch();   // 滑到另一顆鍵＝換鍵；滑出判定範圍＝放開
}, { passive: false });

function releasePointer(e) {
  if (activePointers.delete(e.pointerId)) recomputeTouch();
}
window.addEventListener('pointerup', releasePointer);
window.addEventListener('pointercancel', releasePointer);

// 防止觸控造成捲動、雙擊縮放、長按選單、選取文字
el.controls.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
el.controls.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
el.controls.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('selectstart', (e) => e.preventDefault());
canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

if(little)window.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.target.closest('button,a,input,select,[role="button"]')||!canPause())return;
 if(game.state===STATE.SERVE_READY&&game.server!=='left')return;
 pressLatch.hit=true;
},{capture:true});


function updateControlsVisibility() {
  const show = !little && isTouchDevice && overlayShown === null && game.state !== STATE.TITLE;
  if (el.controls.classList.contains('hidden') === show) {
    el.controls.classList.toggle('hidden', !show);
    if (!show) { activePointers.clear(); recomputeTouch(); }
  }
}

// ---- 失去焦點／背景 → 安全暫停 ----
window.addEventListener('blur', () => {
  clearAllInputs();
  pauseGame();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearAllInputs();
    pauseGame();
    audio.suspend();
  } else {
    audio.wake();
  }
  resetClock();
});

// =========================================================
// 尺寸與方向
// =========================================================
const isTouchDevice = forceTouch ||
  (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
  ('ontouchstart' in window && navigator.maxTouchPoints > 0);

function viewportSize() {
  const vv = window.visualViewport;
  return {
    w: Math.round(vv ? vv.width : window.innerWidth),
    h: Math.round(vv ? vv.height : window.innerHeight),
  };
}

function rotateBlocking() {
  if (!isTouchDevice) return false;
  const { w, h } = viewportSize();
  return h > w;
}

const safeProbe = document.getElementById('safeProbe');
function safeInsets() {
  const cs = getComputedStyle(safeProbe);
  return {
    l: parseFloat(cs.paddingLeft) || 0, r: parseFloat(cs.paddingRight) || 0,
    t: parseFloat(cs.paddingTop) || 0, b: parseFloat(cs.paddingBottom) || 0,
  };
}

function layoutControls(w, h) {
  const T = TOUCH_CONFIG;
  const safe = safeInsets();
  const d = Math.round(Math.max(T.BUTTON_MIN, Math.min(T.BUTTON_MAX, h * T.BUTTON_VH)));
  const gap = Math.round(d * T.GAP_RATIO);
  const baseY = h - T.EDGE - safe.b - d / 2;
  const leftX = T.EDGE + safe.l + d / 2;
  const rightX = w - T.EDGE - safe.r - d / 2;
  if(isTouchDevice&&!little){
    if(gauge.parentNode!==el.stage)el.stage.appendChild(gauge);
    const width=Math.max(86,d+14),height=Math.max(44,Math.round(d*.58));
    Object.assign(gauge.style,{zIndex:24,width:width+'px',height:height+'px',
      left:Math.min(w-safe.r-width-4,rightX-width/2)+'px',top:(baseY-d/2-gap-height-4)+'px',
      fontSize:Math.round(width*.165)+'px'});
    gauge.classList.add('thumb')
  }
  const pos = {
    'left:left': [leftX, baseY],
    'left:right': [leftX + d + gap, baseY],
    'left:jump': [leftX + (d + gap) / 2, baseY - d * 0.92 - gap],   // 左右鍵的上方中央
    'right:jump': [rightX - d - gap, baseY],
    'right:hit': [rightX, baseY],
  };
  btnGeom = [];
  for (const b of ctrlButtons) {
    const [x, y] = pos[b.dataset.side + ':' + b.dataset.cmd];
    b.style.width = b.style.height = d + 'px';
    b.style.left = (x - d / 2) + 'px';
    b.style.top = (y - d / 2) + 'px';
    b.style.fontSize = Math.round(d * 0.36) + 'px';
    btnGeom.push({ el: b, cmd: b.dataset.cmd, x, y, r: d * T.HIT_RADIUS });
  }
  // 觸控板：涵蓋每一側按鈕的判定範圍（多出來的邊界讓手指稍微偏一點也按得到）
  for (const pad of ctrlPads) {
    const side = pad.dataset.side;
    const gs = btnGeom.filter(g => g.el.dataset.side === side);
    const m = d * T.HIT_RADIUS;
    const x0 = Math.max(0, Math.min(...gs.map(g => g.x)) - m), x1 = Math.min(w, Math.max(...gs.map(g => g.x)) + m);
    const y0 = Math.max(0, Math.min(...gs.map(g => g.y)) - m), y1 = Math.min(h, Math.max(...gs.map(g => g.y)) + m);
    Object.assign(pad.style, { left: x0 + 'px', top: y0 + 'px', width: (x1 - x0) + 'px', height: (y1 - y0) + 'px' });
  }
}

function layout() {
  const { w, h } = viewportSize();
  const vv = window.visualViewport;
  // 跟著可視區域（瀏覽器工具列出現／消失時也正確）
  el.stage.style.width = w + 'px';
  el.stage.style.height = h + 'px';
  el.stage.style.left = (vv ? vv.offsetLeft : 0) + 'px';
  el.stage.style.top = (vv ? vv.offsetTop : 0) + 'px';

  const portrait = rotateBlocking();
  el.rotate.classList.toggle('hidden', !portrait);
  if (portrait) pauseGame();

  // 畫布填滿整個畫面；遊戲世界（16:9）完整顯示在中央，多出來的地方延伸背景（不再有黑邊）
  viewW = w; viewH = h;
  viewScale = Math.min(w / CONFIG.WORLD_W, h / CONFIG.WORLD_H);
  viewOX = (w - CONFIG.WORLD_W * viewScale) / 2;
  viewOY = (h - CONFIG.WORLD_H * viewScale) / 2;
  dpr = Math.min(window.devicePixelRatio || 1, CONFIG.MAX_DPR);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);

  Object.assign(el.game.style, {
    left: viewOX + 'px', top: viewOY + 'px',
    width: CONFIG.WORLD_W * viewScale + 'px', height: CONFIG.WORLD_H * viewScale + 'px',
  });
  document.documentElement.style.setProperty('--s', viewScale.toFixed(4));

  layoutControls(w, h);
  activePointers.clear();
  recomputeTouch();
  render();
}

window.addEventListener('resize', layout);
window.addEventListener('orientationchange', () => setTimeout(layout, 150));
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', layout);
  window.visualViewport.addEventListener('scroll', layout);
}

// =========================================================
// 唯讀狀態介面（除錯／測試用，不提供任何寫入）
// =========================================================
window.BalloonVolleyball = {
  version: CONFIG.VERSION,
  getSnapshot() {
    return {
      state: game.state,
      pausedFrom: game.pausedFrom,
      server: game.server,
      score: { ...game.score },
      winner: game.winner,
      opponent: game.opponent,
      ticks: game.ticks,
      ballEventId: game.ballEventId,
      ball: { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy, held: ball.held, spin: ball.spin },
      player: { x: player.x, y: player.y, r: player.r, onGround: player.onGround, hitTimer: player.hitTimer, hitUsed: player.hitUsed },
      cpu: { x: cpu.x, y: cpu.y, r: cpu.r, onGround: cpu.onGround, hitTimer: cpu.hitTimer },
      ballR: BR,
      visual: {
        mode: visualMode,
        player: { pose: poseOf(player), dir: player.lookDir, poseDir: player.poseDir, poseTimer: player.poseTimer },
        cpu: { pose: poseOf(cpu), dir: cpu.lookDir, poseDir: cpu.poseDir, poseTimer: cpu.poseTimer },
        sprites: Object.fromEntries(Object.entries(sprites.chars).map(([k, v]) => [k, { status: v.status, loaded: v.loaded, failed: v.failed.slice() }])),
        ball: sprites.ball.status,
        court: { mode: courtMode, background: courtArt.background.status, ground: courtArt.ground.status, net: courtArt.net.status },
      },
      ai: { targetX: ai.targetX, predLandX: ai.predLandX, profile: { ...CONFIG.AI }, fatigue: ai.fatigue, fatigueReturns: ai.fatigueReturns, hardDelay: ai.hardDelay, bigMistake: ai.bigMistake },
      rally: { returns: game.rallyReturns, lastToucher: game.lastToucher, returnCounted: game.returnCounted },
      buildTime: CONFIG.BUILD_TIME,
      input: { ...playerCtrl },
      touch: { ...touchInput },
      audio: audio.stats(),
      view: { scale: viewScale, ox: viewOX, oy: viewOY, w: viewW, h: viewH },
      controls: btnGeom.map(b => ({ side: b.el.dataset.side, cmd: b.cmd, x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.r), d: Math.round(parseFloat(b.el.style.width)) })),
    };
  },
};

// =========================================================
// v0.2.4：AI 難度比較測試介面（只有網址加 ?aitest=1 才存在；一般遊玩、冒險比賽都不會有）
//   同一條球路、同一組亂數種子，讓三位對手在「第 n 次有效回擊」時各接一次 → 比較接球表現
//   只呼叫遊戲原本的 fixedUpdate（同一套物理、同一套 AI），不改任何規則
// =========================================================
if (params.get('aitest') === '1') {
  const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.BalloonVolleyballAITest = {
    fatigueOf, FATIGUE_CONFIG, AI_PROFILES,
    // 產生「玩家送過網」的測試球路（不考慮角色時會落在電腦場地）
    makePaths(count, seed) {
      const R = mulberry(seed || 1), out = [];
      const save = { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy };
      for (let k = 0; out.length < count && k < count * 50; k++) {
        const pth = { x: 250 + R() * 310, y: 250 + R() * 270, vx: 250 + R() * 700, vy: -950 + R() * 1200, cpuX: 760 + R() * 420, seed: 1 + Math.floor(R() * 1e9) };
        Object.assign(ball, { x: pth.x, y: pth.y, vx: pth.vx, vy: pth.vy });
        const p = predictBall(); if (p.landX === null || p.landX <= NET_RIGHT + BR) continue;
        pth.landX = p.landX; pth.contactX = p.contactX; out.push(pth);
      }
      Object.assign(ball, save);
      return out;
    },
    // 讓 opponent 在第 returns 次有效回擊時接這條球路一次
    trial(opponent, returns, pth) {
      const realRandom = Math.random; Math.random = mulberry(pth.seed);
      const dt = 1 / CONFIG.PHYSICS_HZ;
      try {
        setOpponent(opponent);
        clearAllInputs(); resetCharacter(player); resetCharacter(cpu); resetAI();
        player.x = player.minX; cpu.x = Math.max(cpu.minX, Math.min(cpu.maxX, pth.cpuX));
        Object.assign(ball, { x: pth.x, y: pth.y, vx: pth.vx, vy: pth.vy, held: false });
        game.state = STATE.RALLY; game.pausedFrom = null;
        game.rallyReturns = Math.max(0, returns - 1); game.lastToucher = 'left'; game.returnCounted = false; game.ballEventId++;
        const ideal = pth.contactX !== null && pth.contactX !== undefined ? pth.contactX : pth.landX;
        const hard = Math.abs(ideal - cpu.x) > FATIGUE_CONFIG.HARD_BALL_DX;
        let reaction = null, err = null, big = false, fat = null, nSeen = null, result = 'timeout', moved = false, cpuTouched = false;
        for (let i = 0; i < 600; i++) {
          fixedUpdate(dt);
          if (i === 0) { reaction = ai.thinkTimer + dt; err = Math.abs(ai.error); big = ai.bigMistake; fat = ai.fatigue; nSeen = ai.fatigueReturns; }
          if (cpuCtrl.left || cpuCtrl.right || cpuCtrl.jump) moved = true;
          if (cpu.touchCooldown > 0 || cpu.hitUsed) cpuTouched = true;
          if (cpuTouched && game.state === STATE.RALLY && ball.x < CONFIG.NET_X) { result = 'return'; break; }
          if (game.state !== STATE.RALLY) { result = game.pointWinner === 'right' ? 'return' : 'miss'; break; }
        }
        return { opponent, returns, result, reaction, err, big, fatigue: fat, n: nSeen, hard, moved, cpuTouched, countAfter: game.rallyReturns };
      } finally {
        Math.random = realRandom;
        game.state = STATE.TITLE; clearAllInputs();
      }
    },
  };
}

// =========================================================
// 啟動
// =========================================================
el.version.textContent = CONFIG.VERSION;
if (EMBED) {
  // 冒險比賽：只顯示這一場的對手；暫停選單「放棄這場比賽」；結算只有「返回小V的家」
  selectedIndex = 0;
  document.body.classList.add('embed-adventure');
  const sub = el.title.querySelector('.sub'); if (sub) sub.textContent = '冒險比賽・準備好就按「開始比賽」';
  // 賽前畫面：紫色主按鈕＝🏐 開始比賽（走原本的開賽流程）；返回小V的家＝下方較低調的次要按鈕
  const start = document.createElement('button'); start.type = 'button'; start.id = 'btnEmbedStart'; start.className = 'mid-btn embed-start'; start.textContent = '🏐 開始比賽';
  start.addEventListener('click', (e) => { e.preventDefault(); if (starting || game.state !== STATE.TITLE) return; chooseOpponent(titleOrder()[0]); });
  const back = document.createElement('button'); back.type = 'button'; back.id = 'btnEmbedBack'; back.className = 'embed-back'; back.textContent = '← 返回小V的家';
  back.addEventListener('click', (e) => { e.preventDefault(); if (starting) return; embedPost('close', { matchId: embedState.matchId, completed: embedState.resultSent }); });
  const panel = el.title.querySelector('.panel'); if (panel) { panel.appendChild(start); panel.appendChild(back); }
  const pt = document.getElementById('btnPauseTitle'); if (pt) pt.textContent = '放棄這場比賽（回小V的家）';
  const ag = document.getElementById('btnAgain'); if (ag) ag.style.display = 'none';
  const ch = document.getElementById('btnChange'); if (ch) ch.textContent = '返回小V的家';
}
buildCards();
updateMuteButton();
loadBall();
loadCourt();
loadCharacter('v');
// 背景預先載入三位對手（不阻擋畫面）
loadCharacter(chosen7);
setOpponent(chosen7);
goToTitle();
layout();
requestAnimationFrame(frame);
boot6();embedPost('ready', { opponentId: EMBED_OPPONENT });

})();
