# CLAUDE.md

@AGENTS.md

The hard rules and layout above apply in full. The notes below are things that are easy to get wrong in this repo.

## Keep these in sync

- **The demo meeting exists in three places:** `DEMO_LINES` in `public/js/demo.js` (the "Try saying" buttons and `#selftest`; `DEMO_LINES_HINGLISH` beside it is the same meeting in Latin script, shown when Hinglish is selected, and a parser test checks each pair parses alike), `DEMO` in `test/ledger.test.mjs`, and the story in `pitch/demo-script.md` and `pitch/deck.html` (slide 6). Changing a line or an amount means updating all three, plus the expected totals in the tests. `pitch/Bachat-Bol-pitch.pdf` is an export of `deck.html`; it isn't rebuilt automatically, so it goes stale when the deck changes.
- **The demo story is deliberate.** The read-back catches what members can hear (a duplicate saving, a wrong interest amount). The cash count catches what no read-back can: money announced but never handed over ("अनीता ने बचत नहीं दी"). Don't make the cash count catch something the read-back should have caught.
- **Saved state:** the app keeps the meeting in `localStorage` under `STORE` in `app.js`. If the demo group or the state shape changes, bump the key (`bachatbol.v2` → `v3`) so old browsers don't load stale data.

## The passbook

- The live passbook follows a paper SHG member passbook: one line per member for today, with saving, total saving, loan taken, installment, interest, fine, paid today, loan balance. All values come from `livePassbook()` in `ledger.js`; `app.js` only lays them out.
- Interest is group income. It never adds to a member's savings and never reduces her loan; only an installment does.
- A loan balance is shown as a positive amount owed (in red), never as a negative number.
- "Available to lend" is cash box + bank balance (`totals().available_to_lend`). Savings, installments, interest and fines raise it; loans and expenses lower it.

## Speech in and out

- **Hinglish mode changes the script on screen, not the voice.** `show()` in `app.js` runs displayed text through `toLatin()` (`public/js/script.js`); `speak()` always gets the Devanagari. A new Hindi word in a read-back or minutes template needs a Hinglish spelling in `WORDS`, or `test/script.test.mjs` fails.
- **Use `stopSpeaking()`, never `speechSynthesis.cancel()` directly.** `speak()` numbers each read-back so callbacks from an interrupted one are ignored. Chrome fires `onend`/`onerror` for cancelled utterances; without the guard, an interrupted read-back starts the mic, which cuts off the next read-back.
- Long read-backs are split into sentences because Chrome stops a single utterance after about 15 seconds.
- The recogniser restarts when Chrome ends a session early, with a pause and a limit of three quick restarts. Don't remove the limit: a tight restart loop pins the CPU.
- **Chromium and Brave on Linux can't use Google's speech service** (`network` error), and often have no Hindi voice. Test voice in Google Chrome. Open `http://localhost:3000/?debug` to log recogniser and speech events on screen and in the server terminal (`[mic debug]` lines carry event names and word counts, never the words).

## Checking changes without a microphone

- `npm test` covers the parser and the ledger. Run it before every commit.
- Headless run of the full demo: start the server, then
  `chromium --headless=new --virtual-time-budget=20000 --dump-dom "http://localhost:3000/#selftest"` and look for `data-selftest="done"`. Use `--screenshot` with `--window-size=1440,900` (laptop, two columns) and `375,2600` (phone) to check layout. A run occasionally finishes without the marker; rerun before assuming a bug.
- To test speech timing, load a mock before `app.js`. `window.speechSynthesis` is a read-only getter, so install the mock with `Object.defineProperty(window, "speechSynthesis", { configurable: true, value: ... })`; plain assignment is silently ignored.

## Editing

- `style.css` has the same selector text inside media queries (for example `.pb-scroll` inside the wide-screen block). Check that a find-and-replace anchor is unique before rewriting a block.
- Work on a branch and open a pull request. GitHub Pages deploys `public/` from `main`, so the live site only changes on merge.
