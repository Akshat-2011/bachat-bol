// Bachat Bol server: serves the web app, and optionally lets Claude turn speech into ledger actions.
// The app works fully without this server's Claude endpoint (the browser has its own rule-based parser),
// so it also runs as a static site (e.g. GitHub Pages).
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile?.(path.join(here, ".env")); } catch {}

const PUBLIC_DIR = path.join(here, "public");
const PORT = Number(process.env.PORT || 3000);
const MODEL = "claude-opus-5-5";
const HAS_KEY = Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
const ENGINE = process.env.ENGINE === "local" || !HAS_KEY ? "local" : "claude";

let client = null;
async function getClient() {
  if (!client) {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    client = new Anthropic();
  }
  return client;
}

// ---------- Claude parser: same action shapes as public/js/parse.js ----------
const nullable = (s) => ({ anyOf: [s, { type: "null" }] });
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["actions"],
  properties: {
    actions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["type", "member_id", "kind", "amount", "reason"],
        properties: {
          type: { type: "string", enum: ["entry", "absent", "bulk_saving", "correct_last", "undo", "cash_count", "summary", "close", "start", "unknown"] },
          member_id: nullable({ type: "string" }),
          kind: nullable({ type: "string", enum: ["saving", "repayment", "interest", "fine", "loan", "expense"] }),
          amount: nullable({ type: "number" }),
          reason: nullable({ type: "string", enum: ["no_member", "no_amount", "not_understood"] }),
        },
      },
    },
  },
};

const SYSTEM = `You convert what is said aloud in an Indian self-help group (SHG) savings meeting into ledger actions. The speech comes from browser speech recognition, in Hindi (Devanagari), Hinglish or English, and may be messy.

You only classify and extract. Never compute balances or totals; the app does all arithmetic.

Action types:
- entry: one money movement for one member. kind: saving (bachat, jama), repayment (kisht, loan wapas), interest (byaj, sood), fine (jurmana), loan (new loan given to the member), expense (group expense; member_id null). amount in rupees as a number ("dhai hazaar" = 2500, "do sau pachaas" = 250, "100-100" = 100 each).
- absent: member did not come ("Kamla nahi aayi").
- bulk_saving: everyone present who hasn't saved yet paid the same saving ("baaki sabne 100 jama kiye").
- correct_last: the speaker objects to the last entry ("nahi, 200 tha", "galat, wo kisht thi", "nahi, wo Seeta thi"). Put only what changes; the rest null. If a member is named, member_id is that member.
- undo: remove the last entry ("hatao", "cancel"), member_id and kind null. When the speaker says a named member did not actually pay ("Anita ne bachat nahi di", "Sunita ne 100 nahi diye"), use undo with that member_id, and kind if one is said (else null). Never record an entry for money that was not paid.
- cash_count: the counted cash in the box ("box mein 4350 hai").
- summary: asks for the running totals ("hisaab batao").
- close: meeting is over ("meeting khatam"). start: meeting is starting.
- unknown: can't use it. reason: no_member (amount but no member), no_amount (member but no amount), not_understood.

Rules:
- member_id must be one of the ids in MEMBERS. Match names loosely (spelling, script, nicknames, "ji"). If a name doesn't match any member, use unknown with reason no_member.
- One utterance can hold several actions, e.g. "Geeta ne 100 bachat, 500 kisht aur 50 byaj" is three entries.
- "Sunita, Geeta aur Radha ne 100-100" is three saving entries of 100.
- When no kind word is said with a member and an amount, it is a saving.
- Unused fields are null.`;

async function claudeParse({ text, members, last }) {
  const roster = (members || []).map((m) => `${m.id}: ${m.name} / ${m.name_hi}`).join("\n");
  const c = await getClient();
  const response = await c.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    system: SYSTEM,
    messages: [{
      role: "user",
      content: `MEMBERS:\n${roster}\n\nLAST ENTRY: ${last ? JSON.stringify(last) : "none"}\n\nHEARD: ${text}`,
    }],
  });
  if (response.stop_reason === "refusal") throw new Error("model declined");
  if (response.stop_reason === "max_tokens") throw new Error("response cut off");
  const out = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  const ids = new Set((members || []).map((m) => m.id));
  // Drop any member id the model invented.
  return JSON.parse(out).actions.map((a) => (a.member_id && !ids.has(a.member_id) ? { type: "unknown", reason: "no_member" } : a));
}

// ---------- HTTP ----------
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".json": "application/json" };

function send(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}

async function readJson(req) {
  let data = "";
  for await (const chunk of req) {
    data += chunk;
    if (data.length > 100_000) throw Object.assign(new Error("Request too large"), { status: 413 });
  }
  return JSON.parse(data || "{}");
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && req.url === "/api/info") return send(res, 200, { engine: ENGINE });
    // ?debug mode in the browser posts recogniser events here (event names and word counts only)
    if (req.method === "POST" && req.url === "/api/debug") {
      let line = "";
      for await (const chunk of req) line += chunk;
      console.log("[mic debug] " + line.slice(0, 300));
      res.writeHead(204);
      return res.end();
    }
    if (req.method === "POST" && req.url === "/api/parse") {
      if (ENGINE !== "claude") return send(res, 409, { error: "Claude is not configured; parse in the browser." });
      const body = await readJson(req);
      try {
        return send(res, 200, { actions: await claudeParse(body) });
      } catch (err) {
        console.error("Claude parse failed:", err.message);
        return send(res, 502, { error: "Claude parse failed; the browser will use its own parser." });
      }
    }
    if (req.method !== "GET") return send(res, 405, { error: "Method not allowed" });
    const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const file = path.normalize(path.join(PUBLIC_DIR, urlPath === "/" ? "index.html" : urlPath));
    if (!file.startsWith(PUBLIC_DIR)) return send(res, 403, { error: "Forbidden" });
    const content = await fs.readFile(file);
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(content);
  } catch (err) {
    if (err.code === "ENOENT") return send(res, 404, { error: "Not found" });
    if (err instanceof SyntaxError) return send(res, 400, { error: "Bad request" });
    console.error(err);
    send(res, err.status || 500, { error: err.message || "Server error" });
  }
});

server.listen(PORT, () => {
  console.log(`Bachat Bol running at http://localhost:${PORT}`);
  console.log(ENGINE === "claude"
    ? `Speech understanding: Claude (${MODEL}), with the in-browser parser as fallback`
    : "Speech understanding: in-browser rules (no API key needed). Set ANTHROPIC_API_KEY to use Claude.");
});
