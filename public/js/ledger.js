// The meeting ledger. Pure functions over a plain state object, so it runs in the browser and in tests.
// All arithmetic lives here. Speech recognition / Claude only produce actions (see parse.js).

export const KIND_HI = { saving: "बचत", repayment: "किस्त", interest: "ब्याज", fine: "जुर्माना", loan: "लोन", expense: "खर्च" };
export const KIND_EN = { saving: "Saving", repayment: "Loan repayment", interest: "Interest", fine: "Fine", loan: "Loan given", expense: "Group expense" };
const INFLOW = new Set(["saving", "repayment", "interest", "fine"]);

export const fmt = (n) => Number(n).toLocaleString("en-IN");
const rs = (n) => `${fmt(n)} रुपये`;

export function createMeeting(group, date = new Date().toISOString().slice(0, 10)) {
  return {
    group: structuredClone(group),
    meeting: {
      no: group.meeting_no, date, opening_cash: group.cash_in_box, bank_balance: group.bank_balance ?? 0,
      entries: [], absent: [], cash_counts: [], corrections: [], closed: false, next_id: 1,
    },
  };
}

// ---------- reading the state ----------
export const member = (st, id) => st.group.members.find((m) => m.id === id);
export const hiName = (st, id) => (id ? member(st, id)?.aliases[1] || member(st, id)?.name : "समूह");
const active = (st) => st.meeting.entries.filter((e) => !e.removed);

export function totals(st) {
  const t = { saving: 0, repayment: 0, interest: 0, fine: 0, loan: 0, expense: 0 };
  for (const e of active(st)) t[e.kind] += e.amount;
  const inflow = t.saving + t.repayment + t.interest + t.fine;
  const outflow = t.loan + t.expense;
  const expected_cash = st.meeting.opening_cash + inflow - outflow;
  // money the group could lend right now: the cash box plus the bank account
  return { ...t, inflow, outflow, expected_cash, bank_balance: st.meeting.bank_balance ?? 0, available_to_lend: expected_cash + (st.meeting.bank_balance ?? 0) };
}

export function memberToday(st, id) {
  const m = member(st, id);
  const t = { saving: 0, repayment: 0, interest: 0, fine: 0, loan: 0 };
  for (const e of active(st)) if (e.member_id === id && e.kind in t) t[e.kind] += e.amount;
  return {
    ...t,
    present: !st.meeting.absent.includes(id),
    savings_total: m.savings_total + t.saving,
    loan_outstanding: m.loan_outstanding + t.loan - t.repayment,
  };
}

const presentWithoutSaving = (st) =>
  st.group.members.filter((m) => !st.meeting.absent.includes(m.id) && !active(st).some((e) => e.member_id === m.id && e.kind === "saving"));

export function describeEntry(st, e) {
  const name = hiName(st, e.member_id);
  if (e.kind === "loan") return `${name} को ${rs(e.amount)} का लोन`;
  if (e.kind === "expense") return `समूह का खर्च ${rs(e.amount)}`;
  return `${name}, ${KIND_HI[e.kind]} ${rs(e.amount)}`;
}

// ---------- applying actions ----------
export function apply(st, actions, heard = "") {
  const say = [];
  const changed = [];
  if (st.meeting.closed && !actions.every((a) => a.type === "summary")) {
    return { say: "यह मीटिंग बंद हो चुकी है। नई मीटिंग शुरू करने के लिए नीचे बटन दबाइए।", changed };
  }
  for (const a of actions) {
    const out = handlers[a.type]?.(st, a, heard, changed);
    if (out) say.push(out);
  }
  return { say: say.join(" "), changed };
}

