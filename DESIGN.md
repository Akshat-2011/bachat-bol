---
name: Bachat Bol
description: The SHG meeting printed on indigo-dyed cotton; the indigo shell carries the voice, an undyed cotton page carries the money.
colors:
  indigo: "#1f2d5c"
  indigo-2: "#172347"
  indigo-3: "#2b3b72"
  cotton: "#f4efe4"
  cotton-2: "#c2cbee"
  thread: "#ddd4c2"
  run: "#ebe3d2"
  ink: "#1b2448"
  ink-2: "#555a70"
  madder: "#c25b3a"
  madder-ink: "#a3402a"
  madder-light: "#f0a58c"
  marigold: "#e9b949"
  marigold-wash: "#f6dfa0"
  leaf: "#2d6a4f"
  leaf-light: "#8fd1ad"
typography:
  display:
    fontFamily: "Anek Devanagari, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Anek Devanagari, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  readback:
    fontFamily: "Anek Devanagari, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.4
  title:
    fontFamily: "Anek Devanagari, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: 1.3
  member-name:
    fontFamily: "Anek Devanagari, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "Anek Devanagari, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "lnum, tnum"
  label:
    fontFamily: "Anek Devanagari, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.12em"
  figure-hero:
    fontFamily: "BB Figures, Hind, Anek Devanagari, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: 1.05
    fontFeature: "lnum, tnum"
  figure-large:
    fontFamily: "BB Figures, Hind, Anek Devanagari, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.2
    fontFeature: "lnum, tnum"
  figure-table:
    fontFamily: "BB Figures, Hind, Anek Devanagari, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.3
    fontFeature: "lnum, tnum"
rounded:
  r: "10px"
  pill: "999px"
  round: "50%"
spacing:
  hair: "2px"
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
components:
  mic:
    backgroundColor: "{colors.madder}"
    textColor: "{colors.cotton}"
    rounded: "{rounded.round}"
    size: "96px"
  mic-listening:
    backgroundColor: "{colors.marigold}"
    textColor: "{colors.ink}"
    rounded: "{rounded.round}"
    size: "96px"
  readback-card:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.cotton}"
    typography: "{typography.readback}"
    rounded: "{rounded.r}"
    padding: "16px 18px"
  passbook-page:
    backgroundColor: "{colors.cotton}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r}"
  passbook-row-touched:
    backgroundColor: "{colors.marigold-wash}"
    textColor: "{colors.ink}"
  passbook-cell-carried:
    backgroundColor: "{colors.run}"
    textColor: "{colors.ink}"
    typography: "{typography.figure-table}"
  tally-cell:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.cotton}"
    typography: "{typography.figure-large}"
    padding: "10px 14px"
  tally-cell-expected:
    backgroundColor: "{colors.cotton}"
    textColor: "{colors.ink}"
    typography: "{typography.figure-large}"
    padding: "10px 14px"
  button-on-indigo:
    backgroundColor: "{colors.cotton}"
    textColor: "{colors.ink}"
    rounded: "{rounded.r}"
    padding: "10px 20px"
  button-on-indigo-hover:
    backgroundColor: "{colors.marigold}"
    textColor: "{colors.ink}"
  button-on-cotton:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.cotton}"
    rounded: "{rounded.r}"
    padding: "10px 20px"
  button-on-cotton-hover:
    backgroundColor: "{colors.madder-ink}"
    textColor: "{colors.cotton}"
  button-primary:
    backgroundColor: "{colors.madder-ink}"
    textColor: "{colors.cotton}"
    rounded: "{rounded.r}"
    padding: "13px 22px"
  button-primary-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.cotton}"
  input-typed:
    backgroundColor: "{colors.indigo-2}"
    textColor: "{colors.cotton}"
    rounded: "{rounded.r}"
    padding: "11px 14px"
  lang-toggle:
    backgroundColor: "{colors.indigo-2}"
    textColor: "{colors.cotton-2}"
    rounded: "{rounded.pill}"
    padding: "4px"
  lang-toggle-on:
    backgroundColor: "{colors.cotton}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "6px 16px"
  chip-demo:
    backgroundColor: "transparent"
    textColor: "{colors.cotton}"
    rounded: "{rounded.pill}"
    padding: "5px 14px 5px 10px"
  chip-demo-hover:
    backgroundColor: "{colors.indigo-3}"
    textColor: "{colors.cotton}"
---

# Design System: Bachat Bol

## Overview

**Creative North Star: "The Meeting Printed on Indigo-Dyed Cotton"**

The screen is two cloths. A deep indigo shell carries the voice: the masthead, the cash tally, the mic, the transcript and the read-back. An undyed cotton page carries the money: the passbook and the minutes, printed in indigo ink like a paper SHG member passbook. Everything the room hears happens on indigo; everything the books record lands on cotton. A single strip of block-printed booti (a four-petal marigold flower between two dots, with a madder centre) runs under the masthead and is the only ornament.

