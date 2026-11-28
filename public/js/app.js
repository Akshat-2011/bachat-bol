// Bachat Bol: browser app. Speech in (Web Speech API) → actions (rules here, or Claude via the server)
// → ledger.js does the arithmetic → read-back out loud (speechSynthesis).
import { demoGroup } from "./group.js";
import { parseUtterance } from "./parse.js";
import * as L from "./ledger.js";

const $ = (id) => document.getElementById(id);
const STORE = "bachatbol.v1";

const DEMO_LINES = [
  "मीटिंग शुरू",
  "कमला नहीं आई",
  "सुनीता ने 100 रुपये बचत जमा की",
  "गीता ने 100 बचत, 500 किस्त और 50 ब्याज दिया",
  "नहीं, ब्याज 40 था",
  "पुष्पा 100 बचत और 1000 किस्त",
  "राधा को 2000 का लोन दिया",
  "बाकी सबने 100-100 जमा किए",
  "हिसाब बताओ",
  "बॉक्स में 1,890 हैं",
  "नहीं, पुष्पा की किस्त 100 थी",
  "बॉक्स में 1,890 हैं",
  "मीटिंग खत्म",
];

let st;           // ledger state for the current meeting
let engine = "local";
let lang = "hi-IN";
let busy = false;
let listening = false;
let freshIds = new Set();

// ---------- persistence (per-browser convenience only) ----------
function save() { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch {} }
function load() {
  try { const s = JSON.parse(localStorage.getItem(STORE)); if (s?.meeting && s?.group) return s; } catch {}
  return null;
}
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

// ---------- speech out ----------
let voices = [];
const loadVoices = () => { voices = speechSynthesis.getVoices(); };
loadVoices();
speechSynthesis.onvoiceschanged = loadVoices;

const SELFTEST = location.hash === "#selftest"; // runs the demo lines without audio (used by automated checks)

function speak(text, onDone) {
  if (SELFTEST) return onDone?.();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "hi-IN";
  u.voice = voices.find((v) => v.lang.replace("_", "-") === "hi-IN") || voices.find((v) => v.lang.startsWith("hi")) || null;
  u.rate = 0.95;
  u.onend = () => onDone?.();
  u.onerror = () => onDone?.();
  speechSynthesis.speak(u);
}

// ---------- speech in ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;

function startListening() {
  if (busy || listening) return;
  if (!SR) { status("इस ब्राउज़र में आवाज़ नहीं चलती, Chrome खोलिए या नीचे लिखिए · Voice needs Chrome/Edge; type below"); return; }
  speechSynthesis.cancel();
  rec = new SR();
  rec.lang = lang;
  rec.interimResults = true;
  rec.continuous = true;
  let finalText = "", timer = null;
  const stopSoon = () => { clearTimeout(timer); timer = setTimeout(() => rec?.stop(), 1800); };
  rec.onresult = (e) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) finalText += r[0].transcript + " ";
      else interim += r[0].transcript;
    }
    $("interim").textContent = (finalText + interim).trim();
    stopSoon();
  };
  rec.onerror = (e) => {
    if (e.error === "not-allowed") status("माइक की अनुमति नहीं है · Microphone blocked; allow it or type below");
    else if (e.error === "no-speech") status("कुछ सुनाई नहीं दिया · Didn't hear anything");
    else status("Voice error: " + e.error);
  };
  rec.onend = () => {
    clearTimeout(timer);
    listening = false; rec = null;
    $("mic").classList.remove("listening");
    $("interim").textContent = "";
    const text = finalText.trim();
    if (text) handle(text);
  };
  rec.start();
  listening = true;
  $("mic").classList.add("listening");
  status("सुन रहे हैं… · Listening… (tap to stop)");
  stopSoon();
}

// ---------- turning speech into actions ----------
async function toActions(text) {
  const last = st.meeting.entries.filter((e) => !e.removed).at(-1) || null;
  if (engine === "claude") {
    try {
      const res = await fetch("api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, last, members: st.group.members.map((m) => ({ id: m.id, name: m.name, name_hi: m.aliases[1] })) }),
      });
      if (res.ok) return { actions: (await res.json()).actions, via: "claude" };
    } catch {}
  }
  return { actions: parseUtterance(text, st.group.members, { last }), via: engine === "claude" ? "fallback" : "local" };
}

async function handle(text) {
  addMsg("user", text);
  busy = true; $("mic").classList.add("busy");
  status("समझ रहे हैं… · Understanding…");
  const { actions, via } = await toActions(text);
  const { say, changed } = L.apply(st, actions, text);
  freshIds = new Set(changed);
  if (via === "fallback") showEngine("fallback");
  busy = false; $("mic").classList.remove("busy");
  save();
  render();
  addMsg("app", say);
  status("बोल रहे हैं… · Reading back…");
  speak(say, () => {
    status(st.meeting.closed ? "मीटिंग बंद · Meeting closed" : "माइक दबाइए और बोलिए · Tap the mic and speak");
    if (!st.meeting.closed && $("autolisten").checked && !SELFTEST) startListening();
  });
}

// ---------- rendering ----------
const fmt = L.fmt;
function status(t) { $("status").textContent = t; }
function addMsg(kind, text) {
  const d = document.createElement("div");
  d.className = "msg " + kind;
  d.textContent = text;
  $("log").appendChild(d);
  $("log").scrollTop = $("log").scrollHeight;
}

function showEngine(e) {
  $("engine").textContent = e === "claude" ? "Speech understanding: Claude"
    : e === "fallback" ? "Claude unavailable, using built-in rules" : "Built-in rules · no API key needed";
}

