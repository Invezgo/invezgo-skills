#!/usr/bin/env node
// Invezgo skill runner. Source: runtime/run.mjs (copied into every skill by codegen/gen_skills.py).
// Usage: node scripts/run.mjs --list-tools | --help [tool] | <tool> key=value ... [--dry-run] [--no-cache]
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { skill, tools } from "./tools.mjs";

const VERSION = "2.1.0";
const PERSONAL_SEGMENTS = new Set(["watchlists", "journals", "portfolios", "trades", "alerts", "screener"]);
const QUOTA_MESSAGE = /quota|kuota|monthly|bulanan/i;
const CACHE_TTL_MS = { default: 60_000, realtime: 5_000 };
const CACHE_MAX_FILES = 300;
const CACHE_MAX_BYTES = 32 * 1024 * 1024;
const STATE_DIR = path.join(os.tmpdir(), "invezgo-skills");
const CACHE_DIR = path.join(STATE_DIR, "cache");
const LIMIT_FILE = path.join(STATE_DIR, "rate-limits.json");
const API_KEY_URL = "https://invezgo.com/id/setting/api";

const HINTS = {
  400: "Periksa kembali argumen yang dikirim.",
  401: `API key tidak valid atau kedaluwarsa. Buat API key baru di ${API_KEY_URL}.`,
  402: "Paket langganan Invezgo Anda belum mencakup data ini. Upgrade paket di https://invezgo.com.",
  404: "Data tidak ditemukan. Periksa kode saham, broker, atau ID.",
  422: "Ada argumen yang tidak valid. Lihat pesan di atas, lalu jalankan --help <tool>.",
  429: "Batas request tercapai. Tunggu sesuai waktu di atas, atau tambahkan INVEZGO_ADDITIONAL_API_KEYS.",
};

class CliError extends Error {}

const sha = (value) => createHash("sha256").update(value).digest("hex").slice(0, 24);

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(value));
  } catch {
    // cache and rate-limit state are best effort
  }
}

// ---------- CLI parsing ----------

function parseCli(argv) {
  const flags = { dryRun: false, noCache: false, help: false, list: false, apiKey: null };
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") flags.dryRun = true;
    else if (arg === "--no-cache") flags.noCache = true;
    else if (arg === "--help" || arg === "-h") flags.help = true;
    else if (arg === "--list-tools") flags.list = true;
    else if (arg === "--api-key") flags.apiKey = argv[++i] ?? "";
    else if (arg.startsWith("--api-key=")) flags.apiKey = arg.slice(10);
    else positional.push(arg);
  }
  return { flags, positional };
}

function coerce(name, spec, raw) {
  if (spec.type === "integer" || spec.type === "number") {
    const n = Number(raw);
    if (raw.trim() === "" || !Number.isFinite(n) || (spec.type === "integer" && !Number.isInteger(n))) {
      throw new CliError(`Argumen "${name}" harus berupa ${spec.type === "integer" ? "bilangan bulat" : "angka"}, bukan "${raw}".`);
    }
    return n;
  }
  if (spec.type === "boolean") {
    if (!["true", "false"].includes(raw)) throw new CliError(`Argumen "${name}" harus true atau false.`);
    return raw === "true";
  }
  if (spec.type === "string[]") return raw.split(",").map((s) => s.trim()).filter(Boolean);
  if (spec.type === "number[]") return raw.split(",").map((s) => coerce(name, { type: "number" }, s.trim()));
  if (spec.type === "null") return null;
  return raw;
}

function parseArgs(toolName, tool, tokens) {
  const values = {};
  for (const token of tokens) {
    const eq = token.indexOf("=");
    if (eq <= 0) throw new CliError(`Argumen "${token}" tidak valid. Gunakan format key=value.`);
    const key = token.slice(0, eq);
    const spec = tool.args[key];
    if (!spec) {
      throw new CliError(`Argumen "${key}" tidak dikenal untuk ${toolName}. Argumen yang tersedia: ${Object.keys(tool.args).join(", ") || "(tidak ada)"}.`);
    }
    const raw = token.slice(eq + 1);
    const value = spec.nullable && raw === "null" ? null : coerce(key, spec, raw);
    if (spec.enum && value !== null) {
      for (const v of Array.isArray(value) ? value : [value]) {
        if (!spec.enum.includes(v)) throw new CliError(`Nilai "${v}" tidak valid untuk "${key}". Pilihan: ${spec.enum.join(", ")}.`);
      }
    }
    values[key] = value;
  }
  const missing = Object.entries(tool.args).filter(([k, s]) => s.required && !(k in values)).map(([k]) => k);
  if (missing.length) {
    throw new CliError(`Argumen wajib belum diisi untuk ${toolName}: ${missing.join(", ")}.\nContoh: node scripts/run.mjs ${tool.example}`);
  }
  return values;
}

