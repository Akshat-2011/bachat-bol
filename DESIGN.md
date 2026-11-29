---
name: Bachat Bol
description: The SHG meeting printed like a household panchang, in two inks on newsprint cream.
colors:
  newsprint-cream: "#f3ecdc"
  ruled-sheet: "#faf5e9"
  almanac-black: "#1a1612"
  ink-secondary: "#4d4237"
  madder: "#8a2b1f"
  madder-ink: "#fbf3e4"
  leaf-green: "#2e6a4a"
  turmeric-wash: "#f1d78f"
  fine-rule: "#cdbf9f"
  carried-forward: "#ebe2cc"
typography:
  display:
    fontFamily: "Rozha One, Tiro Devanagari Hindi, Georgia, serif"
    fontSize: "34px"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0.005em"
  spoken:
    fontFamily: "BB Figures, Tiro Devanagari Hindi, Noto Serif Devanagari, Georgia, serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "lnum"
  figure-large:
    fontFamily: "Hind, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.1
    fontFeature: "lnum, tnum"
  figure:
    fontFamily: "Hind, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.25
    fontFeature: "lnum, tnum"
  table:
    fontFamily: "Hind, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "lnum, tnum"
  body:
    fontFamily: "Hind, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "lnum, tnum"
  label:
    fontFamily: "Hind, Noto Sans Devanagari, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.14em"
rounded:
  none: "0px"
  round: "50%"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "20px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.madder}"
    textColor: "{colors.madder-ink}"
    rounded: "{rounded.none}"
    padding: "12px 20px"
  button-primary-hover:
    backgroundColor: "{colors.almanac-black}"
    textColor: "{colors.newsprint-cream}"
  button-ink:
    backgroundColor: "{colors.almanac-black}"
    textColor: "{colors.newsprint-cream}"
    rounded: "{rounded.none}"
    padding: "8px 18px"
  button-ink-hover:
    backgroundColor: "{colors.madder}"
    textColor: "{colors.madder-ink}"
  mic-button:
    backgroundColor: "{colors.madder}"
    textColor: "{colors.madder-ink}"
    rounded: "{rounded.round}"
    size: "76px"
  mic-button-listening:
    backgroundColor: "{colors.almanac-black}"
    textColor: "{colors.newsprint-cream}"
  input-entry:
    backgroundColor: "{colors.ruled-sheet}"
    textColor: "{colors.almanac-black}"
    rounded: "{rounded.none}"
    padding: "10px 12px"
  ruled-box:
    backgroundColor: "{colors.ruled-sheet}"
    rounded: "{rounded.none}"
    padding: "12px 16px 14px"
  passbook-header-band:
    backgroundColor: "{colors.madder}"
    textColor: "{colors.madder-ink}"
    padding: "9px 14px"
  passbook-row-touched:
    backgroundColor: "{colors.turmeric-wash}"
    textColor: "{colors.almanac-black}"
  segmented-toggle-on:
    backgroundColor: "{colors.almanac-black}"
    textColor: "{colors.newsprint-cream}"
    padding: "5px 14px"
---

# Design System: Bachat Bol

## Overview

**Creative North Star: "The Household Panchang"**

The meeting is printed, not displayed. Every surface reads like a page of the almanac that hangs in an Indian kitchen: two inks (almanac black and madder) on newsprint cream, dense double-ruled tables, a title band between double madder rules. The screen should feel like a paper SHG passbook that keeps itself, because the product's binding commitment is that the live passbook keeps the feel of a real paper passbook.

Density is high and deliberate. Numbers are large, bold and tabular so a judge across the room can follow a cell changing. Hindi lives in the spoken layer (transcript, member names, read-backs, minutes) set in a Devanagari book face; English labels are small, tracked, upright sans. Colour beyond the two inks carries meaning only: green is money in, turmeric is the line being read back.

The world rejects the chat-bubbles-plus-dashboard-cards default: transcript entries are ruled lines with a printed label, not bubbles; containers are ruled boxes, not floating cards.

**Key Characteristics:**
- Two inks on newsprint: almanac black and madder, nothing decorative beyond them.
- Ruled, never floating: 1px cell rules, dotted fine rules, 4px double rules for boxes and bands.
- Square corners everywhere except the round mic and play buttons.
- No shadows; depth is a second ruled line or a tonal wash.
- Lining, tabular figures in every amount, in every face.
- Light by design; dark exists only when explicitly opted into.

## Colors

A two-ink print palette on cream, with two semantic washes that appear only when they mean something.