Density is generous rather than ruled: roomy passbook rows (13px cell padding at 18px figures), a 2px-seam tally grid, one large read-back card. The system replaces a dense ruled-almanac look and refuses the white-card fintech default; there is one colour scheme, indigo shell and cotton page, with no light/dark switch.

Marigold is the live dye. When an entry is read back, it appears as a marigold-bordered card on indigo and, at the same moment, the matching passbook line washes marigold on cotton while its changed cells press in like a block print settling. That double dyeing is the signature move.

**Key Characteristics:**
- Two surfaces only: indigo shell (voice) and cotton page (money). No nested boxes.
- One live colour, marigold, shown in two places at once for the current entry.
- Money direction is coloured: leaf for money in, madder for money out and amounts owed.
- One family (Anek Devanagari) for everything worded; Hind lining figures for every amount.
- Soft 10px corners, hairline seams, soft drop shadows on the two objects that float (mic, passbook).
- A single SVG block-print strip as the only ornament; no raster imagery.

## Colors

Natural-dye inks on cloth: indigo, undyed cotton, madder red, haldi marigold and leaf green, each with a variant tuned for the surface it sits on.

### Primary
- **Indigo** (`indigo`): the dyed shell. Page background, masthead, tally cells, read-back card fill. Also the browser `theme-color`.
- **Deep Indigo** (`indigo-2`): seams and wells. The 2px gaps of the tally grid, the block-print strip ground, the language toggle track, the typed-entry field.
- **Raised Indigo** (`indigo-3`): hairlines and lifted states on indigo. Input border, chip border, section rules, scrollbar thumb, chip hover fill.

### Secondary
- **Madder** (`madder`): the mic at rest, and the centre dot of each booti in the strip.
- **Madder Ink** (`madder-ink`): madder as text and fills on cotton. Loan taken and loan balance figures, struck-through old amounts, "Removed", the primary "Start next meeting" button, hover on ink buttons, and the 2px dashed outline on passbook cells that a short or extra cash count asks the room to recheck (never marigold, which means "being read back now").
- **Light Madder** (`madder-light`): money out on indigo. The "Money out" figure, the downward delta pill, the "off" cash-count banner (2px border, the difference at figure-large size, and how many passbook entries are marked). A count made before the books changed drops to a quiet deep-indigo note asking for a recount.

### Tertiary
- **Marigold** (`marigold`): the live dye. The read-back card border, the listening mic and its ripples, the interim transcript and input caret. It also marks interaction affordances (focus ring, text selection, Send-button hover, chip hover border, link hover, checkbox accent) and a handful of small printed accents (the block-print strip, demo-chip numerals, the disclosure triangle, the Devanagari name in the masthead, the language-switch note in the log).
- **Marigold Wash** (`marigold-wash`): the touched passbook row. The only marigold that fills a surface on cotton.
- **Leaf** (`leaf`): money in on cotton. Saving, installment, interest and fine figures when non-zero; corrected amounts.
- **Light Leaf** (`leaf-light`): money in on indigo. The "Money in" figure, the upward delta pill, the "matches" cash-count banner.

### Neutral
- **Undyed Cotton** (`cotton`): the passbook and minutes page, primary text on indigo, the "Box should hold" tally cell, the selected language segment, the Send button.
- **Indigo-Tinted Cotton** (`cotton-2`): secondary text on indigo (tally labels, group line, earlier transcript lines, footer).
- **Indigo Ink** (`ink`): all text on cotton; heavy 2px rules under the passbook header and above its total; ink buttons on cotton.
- **Faded Ink** (`ink-2`): secondary text on cotton (column heads, passbook subtitle, "Absent", kind words in corrections). Zero cells use it at regular weight, so empty entries recede against the bold figures while staying above 4.5:1.
- **Thread** (`thread`): hairline rules between passbook rows and above the corrections list.
- **Carried Forward** (`run`): the ground of running-balance columns (Total saving, Loan balance), like the shaded columns of a paper passbook.

### Named Rules
**The Two Cloths Rule.** Voice lives on indigo, money lives on cotton. A new panel picks one; it never introduces a third surface colour or a white card.

**The Live Dye Rule.** Marigold as a border or fill means "this is the entry being heard now." Only the newest read-back card (and only when it answers something said, never a greeting or note), the passbook rows that read-back changed (one entry, so usually one row; "everyone else paid 100" washes every row it wrote) and the listening mic carry it as a surface or frame. Everywhere else marigold stays at accent scale (rings, carets, numerals, a 2px hover border).

**The Direction Rule.** Money in is leaf, money out and money owed is madder, on either cloth, using the variant tuned for that cloth. A loan balance is a positive amount in madder, never a negative number.

## Typography