function buildRequest(tool, values, baseUrl) {
  let urlPath = tool.path;
  const query = [];
  let body = null;
  for (const [key, spec] of Object.entries(tool.args)) {
    if (!(key in values)) continue;
    const value = values[key];
    if (spec.in === "path") urlPath = urlPath.replace(`{${key}}`, encodeURIComponent(String(value)));
    else if (spec.in === "query") query.push([key, Array.isArray(value) ? value.join(",") : String(value)]);
    else (body ??= {})[key] = value;
  }
  if (tool.body && body === null) body = {};
  query.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const qs = new URLSearchParams(query).toString();
  const pathAndQuery = qs ? `${urlPath}?${qs}` : urlPath;
  return { method: tool.method, route: tool.path, pathAndQuery, url: baseUrl.replace(/\/+$/, "") + pathAndQuery, body };
}

// ---------- L1 file cache (LRU by mtime, bounded by files and bytes) ----------

function cacheFile(scope, pathAndQuery) {
  return path.join(CACHE_DIR, `${sha(`${scope}|${pathAndQuery}`)}.json`);
}

function cacheGet(file) {
  const entry = readJson(file, null);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    fs.rmSync(file, { force: true });
    return null;
  }
  const now = new Date();
  try { fs.utimesSync(file, now, now); } catch { /* ignore */ }
  return entry.body;
}

function cacheSet(file, pathAndQuery, body, ttl) {
  if (Buffer.byteLength(body) > CACHE_MAX_BYTES) return;
  writeJson(file, { path: pathAndQuery, expiresAt: Date.now() + ttl, body });
  let entries;
  try {
    entries = fs.readdirSync(CACHE_DIR).map((name) => {
      const full = path.join(CACHE_DIR, name);
      const stat = fs.statSync(full);
      return { full, size: stat.size, mtime: stat.mtimeMs };
    });
  } catch {
    return;
  }
  entries.sort((a, b) => a.mtime - b.mtime);
  let bytes = entries.reduce((sum, e) => sum + e.size, 0);
  while (entries.length > CACHE_MAX_FILES || bytes > CACHE_MAX_BYTES) {
    const oldest = entries.shift();
    bytes -= oldest.size;
    fs.rmSync(oldest.full, { force: true });
  }
}

function purgePersonal() {
  let names;
  try { names = fs.readdirSync(CACHE_DIR); } catch { return; }
  for (const name of names) {
    const full = path.join(CACHE_DIR, name);
    const entry = readJson(full, null);
    if (!entry || PERSONAL_SEGMENTS.has(String(entry.path).split(/[/?]/)[1])) fs.rmSync(full, { force: true });
  }
}

// ---------- API key rotation ----------

function apiKeys(flags) {
  const primary = flags.apiKey ?? process.env.INVEZGO_API_KEY ?? "";
  const extra = (process.env.INVEZGO_ADDITIONAL_API_KEYS ?? "").split(",");
  return [...new Set([primary, ...extra].map((k) => k.trim()).filter(Boolean))];
}

function blockedUntil(state, key, route) {
  const s = state[sha(key)] ?? {};
  return Math.max(s["*"] ?? 0, s[route] ?? 0);
}

function headerNumber(headers, name) {
  const n = Number(headers.get(name));
  return Number.isFinite(n) && headers.get(name) !== null ? n : null;
}

function errorMessage(payload, fallback) {
  const m = payload && typeof payload === "object" ? payload.message : null;
  return Array.isArray(m) ? m.join("; ") : m || fallback;
}

async function send(request, keys) {
  let state = readJson(LIMIT_FILE, {});
  let last = null;
  for (const key of keys) {
    if (blockedUntil(state, key, request.route) > Date.now()) continue;
    const headers = {
      accept: "application/json",
      "accept-language": "id",
      authorization: `Bearer ${key}`,
      "user-agent": `invezgo-skills/${VERSION} (${skill})`,
    };
    if (request.body) headers["content-type"] = "application/json";
    let response;
    try {
      response = await fetch(request.url, {
        method: request.method,
        headers,
        body: request.body ? JSON.stringify(request.body) : undefined,
        signal: AbortSignal.timeout(30_000),
      });
    } catch (err) {
      throw new CliError(`Gagal terhubung ke Invezgo API: ${err.cause?.message ?? err.message}`);
    }
    const text = await response.text();
    if (response.status !== 429) return { response, text };

    let payload = null;
    try { payload = JSON.parse(text); } catch { /* not JSON */ }
    const retryAfter = headerNumber(response.headers, "retry-after");
    const reset = headerNumber(response.headers, "x-ratelimit-reset");
    const waitSec = retryAfter > 0 ? retryAfter : reset && reset * 1000 > Date.now() ? Math.ceil(reset - Date.now() / 1000) : 60;
    const message = errorMessage(payload, "Too Many Requests");
    const scope = QUOTA_MESSAGE.test(message) ? "*" : request.route;
    state = readJson(LIMIT_FILE, {});
    const k = sha(key);
    state[k] = { ...(state[k] ?? {}), [scope]: Date.now() + waitSec * 1000 };
    writeJson(LIMIT_FILE, state);
    last = { response, text, message };
  }
  const soonest = Math.min(...keys.map((k) => blockedUntil(state, k, request.route)));
  const wait = Math.max(1, Math.ceil((soonest - Date.now()) / 1000));
  const reason = last ? last.message : "Semua API key sedang terkena batas request untuk endpoint ini.";
  throw new CliError(`HTTP 429: ${reason}\nCoba lagi dalam ${wait} detik.\n${HINTS[429]}`);
}