function addEntry(st, { member_id, kind, amount }, heard, changed) {
  const before = member_id ? memberToday(st, member_id) : null;
  const cashBefore = totals(st).expected_cash;
  const e = { id: st.meeting.next_id++, member_id, kind, amount, heard, at: new Date().toISOString(), removed: false };
  st.meeting.entries.push(e);
  changed.push(e.id);
  const warn = [];
  let tail = "";
  if (member_id && st.meeting.absent.includes(member_id)) {
    st.meeting.absent = st.meeting.absent.filter((x) => x !== member_id);
    warn.push(`${hiName(st, member_id)} को गैरहाज़िर लिखा था, अब हाज़िर कर दिया।`);
  }
  if (kind === "saving" && before && before.saving > 0) warn.push(`ध्यान दें, ${hiName(st, member_id)} की बचत आज पहले भी लिखी है।`);
  if (kind === "repayment" && before) {
    if (amount > before.loan_outstanding) warn.push(`ध्यान दें, ${hiName(st, member_id)} का लोन तो ${rs(before.loan_outstanding)} ही बाकी था। दोबारा जाँचिए।`);
    else tail = ` बाकी लोन ${rs(before.loan_outstanding - amount)}।`;
  }
  if (kind === "loan") {
    tail = ` अब उनका कुल लोन ${rs(memberToday(st, member_id).loan_outstanding)}। समूह के पास लोन के लिए अब ${rs(totals(st).available_to_lend)} बचे।`;
    if (amount > cashBefore) warn.push(`ध्यान दें, किताब के हिसाब से बॉक्स में सिर्फ़ ${rs(cashBefore)} होने चाहिए।`);
  }
  return `${describeEntry(st, e)}।${tail}${warn.length ? " " + warn.join(" ") : ""}`;
}

function lastEntry(st, member_id, kind) {
  const list = active(st);
  if (member_id) {
    const all = list.filter((e) => e.member_id === member_id);
    const mine = kind && all.some((e) => e.kind === kind) ? all.filter((e) => e.kind === kind) : all;
    if (mine.length) return { entry: mine.at(-1), reassign: false };
    return { entry: list.at(-1), reassign: true };
  }
  return { entry: list.at(-1), reassign: false };
}

