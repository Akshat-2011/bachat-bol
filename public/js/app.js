// Bachat Bol: browser app. Speech in (Web Speech API) → actions (rules here, or Claude via the server)
// → ledger.js does the arithmetic → read-back out loud (speechSynthesis).
import { demoGroup } from "./group.js";
import { parseUtterance } from "./parse.js";
import * as L from "./ledger.js";

const $ = (id) => document.getElementById(id);
const STORE = "bachatbol.v2"; // v2: demo group of 8 members

const DEMO_LINES = [
  "मीटिंग शुरू",
  "कमला नहीं आई",
  "सुनीता ने 100 रुपये बचत जमा की",
  "गीता ने 100 बचत, 500 किस्त और 50 ब्याज दिया",
  "नहीं, ब्याज 40 था",
  "पुष्पा 100 बचत और 100 किस्त",
  "राधा को 2000 का लोन दिया",
  "सुनीता ने 100 रुपये बचत जमा की",
  "गलत है, हटाओ",
  "बाकी सबने 100-100 जमा किए",
  "हिसाब बताओ",
  "बॉक्स में 1,590 हैं",
  "अनीता ने बचत नहीं दी",
  "बॉक्स में 1,590 हैं",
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

// Each read-back gets a number. Cancelling bumps it, so callbacks from an interrupted read-back
// (Chrome fires onend or onerror for those) can't start the mic or speak leftover sentences.
let speakGen = 0;
function stopSpeaking() { speakGen++; speechSynthesis.cancel(); }

function speak(text, onDone) {
  if (SELFTEST) return onDone?.();
  stopSpeaking();
  const gen = speakGen;
  const voice = voices.find((v) => v.lang.replace("_", "-") === "hi-IN") || voices.find((v) => v.lang.startsWith("hi")) || null;
  // one utterance per sentence: Chrome stops a single long utterance after about 15 seconds
  const parts = text.split(/(?<=[।?!.])\s+/).filter((p) => p.trim());
  dbg(`speak ${parts.length} part(s), voice=${voice ? voice.name + " (" + voice.lang + ")" : "none for hi (browser default)"}, voices=${voices.length}`);
  let i = 0;
  const next = () => {
    if (gen !== speakGen) return; // a newer read-back or the mic took over
    if (i >= parts.length) { dbg("speak done"); return onDone?.(); }
    const u = new SpeechSynthesisUtterance(parts[i++]);
    u.lang = "hi-IN";
    u.voice = voice;
    u.rate = 0.95;
    u.onend = next;
    u.onerror = (e) => {
      dbg("speak error " + e.error);
      if (e.error === "interrupted" || e.error === "canceled") return;
      next(); // skip a sentence that failed, keep going
    };
    speechSynthesis.speak(u);
  };
  // Chrome can drop an utterance queued in the same tick as cancel()
  setTimeout(next, 60);
}

// ---------- speech in ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;

// Open the page with ?debug to see what the recogniser does, on screen.
// Lines carry event names and word counts, never the words themselves.
const DEBUG = new URLSearchParams(location.search).has("debug");
const dbgT0 = Date.now();
const wc = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);
function dbg(msg) {
  if (!DEBUG) return;
  let el = $("debug-log");
  if (!el) {
    el = document.createElement("pre");
    el.id = "debug-log";
    el.style.cssText = "font-size:12px;white-space:pre-wrap;max-height:40vh;overflow:auto;border:1px solid currentColor;padding:8px;margin:12px 16px;";
    document.querySelector("main").prepend(el);
  }
  const line = ((Date.now() - dbgT0) / 1000).toFixed(1) + "s " + msg;
  el.textContent += line + "\n";
  // also print it in the server's terminal (fails quietly with no server, e.g. GitHub Pages)
  fetch("api/debug", { method: "POST", body: line }).catch(() => {});
}
dbg("loaded, SR=" + (SR ? SR.name : "none"));

// How long to wait for silence before ending a turn. Bookkeepers pause to read the passbook,
// so give them longer before the first word than between words.
const WAIT_FIRST_MS = 8000;
const WAIT_PAUSE_MS = 3000;