// ---------- help ----------

function printToolList() {
  console.log(`${skill}: ${Object.keys(tools).length} tools\n`);
  for (const [name, tool] of Object.entries(tools)) console.log(`  ${name.padEnd(30)} ${tool.summary}`);
  console.log("\nDetail argumen: node scripts/run.mjs --help <tool>");
}

function printToolHelp(name, tool) {
  console.log(`${name}: ${tool.summary}\n\n${tool.description}\n\n${tool.method} ${tool.path}\n`);
  const args = Object.entries(tool.args);
  if (!args.length) console.log("Argumen: tidak ada");
  for (const [key, spec] of args) {
    const extra = [spec.required ? "wajib" : "opsional", spec.type];
    if (spec.enum) extra.push(`pilihan: ${spec.enum.join("|")}`);
    if (spec.default !== undefined) extra.push(`default: ${spec.default}`);
    console.log(`  ${key} (${extra.join(", ")})${spec.description ? `\n      ${spec.description}` : ""}`);
  }
  console.log(`\nContoh: node scripts/run.mjs ${tool.example}`);
}

function printUsage() {
  console.log(`Invezgo ${skill} skill runner ${VERSION}

Penggunaan:
  node scripts/run.mjs --list-tools              Daftar tool
  node scripts/run.mjs --help <tool>             Argumen sebuah tool
  node scripts/run.mjs <tool> key=value ...      Jalankan tool
Opsi:
  --dry-run      Tampilkan request tanpa mengirim
  --no-cache     Lewati cache
Environment:
  INVEZGO_API_KEY               API key utama (wajib). Buat di ${API_KEY_URL}
  INVEZGO_ADDITIONAL_API_KEYS   API key cadangan, dipisah koma, dipakai saat HTTP 429
  INVEZGO_CACHE=0               Nonaktifkan cache`);
}

// ---------- main ----------

async function main() {
  const { flags, positional } = parseCli(process.argv.slice(2));
  const [toolName, ...tokens] = positional;
  if (flags.list) return printToolList();
  if (!toolName) return printUsage();
  const tool = tools[toolName];
  if (!tool) throw new CliError(`Tool "${toolName}" tidak ditemukan di ${skill}. Jalankan --list-tools untuk melihat daftar tool.`);
  if (flags.help) return printToolHelp(toolName, tool);

  const values = parseArgs(toolName, tool, tokens);
  const baseUrl = process.env.INVEZGO_BASE_URL || "https://api.invezgo.com";
  const request = buildRequest(tool, values, baseUrl);
  if (flags.dryRun) {
    console.log(JSON.stringify({ tool: toolName, method: request.method, url: request.url, body: request.body }, null, 2));
    return;
  }

  const keys = apiKeys(flags);
  if (!keys.length) throw new CliError(`INVEZGO_API_KEY belum diatur. Buat API key di ${API_KEY_URL}, lalu simpan sebagai environment variable INVEZGO_API_KEY.`);

  const ttl = CACHE_TTL_MS[tool.cache];
  const useCache = ttl && request.method === "GET" && !flags.noCache && process.env.INVEZGO_CACHE !== "0";
  const file = useCache ? cacheFile(sha(`${baseUrl}|${keys[0]}`), request.pathAndQuery) : null;
  let text = file ? cacheGet(file) : null;

  if (text === null) {
    const res = await send(request, keys);
    text = res.text;
    if (!res.response.ok) {
      let payload = null;
      try { payload = JSON.parse(text); } catch { /* not JSON */ }
      const status = res.response.status;
      const requestId = payload?.requestId ? ` (requestId: ${payload.requestId})` : "";
      throw new CliError(`HTTP ${status}: ${errorMessage(payload, text || res.response.statusText)}${requestId}\n${HINTS[status] ?? (status >= 500 ? "Gangguan di server Invezgo. Coba lagi beberapa saat lagi." : "")}`);
    }
    if (request.method !== "GET") purgePersonal();
    else if (file) cacheSet(file, request.pathAndQuery, text, ttl);
  }

  if (!text.trim() || text.trim() === "null") return console.log("null");
  try {
    console.log(JSON.stringify(JSON.parse(text), null, 2));
  } catch {
    console.log(text);
  }
}

main().catch((err) => {
  console.error(err instanceof CliError ? err.message : err?.stack ?? String(err));
  process.exit(1);
});
