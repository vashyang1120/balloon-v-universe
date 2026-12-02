import test from "node:test";
import assert from "node:assert/strict";
import { summarizeActivity } from "../src/launch/admin-activity.js";
import { readConfig } from "../src/config.js";

test("Distinct participants and per-game counts include late cross-midnight completions", () => {
  const sessions = {
    a: { playerId: "a", gameId: "quiz", sessionId: "s1", startedAt: 1 },
    b: { playerId: "a", gameId: "rhythm", sessionId: "s2", startedAt: 2 },
    c: { playerId: "b", gameId: "rhythm", sessionId: "s3", startedAt: 3 },
  };
  const scores = { a: { ...sessions.a, submissionId: "x", receivedAt: 11, status: "accepted", primaryScore: 0 } };
  const profile = () => ({ displayId: "同名", displayAvatarImage: "display.png" });
  const result = summarizeActivity(sessions, scores, { start: 0, end: 10, player: profile });
  assert.equal(result.participantCount, 2);
  assert.deepEqual(result.playersByGame, { quiz: 1, rhythm: 2 });
  assert.equal(result.rows.find(row => row.gameId === "quiz").hasCompletion, true);
  assert.equal(result.rows.find(row => row.playerId === "b").score, null);
  assert.equal(result.rows[0].displayAvatarImage, "display.png");
  const personal = summarizeActivity(sessions, scores, { start: 0, end: 14, playerId: "a", player: profile });
  assert.equal(personal.rows.length, 3);
  assert.equal(personal.rows[0].score, 0);
});

test("Staging rejects a production Firebase project or database URL", () => {
  const settings = {
    SERVICE_ENV: "staging",
    FIREBASE_PROJECT_ID: "balloon-v-universe-staging",
    FIREBASE_DATABASE_URL: "https://balloon-v-universe-staging-default-rtdb.asia-southeast1.firebasedatabase.app",
    FIREBASE_SERVICE_ACCOUNT_JSON: "{}",
  };
  assert.equal(readConfig(settings).firebaseConfigured, true);
  assert.equal(readConfig({ ...settings, FIREBASE_PROJECT_ID: "balloon-v-universe" }).firebaseConfigured, false);
  assert.equal(readConfig({ ...settings, FIREBASE_DATABASE_URL: "https://balloon-v-universe-default-rtdb.asia-southeast1.firebasedatabase.app" }).firebaseConfigured, false);
});
