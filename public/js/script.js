// Devanagari → Latin-script Hinglish, for what the screen shows in Hinglish mode.
// Display only: speak() still gets the Devanagari, so the Hindi voice reads it properly.
// Words the app itself writes (read-backs, minutes) come from WORDS, spelled the way Hinglish is
// usually typed; anything else (a name, something the bookkeeper said) is transliterated by rule.

const WORDS = {
  "नहीं": "nahi", "में": "mein", "के": "ke", "बचत": "bachat", "लोन": "loan", "एंट्री": "entry", "है": "hai",
  "से": "se", "बैठक": "baithak", "की": "ki", "का": "ka", "लिखी": "likhi", "यह": "yeh", "बॉक्स": "box",
  "बाकी": "baaki", "कोई": "koi", "बोलिए": "boliye", "हिसाब": "hisaab", "लिए": "liye", "फिर": "phir",
  "आज": "aaj", "अब": "ab", "शुरू": "shuru", "लिखा": "likha", "रुपये": "rupaye", "नाम": "naam", "अभी": "abhi",
  "होने": "hone", "हैं": "hain", "ही": "hi", "मीटिंग": "meeting", "भी": "bhi", "ब्याज": "byaj", "पैसा": "paisa",
  "पहले": "pehle", "पर": "par", "तो": "to", "जुर्माना": "jurmana", "जमा": "jama", "चाहिए": "chahiye",
  "गिनती": "ginti", "कुल": "kul", "किस्त": "kisht", "किताब": "kitaab", "हर": "har", "समूह": "samooh",
  "मिला": "mila", "बार": "baar", "पिछली": "pichhli", "नकद": "nakad", "ध्यान": "dhyaan", "दें": "dein",
  "ठीक": "theek", "खर्च": "kharch", "क्या": "kya", "को": "ko", "एक": "ek", "आप": "aap", "हो": "ho",
  "हुई": "hui", "हटा": "hata", "साथ": "saath", "सदस्यों": "sadasyon", "सदस्य": "sadasya", "सच": "sach",
  "संख्या": "sankhya", "शायद": "shayad", "लीजिए": "lijiye", "रिकॉर्ड": "record", "बैंक": "bank", "बाद": "baad",
  "बटन": "button", "पास": "paas", "ने": "ne", "नई": "nayi", "दोबारा": "dobara", "दी": "di", "दिया": "diya",
  "था": "tha", "जैसे": "jaise", "जी": "ji", "गया": "gaya", "गई": "gayi", "कुछ": "kuch", "किसी": "kisi",
  "किसके": "kiske", "कितने": "kitne", "कार्यवाही": "karyavahi", "कहीं": "kahin", "करने": "karne", "कर": "kar",
  "और": "aur", "उपलब्ध": "uplabdh", "इनकी": "inki", "आपने": "aapne", "आपकी": "aapki", "आपका": "aapka",
  "आए": "aaye", "अंतर": "antar", "होना": "hona", "हटाया": "hataya", "हाज़िर": "haazir", "हटाने": "hatane",
  "हटाई": "hatayi", "स्वीकृत": "sweekrit", "सौ": "sau", "सुनाई": "sunayi", "सुनाइए": "sunaiye",
  "सुधार": "sudhaar", "सिर्फ़": "sirf", "सारी": "saari", "समझ": "samajh", "सबकी": "sabki", "वैसे": "vaise",
  "वाली": "wali", "वापस": "wapas", "लेन": "len", "रहे": "rahe", "रजिस्टर": "register", "मेल": "mel",
  "मिल": "mil", "बोलती": "bolti", "बैलेंस": "balance", "बदलना": "badalna", "बंद": "band", "बचे": "bache",
  "पासबुक": "passbook", "पढ़कर": "padhkar", "पढ़": "padh", "नीचे": "neeche", "निर्णय": "nirnay", "नया": "naya",
  "नमस्ते": "namaste", "नए": "naye", "दो": "do", "देन": "den", "दिनांक": "dinank", "दिए": "diye", "दर्ज": "darj",
  "दबाकर": "dabakar", "दबाइए": "dabaiye", "थे": "the", "थीं": "thin", "तुरंत": "turant", "तक": "tak",
  "ज़्यादा": "zyada", "ज़ोर": "zor", "जिसे": "jise", "जाँचिए": "jaanchiye", "जाँच": "jaanch", "चुकी": "chuki",
  "ग्राम": "gram", "गैरहाज़िर": "gairhaazir", "गलत": "galat", "गए": "gaye", "खाते": "khaate", "खाता": "khaata",
  "खत्म": "khatam", "किया": "kiya", "किए": "kiye", "काग़ज़ी": "kaagzi", "काग़ज़": "kaagaz", "करें": "karein",
  "करूँ": "karoon", "कम": "kam", "उपस्थित": "upasthit", "उन्हें": "unhe", "उनकी": "unki", "उनका": "unka",
  "इन्हें": "inhe", "इनमें": "inmein", "आया": "aaya", "आपको": "aapko", "आधिकारिक": "aadhikarik",
  "आख़िरी": "aakhiri", "अनुपस्थित": "anupasthit",
  // words in the demo meeting's spoken lines
  "आई": "aayi", "हटाओ": "hatao", "सबने": "sabne", "बताओ": "batao",
  // group name, month names in dates
  "लक्ष्मी": "Lakshmi", "महिला": "Mahila", "स्वयं": "Swayam", "सहायता": "Sahayata",
  "जनवरी": "January", "फ़रवरी": "February", "फरवरी": "February", "मार्च": "March", "अप्रैल": "April", "मई": "May",
  "जून": "June", "जुलाई": "July", "अगस्त": "August", "सितंबर": "September", "अक्टूबर": "October",
  "नवंबर": "November", "दिसंबर": "December",
};

