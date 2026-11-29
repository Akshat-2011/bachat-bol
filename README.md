# Bachat Bol · बचत बोल

**The savings-group meeting that keeps its own books.**

In a self-help group (SHG), women pool savings and lend to each other. Every rupee is said aloud in the meeting, but one person writes it into several books by hand, and most members can't read those books. Bachat Bol listens to the meeting instead:

1. The bookkeeper says each entry the way she already announces it: *"गीता ने 100 बचत, 500 किस्त और 50 ब्याज दिया"*.
2. The app **reads every entry back aloud**. Any member can object (*"नहीं, ब्याज 40 था"*), and the entry is fixed and the correction logged.
3. She counts the cash box. The app says what the books expect and **names the entries to recheck** if the two don't match (*"पुष्पा, किस्त 1,000 रुपये, कहीं 100 तो नहीं?"*).
4. At the end of the meeting it produces passbook lines, **each woman's balance as a spoken note**, and the minutes. The paper register stays the official record.

**Live demo:** https://akshat-2011.github.io/bachat-bol/ (works in Chrome; tap the example phrases if you don't want to use the mic)

## Run it with Docker (no keys needed)

```bash
git clone https://github.com/Akshat-2011/bachat-bol.git
cd bachat-bol
docker compose up --build   # http://localhost:3000
```

No `.env` file is needed: the app starts on its built-in speech rules. To try Claude mode, copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`; without it, Claude mode simply reports that the key isn't set. Use `HOST_PORT=8080 docker compose up` if port 3000 is taken.

## Run it locally with Node (no keys needed)

Requires Node 18+ and Chrome or Edge (for in-browser speech recognition).

```bash
git clone https://github.com/Akshat-2011/bachat-bol.git
cd bachat-bol
npm install
npm start        # http://localhost:3000
npm test         # parser + ledger tests
```

Allow the microphone and say *"मीटिंग शुरू"*, or tap the phrases under **Try saying** to run the whole demo meeting without speaking.

## Design: the AI hears, the code counts

```
mic ─▶ Web Speech API (hi-IN) ─▶ text ─▶ parser ─▶ actions ─▶ ledger.js ─▶ read-back (speechSynthesis)
                                          │                    │
                          built-in rules (default)      all arithmetic: balances, expected cash,
                          or Claude, if a key is set    reconciliation hints, passbook, minutes
```

- **`public/js/parse.js`** turns speech into actions like `{type: "entry", member_id: "geeta", kind: "repayment", amount: 500}`. It handles Hindi in Devanagari, Hinglish and English, spoken numbers ("dhai hazaar", "do sau pachaas", "100-100"), several entries in one sentence, absences, "everyone else paid 100", objections and undo.
- **`public/js/ledger.js`** does every calculation in plain, tested code. A language model never adds up money.
- **Optional Claude mode:** set `ANTHROPIC_API_KEY` (see `.env.example`) and `server.js` uses Claude (`claude-opus-5-5`) to understand messier speech. It returns the same action format, and the app falls back to the built-in rules if a call fails.
- The app runs entirely in the browser, so it can be hosted as a static site. The meeting is kept only in that browser's storage.

## What it checks for

- a repayment larger than the member's outstanding loan
- the same member's saving written twice
- an entry for a member marked absent (she is marked present again)
- a loan larger than the cash the books say is in the box
- a cash-count mismatch, with suggested causes: an entry recorded but not paid, a slipped zero (1,000 vs 100), a duplicate, or a saving that was paid but never said aloud

## Known limits

- Browser speech recognition struggles in a noisy room with several people talking. The bookkeeper is the main speaker, every entry is read back, and there is a text box.
- One demo group, one device, no accounts. A real deployment needs the group's roster and opening balances from its register.
- Hindi voice quality depends on the voices installed on the device.

The product reasoning is in [IDEA.md](IDEA.md). The pitch deck is in [pitch/](pitch/).
