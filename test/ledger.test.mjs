import { test } from "node:test";
import assert from "node:assert/strict";
import { parseUtterance } from "../public/js/parse.js";
import { demoGroup } from "../public/js/group.js";
import * as L from "../public/js/ledger.js";

function meeting(lines) {
  const st = L.createMeeting(demoGroup(), "2026-11-28");
  const said = [];
  for (const line of lines) {
    const last = st.meeting.entries.filter((e) => !e.removed).at(-1) || null;
    said.push(L.apply(st, parseUtterance(line, st.group.members, { last }), line).say);
  }
  return { st, said };
}

const DEMO = [
  "मीटिंग शुरू", "कमला नहीं आई", "सुनीता ने 100 रुपये बचत जमा की",
  "गीता ने 100 बचत, 500 किस्त और 50 ब्याज दिया", "नहीं, ब्याज 40 था",
  "पुष्पा 100 बचत और 1000 किस्त", "राधा को 2000 का लोन दिया", "बाकी सबने 100-100 जमा किए",
  "हिसाब बताओ", "बॉक्स में 1,890 हैं", "नहीं, पुष्पा की किस्त 100 थी", "बॉक्स में 1,890 हैं", "मीटिंग खत्म",
];

test("the demo meeting balances after the voice correction", () => {
  const { st, said } = meeting(DEMO);
  const t = L.totals(st);
  assert.equal(t.saving, 900);       // 9 present members x 100
  assert.equal(t.repayment, 600);    // Geeta 500 + Pushpa 100 (corrected)
  assert.equal(t.interest, 40);      // corrected from 50
  assert.equal(t.loan, 2000);
  assert.equal(t.expected_cash, 2350 + 900 + 600 + 40 - 2000);
  assert.equal(t.expected_cash, 1890);
  assert.equal(st.meeting.corrections.length, 2);
  assert.ok(st.meeting.closed);
  // first count is 900 short and points at Pushpa's repayment as a slipped zero
  assert.match(said[9], /900 रुपये कम/);
  assert.match(said[9], /पुष्पा, किस्त 1,000 रुपये, कहीं 100 रुपये तो नहीं/);
  assert.match(said[11], /हिसाब मिल गया/);
});

test("member balances, passbook and voice notes", () => {
  const { st } = meeting(DEMO);
  const geeta = L.memberToday(st, "geeta");
  assert.equal(geeta.savings_total, 2400);
  assert.equal(geeta.loan_outstanding, 4500);
  const radha = L.memberToday(st, "radha");
  assert.equal(radha.loan_outstanding, 2000);
  const kamla = L.memberToday(st, "kamla");
  assert.equal(kamla.present, false);
  assert.equal(kamla.saving, 0);
  assert.equal(L.passbookLines(st).length, 10);
  assert.match(L.memberVoiceNote(st, "geeta"), /लोन 4,500 रुपये बाकी/);
  assert.match(L.memberVoiceNote(st, "kamla"), /नहीं थीं/);
  const min = L.minutes(st);
  assert.match(min, /अनुपस्थित: कमला/);
  assert.match(min, /सुधार \(2\)/);
  assert.match(min, /राधा को ₹2,000 का लोन/);
});

test("closing carries balances into the next meeting", () => {
  const { st } = meeting(DEMO);
  const next = L.closeOut(st);
  assert.equal(next.meeting_no, 25);
  assert.equal(next.cash_in_box, 1890);
  assert.equal(next.members.find((m) => m.id === "pushpa").loan_outstanding, 2900);
});

test("warnings: repayment above the loan, saving twice, absent member paying", () => {
  const { said } = meeting(["अनीता 3000 किस्त", "सुनीता 100", "सुनीता 100", "कमला नहीं आई", "कमला 100"]);
  assert.match(said[0], /2,000 रुपये ही बाकी था/);
  assert.match(said[2], /पहले भी लिखी है/);
  assert.match(said[4], /अब हाज़िर कर दिया/);
});

test("undo removes the last entry and is logged", () => {
  const { st, said } = meeting(["सुनीता 100", "गीता 200", "hatao"]);
  assert.equal(L.totals(st).saving, 100);
  assert.match(said[2], /गीता, बचत 200/);
  assert.equal(st.meeting.corrections.at(-1).after, null);
});

test("reconciliation hints", () => {
  // more cash than the books: savings not recorded yet
  let r = meeting(["सुनीता 100", "गीता 100", "बॉक्स में 2,650 हैं"]).said[2];
  assert.match(r, /100 रुपये ज़्यादा/);
  assert.match(r, /बचत शायद लिखी नहीं गई/);
  // less cash, and several entries of the same size: one grouped hint
  r = meeting(["सुनीता 100", "गीता 100", "पुष्पा 100", "बॉक्स में 2,550 हैं"]).said[3];
  assert.match(r, /100 रुपये की 3 एंट्री/);
  // exact match
  r = meeting(["सुनीता 100", "बॉक्स में 2,450 हैं"]).said[1];
  assert.match(r, /हिसाब मिल गया/);
});

test("a closed meeting refuses new entries", () => {
  const { st, said } = meeting(["सुनीता 100", "मीटिंग खत्म", "गीता 100"]);
  assert.match(said[2], /बंद हो चुकी है/);
  assert.equal(L.totals(st).saving, 100);
});