const handlers = {
  start(st) {
    const n = st.group.members.length;
    return `${st.group.name_hi}, बैठक संख्या ${st.meeting.no}। ${n} सदस्य। पिछली बार बॉक्स में ${rs(st.meeting.opening_cash)} थे। अब एंट्री बोलिए। कोई एंट्री गलत हो तो तुरंत नहीं बोलिए।`;
  },

  entry(st, a, heard, changed) {
    if (!a.member_id && a.kind !== "expense") return "यह किसके नाम पर है? नाम के साथ फिर से बोलिए।";
    if (!(a.amount > 0)) return "कितने रुपये? फिर से बोलिए।";
    return addEntry(st, a, heard, changed);
  },

  absent(st, a) {
    if (!st.meeting.absent.includes(a.member_id)) st.meeting.absent.push(a.member_id);
    const has = active(st).some((e) => e.member_id === a.member_id);
    return `${hiName(st, a.member_id)} गैरहाज़िर।${has ? " पर उनकी एंट्री भी लिखी है, जाँच लीजिए।" : ""}`;
  },

  bulk_saving(st, a, heard, changed) {
    const list = presentWithoutSaving(st);
    if (!list.length) return "सबकी बचत पहले से लिखी है।";
    for (const m of list) addEntry(st, { member_id: m.id, kind: "saving", amount: a.amount }, heard, changed);
    return `${list.length} सदस्यों की बचत ${fmt(a.amount)}-${fmt(a.amount)} रुपये लिखी: ${list.map((m) => hiName(st, m.id)).join(", ")}।`;
  },

  correct_last(st, a, heard, changed) {
    const { entry, reassign } = lastEntry(st, a.member_id, a.kind);
    if (!entry) return "अभी कोई एंट्री नहीं है जिसे ठीक करूँ।";
    const before = { member_id: entry.member_id, kind: entry.kind, amount: entry.amount };
    if (a.amount) entry.amount = a.amount;
    if (a.kind) entry.kind = a.kind;
    if (a.member_id && reassign) entry.member_id = a.member_id;
    const after = { member_id: entry.member_id, kind: entry.kind, amount: entry.amount };
    if (JSON.stringify(before) === JSON.stringify(after)) return `${describeEntry(st, entry)} ही लिखा है। क्या बदलना है?`;
    st.meeting.corrections.push({ entry_id: entry.id, before, after, heard, at: new Date().toISOString() });
    changed.push(entry.id);
    return `ठीक किया: ${describeEntry(st, entry)}। पहले ${describeEntry(st, { ...entry, ...before })} लिखा था।`;
  },

  undo(st, a, heard, changed) {
    // with a member: "Anita ne bachat nahi di" removes her latest entry (of that kind); else the last entry
    const entry = a.member_id
      ? active(st).filter((e) => e.member_id === a.member_id && (!a.kind || e.kind === a.kind)).at(-1)
      : active(st).at(-1);
    if (!entry && a.member_id) return `${hiName(st, a.member_id)} की कोई ${a.kind ? KIND_HI[a.kind] : "एंट्री"} नहीं लिखी है, कुछ नहीं हटाया।`;
    if (!entry) return "हटाने के लिए कोई एंट्री नहीं है।";
    entry.removed = true;
    st.meeting.corrections.push({ entry_id: entry.id, before: { member_id: entry.member_id, kind: entry.kind, amount: entry.amount }, after: null, heard, at: new Date().toISOString() });
    changed.push(entry.id);
    if (a.member_id) return `ठीक है, पैसा नहीं मिला। ${describeEntry(st, entry)} वाली एंट्री हटा दी।`;
    return `आख़िरी एंट्री हटा दी: ${describeEntry(st, entry)}।`;
  },

  cash_count(st, a) {
    const r = reconcile(st, a.amount);
    st.meeting.cash_counts.push({ amount: a.amount, expected: r.expected, diff: r.diff, at: new Date().toISOString() });
    if (r.diff === 0) return `हिसाब मिल गया। बॉक्स में ${rs(a.amount)}, किताब के हिसाब से भी ${rs(r.expected)}।`;
    const dir = r.diff < 0 ? `${rs(-r.diff)} कम हैं` : `${rs(r.diff)} ज़्यादा हैं`;
    const sus = r.suspects.length ? ` इन्हें दोबारा जाँचिए: ${r.suspects.map((s) => s.say).join("। ").replace(/[^?]$/, "$&।")}` : " किसी एक एंट्री से मेल नहीं खाता। सारी एंट्री एक बार पढ़ लीजिए।";
    return `बॉक्स में ${rs(a.amount)} हैं, किताब के हिसाब से ${rs(r.expected)} होने चाहिए। ${dir}।${sus}`;
  },

  summary(st) {
    const t = totals(st);
    const parts = [];
    if (t.saving) parts.push(`बचत ${fmt(t.saving)}`);
    if (t.repayment) parts.push(`किस्त ${fmt(t.repayment)}`);
    if (t.interest) parts.push(`ब्याज ${fmt(t.interest)}`);
    if (t.fine) parts.push(`जुर्माना ${fmt(t.fine)}`);
    const left = presentWithoutSaving(st);
    let s = `अब तक ${rs(t.inflow)} आए${parts.length ? ", " + parts.join(", ") : ""}।`;
    if (t.outflow) s += ` ${rs(t.outflow)} गए।`;
    s += ` बॉक्स में ${rs(t.expected_cash)} होने चाहिए। लोन के लिए कुल ${rs(t.available_to_lend)} उपलब्ध हैं।`;
    if (left.length && left.length <= 5) s += ` इनकी बचत अभी बाकी है: ${left.map((m) => hiName(st, m.id)).join(", ")}।`;
    else if (left.length) s += ` ${left.length} सदस्यों की बचत अभी बाकी है।`;
    return s;
  },

  close(st) {
    if (!active(st).length) return "अभी कोई एंट्री नहीं है। पहले एंट्री बोलिए।";
    st.meeting.closed = true;
    const t = totals(st);
    const counted = st.meeting.cash_counts.at(-1);
    let s = `मीटिंग खत्म। आज ${rs(t.inflow)} आए`;
    if (t.outflow) s += `, ${rs(t.outflow)} गए`;
    s += `। बॉक्स में ${rs(t.expected_cash)} होने चाहिए।`;
    if (!counted) s += " नकद की गिनती नहीं हुई, यह कार्यवाही में लिखा है।";
    else if (counted.diff !== 0) s += ` गिनती में ${rs(Math.abs(counted.diff))} का अंतर था, यह कार्यवाही में लिखा है।`;
    s += " हर सदस्य का हिसाब पासबुक में है। नाम के पास का बटन दबाकर उन्हें सुनाइए।";
    return s;
  },

  unknown(st, a) {
    if (a.reason === "no_member") return "यह किसके नाम पर है? नाम के साथ फिर से बोलिए।";
    if (a.reason === "no_amount") return "कितने रुपये? फिर से बोलिए।";
    return "समझ नहीं आया। फिर से बोलिए, जैसे: सुनीता ने सौ रुपये बचत जमा की।";
  },
};

