import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize, findAmounts, parseUtterance } from "../public/js/parse.js";
import { demoGroup } from "../public/js/group.js";
import { DEMO_LINES, DEMO_LINES_HINGLISH } from "../public/js/demo.js";

const members = demoGroup().members;
const parse = (t, last = { id: 1 }) => parseUtterance(t, members, { last });
const amounts = (t) => findAmounts(normalize(t)).map((a) => a.value);

test("spoken amounts", () => {
  const cases = {
    "100": [100], "1,500": [1500], "₹2,500": [2500], "5k": [5000],
    "1 hazaar 500": [1500], "do sau pachaas": [250], "dhai hazaar": [2500], "ek hazaar paanch sau": [1500],
    "45 हज़ार": [45000], "सौ रुपये": [100], "पचास": [50], "डेढ़ हज़ार": [1500],
    "100-100": [100], "100 nahi 200": [200], "500 kisht aur 50 byaj": [500, 50],
    "१००": [100],
  };
  for (const [t, want] of Object.entries(cases)) assert.deepEqual(amounts(t), want, t);
});

test("single entries in Hindi, Hinglish and English", () => {
  assert.deepEqual(parse("सुनीता ने 100 रुपये बचत जमा की"), [{ type: "entry", member_id: "sunita", kind: "saving", amount: 100 }]);
  assert.deepEqual(parse("Sunitha 100"), [{ type: "entry", member_id: "sunita", kind: "saving", amount: 100 }]);
  assert.deepEqual(parse("राधा को 2000 का लोन दिया"), [{ type: "entry", member_id: "radha", kind: "loan", amount: 2000 }]);
  assert.deepEqual(parse("Geeta paid 500 installment"), [{ type: "entry", member_id: "geeta", kind: "repayment", amount: 500 }]);
  assert.deepEqual(parse("मीना का जुर्माना 10 रुपये"), [{ type: "entry", member_id: "meena", kind: "fine", amount: 10 }]);
  assert.deepEqual(parse("geeta ne loan ki kisht 500 di"), [{ type: "entry", member_id: "geeta", kind: "repayment", amount: 500 }]);
  assert.deepEqual(parse("register ke liye 50 kharcha"), [{ type: "entry", member_id: null, kind: "expense", amount: 50 }]);
});

test("several amounts and several people in one sentence", () => {
  assert.deepEqual(parse("गीता ने 100 बचत, 500 किस्त और 50 ब्याज दिया").map((a) => [a.kind, a.amount]), [["saving", 100], ["repayment", 500], ["interest", 50]]);
  const many = parse("Sunita, Geeta aur Radha ne 100-100 jama kiye");
  assert.deepEqual(many.map((a) => a.member_id).sort(), ["geeta", "radha", "sunita"]);
  assert.ok(many.every((a) => a.kind === "saving" && a.amount === 100));
  assert.deepEqual(parse("Pushpa 100 bachat aur 1000 kisht, Anita 100 bachat").map((a) => [a.member_id, a.kind, a.amount]),
    [["pushpa", "saving", 100], ["pushpa", "repayment", 1000], ["anita", "saving", 100]]);
});

test("meeting commands", () => {
  assert.deepEqual(parse("कमला नहीं आई"), [{ type: "absent", member_id: "kamla" }]);
  assert.deepEqual(parse("Meena absent hai"), [{ type: "absent", member_id: "meena" }]);
  assert.deepEqual(parse("बाकी सबने 100-100 जमा किए"), [{ type: "bulk_saving", amount: 100 }]);
  assert.deepEqual(parse("बॉक्स में 1,690 हैं"), [{ type: "cash_count", amount: 1690 }]);
  assert.deepEqual(parse("हिसाब बताओ"), [{ type: "summary" }]);
  assert.deepEqual(parse("मीटिंग खत्म"), [{ type: "close" }]);
  assert.deepEqual(parse("लक्ष्मी समूह की मीटिंग शुरू"), [{ type: "start" }]);
  assert.deepEqual(parse("aakhri wala hatao"), [{ type: "undo" }]);
});

test("objections become corrections of the last entry", () => {
  assert.deepEqual(parse("नहीं, ब्याज 40 था"), [{ type: "correct_last", member_id: null, kind: "interest", amount: 40 }]);
  assert.deepEqual(parse("nahi 200 tha"), [{ type: "correct_last", member_id: null, kind: null, amount: 200 }]);
  assert.deepEqual(parse("नहीं, पुष्पा की किस्त 100 थी"), [{ type: "correct_last", member_id: "pushpa", kind: "repayment", amount: 100 }]);
  // "nahi aayi" is an absence, not an objection
  assert.equal(parse("कमला नहीं आई")[0].type, "absent");
});

test("unclear speech asks again instead of guessing", () => {
  assert.equal(parse("100 rupaye bachat")[0].reason, "no_member");
  assert.equal(parse("सुनीता ने बचत की")[0].reason, "no_amount");
  assert.equal(parse("aaj mausam accha hai")[0].reason, "not_understood");
});

test("a member who didn't pay removes her entry instead of recording one", () => {
  assert.deepEqual(parse("अनीता ने बचत नहीं दी"), [{ type: "undo", member_id: "anita", kind: "saving" }]);
  assert.deepEqual(parse("Sunita ne 100 nahi diye"), [{ type: "undo", member_id: "sunita", kind: null }]);
  assert.deepEqual(parse("Pushpa ne kisht jama nahi ki"), [{ type: "undo", member_id: "pushpa", kind: "repayment" }]);
  // still an absence, and still a correction
  assert.deepEqual(parse("कमला नहीं आई"), [{ type: "absent", member_id: "kamla" }]);
  assert.deepEqual(parse("नहीं, ब्याज 40 था", { member_id: "geeta", kind: "interest", amount: 50 }),
    [{ type: "correct_last", member_id: null, kind: "interest", amount: 40 }]);
});

test("the Hinglish demo lines parse exactly like the Hindi ones", () => {
  const members = demoGroup().members;
  const last = { member_id: "geeta", kind: "interest", amount: 50 }; // context for "no, interest was 40" and "wrong, remove it"
  assert.equal(DEMO_LINES_HINGLISH.length, DEMO_LINES.length);
  DEMO_LINES.forEach((hi, i) => {
    const en = DEMO_LINES_HINGLISH[i];
    assert.deepEqual(parseUtterance(en, members, { last }), parseUtterance(hi, members, { last }), `${hi} / ${en}`);
  });
});
