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

test("Worker protects dashboard activity and refuses staging writes with misbound Firebase", async () => {
  const { generateKeyPairSync, sign } = await import("node:crypto");
  const { createApp } = await import("../src/app.js");
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const now = Date.now();
  const project = "balloon-v-universe-staging";
  const key = { ...publicKey.export({ format: "jwk" }), kid: "admin-test-2-local" };
  const mockLogger = { log() {}, info() {}, warn() {}, error() {} };
  let outbound = 0;
  const app = createApp({ now: () => now, jwks: { getKey: async () => key }, logSink: mockLogger,
    fetch: async () => { outbound++; throw new Error("Network is disabled for this test"); } });
  const env = { SERVICE_ENV: "staging", FIREBASE_PROJECT_ID: project, ADMIN_UIDS: "local-admin",
    FIREBASE_DATABASE_URL: "https://balloon-v-universe-default-rtdb.asia-southeast1.firebasedatabase.app",
    FIREBASE_SERVICE_ACCOUNT_JSON: "{}" };
  function token(uid, audience = project) {
    const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const sec = Math.floor(now / 1000);
    const unsigned = b64({ alg: "RS256", kid: key.kid }) + "." + b64({
      aud: audience, iss: "https://securetoken.google.com/" + audience, sub: uid, exp: sec + 3600, iat: sec,
      auth_time: sec, firebase: { sign_in_provider: "google.com" },
    });
    return unsigned + "." + sign("sha256", Buffer.from(unsigned), privateKey).toString("base64url");
  }
  const activity = "/v1/admin/activity?from=2026-12-02&to=2026-12-02";
  const grant = "/v1/admin/dashboard-test/collections/p_aaaaaaaaaaaaaaaaaaaa/avatars";
  function request(path, jwt, method = "GET") {
    const headers = jwt ? { authorization: "Bearer " + jwt } : {};
    return app.fetch(new Request("https://worker.test" + path, { headers, method }), env);
  }
  assert.equal((await request(activity)).status, 401);
  assert.equal((await request(activity, token("regular-user"))).status, 403);
  assert.equal((await request(activity, token("local-admin", "balloon-v-universe"))).status, 401);
  assert.equal((await request("/v1/admin/whoami", token("local-admin"))).status, 200);
  assert.equal((await request(grant, token("local-admin"), "POST")).status, 403);
  const root = "/v1/admin-preview";
  const production = { ...env, SERVICE_ENV: "production", ADMIN_READONLY_PREVIEW: "on" };
  const jwt = token("local-admin");
  const browser = (path, method = "GET", auth = jwt, bindings = production) =>
    app.fetch(new Request("https://worker.test" + root + path, {
      method, headers: auth ? { authorization: "Bearer " + auth } : {},
    }), bindings);
  assert.equal((await browser("/v1/admin/whoami")).status, 200);
  assert.equal((await browser("/v1/admin/whoami", "GET", "")).status, 401);
  assert.equal((await browser("/v1/admin/whoami", "GET", token("regular-user"))).status, 403);
  assert.equal((await browser("/v1/admin/whoami", "GET", jwt, { ...production, ADMIN_READONLY_PREVIEW: "off" })).status, 403);
  assert.equal((await browser("/v1/admin/whoami", "GET", jwt, { ...production, SERVICE_ENV: "staging" })).status, 403);
  for (const method of ["POST", "PATCH", "PUT", "DELETE", "HEAD"]) {
    assert.equal((await browser("/v1/admin/whoami", method)).status, 403);
  }
  assert.equal((await browser("/v1/admin/collections/p_aaaaaaaaaaaaaaaaaaaa/avatars", "POST")).status, 403);
  assert.equal((await browser("/v1/leaderboards")).status, 403);
  assert.equal((await browser("/v1/admin/whoami")).headers.get("cache-control"), "private, no-store");
  assert.equal(outbound, 0);
});