// ---------- cash reconciliation ----------
// Explains a difference between counted cash and the books by pointing at likely entries.
export function reconcile(st, counted) {
  const t = totals(st);
  const expected = t.expected_cash;
  const diff = counted - expected; // negative = less cash than the books say
  const suspects = [];
  if (diff === 0) return { expected, diff, suspects, check_ids: [] };
  const gap = Math.abs(diff);
  const entries = active(st);
  const add = (entry, why, say) => {
    if (!suspects.some((s) => s.entry_id === entry?.id && s.why === why)) suspects.push({ entry_id: entry?.id ?? null, why, say });
  };
  // many entries of exactly the gap (e.g. nine savings of 100): one grouped hint instead of nine
  const sameIn = entries.filter((e) => e.amount === gap && INFLOW.has(e.kind));
  const groupSame = diff < 0 && sameIn.length > 2;
  if (groupSame) add({ id: null }, "one_of_many", `${rs(gap)} की ${sameIn.length} एंट्री हैं, इनमें से किसी का पैसा शायद मिला नहीं`);
  for (const e of entries) {
    const inflow = INFLOW.has(e.kind);
    if (e.amount === gap && !(groupSame && inflow)) {
      if (diff < 0 && inflow) add(e, "recorded_not_received", `${describeEntry(st, e)}, क्या यह पैसा सच में मिला?`);
      if (diff > 0 && !inflow) add(e, "recorded_not_paid", `${describeEntry(st, e)}, क्या यह पैसा सच में दिया गया?`);
    }
    // a slipped zero: 500 written as 50, or 50 as 500
    if (e.amount * 10 - e.amount === gap) {
      if ((diff > 0 && inflow) || (diff < 0 && !inflow)) add(e, "tenfold", `${describeEntry(st, e)}, कहीं ${rs(e.amount * 10)} तो नहीं?`);
    }
    if (e.amount % 10 === 0 && e.amount - e.amount / 10 === gap) {
      if ((diff < 0 && inflow) || (diff > 0 && !inflow)) add(e, "tenfold", `${describeEntry(st, e)}, कहीं ${rs(e.amount / 10)} तो नहीं?`);
    }
    // the same entry written twice
    const twin = entries.find((o) => o.id < e.id && o.member_id === e.member_id && o.kind === e.kind && o.amount === e.amount);
    if (twin && e.amount === gap && ((diff < 0 && inflow) || (diff > 0 && !inflow))) add(e, "duplicate", `${describeEntry(st, e)} दो बार लिखी है`);
  }
  // more cash than the books: maybe someone's saving was paid but never said aloud
  const missing = presentWithoutSaving(st);
  const k = gap / st.group.default_saving;
  if (diff > 0 && Number.isInteger(k) && k >= 1 && k <= missing.length) {
    const names = missing.slice(0, 5).map((m) => hiName(st, m.id)).join(", ");
    add({ id: null }, "saving_not_recorded", k === 1 && missing.length === 1
      ? `${names} की बचत अभी लिखी नहीं है`
      : `${k === 1 ? "एक" : k} सदस्य की बचत शायद लिखी नहीं गई। इनकी बचत बाकी है: ${names}`);
  }
  // the entries behind the hints, for marking in the passbook ("one of many" means all of them)
  const shown = suspects.slice(0, 4);
  const check_ids = [...new Set(shown.flatMap((s) => s.why === "one_of_many" ? sameIn.map((e) => e.id) : s.entry_id != null ? [s.entry_id] : []))];
  return { expected, diff, suspects: shown, check_ids };
}

