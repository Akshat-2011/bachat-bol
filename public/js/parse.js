// Rule-based parser: turns what the bookkeeper (or a member) says into ledger actions.
// Works on Chrome's hi-IN output (Devanagari words, Western digits), Hinglish and English.
// It never does arithmetic on balances; ledger.js does that.
//
// Action shapes (the Claude parser on the server returns the same):
//   { type: "entry", member_id, kind, amount }       kind: saving | repayment | interest | fine | loan | expense
//   { type: "absent", member_id }
//   { type: "bulk_saving", amount }                  everyone present who hasn't saved yet
//   { type: "correct_last", member_id, kind, amount } any of the three may be null
//   { type: "undo", member_id, kind }               both null: remove the last entry; with a member: her latest
//                                                    entry (of that kind), when she didn't actually pay
//   { type: "cash_count", amount }  { type: "summary" }  { type: "close" }  { type: "start" }
//   { type: "unknown", reason }

const DEV_DIGITS = "०१२३४५६७८९";

export function normalize(s) {
  let t = String(s || "").toLowerCase();
  t = t.replace(/[०-९]/g, (d) => String(DEV_DIGITS.indexOf(d)));
  t = t.replace(/(\d),(?=\d)/g, "$1").replace(/₹\s*/g, " ").replace(/rs\.?\s*(?=\d)/g, " ");
  t = t.replace(/(\d)\s*(k)\b/g, "$1 hazaar");
  t = t.replace(/[।,!?;:"“”'‘’()\-]/g, " ").replace(/\./g, " ");
  return t.split(/\s+/).filter(Boolean);
}

const NUM_WORDS = {
  ek: 1, एक: 1, do: 2, दो: 2, teen: 3, तीन: 3, char: 4, chaar: 4, चार: 4, paanch: 5, panch: 5, पांच: 5, पाँच: 5,
  chhe: 6, chah: 6, छह: 6, छः: 6, saat: 7, सात: 7, aath: 8, आठ: 8, nau: 9, नौ: 9, das: 10, दस: 10,
  pandrah: 15, पंद्रह: 15, bees: 20, बीस: 20, pachees: 25, पच्चीस: 25, tees: 30, तीस: 30,
  chalis: 40, chaalis: 40, चालीस: 40, pachaas: 50, pachas: 50, पचास: 50, saath: 60, साठ: 60,
  sattar: 70, सत्तर: 70, assi: 80, अस्सी: 80, nabbe: 90, नब्बे: 90,
  dedh: 1.5, डेढ़: 1.5, डेढ: 1.5, dhai: 2.5, dhaai: 2.5, ढाई: 2.5,
  hundred: 100, fifty: 50, twenty: 20, ten: 10, thousand: 1000,
};
const STANDALONE_OK = new Set(["das", "दस", "pandrah", "पंद्रह", "bees", "बीस", "pachees", "पच्चीस", "tees", "तीस", "chalis", "chaalis", "चालीस", "pachaas", "pachas", "पचास", "saath", "साठ", "sattar", "सत्तर", "assi", "अस्सी", "nabbe", "नब्बे", "fifty", "twenty", "ten"]);
const MULT = { sau: 100, सौ: 100, hundred: 100, hazaar: 1000, hazar: 1000, hajar: 1000, hajaar: 1000, thousand: 1000, हज़ार: 1000, हजार: 1000, lakh: 100000, lac: 100000, लाख: 100000 };
const CURRENCY = new Set(["rupaye", "rupaiye", "rupay", "rupees", "rupee", "rs", "रुपये", "रुपए", "रुपया", "रूपये"]);
const NEG = new Set(["nahi", "nahin", "नहीं", "नही", "no", "not", "galat", "गलत", "ग़लत", "wrong"]);

// Returns [{ value, start, end }] with token positions.
export function findAmounts(tokens) {
  const out = [];
  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    const isDigit = /^\d+(\.\d+)?$/.test(tok);
    const isWord = tok in NUM_WORDS;
    if (!isDigit && !isWord) {
      // a bare "sau" / "hazaar" means one hundred / one thousand
      if (tok in MULT && tok !== "hundred" && tok !== "thousand") out.push({ value: MULT[tok], start: i, end: i });
      i++; continue;
    }
    // Parse a run like "1 hazaar 500", "do sau pachaas", "dhai hazaar", "ek hazaar paanch sau".
    let total = 0, start = i, j = i, any = false, lastMult = Infinity;
    while (j < tokens.length) {
      const a = tokens[j];
      let base = null;
      if (/^\d+(\.\d+)?$/.test(a)) base = parseFloat(a);
      else if (a in NUM_WORDS) base = NUM_WORDS[a];
      else break;
      const next = tokens[j + 1];
      // a new group may only follow a larger multiplier: "1 hazaar 500", "do sau pachaas"
      if (any && lastMult === Infinity) break;
      if (next in MULT) {
        if (MULT[next] >= lastMult) break;
        total += base * MULT[next]; j += 2; any = true; lastMult = MULT[next];
        continue;
      }
      if (any && base >= lastMult) break;
      if (/^\d/.test(a) || STANDALONE_OK.has(a) || any) { total += base; j += 1; any = true; lastMult = any && lastMult !== Infinity ? 1 : Infinity; continue; }
      break;
    }
    if (any && total > 0) {
      out.push({ value: Math.round(total), start, end: j - 1 });
      i = j;
    } else i++;
  }
  // "100-100" (100 each) arrives as "100 100": keep one.
  const merged = out.filter((a, k) => !(k > 0 && out[k - 1].value === a.value && out[k - 1].end + 1 === a.start));
  // "100 nahi 200": a negation between two amounts cancels the first one.
  return merged.filter((a, k, out) => {
    const b = out[k + 1];
    if (!b) return true;
    const between = tokens.slice(a.end + 1, b.start).filter((x) => !CURRENCY.has(x));
    return !(between.length && between.length <= 2 && between.some((x) => NEG.has(x)));
  });
}

const KIND_WORDS = {
  repayment: ["kisht", "kist", "kishth", "किस्त", "किश्त", "installment", "instalment", "repayment", "repay", "wapas", "vapas", "वापस", "chukaya", "चुकाया", "lautaya", "लौटाया", "emi"],
  interest: ["byaj", "byaaj", "biyaj", "ब्याज", "interest", "sood", "सूद"],
  fine: ["jurmana", "जुर्माना", "penalty", "fine", "dand", "दंड", "late"],
  saving: ["bachat", "बचत", "saving", "savings", "jama", "जमा", "deposit", "deposited"],
  loan: ["loan", "लोन", "karz", "karza", "कर्ज", "क़र्ज़", "कर्ज़", "udhaar", "udhar", "उधार", "rin", "ऋण"],
  expense: ["kharcha", "kharch", "खर्च", "खर्चा", "expense", "kharida", "खरीदा", "ख़रीदा"],
};
const KIND_OF = {};
for (const [k, words] of Object.entries(KIND_WORDS)) for (const w of words) KIND_OF[w] = k;

const ABSENT_WORDS = ["absent", "gairhazir", "ghairhazir", "गैरहाज़िर", "गैरहाजिर", "ग़ैरहाज़िर", "chhutti", "छुट्टी"];
const CAME_WORDS = ["aayi", "aai", "ayi", "aaye", "aayin", "आई", "आयी", "आए", "आईं", "came"];
const ALL_WORDS = ["sab", "sabne", "sabhi", "sabhine", "सब", "सबने", "सभी", "सभीने", "everyone", "everybody", "all", "baaki", "baki", "बाकी", "बाक़ी", "rest"];
const CASH_WORDS = ["cash", "कैश", "nakad", "naqad", "नकद", "नक़द", "box", "बॉक्स", "बक्से", "बक्सा", "ginti", "गिनती", "gine", "गिने", "counted", "count", "galla", "गल्ला", "peti", "पेटी"];
const SUMMARY_WORDS = ["hisaab", "hisab", "हिसाब", "summary", "total", "कुल", "kul", "batao", "बताओ"];
// "didn't pay": a negation right next to a paying verb ("bachat nahi di", "100 diye nahi")
const NOT_WORDS = new Set(["nahi", "nahin", "नहीं", "नही", "not", "didn't", "didnt"]);
const PAY_WORDS = ["di", "diya", "diye", "dia", "दी", "दिया", "दिए", "दिये", "jama", "जमा", "bhara", "bhare", "भरा", "भरे", "paid", "pay"];
const UNDO_WORDS = ["hatao", "hata", "हटाओ", "हटा", "cancel", "delete", "remove", "mitao", "मिटाओ", "undo"];
const MEETING = ["meeting", "मीटिंग", "baithak", "बैठक", "sabha", "सभा"];
const START_WORDS = ["shuru", "शुरू", "start", "begin", "aarambh", "आरंभ"];
const CLOSE_WORDS = ["khatam", "khatm", "खत्म", "ख़त्म", "समाप्त", "samapt", "samaapt", "end", "close", "band", "बंद", "over"];

function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

export function matchMember(token, members) {
  for (const m of members) if (m.aliases.includes(token)) return m.id;
  if (/^[a-z]{4,}$/.test(token) && !(token in KIND_OF) && !CASH_WORDS.includes(token)) {
    for (const m of members) for (const a of m.aliases) if (/^[a-z]+$/.test(a) && a.length >= 4 && editDistance(token, a) <= 1) return m.id;
  }
  return null;
}

const anyIn = (tokens, words) => tokens.some((t) => words.includes(t));

function kindFor(amount, tokens, kws) {
  let best = null, bestDist = Infinity;
  for (const k of kws) {
    const dist = k.pos > amount.end ? k.pos - amount.end : amount.start - k.pos;
    const score = dist + (k.pos > amount.end ? 0 : 0.5); // prefer a keyword right after the amount ("500 kisht")
    if (dist >= 0 && score < bestDist) { best = k.kind; bestDist = score; }
  }
  return best;
}

function segmentKinds(tokens) {
  const kws = [];
  tokens.forEach((t, pos) => { if (t in KIND_OF) kws.push({ pos, kind: KIND_OF[t] }); });
  // "loan ki kisht" / "loan wapas" is a repayment, not a new loan
  if (kws.some((k) => k.kind === "repayment")) return kws.filter((k) => k.kind !== "loan");
  return kws;
}

export function parseUtterance(text, members, { last = null } = {}) {
  const tokens = normalize(text);
  if (!tokens.length) return [{ type: "unknown", reason: "empty" }];
  const amounts = findAmounts(tokens);
  const names = [];
  tokens.forEach((t, pos) => { const id = matchMember(t, members); if (id) names.push({ pos, id }); });

  // Meeting control
  if (anyIn(tokens, MEETING) && anyIn(tokens, CLOSE_WORDS)) return [{ type: "close" }];
  if (anyIn(tokens, MEETING) && anyIn(tokens, START_WORDS)) return [{ type: "start" }];

  // Cash count: "box mein 4350 hai", "cash 4,350 gina"
  if (anyIn(tokens, CASH_WORDS) && amounts.length && !names.length) return [{ type: "cash_count", amount: amounts.at(-1).value }];

  // Undo the last entry
  if (anyIn(tokens, UNDO_WORDS) && !amounts.length) return [{ type: "undo" }];

  // A named member didn't actually pay: "Anita ne bachat nahi di", "Sunita ne 100 nahi diye".
  // Checked before corrections, which also start with "nahi". Removes her entry; never records one.
  const absentSaid = names.length && (anyIn(tokens, ABSENT_WORDS) || (anyIn(tokens, CAME_WORDS) && anyIn(tokens, [...NEG])));
  const didntPay = names.length && !absentSaid &&
    tokens.some((t, i) => NOT_WORDS.has(t) && (PAY_WORDS.includes(tokens[i - 1]) || PAY_WORDS.includes(tokens[i + 1])));
  if (didntPay) {
    // "jama" is a paying verb here, so only a real kind word (bachat, kisht, byaj...) sets the kind
    const kws = segmentKinds(tokens.filter((t) => t !== "jama" && t !== "जमा"));
    const kind = kws.length ? kws.at(-1).kind : null;
    return [...new Set(names.map((n) => n.id))].map((member_id) => ({ type: "undo", member_id, kind }));
  }

  // Correction of the last entry: starts with a negation, or says "galat/wrong"
  const startsNeg = NEG.has(tokens[0]) || (tokens[0] === "ji" && NEG.has(tokens[1]));
  const saysWrong = anyIn(tokens, ["galat", "गलत", "ग़लत", "wrong"]);
  const absentHere = names.length && (anyIn(tokens, ABSENT_WORDS) || (anyIn(tokens, CAME_WORDS) && anyIn(tokens, [...NEG])));
  if ((startsNeg || saysWrong) && !absentHere && last) {
    const kws = segmentKinds(tokens);
    const amount = amounts.length ? amounts.at(-1).value : null;
    const kind = kws.length ? kws.at(-1).kind : null;
    const member_id = names.length ? names.at(-1).id : null;
    if (amount !== null || kind || member_id) return [{ type: "correct_last", member_id, kind, amount }];
  }

  // Summary
  if (anyIn(tokens, SUMMARY_WORDS) && !amounts.length) return [{ type: "summary" }];

  const actions = [];

  // Absences: "Kamla nahi aayi", "Meena absent hai"
  if (absentHere) {
    for (const n of names) actions.push({ type: "absent", member_id: n.id });
    if (!amounts.length) return actions;
  }

  // Everyone (else) saved the same amount: "baaki sabne 100 jama kiye"
  if (anyIn(tokens, ALL_WORDS) && amounts.length && !names.length) {
    const kws = segmentKinds(tokens);
    if (!kws.length || kws.some((k) => k.kind === "saving")) return [{ type: "bulk_saving", amount: amounts[0].value }];
  }

  if (!amounts.length) {
    if (actions.length) return actions;
    return [{ type: "unknown", reason: names.length ? "no_amount" : "not_understood" }];
  }

  // Split into one segment per named member; words before the first name belong to it.
  if (!names.length) {
    const kws = segmentKinds(tokens);
    for (const a of amounts) {
      const kind = kindFor(a, tokens, kws);
      if (kind === "expense") actions.push({ type: "entry", member_id: null, kind, amount: a.value });
      else actions.push({ type: "unknown", reason: "no_member", amount: a.value, kind });
    }
    return actions;
  }
  for (let k = 0; k < names.length; k++) {
    const from = k === 0 ? 0 : names[k].pos;
    const to = k + 1 < names.length ? names[k + 1].pos : tokens.length;
    const seg = tokens.slice(from, to);
    const segAmounts = amounts.filter((a) => a.start >= from && a.start < to).map((a) => ({ ...a, start: a.start - from, end: a.end - from }));
    const kws = segmentKinds(seg);
    for (const a of segAmounts) {
      actions.push({ type: "entry", member_id: names[k].id, kind: kindFor(a, seg, kws) || "saving", amount: a.value });
    }
  }
  // Several names sharing one amount: "Sunita, Geeta aur Radha ne 100-100 jama kiye"
  const named = new Set(actions.filter((a) => a.type === "entry").map((a) => a.member_id));
  const without = names.filter((n) => !named.has(n.id) && !actions.some((a) => a.type === "absent" && a.member_id === n.id));
  if (without.length && amounts.length === 1) {
    const kind = kindFor(amounts[0], tokens, segmentKinds(tokens)) || "saving";
    for (const n of without) actions.push({ type: "entry", member_id: n.id, kind, amount: amounts[0].value });
  }
  return actions.length ? actions : [{ type: "unknown", reason: "not_understood" }];
}
