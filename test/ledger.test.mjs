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
  "पुष्पा 100 बचत और 100 किस्त", "राधा को 2000 का लोन दिया", "सुनीता ने 100 रुपये बचत जमा की", "गलत है, हटाओ", "बाकी सबने 100-100 जमा किए",
  "हिसाब बताओ", "बॉक्स में 1,590 हैं", "अनीता ने बचत नहीं दी", "बॉक्स में 1,590 हैं", "मीटिंग खत्म",
];

test("the demo meeting balances once the unpaid saving is found", () => {
  const { st, said } = meeting(DEMO);
  const t = L.totals(st);
  assert.equal(t.saving, 600);       // 7 present, but Anita's 100 was never handed over
  assert.equal(t.repayment, 600);    // Geeta 500 + Pushpa 100
  assert.equal(t.interest, 40);      // corrected from 50
  assert.equal(t.loan, 2000);
  assert.equal(t.expected_cash, 2350 + 600 + 600 + 40 - 2000);
  assert.equal(t.expected_cash, 1590);
  assert.equal(st.meeting.corrections.length, 3); // ब्याज 50→40, Sunita's saving written twice, Anita's saving not paid
  assert.ok(st.meeting.closed);
  // the duplicate saving is caught on read-back, then removed
  assert.match(said[7], /पहले भी लिखी है/);
  // the first count is 100 short: something announced wasn't handed over, which no read-back can catch
  assert.match(said[11], /100 रुपये कम/);
  assert.match(said[11], /100 रुपये की 8 एंट्री हैं, इनमें से किसी का पैसा शायद मिला नहीं/);
  // Anita hadn't paid: her saving is removed, not recorded
  assert.match(said[12], /पैसा नहीं मिला। अनीता, बचत 100 रुपये वाली एंट्री हटा दी/);
  assert.match(said[13], /हिसाब मिल गया/);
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
  assert.equal(L.passbookLines(st).length, 8);
  const anita = L.memberToday(st, "anita");
  assert.equal(anita.present, true);
  assert.equal(anita.saving, 0);
  assert.equal(anita.savings_total, 2100);
  assert.match(L.memberVoiceNote(st, "geeta"), /लोन 4,500 रुपये बाकी/);
  assert.match(L.memberVoiceNote(st, "kamla"), /नहीं थीं/);
  const min = L.minutes(st);
  assert.match(min, /अनुपस्थित: कमला/);
  assert.match(min, /सुधार \(3\)/);
  assert.match(min, /राधा को ₹2,000 का लोन/);
});

test("closing carries balances into the next meeting", () => {
  const { st } = meeting(DEMO);
  const next = L.closeOut(st);
  assert.equal(next.meeting_no, 25);
  assert.equal(next.cash_in_box, 1590);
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

test("the live passbook fills each member's line and lists every change", () => {
  const { st } = meeting(DEMO);
  const pb = L.livePassbook(st);
  const geeta = pb.lines.find((l) => l.id === "geeta");
  assert.deepEqual(
    [geeta.saving, geeta.savings_total, geeta.repayment, geeta.interest, geeta.paid_today, geeta.loan_outstanding],
    [100, 2400, 500, 40, 640, 4500],
  );
  const radha = pb.lines.find((l) => l.id === "radha");
  assert.equal(radha.loan, 2000);
  assert.equal(radha.loan_outstanding, 2000);
  assert.equal(pb.lines.find((l) => l.id === "kamla").present, false);
  // group totals agree with the cash side of the books
  const t = L.totals(st);
  assert.equal(pb.total.paid_today, t.inflow);
  assert.equal(pb.total.loan, t.loan);
  assert.equal(pb.total.loan_outstanding, 4500 + 2900 + 2000 + 2000);
  // three changes: interest 50 -> 40, Sunita's duplicate saving removed, Anita's unpaid saving removed
  assert.equal(pb.changes.length, 3);
  assert.deepEqual([pb.changes[0].before.amount, pb.changes[0].after.amount], [50, 40]);
  assert.equal(pb.changes[1].after, null);
  assert.equal(pb.changes[1].before.name_hi, "सुनीता");
  assert.equal(pb.changes[2].before.name_hi, "अनीता");
  assert.equal(pb.changes[2].after, null);
});

test("money available to lend goes down when a loan is given", () => {
  const { st, said } = meeting(["मीटिंग शुरू", "सुनीता 100 बचत", "राधा को 2000 का लोन दिया"]);
  const t = L.totals(st);
  assert.equal(t.bank_balance, 6000);
  assert.equal(t.available_to_lend, 2350 + 100 - 2000 + 6000);
  assert.match(said[2], /लोन के लिए अब 6,450 रुपये बचे/);
  // carried into the next meeting unchanged
  assert.equal(L.closeOut(st).bank_balance, 6000);
});

test("removing a named member's entry when she didn't pay", () => {
  const { st, said } = meeting(["मीटिंग शुरू", "मीना 100 बचत", "मीना 50 ब्याज", "सुनीता 100 बचत", "मीना ने बचत नहीं दी", "सावित्री ने बचत नहीं दी"]);
  const meena = L.memberToday(st, "meena");
  assert.equal(meena.saving, 0);      // only her saving goes, not her interest
  assert.equal(meena.interest, 50);
  assert.equal(L.memberToday(st, "sunita").saving, 100);
  assert.match(said[5], /सावित्री की कोई बचत नहीं लिखी है, कुछ नहीं हटाया/);
  assert.equal(st.meeting.corrections.length, 1);
});

test("a short cash count names the entries to recheck, so the passbook can mark them", () => {
  const { st } = meeting(DEMO.slice(0, 10)); // up to "everyone else paid 100"
  const r = L.reconcile(st, 1590);           // 100 short
  const hundreds = st.meeting.entries.filter((e) => !e.removed).filter((e) => e.amount === 100 && e.kind !== "loan");
  assert.equal(hundreds.length, 8);
  assert.deepEqual([...r.check_ids].sort(), hundreds.map((e) => e.id).sort());
  assert.deepEqual(L.reconcile(st, L.totals(st).expected_cash).check_ids, []);
});

test("a slipped zero points at that one entry", () => {
  const { st } = meeting(["मीटिंग शुरू", "गीता ने 50 ब्याज दिया"]);
  const geeta = st.meeting.entries.at(-1);
  const r = L.reconcile(st, L.totals(st).expected_cash + 450); // 500 was paid, 50 was written
  assert.deepEqual(r.check_ids, [geeta.id]);
});
