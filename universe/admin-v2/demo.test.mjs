import test from "node:test";
import assert from "node:assert/strict";
import { demoApi } from "./demo.js";

test("Synthetic same-name players remain separate across grant, module reload, and revoke", async () => {
  const storage = new Map();
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  } });
  const get = (path) => demoApi("GET", "/v1/admin" + path);
  const { rows: [a, b] } = await get("/players/search?q=" + encodeURIComponent("測試玩家小星"));
  assert.equal(a.displayId, b.displayId);
  assert.notEqual(a.playerId, b.playerId);
  assert.notEqual(a.baseAvatarKey, b.baseAvatarKey);
  const route = "/v1/admin/dashboard-test/collections/" + a.playerId + "/avatars";
  const act = (action, avatarKey = "bubble_brother_01") => demoApi("POST", route, { action, avatarKey });
  await assert.rejects(act("grant", "xiaov_base"));
  assert.deepEqual(await act("grant"), { changed: true });
  assert.deepEqual(await act("grant"), { changed: false });
  const { demoApi: reload } = await import("./demo.js?after-grant");
  const collectionA = await reload("GET", "/v1/admin/collections/" + a.playerId);
  const collectionB = await get("/collections/" + b.playerId);
  assert.equal(collectionA.avatars.length, 1);
  assert.equal(collectionB.avatars.length, 0);
  assert.deepEqual(await act("revoke"), { changed: true });
  assert.equal((await get("/collections/" + a.playerId)).avatars.length, 0);
  assert.deepEqual((await get("/collection-audits")).rows.map((x) => x.action), ["revoke", "grant"]);
});
