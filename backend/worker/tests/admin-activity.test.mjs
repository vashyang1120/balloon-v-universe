import test from "node:test";
import assert from "node:assert/strict";
import { taipeiRange, summarizeActivity } from "../src/launch/admin-activity.js";

test("Taipei inclusive date range, UTC+8 boundary, invalid dates and reversed range", () => {
  assert.deepEqual(taipeiRange("2026-12-02", "2026-12-02"), {
    start: Date.parse("2026-12-01T16:00:00Z"), end: Date.parse("2026-12-02T16:00:00Z"),
  });
  assert.equal(taipeiRange("2026-02-29", "2026-03-01"), null);
  assert.equal(taipeiRange("2026-12-03", "2026-12-02"), null);
});

test("Independent start and completion counts, duplicate keys, missing names, rejected submissions, and game filter", () => {
  const player = (id) => id === "a" ? { displayId: "同名", baseAvatarKey: "base_a" } : id === "b" ? { displayId: "同名", baseAvatarKey: "base_b" } : null;
  const a = { playerId: "a", gameId: "rhythm", startedAt: 10, sessionId: "a" };
  const b = { playerId: "b", gameId: "rhythm", startedAt: 20, sessionId: "b" };
  const sa = { ...a, submissionId: "score-a", receivedAt: 30, status: "accepted", primaryScore: 0, serverDurationMs: 2000 };
  const sb = { ...b, submissionId: "score-b", receivedAt: 25, status: "rejected" };
  const result = summarizeActivity({ a, b, duplicate: a, end: { ...b, sessionId: "end", startedAt: 35 }, missing: { ...b, sessionId: "missing", playerId: "missing" } },
    { sa, duplicate: sa, sb, other: { ...sa, submissionId: "other", gameId: "quiz" } },
    { start: 10, end: 35, gameId: "rhythm", player });
  assert.deepEqual(result.counts, { rhythm: { started: 3, completed: 1 } });
  assert.equal(result.rows[0].score, 0);
  assert.equal(result.rows[0].elapsedSec, 2);
  assert.equal(result.rows[1].kind, "rejected");
  assert.equal(result.rows.find((e) => e.playerId === "missing").name, null);
  assert.equal(result.rows.find((e) => e.kind === "started" && e.playerId === "a").hasCompletion, true);
  assert.equal(result.rows.find((e) => e.kind === "started" && e.playerId === "b").hasCompletion, false);
  assert.deepEqual(new Set(result.rows.filter((e) => e.name === "同名").map((e) => e.baseAvatarKey)), new Set(["base_a", "base_b"]));
});