function render() {
  const g = st.group, mt = st.meeting, t = L.totals(st);
  const date = new Date(mt.date + "T12:00:00").toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric" });
  $("group-line").textContent = `${g.name_hi} · बैठक ${mt.no} · ${date}`;
  $("c-open").textContent = "₹" + fmt(mt.opening_cash);
  $("c-in").textContent = "+₹" + fmt(t.inflow);
  $("c-out").textContent = "−₹" + fmt(t.outflow);
  $("c-exp").textContent = "₹" + fmt(t.expected_cash);

  const mem = $("members");
  mem.innerHTML = "";
  for (const m of g.members) {
    const d = L.memberToday(st, m.id);
    const c = document.createElement("span");
    c.className = "chip" + (!d.present ? " absent" : d.saving ? " saved" : "");
    c.textContent = L.hiName(st, m.id);
    if (d.loan_outstanding) {
      const s = document.createElement("span");
      s.className = "loan";
      s.textContent = "लोन ₹" + fmt(d.loan_outstanding);
      c.appendChild(s);
    }
    mem.appendChild(c);
  }

  const list = $("entries");
  list.innerHTML = "";
  const corrected = new Map();
  for (const c of mt.corrections) if (c.after) corrected.set(c.entry_id, c.before);
  for (const e of [...mt.entries].reverse()) {
    const li = document.createElement("li");
    if (e.removed) li.classList.add("removed");
    if (freshIds.has(e.id)) li.classList.add("fresh");
    const who = document.createElement("span");
    who.textContent = e.member_id ? `${L.hiName(st, e.member_id)} · ${L.KIND_HI[e.kind]}` : L.KIND_HI[e.kind];
    if (corrected.has(e.id)) {
      const tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = "सुधार · corrected";
      who.appendChild(tag);
    }
    const amt = document.createElement("span");
    amt.className = "amt " + (e.kind === "loan" || e.kind === "expense" ? "out" : "in");
    const before = corrected.get(e.id);
    if (before && before.amount !== e.amount) {
      const was = document.createElement("span");
      was.className = "was";
      was.textContent = "₹" + fmt(before.amount);
      amt.appendChild(was);
    }
    amt.append((e.kind === "loan" || e.kind === "expense" ? "−₹" : "+₹") + fmt(e.amount));
    li.append(who, amt);
    list.appendChild(li);
  }
  $("no-entries").hidden = mt.entries.length > 0;

  $("outputs").hidden = !mt.closed;
  if (mt.closed) renderOutputs();
}

function renderOutputs() {
  const body = $("passbook");
  body.innerHTML = "";
  for (const p of L.passbookLines(st)) {
    const tr = document.createElement("tr");
    const play = document.createElement("button");
    play.className = "play";
    play.setAttribute("aria-label", `Play ${p.name}'s balance`);
    play.textContent = "▶";
    play.addEventListener("click", () => speak(L.memberVoiceNote(st, p.id)));
    const td0 = document.createElement("td");
    td0.appendChild(play);
    tr.appendChild(td0);
    const cells = [p.name_hi + (p.present ? "" : " (अनुपस्थित)"), p.saving, p.repayment, p.interest, p.fine, p.loan, p.savings_total, p.loan_outstanding];
    cells.forEach((v, i) => {
      const td = document.createElement("td");
      td.textContent = i === 0 ? v : v ? fmt(v) : "–";
      if (i === 0 && !p.present) td.className = "absent";
      tr.appendChild(td);
    });
    body.appendChild(tr);
  }
  $("minutes").textContent = L.minutes(st);
}

// ---------- wiring ----------
$("mic").addEventListener("click", () => (listening ? rec?.stop() : startListening()));
$("typed").addEventListener("submit", (e) => {
  e.preventDefault();
  const v = $("typed-input").value.trim();
  if (!v || busy) return;
  $("typed-input").value = "";
  speechSynthesis.cancel();
  handle(v);
});
document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll(".lang button").forEach((x) => x.classList.toggle("on", x === b));
  lang = b.dataset.lang;
}));
for (const line of DEMO_LINES) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = line;
  b.addEventListener("click", () => { if (!busy) { speechSynthesis.cancel(); rec?.abort?.(); handle(line); } });
  $("chips").appendChild(b);
}
$("copy-min").addEventListener("click", async (e) => {
  try { await navigator.clipboard.writeText($("minutes").textContent); e.target.textContent = "Copied"; } catch { e.target.textContent = "Select & copy"; }
  setTimeout(() => (e.target.textContent = "Copy"), 1500);
});
$("print").addEventListener("click", () => window.print());
$("next").addEventListener("click", () => {
  st = L.createMeeting(L.closeOut(st), today());
  $("log").innerHTML = "";
  save(); render();
  addMsg("app", "नई बैठक शुरू हुई। पिछली बैठक के बाद के बैलेंस से शुरू कर रहे हैं।");
});
$("reset").addEventListener("click", () => {
  if (!confirm("Reset the demo group and clear this meeting?")) return;
  try { localStorage.removeItem(STORE); } catch {}
  location.reload();
});

// ---------- start ----------
st = load() || L.createMeeting(demoGroup(), today());
render();
addMsg("app", "नमस्ते। बैठक शुरू करने के लिए बोलिए \"मीटिंग शुरू\", फिर हर एंट्री वैसे ही बोलिए जैसे आप बैठक में बोलती हैं।");
showEngine("local");
fetch("api/info").then((r) => (r.ok ? r.json() : null)).then((d) => { if (d?.engine === "claude") { engine = "claude"; showEngine("claude"); } }).catch(() => {});

if (SELFTEST) {
  st = L.createMeeting(demoGroup(), today());
  (async () => { for (const line of DEMO_LINES) await handle(line); document.body.dataset.selftest = "done"; })();
}
