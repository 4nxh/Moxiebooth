import assert from "node:assert/strict";
import { test } from "node:test";
import handler from "../api/qr-share.js";
test("hosted QR API encrypt-payload lifecycle and revoke", async () => {
  const oldFetch = globalThis.fetch;
  const oldUrl = process.env.UPSTASH_REDIS_REST_URL;
  const oldToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  process.env.UPSTASH_REDIS_REST_URL = "https://test.invalid";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test";
  const records = new Map();
  globalThis.fetch = async (_url, options) => {
    const [cmd, key, value, ttlName, ttl] = JSON.parse(options.body);
    let result;
    if (cmd === "EVAL") result = 1;
    else if (cmd === "SET") { assert.equal(ttlName, "EX"); assert.equal(ttl, 300); records.set(key, value); result = "OK"; }
    else if (cmd === "GET") result = records.get(key) ?? null;
    else if (cmd === "DEL") { records.delete(key); result = 1; }
    else throw Error(cmd);
    return { ok: true, json: async () => ({ result }) };
  };
  async function call(method, body, id, revoke) {
    const res = { code: 0, value: null, setHeader() {}, status(code) { this.code = code; return this; }, json(value) { this.value = value; return this; } };
    await handler({ method, body, query: { id }, headers: { "x-moxie": "qr-v1", "x-moxie-revoke": revoke } }, res);
    return res;
  }
  try {
    const payload = { mime: "image/png", iv: "a".repeat(16), data: "b".repeat(40) };
    const created = await call("POST", payload);
    assert.equal(created.code, 201);
    assert.equal(created.value.seconds, 300);
    const { id, revoke } = created.value;
    const read = await call("GET", null, id);
    assert.equal(read.code, 200);
    assert.deepEqual(read.value, payload);
    assert.equal((await call("DELETE", null, id, "x".repeat(32))).code, 403);
    assert.equal((await call("DELETE", null, id, revoke)).code, 200);
    assert.equal((await call("GET", null, id)).code, 404);
    assert.equal((await call("POST", { ...payload, mime: "text/html" })).code, 400);
  } finally {
    globalThis.fetch = oldFetch;
    if (oldUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL; else process.env.UPSTASH_REDIS_REST_URL = oldUrl;
    if (oldToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN; else process.env.UPSTASH_REDIS_REST_TOKEN = oldToken;
  }
});