**Display Font:** Anek Devanagari, variable 400-800 (with Noto Sans Devanagari, system-ui)
**Figure Font:** Hind 400/600/700, reached through "BB Figures", a face that maps only Hind's digits, comma, period and rupee sign (with Anek Devanagari, system-ui)

**Character:** Anek is a wide, friendly Devanagari-first sans that carries both scripts at one voice, so a Devanagari name and its Hinglish transliteration look like the same word. Hind supplies sturdy lining figures; because "BB Figures" sits first in the figure stack, digits inside Devanagari or Latin text still render as Hind numerals. Body text is set with lining tabular numerals globally.

### Hierarchy
- **Display** (800, 32px, 1.1, -0.015em): the app name in the masthead; the Devanagari name beside it drops to 600 in marigold. 26px under 520px.
- **Headline** (800, 26px, 1.1, -0.01em): "Passbook"; "Minutes" uses the same at 24px.
- **Read-back** (600, 22px, 1.4): the newest read-back card. 19px under 520px.
- **Member name** (600, 20px, 1.25): row heads in the passbook. 18px under 520px.
- **Title** (700, 19px, 1.3): the mic status line.
- **Body** (400, 17px, 1.5): transcript lines, typed entry, minutes (1.65 line height, 75ch measure).
- **Label** (700, 12-13px, 0.1-0.12em, uppercase): structural labels that name a block of figures: "Cash box", the passbook column groups (Savings, Loan), "Total", "Corrections", "Absent", the "Said:" prefix.
- **Figure hero** (36px, 1.05): "Available to lend". 30px under 520px.
- **Figure large** (700, 26px, 1.2): the four tally figures. 22px under 520px.
- **Figure table** (400, 18px, 1.3; 700 when non-zero or a carried balance): passbook cells. 16px under 520px.

### Named Rules
**The Script Rule.** UI labels are English. Spoken and member text (transcript, read-backs, names, minutes, demo chips) shows in Devanagari in Hindi mode and in Latin-script Hinglish in Hinglish mode; the voice always speaks Devanagari. Both scripts use the same Anek styles, so switching changes letters, never layout.

**The Lining Figures Rule.** Every amount is Hind lining, tabular, Indian-grouped (1,500), whatever script surrounds it.

## Layout

A single screen. The masthead (name, group and meeting line, language toggle) sits on indigo over the 20px block-print strip. Content is capped at 1480px with 32px side padding and a 24px gap.

From 1000px up, a two-column grid: a left column of 380-460px holding the cash tally and then the voice loop, and a right column holding the passbook, which is sticky at 20px from the top and fills the viewport height (100vh minus 40px), scrolling internally. Minutes and the footer span both columns below.

Under 1000px the columns stack (cash, voice loop, passbook, minutes, footer) with 16px padding and a 20px gap; the passbook scrolls inside a 75vh window. Under 520px the passbook's right edge fades out over 36px to signal horizontal scroll, the member column stays sticky on the left, and cell padding tightens to 10px by 8px.

Spacing uses a 2/4/8/12/16/24/32px rhythm. The transcript log is newest first, its bottom 48px faded by a mask, and grows to fill the space left beside the passbook.

## Elevation & Depth

Mostly flat cloth; depth comes from the two-cloth contrast more than from shadow. Two objects lift: the mic, as a thing to press, and the passbook page, as a sheet laid on the indigo. Within surfaces, separation is by 2px indigo-2 seams (tally) and thread hairlines (passbook), never by nested boxes or inner shadows.

### Shadow Vocabulary
- **Mic lift** (`box-shadow: 0 10px 24px -10px rgb(0 0 0 / 0.55)`): the mic only.
- **Page lift** (`box-shadow: 0 24px 48px -24px rgb(0 0 0 / 0.6)`): the passbook page only; removed in print.

### Named Rules
**The Laid Sheet Rule.** Only the passbook page and the mic cast a shadow. Cards, tallies, chips and buttons stay flat.

## Shapes

One corner radius, 10px, on every rectangle: tally grid, read-back card, passbook page, minutes page, buttons, input, cash-count banner. Pills (999px) for the language toggle, demo chips, the engine tag and the delta badge. Circles for the mic and the passbook play buttons. Borders are hairlines (1px raised indigo or thread), with 2px reserved for the read-back card's marigold frame and the passbook's ink header and total rules. The block-print strip is an inline SVG repeating every 28px; it is the only drawn ornament.

## Components

### Mic
Big and tactile; the one control the bookkeeper always looks for.
- **Shape:** 96px circle (80px under 520px), 40px mic glyph from an inline SVG path.
- **Rest:** madder fill, cotton glyph, mic lift shadow. Hover deepens slightly; press scales to 0.95.
- **Listening:** marigold fill, ink glyph, two marigold 3px rings rippling outward (1.6s, staggered 0.8s). Reduced motion replaces the ripples with a 4px marigold outline.
- **Busy:** 55% opacity with a wait cursor.
- **Closed:** after "मीटिंग खत्म" the mic rests in raised indigo with a cotton-2 glyph and no lift, and the typed field and Send dim to 50%, until "Start next meeting". The closing read-back then scrolls the minutes into view.