// ---------- rule-based fallback ----------
const VOWELS = { "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऑ": "o" };
const MATRAS = { "ा": "aa", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o" };
const CONS = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v",
  "श": "sh", "ष": "sh", "स": "s", "ह": "h", "क़": "q", "ख़": "kh", "ग़": "g", "ज़": "z", "ड़": "d", "ढ़": "dh", "फ़": "f",
};
const NUKTA = { "क": "क़", "ख": "ख़", "ग": "ग़", "ज": "ज़", "ड": "ड़", "ढ": "ढ़", "फ": "फ़" };

function byRule(word) {
  const ch = [...word.normalize("NFC")];
  let out = "";
  for (let i = 0; i < ch.length; i++) {
    let c = ch[i];
    if (ch[i + 1] === "़" && NUKTA[c]) { c = NUKTA[c]; i++; }
    if (CONS[c]) {
      out += CONS[c];
      const n = ch[i + 1];
      if (n === "्") { i++; continue; }
      if (MATRAS[n]) { out += n === "ा" && i + 2 >= ch.length ? "a" : MATRAS[n]; i++; continue; } // final "aa" is written "a": Geeta, Radha
      // inherent vowel: dropped at the end of a word ("कमल" → "kamal"), and after a long syllable
      // when the next consonant carries its own vowel ("रामपुर" → "raampur")
      const last = i + 1 >= ch.length;
      const afterVowel = i > 0 && (MATRAS[ch[i - 1]] || VOWELS[ch[i - 1]]);
      const nextVoiced = CONS[ch[i + 1]] && MATRAS[ch[i + 2]];
      if (!last && !(afterVowel && nextVoiced)) out += "a";
      continue;
    }
    if (VOWELS[c]) { out += VOWELS[c]; continue; }
    if (c === "ं" || c === "ँ") { out += "n"; continue; }
    if (c === "ः") { out += "h"; continue; }
    if (c >= "०" && c <= "९") { out += String(c.charCodeAt(0) - 0x966); continue; }
    out += c;
  }
  return out;
}

/** Is this Devanagari word in the hand-written list? (The tests use this to catch new template words.) */
export const known = (w) => Object.hasOwn(WORDS, w);

/**
 * Convert Devanagari in `text` to Latin-script Hinglish. `names` maps Devanagari member names
 * (and their spoken variants) to the Latin names from the group, e.g. { "गीता": "Geeta" }.
 */
export function toLatin(text, names = {}) {
  let s = String(text).replace(/[ऀ-ॿ]+/g, (w) => {
    const clean = w.replace(/[।॥]/g, "");
    const tail = w.slice(clean.length).replace(/।/g, ".").replace(/॥/g, ".");
    const latin = names[clean] ?? WORDS[clean] ?? byRule(clean);
    return latin + tail;
  });
  s = s.replace(/।/g, ".").replace(/ \./g, ".");
  // sentence case: capital after the start, a full stop, or a question mark
  return s.replace(/(^|[.?!]\s+|\n\s*)([a-z])/g, (_, p, c) => p + c.toUpperCase());
}
