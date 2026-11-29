# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Primary audience for the current UI: hackathon judges (Scaler x Wispr)** watching a laptop demo on a large screen. They read the screen in English and watch the passbook fill in as entries are spoken.
- **The product's real user:** the one literate bookkeeper of a women's self-help group (SHG) in India, running a weekly or monthly meeting with cash and paper passbooks, hands busy. Members, most of whom can't read, listen to every entry read back aloud and object by voice.

## Product Purpose
Voice-first bookkeeping for SHG meetings. The bookkeeper speaks each entry as she already announces it; the app reads it back, members correct it by voice, the cash box is reconciled against the books, and the meeting ends with passbook lines, each member's balance as a spoken note, and minutes. Success in the demo: a judge understands within seconds that speech becomes trustworthy, checked ledger entries.

## Positioning
The AI only hears; plain tested code does every rupee of arithmetic. The spoken read-back is the trust mechanism for members who can't read, and the cash count catches money announced but never handed over, which no read-back can.

## Operating Context
A meeting in a shared room: savings, loan installments, interest, fines, new loans, absences, "everyone else paid 100". Each entry is read back; objections ("नहीं, ब्याज 40 था") fix it and log a correction. Then the cash count, then close. The paper passbook and register remain the official record.

## Capabilities and Constraints
- Static ES modules, no build step, no frontend framework; deployed to GitHub Pages from `public/`.
- Must work offline and with no keys: **no CDN assets**; fonts are self-hosted in `public/fonts`.
- Chrome Web Speech API (`hi-IN`, `en-IN`) for input, `speechSynthesis` for read-back.
- **UI labels are English only** (no bilingual Hindi/English labels). In Hindi mode the transcript, read-backs, names and minutes show in Devanagari; in Hinglish mode all of them show in Latin script (`public/js/script.js`). Spoken read-backs are always Devanagari Hindi.
- One demo group of 8 members, one device, state in `localStorage`.

## Brand Commitments
- Name: Bachat Bol (बचत बोल).
- **The live passbook keeps the feel of a real paper SHG member passbook.**

## Evidence on Hand
- Demo meeting script: `pitch/demo-script.md`; pitch deck `pitch/deck.html`.
- Group size figures in `IDEA.md` (10.13 crore members, 94.40 lakh SHGs). No testimonials, pilots or users exist; don't invent them.

## Product Principles
1. Every entry is heard back; nothing is silent.
2. Corrections are visible and logged, never overwritten.
3. The machine listens; the ledger counts.
4. Paper stays the official record; the app is a spoken second check.

## Accessibility & Inclusion
Large, high-contrast numerals; amounts in Indian digit grouping (1,500). Respect reduced motion. Members who can't read are served by voice, not by the screen.