// ---------- live passbook ----------
// Each member's passbook line for today, in the columns of a paper SHG passbook (saving, total saving,
// loan taken, installment, interest, fine, total paid, loan balance). It fills in as entries are spoken.
// Corrections and removals are listed separately, so nothing changes on screen without a trace.
const PAID_KINDS = ["saving", "repayment", "interest", "fine"];
export function livePassbook(st) {
  const lines = st.group.members.map((m) => {
    const d = memberToday(st, m.id);
    return { id: m.id, name_hi: hiName(st, m.id), ...d, paid_today: PAID_KINDS.reduce((a, k) => a + d[k], 0) };
  });
  const sum = (k) => lines.reduce((a, l) => a + l[k], 0);
  const keys = ["saving", "savings_total", "loan", "repayment", "interest", "fine", "paid_today", "loan_outstanding"];
  const total = Object.fromEntries(keys.map((k) => [k, sum(k)]));
  const side = (x) => x && { name_hi: hiName(st, x.member_id), kind: x.kind, kind_hi: KIND_HI[x.kind], amount: x.amount };
  const changes = st.meeting.corrections.map((c) => ({ before: side(c.before), after: side(c.after) }));
  return { lines, total, changes };
}

// ---------- outputs after closing ----------
export function passbookLines(st) {
  return st.group.members.map((m) => {
    const d = memberToday(st, m.id);
    return { id: m.id, name: m.name, name_hi: hiName(st, m.id), date: st.meeting.date, ...d };
  });
}

export function memberVoiceNote(st, id) {
  const d = memberToday(st, id);
  const name = hiName(st, id);
  if (!d.present && !d.saving && !d.repayment) return `${name} जी, आज की बैठक में आप नहीं थीं। आपकी कुल बचत ${rs(d.savings_total)} है${d.loan_outstanding ? ` और लोन ${rs(d.loan_outstanding)} बाकी है` : ""}।`;
  const parts = [];
  if (d.saving) parts.push(`बचत ${rs(d.saving)}`);
  if (d.repayment) parts.push(`किस्त ${rs(d.repayment)}`);
  if (d.interest) parts.push(`ब्याज ${rs(d.interest)}`);
  if (d.fine) parts.push(`जुर्माना ${rs(d.fine)}`);
  let s = `${name} जी, ${new Date(st.meeting.date + "T12:00:00").toLocaleDateString("hi-IN", { day: "numeric", month: "long" })} की बैठक का आपका हिसाब।`;
  s += parts.length ? ` आज आपने ${parts.join(", ")} जमा किए।` : " आज आपने कुछ जमा नहीं किया।";
  if (d.loan) s += ` आपको ${rs(d.loan)} का नया लोन मिला।`;
  s += ` आपकी कुल बचत ${rs(d.savings_total)} है।`;
  s += d.loan_outstanding ? ` आपका लोन ${rs(d.loan_outstanding)} बाकी है।` : " आप पर कोई लोन बाकी नहीं है।";
  return s;
}