function startListening() {
  if (busy || listening) return;
  if (!SR) { status("इस ब्राउज़र में आवाज़ नहीं चलती, Chrome खोलिए या नीचे लिखिए · Voice needs Chrome/Edge; type below"); return; }
  stopSpeaking();
  const r = (rec = new SR());
  r.lang = lang;
  r.interimResults = true;
  r.continuous = true;
  let finalText = "";
  // Chrome (especially hi-IN) can hold a whole sentence as interim text until the session ends,
  // so interim words count as heard, and are kept if the session ends before they are finalised.
  let interimText = "";
  const heard = () => (finalText + interimText).trim();
  let timer = null;
  let errored = false;
  // Set when the turn should really end (silence timeout, mic tapped, fatal error). If Chrome
  // ends the session on its own before that, we restart it so the entry isn't cut off.
  let finished = false;
  let cancelled = false;
  let startedAt = Date.now(), quickEnds = 0, wrappedUp = false;
  const stopSoon = (ms = WAIT_PAUSE_MS) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      dbg("silence timer fired, words heard=" + wc(heard()));
      finished = true;
      r.stop();
    }, ms);
  };
  r.finish = () => { finished = true; clearTimeout(timer); r.stop(); };          // mic tapped: use what was heard
  r.cancel = () => { finished = cancelled = true; clearTimeout(timer); r.abort(); }; // demo chip tapped: drop it

  r.onresult = (e) => {
    dbg("result " + Array.from(e.results).slice(e.resultIndex).map((x) => (x.isFinal ? "final:" : "interim:") + wc(x[0].transcript) + "w").join(" / "));
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const x = e.results[i];
      if (x.isFinal) finalText += x[0].transcript + " ";
      else interim += x[0].transcript;
    }
    interimText = interim;
    $("interim").textContent = heard();
    stopSoon();
  };
  r.onerror = (e) => {
    dbg("error " + e.error);
    // a pause after something was said isn't a failure; the silence timer decides
    if (e.error === "no-speech" && heard()) return;
    if (e.error === "aborted") return;
    errored = true;
    finished = true;
    if (e.error === "not-allowed") status("माइक की अनुमति नहीं है · Microphone blocked; allow it or type below");
    else if (e.error === "no-speech") status("कुछ सुनाई नहीं दिया · Didn't hear anything");
    else if (e.error === "network") status("आवाज़ सेवा तक नहीं पहुँच पाए, Google Chrome खोलिए या नीचे लिखिए · Speech service unreachable (Chromium/Brave can't use it); use Google Chrome or Edge, or type below");
    else status("Voice error: " + e.error);
  };
  r.onend = () => {
    dbg("end finished=" + finished + " words heard=" + wc(heard()));
    // keep any words Chrome never finalised before its session ended
    if (interimText.trim()) { finalText += interimText + " "; interimText = ""; }
    if (!finished) {
      // A session that ends within a second of starting, without an error, means the browser can't
      // keep one open (some Chromium builds). Restarting it in a tight loop pins the CPU, so pause
      // between restarts and give up after a few quick ones.
      quickEnds = Date.now() - startedAt < 1000 ? quickEnds + 1 : 0;
      if (quickEnds < 3) {
        dbg("restarting (quick ends=" + quickEnds + ")");
        setTimeout(() => {
          if (finished) return finishUp();
          try { startedAt = Date.now(); r.start(); } catch (err) { dbg("restart failed: " + err.message); finished = true; finishUp(); }
        }, 300);
        return;
      }
      dbg("gave up restarting: sessions keep ending right away");
      finished = true;
    }
    finishUp();
  };
  const finishUp = () => {
    if (wrappedUp) return;
    wrappedUp = true;
    clearTimeout(timer);
    listening = false;
    if (rec === r) rec = null;
    $("mic").classList.remove("listening");
    $("interim").textContent = "";
    const text = heard();
    if (text && !cancelled) handle(text);
    else if (!errored && !cancelled && !busy) status("माइक दबाइए और बोलिए · Tap the mic and speak");
  };
  ["start", "audiostart", "speechstart", "speechend", "audioend"].forEach((ev) => r.addEventListener(ev, () => dbg(ev)));
  dbg("start listening lang=" + lang);
  r.start();
  listening = true;
  $("mic").classList.add("listening");
  status("सुन रहे हैं… · Listening… (tap to stop)");
  stopSoon(WAIT_FIRST_MS);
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
  // money the group can lend: box + bank. Show how much it just moved, e.g. "−2,000" when a loan goes out.
  $("c-avail").textContent = "₹" + fmt(t.available_to_lend);
  $("c-avail-split").textContent = `बॉक्स ₹${fmt(t.expected_cash)} + बैंक ₹${fmt(t.bank_balance)} · box + bank`;
  const delta = $("c-avail-delta");
  if (prevAvail != null && prevAvail !== t.available_to_lend) {
    const d = t.available_to_lend - prevAvail;
    delta.textContent = (d < 0 ? "−" : "+") + fmt(Math.abs(d));
    delta.className = "delta " + (d < 0 ? "down" : "up");
    delta.hidden = false;
    delta.style.animation = "none"; void delta.offsetWidth; delta.style.animation = ""; // replay the pulse
  }
  prevAvail = t.available_to_lend;
  // the latest cash count, against what the books expected at that moment
  const c = mt.cash_counts.at(-1);
  $("c-count").hidden = !c;
  if (c) {
    const ok = c.diff === 0;
    $("c-count").className = "count " + (ok ? "ok" : "off");
    $("c-count").textContent = `${ok ? "✓" : "✗"} गिनती ₹${fmt(c.amount)}, किताब ₹${fmt(c.expected)} · ` +
      (ok ? "मिलान हुआ · matches" : `₹${fmt(Math.abs(c.diff))} ${c.diff < 0 ? "कम · short" : "ज़्यादा · extra"}`);
  }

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

  renderPassbook();

  $("outputs").hidden = !mt.closed;
  if (mt.closed) renderOutputs();
}

