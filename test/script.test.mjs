import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { toLatin, known } from "../public/js/script.js";
import { demoGroup } from "../public/js/group.js";
import * as L from "../public/js/ledger.js";
import { DEMO_LINES } from "../public/js/demo.js";

const names = Object.fromEntries(demoGroup().members.flatMap((m) => m.aliases.filter((a) => /[ऀ-ॿ]/.test(a)).map((a) => [a, m.name])));

test("every Hindi word the app writes has a hand-written Hinglish spelling", () => {
  // read-backs and minutes come from these files; a new word there needs an entry in WORDS
  const src = ["../public/js/ledger.js", "../public/js/app.js"].map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");
  const words = new Set(((src + DEMO_LINES.join(" ")).match(/[ऀ-ॿ]+/g) || []).map((w) => w.replace(/[।॥]/g, "")).filter(Boolean));
  const memberWords = new Set(Object.keys(names));
  const missing = [...words].filter((w) => !known(w) && !memberWords.has(w));
  assert.deepEqual(missing, []);
});

test("read-backs convert to readable Hinglish with Latin member names", () => {
  assert.equal(toLatin("ठीक है, पैसा नहीं मिला। अनीता, बचत 100 रुपये वाली एंट्री हटा दी।", names),
    "Theek hai, paisa nahi mila. Anita, bachat 100 rupaye wali entry hata di.");
  assert.equal(toLatin("गीता, ब्याज 1,500 रुपये।", names), "Geeta, byaj 1,500 rupaye.");
});

test("a full demo meeting's minutes contain no Devanagari after conversion", () => {
  let st = L.createMeeting(demoGroup(), "2026-11-29");
  const minutes = toLatin(L.minutes(st), names);
  assert.doesNotMatch(minutes, /[ऀ-ॿ]/);
});

test("unknown words fall back to rule-based transliteration", () => {
  assert.equal(toLatin("कमल"), "Kamal");
  assert.equal(toLatin("रामपुर"), "Raampur");
  assert.equal(toLatin("सुनीता"), "Suneeta");
});
