import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createApp } from "../src/app.js";

test("Admin 2.0 production Pages preflight and read-only guard", async () => {
  const raw = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
  const { vars } = JSON.parse(raw.replace(/^\s*\/\/.*$/gm, "").replace(/,\s*([}\]])/g, "$1"));
  const app = createApp({ logSink: { info() {}, error() {}, warn() {}, log() {} } });
  const origin = "https://vashyang1120.github.io";
  const call = (path, method, env = vars) => app.fetch(new Request("https://worker.test/v1/admin-preview/v1/admin/" + path, {
    method, headers: { origin, "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "authorization" }
  }), env);
  for (const path of ["whoami", "activity"]) {
    const pre = await call(path, "OPTIONS");
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get("access-control-allow-origin"), origin);
    assert.match(pre.headers.get("access-control-allow-headers"), /authorization/i);
    assert.equal((await call(path, "OPTIONS", { ...vars, ADMIN_READONLY_PREVIEW: "off" })).status, 403);
    assert.equal((await call(path, "POST")).status, 403);
  }
});
