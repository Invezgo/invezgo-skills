// node --test test/  — exercises the generated skill runner against a local mock API (no real API calls).
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const runner = (skill) => path.join(root, "skills", skill, "scripts", "run.mjs");

let server;
let baseUrl;
let requests = [];
let handler = () => ({ status: 200, body: "[]" });
let tmp;

before(async () => {
  server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      requests.push({ method: req.method, url: req.url, auth: req.headers.authorization, body });
      const r = handler(req, body);
      res.writeHead(r.status, { "content-type": "application/json", ...(r.headers ?? {}) });
      res.end(r.body);
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

beforeEach(() => {
  requests = [];
  handler = () => ({ status: 200, body: "[]" });
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "invezgo-skills-test-"));
});

function run(skill, args, env = {}) {
  return new Promise((resolve) => {
    execFile(process.execPath, [runner(skill), ...args], {
      env: {
        PATH: process.env.PATH,
        SystemRoot: process.env.SystemRoot,
        TMP: tmp, TEMP: tmp, TMPDIR: tmp,
        INVEZGO_BASE_URL: baseUrl,
        INVEZGO_API_KEY: "key-1",
        ...env,
      },
    }, (err, stdout, stderr) => resolve({ code: err ? err.code : 0, stdout, stderr }));
  });
}

test("builds path, sorted query and returns pretty JSON", async () => {
  handler = () => ({ status: 200, body: '{"gain":[],"loss":[]}' });
  const r = await run("invezgo-data", ["top-change", "filter_value=5", "date=2024-12-30", "filter_column=change"]);
  assert.equal(r.code, 0, r.stderr);
  assert.equal(requests[0].url, "/analysis/top/change?date=2024-12-30&filter_column=change&filter_value=5");
  assert.equal(requests[0].auth, "Bearer key-1");
  assert.deepEqual(JSON.parse(r.stdout), { gain: [], loss: [] });
});

test("validates required, enum, numeric and unknown args without calling the API", async () => {
  assert.match((await run("invezgo-data", ["top-change"])).stderr, /wajib.*date/);
  assert.match((await run("invezgo-data", ["top-change", "date=2024-12-30", "filter_column=nope"])).stderr, /Pilihan: change/);
  assert.match((await run("invezgo-data", ["top-change", "date=2024-12-30", "filter_value=abc"])).stderr, /angka/);
  assert.match((await run("invezgo-data", ["top-change", "date=2024-12-30", "foo=1"])).stderr, /tidak dikenal/);
  assert.match((await run("invezgo-data", ["nope"])).stderr, /tidak ditemukan/);
  assert.equal(requests.length, 0);
});

test("sends JSON body with list args", async () => {
  handler = () => ({ status: 200, body: "[]" });
  const r = await run("invezgo-screener", ["screener", "formula=close > prev", "category=SYARIAH,IDXFINANCE"]);
  assert.equal(r.code, 0, r.stderr);
  assert.equal(requests[0].method, "POST");
  assert.deepEqual(JSON.parse(requests[0].body), { formula: "close > prev", category: ["SYARIAH", "IDXFINANCE"] });
});

test("caches GET responses and --no-cache bypasses the cache", async () => {
  await run("invezgo-data", ["list-stock"]);
  await run("invezgo-data", ["list-stock"]);
  assert.equal(requests.length, 1);
  await run("invezgo-data", ["list-stock", "--no-cache"]);
  await run("invezgo-data", ["list-stock"], { INVEZGO_CACHE: "0" });
  assert.equal(requests.length, 3);
});

test("never caches usage endpoints", async () => {
  handler = () => ({ status: 200, body: "{}" });
  await run("invezgo-data", ["api-usage"]);
  await run("invezgo-data", ["api-usage"]);
  assert.equal(requests.length, 2);
});

test("successful mutation purges personal cache but keeps market data", async () => {
  await run("invezgo-personal-trading", ["watchlist-group-list"]);
  await run("invezgo-personal-trading", ["list-stock"]);
  handler = () => ({ status: 201, body: '{"message":"ok"}' });
  await run("invezgo-personal-trading", ["watchlist-group-create", "name=Banking"]);
  handler = () => ({ status: 200, body: "[]" });
  await run("invezgo-personal-trading", ["watchlist-group-list"]);
  await run("invezgo-personal-trading", ["list-stock"]);
  assert.deepEqual(requests.map((r) => `${r.method} ${r.url}`), [
    "GET /watchlists/group", "GET /analysis/list/stock", "POST /watchlists/group", "GET /watchlists/group",
  ]);
});

test("rotates to the additional key on 429 and remembers the per-endpoint block", async () => {
  handler = (req) => req.headers.authorization === "Bearer key-1"
    ? { status: 429, headers: { "retry-after": "60" }, body: '{"statusCode":429,"message":"limit per minute","error":"Too Many Requests"}' }
    : { status: 200, body: "[]" };
  const env = { INVEZGO_ADDITIONAL_API_KEYS: "key-2" };
  assert.equal((await run("invezgo-data", ["list-stock", "--no-cache"], env)).code, 0);
  assert.deepEqual(requests.map((r) => r.auth), ["Bearer key-1", "Bearer key-2"]);

  requests = [];
  await run("invezgo-data", ["list-stock", "--no-cache"], env); // blocked route: goes straight to key-2
  await run("invezgo-data", ["list-broker", "--no-cache"], env); // other route: key-1 is still tried first
  assert.deepEqual(requests.map((r) => `${r.auth} ${r.url}`), [
    "Bearer key-2 /analysis/list/stock",
    "Bearer key-1 /analysis/list/broker",
    "Bearer key-2 /analysis/list/broker",
  ]);
});

test("monthly quota blocks the key for every endpoint", async () => {
  handler = (req) => req.headers.authorization === "Bearer key-1"
    ? { status: 429, headers: { "retry-after": "3600" }, body: '{"statusCode":429,"message":"Monthly quota exceeded"}' }
    : { status: 200, body: "[]" };
  const env = { INVEZGO_ADDITIONAL_API_KEYS: "key-2" };
  await run("invezgo-data", ["list-stock", "--no-cache"], env);
  requests = [];
  await run("invezgo-data", ["list-broker", "--no-cache"], env);
  assert.deepEqual(requests.map((r) => r.auth), ["Bearer key-2"]);
});

test("fails fast when every key is blocked", async () => {
  handler = () => ({ status: 429, headers: { "retry-after": "30" }, body: '{"statusCode":429,"message":"limit per minute"}' });
  const first = await run("invezgo-data", ["list-stock", "--no-cache"]);
  assert.equal(first.code, 1);
  assert.match(first.stderr, /HTTP 429[\s\S]*30 detik/);
  requests = [];
  const second = await run("invezgo-data", ["list-stock", "--no-cache"]);
  assert.match(second.stderr, /HTTP 429/);
  assert.equal(requests.length, 0);
});

test("maps API errors to readable messages", async () => {
  handler = () => ({ status: 401, body: '{"statusCode":401,"message":"Authentication required","requestId":"abc"}' });
  const r = await run("invezgo-data", ["list-index"]);
  assert.equal(r.code, 1);
  assert.match(r.stderr, /HTTP 401: Authentication required \(requestId: abc\)/);
  assert.match(r.stderr, /API key tidak valid/);
});

test("requires an API key", async () => {
  const r = await run("invezgo-data", ["list-stock"], { INVEZGO_API_KEY: "" });
  assert.match(r.stderr, /INVEZGO_API_KEY belum diatur/);
});
