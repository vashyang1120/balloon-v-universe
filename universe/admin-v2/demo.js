const asset = (key) => "../../assets/avatars/base/" + key + ".png";
const avatarRoot = "https://vashyang1120.github.io/vparty-rhythm-game/assets/avatars/";
const players = ["", ""].map((_, i) => {
  const id = "p_" + (i ? "b" : "a").repeat(20);
  const key = i ? "dog1" : "boy1";
  return { playerId: id, displayId: "測試玩家小星", baseAvatarKey: key, baseAvatarImage: asset(key),
    displayAvatarKey: key, displayAvatarImage: asset(key), wallet: { balance: 0, transactions: 0 }, scores: { total: 0, accepted: 0, pending_review: 0, rejected: 0 }, collection: { titles: 0, avatars: 0 }, personalBests: [] };
});
const catalog = [
  { avatarKey: "xiaov_base", name: "小V", unlock: "auto", conditionText: "完成任一遊戲 1 場", visibility: "public" },
  { avatarKey: "bubble_brother_01", name: "泡泡哥哥", unlock: "admin", conditionText: "泡泡活動限定", visibility: "public" },
].map((item) => ({ ...item, image: avatarRoot + item.avatarKey + ".png" }));
catalog.push({ avatarKey: "demo_private", name: "私人頭像（示範）", unlock: "admin", visibility: "private",
  conditionText: "管理員授權", image: asset("dog1") });
const storeKey = "bv-demo-admin-v2-isolated";
let memory = {};
function read() {
  try { return JSON.parse(sessionStorage.getItem(storeKey) || "{}"); } catch { return memory; }
}
function save(value) {
  memory = value;
  try { sessionStorage.setItem(storeKey, JSON.stringify(value)); } catch { /* page memory fallback */ }
}

export async function demoApi(method, path, body) {
  const u = new URL(path, "https://example.invalid");
  const route = u.pathname;
  const pid = route.match(/p_[ab]{20}/)?.[0];
  const player = players.find((item) => item.playerId === pid);
  const state = read();
  if (method === "POST" && route === "/v1/admin/dashboard-test/collections/" + pid + "/avatars") {
    if (!player || !catalog.some((item) => item.unlock === "admin" && item.avatarKey === body?.avatarKey) || !["grant", "revoke"].includes(body.action)) throw new Error("此測試操作不可用");
    const owned = body.action === "grant";
    const field = body.avatarKey === "demo_private" ? "privateOwned" : "owned";
    if (Boolean(state[pid]?.[field]) === owned) return { changed: false };
    state[pid] = { ...state[pid], [field]: owned, audits: [{ at: Date.now(), playerId: pid, action: body.action, avatarKey: body.avatarKey, note: body.note }, ...(state[pid]?.audits || [])] };
    save(state);
    return { changed: true };
  }
  if (method !== "GET") throw new Error("此測試操作不可用");
  if (route.endsWith("/players/search")) {
    const term = u.searchParams.get("q");
    const rows = players.filter((p) => p.playerId === term || p.displayId.includes(term || ""));
    return { rows, total: rows.length, by: /^p_/.test(term) ? "playerId" : "displayId" };
  }
  if (route.endsWith("/overview") && player) return { ...player, collection: { titles: 0, avatars: Number(Boolean(state[pid]?.owned)) }, best: [], bests: [], personalBests: [] };
  if (route.endsWith("/collections/" + pid) && player) {
    const isOwned = (item) => item.avatarKey === "demo_private" ? Boolean(state[pid]?.privateOwned) : item.avatarKey === "bubble_brother_01" && Boolean(state[pid]?.owned);
    return { playerId: pid, sources: { titles: {}, avatars: {} }, titles: [], avatars: catalog.filter(isOwned),
      equipped: player, dashboardCatalog: catalog.map((item) => ({ ...item, owned: isOwned(item), image: item.visibility === "private" && !isOwned(item) ? null : item.image })), operationsTestEnabled: true };
  }
  if (route.endsWith("/activity")) {
    const game = u.searchParams.get("gameId");
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei" }).format(new Date());
    if ((game && game !== "rhythm") || today < u.searchParams.get("from") || today > u.searchParams.get("to")) {
      return { rows: [], counts: {}, environment: "staging", mode: "on", demo: true };
    }
    const clock = Date.now();
    const base = { playerId: players[0].playerId, name: players[0].displayId, displayAvatarImage: players[0].displayAvatarImage, baseAvatarKey: players[0].baseAvatarKey, gameId: "rhythm" };
    return { rows: [{ ...base, time: clock, kind: "completed", score: 3200, status: "accepted", elapsedSec: 31 },
      { ...base, time: clock - 31000, kind: "started", hasCompletion: true }],
      participantCount: 1, playersByGame: { rhythm: 1 }, counts: { rhythm: { started: 1, completed: 1 } }, environment: "staging", mode: "on" };
  }
  if (route.endsWith("/collection-audits")) {
    const filter = u.searchParams.get("playerId");
    const rows = Object.entries(state).filter(([key]) => !filter || filter === key).flatMap(([, value]) => value.audits || []);
    return { rows: rows.map((row) => {
      const player = players.find((item) => item.playerId === row.playerId);
      const avatar = catalog.find((item) => item.avatarKey === row.avatarKey);
      return { ...row, playerName: player?.displayId, baseAvatarImage: player?.baseAvatarImage, avatarName: avatar?.name, avatarImage: avatar?.visibility === "public" ? avatar.image : null };
    }).filter((row) => {
      const action = u.searchParams.get("action"), kind = u.searchParams.get("kind");
      const term = (u.searchParams.get("q") || "").toLowerCase();
      const from = u.searchParams.get("from"), to = u.searchParams.get("to");
      const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Taipei" }).format(row.at);
      return (!action || action === row.action) && (!kind || kind === catalog.find(item => item.avatarKey === row.avatarKey)?.visibility)
        && (!from || day >= from) && (!to || day <= to)
        && (!term || [row.playerName, row.playerId, row.avatarName, row.avatarKey].some(value => value?.toLowerCase().includes(term)));
    }).sort((a, b) => b.at - a.at).slice(0, 500) };
  }
  if (route.endsWith("/launch")) return { scoresMode: "on", rewardsMode: "off" };
  return { rows: [], ledger: [], balance: 0 };
}
