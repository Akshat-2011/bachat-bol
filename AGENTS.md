# AGENTS.md

Guidance for AI coding agents working in this repository.

## What this is

Bachat Bol: voice-first bookkeeping for self-help group (SHG) meetings in India. The bookkeeper speaks entries, the app reads each one back aloud, members correct by voice, the cash box is reconciled, and the meeting ends with passbook lines, spoken balances and minutes. It is a hackathon prototype (Scaler x Wispr): **one core flow that works end to end**. Product reasoning is in [IDEA.md](IDEA.md).

## Layout

```
public/              static web app (also deployed to GitHub Pages as-is)
  index.html, style.css
  js/app.js          UI, speech in/out, persistence in localStorage
  js/parse.js        rule-based speech → actions parser
  js/ledger.js       all arithmetic, read-back text, reconciliation, passbook, minutes
  js/group.js        the demo group (8 members, opening balances)
server.js            optional Node server: serves public/, plus POST /api/parse (Claude) and GET /api/info
Dockerfile, compose.yaml   `docker compose up` runs server.js on :3000, no .env needed
test/                node:test suites for the parser and the ledger
pitch/               pitch deck source (deck.html) and PDF, demo-video script
.github/workflows/   GitHub Pages deploy of public/
```

## Commands

```bash
npm install
npm start      # http://localhost:3000
npm test       # must pass before every commit
docker compose up --build   # same app in a container (the submission requires this to work)
```

Open `http://localhost:3000/#selftest` to run the whole demo meeting in the browser with no audio. The page sets `data-selftest="done"` on `<body>` when it finishes, which makes it usable in headless checks.

## Hard rules

1. **Language models never do arithmetic.** Claude (or any model) only turns speech into actions. Totals, balances, expected cash and reconciliation are computed in `ledger.js` and covered by tests.
2. **Works with no keys and no server.** The browser parser is the default. Without `ANTHROPIC_API_KEY`, or on GitHub Pages where `/api/*` returns 404, everything still works. Never make a key required, and never commit `.env`.
3. **One action format.** `parse.js` and `claudeParse` in `server.js` return the same action shapes (documented at the top of `parse.js`). Change both together, along with the JSON schema in `server.js`.
4. **Every entry is read back.** The read-back is the trust mechanism for members who can't read. Don't add silent entries, and don't remove the read-back to save time.
5. **Corrections are logged, never overwritten silently.** Every change goes into `meeting.corrections`, and the minutes list them.
6. **Spoken text is plain Hindi.** No markdown or symbols in anything passed to `speak()`. Amounts are written as Indian-grouped digits ("1,500 रुपये").
7. **No build step and no frontend framework.** Plain ES modules that run in the browser and in Node tests. The only runtime dependency is `@anthropic-ai/sdk`, and it is loaded lazily, only in Claude mode.
8. **Paper stays the official record.** The app is a spoken second check, and the minutes say so. Don't present outputs as official bank documents.

## Parser notes

- Chrome's `hi-IN` recogniser returns Devanagari words with Western digits ("गीता ने 500 किस्त"). Hinglish comes through `en-IN` in Latin script. Add vocabulary for both.
- `normalize()` maps Devanagari digits, strips Indian thousands separators and splits into tokens. Match on tokens; `\b` does not work with Devanagari.
- Kinds are assigned to each amount by the nearest kind word, preferring a word right after the amount ("500 किस्त"). With no kind word, the default is saving.
- Absence ("नहीं आई") is checked before objections ("नहीं, 40 था"), because both contain "नहीं".
- A new parsing case needs a test in `test/parse.test.mjs`, and a new ledger rule needs one in `test/ledger.test.mjs`.

## Commits

Small and focused, with plain-English messages. Run `npm test` first.