### Primary
- **Madder** (#8a2b1f): the second ink. Masthead title and its double rules, section headings, the passbook header band, box rules, the member column's right rule, money owed (loan taken, loan balance, money out), the mic button, the primary action, focus rings and text selection.
- **Madder Ink** (#fbf3e4): text set on madder (header band, mic, primary button, selection).

### Secondary
- **Leaf Green** (#2e6a4a): money in, and only money in. Savings, installments, interest and fines paid today; "Money in"; a cash count that matches; a correction's new value; a rising available-to-lend delta.

### Tertiary
- **Turmeric Wash** (#f1d78f): the line being read back. The touched passbook row, and (mixed 45% toward transparent) the latest read-back entry in the transcript. Never used as decoration.

### Neutral
- **Newsprint Cream** (#f3ecdc): the page ground.
- **Ruled Sheet** (#faf5e9): the inside of a ruled box, the passbook table and the entry field.
- **Almanac Black** (#1a1612): body text, table cell rules, the "Box should hold" reverse block, ink buttons and the active language segment.
- **Secondary Ink** (#4d4237): labels, column heads, what was said (versus what was read back), helper text. Zero cells use it mixed 70% toward the sheet.
- **Fine Rule** (#cdbf9f): dotted rules inside the tally and demo list, transcript separators, scrollbar thumbs.
- **Carried Forward** (#ebe2cc): the background of running-balance columns (total saving, loan balance) and chip hover.

### Named Rules
**The Two Inks Rule.** Structure is black or madder. If an element is neither text, rule, money in, nor the read-back line, it has no other colour to reach for.

**The Money Has a Colour Rule.** Green means money came in; madder means money went out or is owed. A loan balance is a positive amount in madder, never a negative number. Do not use either hue for anything that is not money or its state.

**The Turmeric Means Now Rule.** The turmeric wash marks only the line currently being read back. One row at a time; it moves on when the next entry lands.

**The Light Is the World Rule.** Newsprint is the only automatic theme; a projector demo must not recolour itself. Dark mode applies only under an explicit `data-theme="dark"`, with madder lifted to a low-chroma brick (#c47a6a), leaf to #7cc49b and turmeric darkened to #5a4718.

## Typography

**Display Font:** Rozha One (with Tiro Devanagari Hindi, Georgia)
**Spoken Font:** Tiro Devanagari Hindi, fronted by BB Figures (with Noto Serif Devanagari, Georgia)
**Body / Label / Figure Font:** Hind (with Noto Sans Devanagari, system-ui)

**Character:** A heavy, high-contrast almanac masthead face over a bookish Devanagari serif for everything spoken, and a plain, sturdy Indian sans for labels and every figure. All three are self-hosted woff2 split into Devanagari and Latin subsets; nothing loads from a CDN.

### Hierarchy
- **Display** (400, 34px, 1.1; 28px under 520px): the masthead name only, in madder, with the Devanagari name at 26px beside it.
- **Figure Large** (700, 32px, 1.1; 28px on phones): available to lend.
- **Figure** (700, 24px, 1.25; 21px on phones): the cash tally values.
- **Spoken** (400, 19px, 1.5; member names 20px, minutes 17px/1.65, demo lines 16px/1.4): transcript entries, member names in the passbook, corrections, minutes and the demo list. Minutes cap at 75ch.
- **Table** (400, 18px; 16px on phones): passbook cells, right-aligned, weight 700 when non-zero money.
- **Body** (400, 17px, 1.5): status line, entry field, buttons (600–700 weight).
- **Label** (700, 13px, 0.14em tracking, uppercase): box and section headings in madder. Smaller tracked uppercase variants (11–12px, 0.06–0.12em) carry transcript entry labels ("Said", "Read back"), passbook column groups, "Absent", "Removed" and the "Total" row head.

### Named Rules
**The Borrowed Figures Rule.** Tiro Devanagari Hindi has only old-style figures, so spoken text is set through the "BB Figures" face, which maps Hind's lining digits, comma, full stop and rupee sign (U+0030–0039, U+002C, U+002E, U+20B9) in front of Tiro. Every amount on screen is lining; the whole body also sets `lining-nums tabular-nums`.

**The English Labels, Hindi Voice Rule.** Labels are English in Hind; anything that is spoken or names a member is Hindi in the spoken face. Never set bilingual labels.

## Layout

A single meeting screen on a 1480px max-width page with 24px gutters (16px under 1000px). From 1000px up it is a two-column almanac spread: a 360–410px left column (cash box, then the transcript and controls) and the passbook filling the remaining width, sticky at 16px from the top and capped at the viewport height with its own scroll. Minutes and the footer span both columns beneath. Column gap is 28px, row gap 20px.

Below 1000px everything stacks in source order (cash box, transcript, passbook, minutes) with 16px gaps; the passbook scrolls inside a 75vh window with its member column and header sticky. Under 520px the transcript label moves above its text and passbook cells tighten to 8px 7px.

Spacing is tight and tabular rather than airy: 6–10px inside rule-separated rows, 12–16px inside boxes, 20–24px between regions.

## Elevation & Depth

Flat. There are no shadows anywhere. Depth is printed: a second ruled line (the box's outline offset 3px from its border; the passbook's 4px double rule), a reverse block (almanac black behind "Box should hold"), or a tonal wash (carried-forward columns, turmeric for the read-back line). Sticky table headers and footers sit on the opaque sheet colour with a 3px double rule as their edge.

### Named Rules
**The Printed Depth Rule.** If something needs to stand forward, rule it twice or wash it; never lift it with a shadow.

## Shapes

Square corners (0px) on every box, table, field, button and toggle. The only circles are tools for the voice: the 76px mic and the 30px passbook play buttons. Borders are the form language: 1px solid black cell rules, 1px dotted fine rules inside tallies and lists, 2px solid black above the transcript and below the passbook, 3px double rules under table heads and above totals, and 4px double madder rules framing the masthead and footer. The expand marker on the demo list is a small CSS-drawn madder triangle that rotates 90° when open.

## Components

### Buttons
Square, flat and inked.
- **Shape:** square corners (0px).
- **Primary:** madder with madder-ink text, 12px 20px, 700 weight at 17px. Used once per screen for the forward action ("Start next meeting").
- **Ink:** almanac black with cream text, 8px 18px, 600 weight ("Send", "Copy", "Print"). Hover swaps to madder.
- **Primary hover:** swaps to almanac black. Focus everywhere is a 2px madder outline at 2px offset.
- **Link:** unstyled secondary-ink text with an underline at 3px offset; hover turns madder ("Reset demo").

### Segmented Toggle
The language switch: a 1px black-ruled strip of two 15px/600 buttons, the active one reversed to black on cream.

### Ruled Box
The container. Ruled sheet inside a 1px madder border with a second 1px madder line 3px outside it, 4px margin. Headed by a madder tracked label with a 1px madder rule beneath. Used for the cash box and minutes.

### Cash Tally
A two-column definition grid with dotted fine rules between cells; labels 14px secondary ink, values 24px/700 figures (green for in, madder for out). "Box should hold" is a reverse block in almanac black. Below it, available to lend at 32px with a boxed delta (1px currentColor border, green up, madder down) that drops in once, and a cash-count result boxed in green when it matches or madder on an 8% madder wash when it doesn't.

### Inputs / Fields
- **Style:** ruled sheet, 1px almanac black border, square, 10px 12px, 17px; welded to its ink "Send" button with no gap. Caret in madder.
- **Focus:** 2px madder outline inset by 2px.
- **Checkbox:** native, 16px, accent madder.

### Transcript
Ruled entries, not bubbles. Each line is a two-column grid: an 82px tracked uppercase label ("Said" in secondary ink, "Read back" or "Problem" in madder) and the spoken text at 19px. What was said is in secondary ink; what was read back is full black. The newest read-back carries the turmeric wash.

### Mic Button
A 76px madder circle with an inline SVG mic. Pressing scales it to 0.95. Listening reverses it to black and sends two madder rings rippling out to 1.55× (1.6s, staggered 0.8s, transform and opacity only). Under reduced motion the rings are replaced by a static 4px madder outline.

### Live Passbook (signature)
The almanac table. A 4px double black frame around a ruled sheet; a madder header band with the tracked title and a subline. Two header rows (madder tracked group heads "Savings" and "Loan" over secondary-ink column heads), closed by a 3px double rule. Every cell has 1px black rules; the member column is sticky with a 2px madder rule on its right and names in the spoken face. Running-balance columns sit on the carried-forward wash. Non-zero money is bold green (in) or madder (owed); zeros fade to a dash. The total row is sticky at the bottom above a 3px double rule.

The line being read back is boxed like a festival day in the almanac: a madder double rule (2px madder, 2px turmeric, 2px madder) drawn as inset box-shadows on the row's cells, closing on the member name and the last cell, over a turmeric wash; it takes no layout space, so no row moves, and each cell whose value changed reprints once (0.7s fade, 5px drop and 2px blur clearing, ease-out-expo). Corrections follow beneath a 2px black rule: the old amount struck through in madder, the new one in green, removals marked in tracked madder caps.

## Do's and Don'ts

### Do:
- **Do** draw structure with rules: 1px black cells, dotted fine rules (#cdbf9f), 4px double rules for frames and bands.
- **Do** keep every amount in lining, tabular figures, Indian-grouped, with the rupee sign set through BB Figures in spoken text.
- **Do** colour money by direction: leaf green (#2e6a4a) in, madder (#8a2b1f) out or owed, shown as a positive number.
- **Do** mark the line being read back with the turmeric wash and a double madder outline, one line at a time.
- **Do** animate only transform, opacity and (for the reprint) filter, with cubic-bezier(0.16, 1, 0.3, 1), and drop or replace every animation under reduced motion.
- **Do** keep light newsprint as the only automatic theme; dark is opt-in via data-theme="dark".

### Don't:
- **Don't** use shadows, rounded cards, pills or chat bubbles; this world prints, it doesn't float.
- **Don't** round corners on anything but the mic and play buttons.
- **Don't** introduce a third ink or use green, madder or turmeric decoratively.
- **Don't** show a loan balance as a negative number.
- **Don't** set Hindi in Hind labels or English labels in the spoken face, and don't make labels bilingual.
- **Don't** load fonts or assets from a CDN; everything is self-hosted under public/fonts.
