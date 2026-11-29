// Bachat Bol: browser app. Speech in (Web Speech API) → actions (rules here, or Claude via the server)
// → ledger.js does the arithmetic → read-back out loud (speechSynthesis).
import { demoGroup } from "./group.js";
import { parseUtterance } from "./parse.js";
import * as L from "./ledger.js";
import { DEMO_LINES, DEMO_LINES_HINGLISH } from "./demo.js";
import { toLatin } from "./script.js";

const $ = (id) => document.getElementById(id);
const STORE = "bachatbol.v2"; // v2: demo group of 8 members


let st;           // ledger state for the current meeting
let engine = "local";
let lang = "hi-IN";
let busy = false;
let listening = false;
let freshIds = new Set();

// What the screen says for each recognition language, so switching is visible as well as audible.
// Read-backs stay Hindi either way; only what the bookkeeper speaks (and types) changes script.
const LANG_UI = {
  "hi-IN": {
    name: "Hindi", idle: "Tap the mic and speak in Hindi",
    switched: "Now listening for Hindi, in Devanagari. Everything on screen is in Devanagari again.",
    placeholder: "Or type an entry, e.g. गीता ने 100 बचत दी", inputLang: "hi",
  },
  "en-IN": {
    name: "Hinglish", idle: "Tap the mic and speak in Hinglish",
    switched: "Now listening for Hinglish: Hindi words in English letters, e.g. “Geeta ne loan ki kisht 500 di”. Read-backs are shown in Hinglish and still spoken in Hindi.",
    placeholder: "Or type in Hinglish, e.g. Geeta 500 kisht", inputLang: "hi-Latn",
  },
};
const idleText = () => LANG_UI[lang].idle;

// In Hinglish mode everything shown is in Latin script; what is spoken stays Devanagari Hindi.
function memberNames() {
  const map = {};
  for (const m of st.group.members) for (const a of [m.name, ...m.aliases]) if (/[\u0900-\u097F]/.test(a)) map[a] = m.name;
  return map;
}
const show = (text) => (lang === "en-IN" ? toLatin(text, memberNames()) : text);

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
  if (busy || listening || st.meeting.closed) return;
  if (!SR) { status("Voice input needs Chrome or Edge. Type the entry below instead."); return; }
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
    if (e.error === "not-allowed") status("Microphone is blocked. Allow it in the address bar, or type below.");
    else if (e.error === "no-speech") status("Didn't hear anything. Tap the mic and try again.");
    else if (e.error === "network") status("Can't reach the speech service (Chromium and Brave can't use it). Open Google Chrome or Edge, or type below.");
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
    else if (!errored && !cancelled && !busy) status(idleText());
  };
  ["start", "audiostart", "speechstart", "speechend", "audioend"].forEach((ev) => r.addEventListener(ev, () => dbg(ev)));
  dbg("start listening lang=" + lang);
  r.start();
  listening = true;
  $("mic").classList.add("listening");
  status("Listening… tap to stop");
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
  status("Understanding…");
  const { actions, via } = await toActions(text);
  const { say, changed } = L.apply(st, actions, text);
  freshIds = new Set(changed);
  if (via === "fallback") showEngine("fallback");
  busy = false; $("mic").classList.remove("busy");
  save();
  render();
  addMsg("app", say);
  status("Reading back…");
  speak(say, () => {
    status(st.meeting.closed ? "Meeting closed" : idleText());
    if (st.meeting.closed) showMinutes();
    else if ($("autolisten").checked && !SELFTEST) startListening();
  });
}

// ---------- rendering ----------
const fmt = L.fmt;
function status(t) { $("status").textContent = t; }
let logItems = []; // the transcript as said, so it can be redrawn in the other script
function addMsg(kind, text) {
  logItems.push({ kind, text });
  drawMsg(kind, text);
  scrollLog();
}
// The log is newest turn first, but each turn reads top-down: what was said, then its read-back.
let openTurn = null; // a turn whose read-back hasn't arrived yet
function drawMsg(kind, text) {
  const d = document.createElement("div");
  d.className = "msg " + kind;
  d.textContent = show(text);
  d.lang = lang === "en-IN" ? "hi-Latn" : "hi";
  if (kind !== "user" && openTurn) { openTurn.appendChild(d); openTurn = null; return; }
  const turn = document.createElement("div");
  turn.className = "turn";
  turn.appendChild(d);
  $("log").prepend(turn);
  openTurn = kind === "user" ? turn : null;
}
function renderLog() {
  $("log").innerHTML = "";
  openTurn = null;
  for (const m of logItems) drawMsg(m.kind, m.text);
  scrollLog();
}
function scrollLog() {
  const end = () => { $("log").scrollTop = 0; };
  end();
  requestAnimationFrame(end);
  document.fonts?.ready.then(end); // webfonts change line heights after the first layout
}

function showEngine(e) {
  $("engine").textContent = e === "claude" ? "Speech understanding: Claude"
    : e === "fallback" ? "Claude unavailable, using built-in rules" : "Built-in rules, no API key needed";
}