export function minutes(st) {
  const g = st.group, mt = st.meeting, t = totals(st);
  const present = g.members.filter((m) => !mt.absent.includes(m.id));
  const absent = g.members.filter((m) => mt.absent.includes(m.id));
  const counted = mt.cash_counts.at(-1);
  const loans = active(st).filter((e) => e.kind === "loan");
  const expenses = active(st).filter((e) => e.kind === "expense");
  const date = new Date(mt.date + "T12:00:00").toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric" });
  const L = [];
  L.push(`${g.name_hi}, ग्राम ${g.village}`);
  L.push(`बैठक संख्या ${mt.no}, दिनांक ${date}`);
  L.push("");
  L.push(`उपस्थित (${present.length}/${g.members.length}): ${present.map((m) => hiName(st, m.id)).join(", ")}`);
  L.push(`अनुपस्थित: ${absent.length ? absent.map((m) => hiName(st, m.id)).join(", ") : "कोई नहीं"}`);
  L.push("");
  L.push("आज का लेन-देन:");
  L.push(`  बचत जमा: ₹${fmt(t.saving)}`);
  L.push(`  लोन किस्त वापस: ₹${fmt(t.repayment)}`);
  L.push(`  ब्याज: ₹${fmt(t.interest)}`);
  L.push(`  जुर्माना: ₹${fmt(t.fine)}`);
  L.push(`  नए लोन दिए: ₹${fmt(t.loan)}${loans.length ? " (" + loans.map((e) => `${hiName(st, e.member_id)} ₹${fmt(e.amount)}`).join(", ") + ")" : ""}`);
  if (expenses.length) L.push(`  खर्च: ₹${fmt(t.expense)}`);
  L.push("");
  L.push("नकद:");
  L.push(`  पिछली बैठक के बाद बॉक्स में: ₹${fmt(mt.opening_cash)}`);
  L.push(`  किताब के हिसाब से अब होना चाहिए: ₹${fmt(t.expected_cash)}`);
  L.push(`  बैंक खाते में: ₹${fmt(t.bank_balance)}`);
  L.push(`  लोन के लिए उपलब्ध (बॉक्स + बैंक): ₹${fmt(t.available_to_lend)}`);
  L.push(counted ? `  गिनती में मिला: ₹${fmt(counted.amount)} (अंतर: ${counted.diff === 0 ? "कोई नहीं" : "₹" + fmt(counted.diff)})` : "  नकद की गिनती नहीं हुई");
  if (mt.corrections.length) {
    L.push("");
    L.push(`बैठक में सुधार (${mt.corrections.length}):`);
    for (const c of mt.corrections) {
      const b = describeEntry(st, { ...c.before });
      L.push(`  ${b} → ${c.after ? describeEntry(st, { ...c.after }) : "हटाई गई"}`);
    }
  }
  if (loans.length) {
    L.push("");
    L.push("निर्णय:");
    for (const e of loans) L.push(`  ${hiName(st, e.member_id)} को ₹${fmt(e.amount)} का लोन स्वीकृत और दिया गया।`);
  }
  L.push("");
  L.push("हर एंट्री बैठक में ज़ोर से पढ़कर सुनाई गई। यह रिकॉर्ड काग़ज़ी रजिस्टर में भी दर्ज करें; काग़ज़ ही आधिकारिक रिकॉर्ड है।");
  return L.join("\n");
}

// The group's books after this meeting, ready for the next one.
export function closeOut(st) {
  const g = structuredClone(st.group);
  for (const m of g.members) {
    const d = memberToday(st, m.id);
    m.savings_total = d.savings_total;
    m.loan_outstanding = d.loan_outstanding;
  }
  const counted = st.meeting.cash_counts.at(-1);
  g.cash_in_box = counted ? counted.amount : totals(st).expected_cash;
  g.meeting_no = st.meeting.no + 1;
  return g;
}
