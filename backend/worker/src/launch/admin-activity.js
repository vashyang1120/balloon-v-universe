import {parkNames} from "./park.js";
const DAY = 86400000;
export const RECORD_LIMIT = 2000;
export const GAMES = Object.freeze({ ...parkNames, quiz: "問答", rhythm: "節奏", tetris: "方塊", adventure: "派對島" });

export function taipeiRange(from, to) {
  function midnight(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) return NaN;
    const utc = Date.parse(date + "T00:00:00Z");
    if (!Number.isFinite(utc) || new Date(utc).toISOString().slice(0, 10) !== date) return NaN;
    return utc - 8 * 3600000;
  }
  const start = midnight(from), end = midnight(to) + DAY;
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end - start > 366 * DAY) return null;
  return { start, end };
}

export function summarizeActivity(sessions, scores, { start, end, gameId, playerId, player }) {
  const completedSessions = new Set();
  const rows = [];
  const counts = {};
  const participants = new Set();
  const byGame = new Map();
  const tracked = (row) => row && Object.hasOwn(GAMES, row.gameId) && row.playerId
    && (!gameId || row.gameId === gameId) && (!playerId || row.playerId === playerId);
  const inside = (time) => Number.isFinite(time) && time >= start && time < end;
  function add(row, time, kind, detail) {
    if (!inside(time)) return;
    const identity = player(row.playerId);
    const countsForGame = counts[row.gameId] ??= { started: 0, completed: 0 };
    countsForGame[kind]++;
    participants.add(row.playerId);
    if (!byGame.has(row.gameId)) byGame.set(row.gameId, new Set());
    byGame.get(row.gameId).add(row.playerId);
    rows.push({ playerId: row.playerId, name: identity?.displayId || row.displayId || null,
      baseAvatarKey: identity?.baseAvatarKey || null, displayAvatarImage: identity?.displayAvatarImage || null, gameId: row.gameId, time, kind, ...detail });
  }
  const seenScores = new Set();
  for (const score of Object.values(scores)) {
    if (!tracked(score) || !score.submissionId || seenScores.has(score.submissionId)) continue;
    seenScores.add(score.submissionId);
    if (score.sessionId && score.status !== "rejected") completedSessions.add(score.sessionId);
    const d = score.scoreData || {};
    if (score.status !== "rejected") {
      add(score, score.receivedAt, "completed", { score: score.primaryScore ?? null, status: score.status,
        elapsedSec: Number.isFinite(score.serverDurationMs) ? Math.round(score.serverDurationMs / 1000) : null,
        submissionId:score.submissionId, boardId:score.gameId==="quiz"?d.gradeBand:score.boards?.[0]?.boardId||null, mode: [d.songId, d.difficulty, d.gradeBand,d.subject,d.continentId,d.stageId, d.levelId, d.miniGameId, d.mode].filter(Boolean).join(" · ") });
    } else if (inside(score.receivedAt)) {
      const identity = player(score.playerId);
      rows.push({ playerId: score.playerId, name: identity?.displayId || score.displayId || null, baseAvatarKey: identity?.baseAvatarKey || null, displayAvatarImage: identity?.displayAvatarImage || null,
        gameId: score.gameId, time: score.receivedAt, kind: "rejected", status: score.status, score: score.primaryScore ?? null });
    }
  }
  const seenSessions = new Set();
  for (const session of Object.values(sessions)) {
    if (!tracked(session) || !session.sessionId || seenSessions.has(session.sessionId)) continue;
    seenSessions.add(session.sessionId);
    add(session, session.startedAt, "started", { hasCompletion: completedSessions.has(session.sessionId), score: null });
  }
  return { rows: rows.sort((a, b) => b.time - a.time), counts, participantCount: participants.size,
    playersByGame: Object.fromEntries([...byGame].map(([id, ids]) => [id, ids.size])) };
}
