import { randomBytes, createHash, timingSafeEqual } from "node:crypto";

const TTL = 300;
const MAX = 3_500_000; // base64 ciphertext; under Vercel's 4.5 MB cap
const PREFIX = "moxie:qr:v1:";
const token = () => randomBytes(24).toString("base64url");
const hash = (value) => createHash("sha256").update(value).digest("hex");
const validToken = (s) => typeof s === "string" && /^[A-Za-z0-9_-]{32}$/.test(s);
const base64 = (s) => typeof s === "string" && /^[A-Za-z0-9_-]+$/.test(s);
const validMime = (s) => s === "image/jpeg" || s === "image/png";

async function redis(...command) {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const secret = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !secret) throw new Error("QR storage not configured");
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: "Bearer " + secret, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("QR storage unavailable");
  const data = await response.json();
  if (data.error) throw new Error("QR storage unavailable");
  return data.result;
}

const limitScript = "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n";
async function limited(key, max, seconds) {
  return Number(await redis("EVAL", limitScript, 1, PREFIX + key, seconds)) > max;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  const respond = (status, body) => res.status(status).json(body);
  if (req.headers["x-moxie"] !== "qr-v1" || req.headers["sec-fetch-site"] === "cross-site")
    return respond(403, { detail: "Invalid sharing request." });
  if (!["GET", "POST", "DELETE"].includes(req.method))
    return respond(405, { detail: "Method not allowed." });
  if (!(process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL) ||
      !(process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN))
    return respond(503, { detail: "QR sharing is not configured on this deployment." });
  const ip = String(req.headers["x-vercel-forwarded-for"] || req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  const ipKey = hash(ip).slice(0, 32);
  try {
    if (req.method === "POST") {
      const b = req.body;
      if (!b || !validMime(b.mime) || !base64(b.iv) || b.iv.length !== 16 ||
          typeof b.data !== "string" || b.data.length > MAX || b.data.length < 24 || !base64(b.data))
        return respond(400, { detail: "Invalid or oversized encrypted image." });
      if (await limited("create:" + ipKey, 8, 300) || await limited("global-create", 25, 300))
        return respond(429, { detail: "Sharing limit reached. Try again in a few minutes." });
      const id = token(), revoke = token();
      const record = JSON.stringify({ data: b.data, iv: b.iv, mime: b.mime, revokeHash: hash(revoke) });
      const stored = await redis("SET", PREFIX + "image:" + id, record, "EX", TTL, "NX");
      if (stored !== "OK") throw new Error("QR storage unavailable");
      return respond(201, { id, revoke, seconds: TTL });
    }
    const id = req.query?.id;
    if (!validToken(id)) return respond(400, { detail: "Invalid link." });
    if (await limited("access:" + ipKey, 60, 60))
      return respond(429, { detail: "Too many requests. Try again shortly." });
    const key = PREFIX + "image:" + id;
    const raw = await redis("GET", key);
    if (!raw) return respond(404, { detail: "This link has expired or been closed." });
    const record = JSON.parse(raw);
    if (req.method === "GET") {
      return respond(200, { data: record.data, iv: record.iv, mime: record.mime });
    }
    const revoke = req.headers["x-moxie-revoke"];
    if (!validToken(revoke) || !timingSafeEqual(Buffer.from(hash(revoke)), Buffer.from(record.revokeHash)))
      return respond(403, { detail: "Invalid close token." });
    await redis("DEL", key);
    return respond(200, { closed: true });
  } catch {
    return respond(503, { detail: "Temporary QR storage is unavailable. You can still download the image." });
  }
}