function render() {
  const g = st.group, mt = st.meeting, t = L.totals(st);
  const date = new Date(mt.date + "T12:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  $("group-line").textContent = `${g.name}, ${g.village}  |  Meeting ${mt.no}, ${date}`;
  $("c-open").textContent = "₹" + fmt(mt.opening_cash);
  $("c-in").textContent = "+₹" + fmt(t.inflow);
  $("c-out").textContent = "−₹" + fmt(t.outflow);
  $("c-exp").textContent = "₹" + fmt(t.expected_cash);
  // money the group can lend: box + bank. Show how much it just moved, e.g. "−2,000" when a loan goes out.
  $("c-avail").textContent = "₹" + fmt(t.available_to_lend);
  $("c-avail-split").textContent = `Box ₹${fmt(t.expected_cash)} + bank ₹${fmt(t.bank_balance)}`;
  const delta = $("c-avail-delta");
  // only for the entry that moved it: an old "+400" beside a later cash count reads as news
  if (prevAvail != null && prevAvail !== t.available_to_lend) {
    const d = t.available_to_lend - prevAvail;
    delta.textContent = (d < 0 ? "−" : "+") + fmt(Math.abs(d));
    delta.className = "delta " + (d < 0 ? "down" : "up");
    delta.hidden = false;
    delta.style.animation = "none"; void delta.offsetWidth; delta.style.animation = ""; // replay the pulse
  } else delta.hidden = true;
  prevAvail = t.available_to_lend;
  // the latest cash count. Once the books change after it, it no longer describes the box: say so.
  const c = mt.cash_counts.at(-1), cc = $("c-count");
  const stale = c && c.expected !== t.expected_cash;
  checkIds = new Set(c && !stale && c.diff !== 0 ? L.reconcile(st, c.amount).check_ids : []);
  cc.hidden = !c;
  cc.innerHTML = "";
  if (c && stale) {
    cc.className = "count stale";
    cc.append(el("span", "count-sub", `Counted ₹${fmt(c.amount)} when the books said ₹${fmt(c.expected)}. The books have changed since: count the box again.`));
  } else if (c) {
    const ok = c.diff === 0;
    cc.className = "count " + (ok ? "ok" : "off");
    cc.append(
      el("span", "count-big", ok ? "Matches" : `₹${fmt(Math.abs(c.diff))} ${c.diff < 0 ? "short" : "extra"}`),
      el("span", "count-sub", `Counted ₹${fmt(c.amount)}, books say ₹${fmt(c.expected)}.` +
        (checkIds.size ? ` Check the ${checkIds.size} marked ${checkIds.size === 1 ? "entry" : "entries"} in the passbook.` : "")));
  }

  renderPassbook();

  $("outputs").hidden = !mt.closed;
  if (mt.closed) renderOutputs();
  // a closed meeting takes no more entries: the mic and the typed field rest until "Start next meeting"
  $("mic").disabled = $("typed-input").disabled = $("typed").querySelector("button").disabled = mt.closed;
  $("mic").setAttribute("aria-label", mt.closed ? "Meeting closed" : `Start speaking in ${LANG_UI[lang].name}`);
  $("pb-sub").textContent = mt.closed ? "Meeting closed. Tap the play button beside a name to hear her balance." : "Each member's line for today";
}
// after the closing read-back, bring the minutes into view (the last thing the room should see)
function showMinutes() {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  $("outputs").scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
}

// ---------- live passbook ----------
// One line per member, like the paper passbook. Numbers come from L.livePassbook(); this only lays them out.
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const PB_COLS = ["saving", "savings_total", "loan", "repayment", "interest", "loan_outstanding", "fine", "paid_today"];
const PB_RUNNING = new Set(["savings_total", "loan_outstanding"]); // balances carried from earlier meetings
let pbPrev = null; // last values shown, to highlight the cells that just changed
let prevAvail = null; // last 'available to lend' shown, to show how much it moved
let checkIds = new Set(); // entries the latest (short or extra) cash count points at
const KIND_COL = { saving: "saving", repayment: "repayment", interest: "interest", fine: "fine", loan: "loan" };
function renderPassbook() {
  const pb = L.livePassbook(st), mt = st.meeting;
  const touched = new Set(mt.entries.filter((e) => freshIds.has(e.id)).map((e) => e.member_id));
  const check = new Set(mt.entries.filter((e) => checkIds.has(e.id) && KIND_COL[e.kind]).map((e) => e.member_id + ":" + KIND_COL[e.kind]));
  const body = $("pb-rows");
  body.innerHTML = "";
  let firstTouched = null;
  for (const l of pb.lines) {
    const tr = el("tr", l.present ? "" : "absent");
    const name = el("th", "name");
    name.scope = "row";
    if (mt.closed) {
      const play = el("button", "play");
      play.type = "button";
      play.innerHTML = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M3 1.5v9l7.5-4.5z"/></svg>';
      play.setAttribute("aria-label", `Play balance aloud: ${show(l.name_hi)}`);
      play.addEventListener("click", () => speak(L.memberVoiceNote(st, l.id)));
      name.appendChild(play);
    }
    name.append(show(l.name_hi));
    if (!l.present) name.appendChild(el("span", "away", "Absent"));
    tr.appendChild(name);
    for (const k of PB_COLS) {
      const v = l[k];
      const td = el("td", k + (PB_RUNNING.has(k) ? " run" : "") + (v ? "" : " zero"), v ? fmt(v) : PB_RUNNING.has(k) ? "0" : "–");
      if (pbPrev && pbPrev[l.id] && pbPrev[l.id][k] !== v) td.classList.add("bump");
      if (check.has(l.id + ":" + k)) { td.classList.add("check"); td.title = "Check this entry against the cash box"; }
      tr.appendChild(td);
    }
    if (touched.has(l.id)) { tr.classList.add("touched"); firstTouched ??= tr; }
    body.appendChild(tr);
  }
  pbPrev = Object.fromEntries(pb.lines.map((l) => [l.id, l]));

  const foot = $("pb-foot");
  foot.innerHTML = "";
  const tr = el("tr");
  const lab = el("th", "name", "Total");
  lab.scope = "row";
  tr.appendChild(lab);
  for (const k of PB_COLS) tr.appendChild(el("td", k + (PB_RUNNING.has(k) ? " run" : "") + (pb.total[k] ? "" : " zero"), fmt(pb.total[k])));
  foot.appendChild(tr);

  const ch = $("pb-changes");
  ch.innerHTML = "";
  if (pb.changes.length) {
    ch.appendChild(el("h3", null, `Corrections (${pb.changes.length})`));
    const ul = el("ul");
    for (const c of pb.changes) {
      const li = el("li");
      li.append(`${show(c.before.name_hi)}, `, el("span", "kind", L.KIND_EN[c.before.kind].toLowerCase()), " ", el("s", null, "₹" + fmt(c.before.amount)), " → ");
      if (c.after) {
        const who = c.after.name_hi !== c.before.name_hi ? `${show(c.after.name_hi)}, ` : "";
        if (c.after.kind !== c.before.kind) li.appendChild(el("span", "kind", L.KIND_EN[c.after.kind].toLowerCase() + " "));
        li.appendChild(el("b", "fix", `${who}₹${fmt(c.after.amount)}`));
      } else li.appendChild(el("b", "cut", "Removed"));
      ul.appendChild(li);
    }
    ch.appendChild(ul);
  }

  // bring the member who just changed into view inside the passbook, without moving the page
  const box = $("pb-scroll");
  if (firstTouched) box.scrollTop = Math.max(0, firstTouched.offsetTop - box.clientHeight / 2);
}
function renderOutputs() {
  $("minutes").textContent = show(L.minutes(st));
  $("minutes").lang = lang === "en-IN" ? "hi-Latn" : "hi";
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
function setLang(next, announce) {
  lang = next;
  const ui = LANG_UI[lang];
  document.querySelectorAll(".lang button").forEach((x) => {
    const on = x.dataset.lang === lang;
    x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on));
  });
  $("typed-input").placeholder = ui.placeholder;
  $("typed-input").lang = ui.inputLang;
  $("interim").lang = ui.inputLang;
  $("mic").setAttribute("aria-label", st?.meeting.closed ? "Meeting closed" : `Start speaking in ${ui.name}`);
  renderChips();
  if (!announce) return;
  rec?.cancel(); // a session already running keeps its old language; start fresh in the new one
  freshIds = new Set(); // redraw only: don't re-highlight the last entry
  render();
  renderLog();
  addMsg("note", `Switched to ${ui.name}`);
  status(ui.switched);
}
document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", () => {
  if (b.dataset.lang !== lang) setLang(b.dataset.lang, true);
}));
// "Try saying" buttons, in the script of the language being listened for
function renderChips() {
  const chips = $("chips");
  chips.innerHTML = "";
  chips.lang = LANG_UI[lang].inputLang;
  for (const line of lang === "en-IN" ? DEMO_LINES_HINGLISH : DEMO_LINES) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = line;
    b.addEventListener("click", () => { if (!busy) { stopSpeaking(); rec?.cancel(); handle(line); } });
    chips.appendChild(b);
  }
}
$("copy-min").addEventListener("click", async (e) => {
  try { await navigator.clipboard.writeText($("minutes").textContent); e.target.textContent = "Copied"; } catch { e.target.textContent = "Select & copy"; }
  setTimeout(() => (e.target.textContent = "Copy"), 1500);
});
$("print").addEventListener("click", () => window.print());
$("next").addEventListener("click", () => {
  st = L.createMeeting(L.closeOut(st), today());
  $("log").innerHTML = "";
  logItems = [];
  openTurn = null;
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
setLang(lang, false);
fetch("api/info").then((r) => (r.ok ? r.json() : null)).then((d) => { if (d?.engine === "claude") { engine = "claude"; showEngine("claude"); } }).catch(() => {});

if (SELFTEST) {
  st = L.createMeeting(demoGroup(), today());
  (async () => { for (const line of DEMO_LINES) await handle(line); document.body.dataset.selftest = "done"; })();
}