// ---------- live passbook ----------
// One line per member, like the paper passbook. Numbers come from L.livePassbook(); this only lays them out.
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const PB_COLS = ["saving", "savings_total", "loan", "repayment", "interest", "loan_outstanding", "fine", "paid_today"];
const PB_RUNNING = new Set(["savings_total", "loan_outstanding"]); // balances carried from earlier meetings
let pbPrev = null; // last values shown, to highlight the cells that just changed
let prevAvail = null; // last 'available to lend' shown, to show how much it moved
function renderPassbook() {
  const pb = L.livePassbook(st), mt = st.meeting;
  const touched = new Set(mt.entries.filter((e) => freshIds.has(e.id)).map((e) => e.member_id));
  const body = $("pb-rows");
  body.innerHTML = "";
  let firstTouched = null;
  for (const l of pb.lines) {
    const tr = el("tr", l.present ? "" : "absent");
    const name = el("th", "name");
    name.scope = "row";
    if (mt.closed) {
      const play = el("button", "play", "▶");
      play.type = "button";
      play.setAttribute("aria-label", `${l.name_hi} का हिसाब सुनाइए · Play balance`);
      play.addEventListener("click", () => speak(L.memberVoiceNote(st, l.id)));
      name.appendChild(play);
    }
    name.append(l.name_hi);
    if (!l.present) name.appendChild(el("span", "away", "अनुपस्थित · absent"));
    tr.appendChild(name);
    for (const k of PB_COLS) {
      const v = l[k];
      const td = el("td", k + (PB_RUNNING.has(k) ? " run" : "") + (v ? "" : " zero"), v ? fmt(v) : PB_RUNNING.has(k) ? "0" : "–");
      if (pbPrev && pbPrev[l.id] && pbPrev[l.id][k] !== v) td.classList.add("bump");
      tr.appendChild(td);
    }
    if (touched.has(l.id)) { tr.classList.add("touched"); firstTouched ??= tr; }
    body.appendChild(tr);
  }
  pbPrev = Object.fromEntries(pb.lines.map((l) => [l.id, l]));

  const foot = $("pb-foot");
  foot.innerHTML = "";
  const tr = el("tr");
  const lab = el("th", "name", "कुल · Total");
  lab.scope = "row";
  tr.appendChild(lab);
  for (const k of PB_COLS) tr.appendChild(el("td", k + (PB_RUNNING.has(k) ? " run" : ""), fmt(pb.total[k])));
  foot.appendChild(tr);

  const ch = $("pb-changes");
  ch.innerHTML = "";
  if (pb.changes.length) {
    ch.appendChild(el("h3", null, `सुधार · Changes (${pb.changes.length})`));
    const ul = el("ul");
    for (const c of pb.changes) {
      const li = el("li");
      li.append(`${c.before.name_hi}, ${c.before.kind_hi} `, el("s", null, "₹" + fmt(c.before.amount)), " → ");
      if (c.after) {
        const who = c.after.name_hi !== c.before.name_hi ? `${c.after.name_hi}, ` : "";
        const kind = c.after.kind_hi !== c.before.kind_hi ? `${c.after.kind_hi} ` : "";
        li.appendChild(el("b", "fix", `${who}${kind}₹${fmt(c.after.amount)}`));
      } else li.appendChild(el("b", "cut", "हटाई गई · removed"));
      ul.appendChild(li);
    }
    ch.appendChild(ul);
  }

  // bring the member who just changed into view inside the passbook, without moving the page
  const box = $("pb-scroll");
  if (firstTouched) box.scrollTop = Math.max(0, firstTouched.offsetTop - box.clientHeight / 2);
}
function renderOutputs() {
  $("minutes").textContent = L.minutes(st);
}

// ---------- wiring ----------
$("mic").addEventListener("click", () => (listening ? rec?.finish() : startListening()));
$("typed").addEventListener("submit", (e) => {
  e.preventDefault();
  const v = $("typed-input").value.trim();
  if (!v || busy) return;
  $("typed-input").value = "";
  stopSpeaking();
  rec?.cancel();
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
  b.addEventListener("click", () => { if (!busy) { stopSpeaking(); rec?.cancel(); handle(line); } });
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