### Read-back card (signature)
- **Style:** the newest turn's read-back of something said (not the greeting or a note) on indigo, framed by a 2px marigold border, 10px radius, 16px by 18px padding, read-back type in cotton.
- **Entry:** fades in from 6px above over 0.5s. Earlier turns drop the frame and recede to cotton-2 body text; the line above each read-back carries an uppercase "Said:" prefix.
- **Notes:** language-switch notes sit between turns as a marigold uppercase label flanked by raised-indigo rules.

### Passbook (signature)
- **Page:** cotton, 10px radius, page lift. Header block with headline and a faded-ink subtitle.
- **Table:** right-aligned figure cells over thread hairlines; two-row header (column groups in tracked uppercase, then column names) with a 2px ink rule beneath, sticky to the top; sticky member-name column on the left; sticky "Total" footer above a 2px ink rule.
- **Cells:** carried-forward columns on the run ground; zeros shown as a faded dash (or "0" for carried balances); money in in leaf, loans and balances in madder ink, both bold.
- **Touched row:** the members changed by the current entry wash marigold, sticky name cell included; each changed cell plays a 0.55s press (from 1.18 scale and 20% opacity to rest).
- **Corrections:** below the table, a labelled list: name, kind, the old amount struck through with a 2px madder line, an arrow, then the new amount in leaf or "Removed" in madder caps.
- **Play buttons:** after the meeting closes, a 30px ink circle with a cotton play triangle before each name; hover turns madder ink.

### Cash tally
- **Style:** a 2 by 2 grid of indigo cells separated by 2px deep-indigo seams, 10px outer radius. Each cell is a small cotton-2 label over a large figure: opening cash in cotton, money in in light leaf, money out in light madder. "Box should hold" inverts to a cotton cell with ink text.
- **Available to lend:** a hero figure with a delta pill (light leaf up, light madder down, ink text) that drops in from 6px above over 0.6s, and a cotton-2 split line (box plus bank).
- **Cash count:** a 10px-radius banner tinted 20% light leaf ("matches") or 20% light madder ("off") into indigo, text in the same light colour.

### Buttons
- **Shape:** 10px radius, weight 700, no border.
- **On indigo:** cotton fill, ink text (Send); hover to marigold.
- **On cotton:** ink fill, cotton text (Copy, Print); hover to madder ink.
- **Primary:** madder-ink fill, cotton text, 13px by 22px (Start next meeting); hover to ink.
- **Link:** cotton-2 underlined text with 3px offset; hover marigold (Reset demo).
- **Focus:** every control gets a 2px marigold outline at 2px offset (5px on the mic).

### Chips (demo lines)
- **Style:** transparent pills with a 1px raised-indigo border, cotton text, each prefixed by its order number in marigold figures (700, 12px).
- **Hover:** raised-indigo fill and marigold border.

### Inputs / Fields
- **Style:** deep-indigo fill, 1px raised-indigo border, 10px radius, 11px by 14px padding, body size, marigold caret, cotton-2 placeholder.
- **Focus:** border turns marigold, outline sits flush.

### Navigation
- **Language toggle:** a pill track in deep indigo with two segments; the selected one is a cotton pill with ink text, the other cotton-2 text that brightens to cotton on hover. It is the only navigation; there are no other routes.

## Do's and Don'ts

### Do:
- **Do** put every new panel on one of the two cloths: indigo (`#1f2d5c`) for voice and status, cotton (`#f4efe4`) for records and money.
- **Do** dye the current entry marigold in both places at once: the 2px read-back frame and the passbook row wash (`#f6dfa0`).
- **Do** colour amounts by direction with the variant for the surface: leaf / light leaf for money in, madder ink / light madder for money out and owed.
- **Do** set every amount in Hind lining tabular figures through the "BB Figures" stack, with Indian grouping.
- **Do** keep one 10px corner radius for rectangles and pills for toggles, chips and badges.
- **Do** give every animation a reduced-motion fallback that keeps the state visible (the listening mic keeps a static marigold outline).

### Don't:
- **Don't** add white cards, nested boxes or a third surface colour; separation is seams and hairlines.
- **Don't** use marigold as a frame or fill for anything that is not the live entry, the touched row or the listening mic.
- **Don't** show a loan balance as a negative number or in green.
- **Don't** add raster images, illustrations or a second ornament; the SVG block-print strip is the only decoration.
- **Don't** add shadows beyond the mic lift and the page lift.
- **Don't** add bilingual labels; UI labels are English and only spoken and member text switches script.
