---
name: Ikrar Gempur Tirani
description: One engineer's drawing sheet. A framed field, a title block and numbered figures drawn in code.
colors:
  bg: "#0A0A0A"
  surface: "#141414"
  line: "#2A2A2A"
  fg: "#EDEDEA"
  muted: "#A3A39E"
  subtle: "#8A8A85"
  accent: "#FF5A1F"
  accent-ink: "#FF8A5C"
  on-accent: "#0A0A0A"
  bg-light: "#F6F5F0"
  surface-light: "#ECEBE5"
  line-light: "#D5D4CD"
  fg-light: "#0B0B0C"
  muted-light: "#55554F"
  subtle-light: "#64645E"
  accent-light: "#FF5A1F"
  accent-ink-light: "#A93509"
  on-accent-light: "#0A0A0A"
typography:
  display:
    fontFamily: "Geist Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 4.45vw, 4rem)"
    fontWeight: 500
    lineHeight: 0.98
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Geist Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 3.2vw, 2.75rem)"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  heading:
    fontFamily: "Geist Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  lead:
    fontFamily: "Geist Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.0625rem, 1.3vw, 1.25rem)"
    lineHeight: 1.5
  body:
    fontFamily: "Geist Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.6
  data:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.8125rem"
    lineHeight: 1.4
    letterSpacing: "0.02em"
    fontFeature: "tnum"
  label:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.06em"
    fontFeature: "tnum"
  figure:
    fontFamily: "Geist Pixel Square, Geist Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.04em"
    fontFeature: "tnum"
rounded:
  none: "0px"
spacing:
  gutter: "1.5rem"
  gutter-wide: "2.5rem"
  column-gap: "2.5rem"
  section: "5rem"
  section-wide: "7rem"
  control: "2.75rem"
components:
  action-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 1.25rem"
    height: "{spacing.control}"
  action-primary-hover:
    backgroundColor: "{colors.fg}"
    textColor: "{colors.bg}"
  action-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.fg}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 1.25rem"
    height: "{spacing.control}"
  action-secondary-hover:
    backgroundColor: "{colors.fg}"
    textColor: "{colors.bg}"
  field:
    backgroundColor: "transparent"
    textColor: "{colors.fg}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0.625rem 0.75rem"
    height: "{spacing.control}"
  work-row:
    backgroundColor: "transparent"
    textColor: "{colors.fg}"
    rounded: "{rounded.none}"
    padding: "1rem 0.75rem"
  work-row-hover:
    backgroundColor: "{colors.fg}"
    textColor: "{colors.bg}"
  title-block-cell:
    backgroundColor: "transparent"
    textColor: "{colors.fg}"
    rounded: "{rounded.none}"
    padding: "1rem"
  fact-cell:
    backgroundColor: "transparent"
    textColor: "{colors.fg}"
    rounded: "{rounded.none}"
    padding: "1rem"
  study-row:
    backgroundColor: "transparent"
    textColor: "{colors.fg}"
    rounded: "{rounded.none}"
    padding: "1.25rem 0.75rem"
  study-row-hover:
    backgroundColor: "{colors.fg}"
    textColor: "{colors.bg}"
  notice:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.none}"
    padding: "0.75rem 1rem"
  marker-problem:
    backgroundColor: "{colors.fg}"
    textColor: "{colors.bg}"
    rounded: "{rounded.none}"
    size: "1rem"
  marker-done:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.none}"
    size: "1rem"
  skip-link:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.none}"
    padding: "0.75rem 1rem"
---

# Design System: Ikrar Gempur Tirani

## Overview

**Creative North Star: "One Engineer's Drawing Sheet"**

The site is a single technical sheet for one person. The first viewport is a framed field with a registration tick at each corner, a statement set large on the left, a numbered figure on the right and a ruled title block along the bottom edge. Everything below continues the sheet: ruled rows, numbered figures beside the projects they describe, labels in small monospace capitals. A case study is a sheet of its own: the same frame around its title, its lead and a block of facts, then ruled rows, the text and its images. It is ink on paper, and the dark theme is the same sheet inverted.

The bitmap look is an accent, held to four places: figures drawn in code, the pixel face on figure numbers, the dot screen on the footer wordmark, the small square message markers, and the theme change. Tone in a figure comes from ordered Bayer dot patterns in the ink or the accent, never from a dithered photograph. Where a face carries weight its tone is a ramp, dense at the far or upper edge and thinning towards the near one, like light falling across it; an even half-tone checkerboard is the exception, kept to small glyphs. Motion follows one grammar: parts appear in held steps, like a display refreshing, and nothing eases.

The density is that of a drawing sheet, not a dashboard: one column of sections inside an 80rem field, generous vertical space between sections, tight ruled rows inside them. Proof is never pulled out into its own band; every number sits beside the project that earned it.

**Key Characteristics:**
- A framed sheet with corner ticks and a title block opens the page.
- Square corners, 1px hairline rules, flat surfaces.
- Two themes of equal standing: ink on paper, and the same sheet inverted.
- One signal orange, used as a fill; no second accent, no gradient between two hues.
- Figures drawn in code at one unit per pixel, shaded with Bayer dots.
- Held steps for every motion that plays by itself; springs only for what follows the pointer. All of it off under reduced motion.
- Geist Sans for statements, Geist Mono for labels and data, Geist Pixel for figure numbers. The footer wordmark is Geist Sans at its heaviest.

## Colors

Two neutral grounds, near black and warm paper, with one signal orange: the colour of a correction marked on a drawing. It replaced the earlier blue (the owner's ruling, 2026-12-04: blue with violet read as a generic AI palette; three reviewers voted on screenshots, two for this orange, one for vermilion, none for blue). Dark is the base in the stylesheet and `.light` on the root overrides it; neither is the lesser theme, and every pairing is tested for WCAG AA in both.

### Primary
- **Signal Orange** (`accent`, same value in both themes): a fill only. The primary action, the model plate in FIG. 00, the dithered faces of its other plates, the growth in FIG. 04, the "done" marker, the top of the site mark, the plotter's head on the lead project, the small squares that mark the result in a figure, the skip link, the text selection and the caret.
- **Orange Ink** (`accent-ink`, lighter on the dark ground, deeper on paper): the accent as text and thin strokes. The focus outline, the Model label in FIG. 00, the highlighted value inside a figure, a featured project name on hover, the email underline on hover.
- **On Orange** (`on-accent`): text and glyphs on the orange fill, near black in both themes.
- **Accent dots** (`accent-dot`, derived): the accent as dither dots in a figure. On the dark ground it is the fill; on paper it is a little deeper (78% fill, 22% ink in oklab), since single dots of the fill look pale on a light ground.

### Neutral
- **Ground** (`bg`): the sheet. Near black in dark, warm paper in light.
- **Raised Ground** (`surface`): a quiet second ground. Used for code blocks in long-form text and the submit button while it is sending.
- **Hairline** (`line`): rules, the frame, cell borders, resting link underlines. Decorative.
- **Ink** (`fg`): statements, values, strokes in figures, the inverted hover ground.
- **Soft Ink** (`muted`): supporting sentences, captions, data lines.
- **Faint Ink** (`subtle`): labels, the second tone of the hero statement, corner ticks, field borders, leader lines, the faint links in a figure.

### Named Rules
**The Fill And Ink Rule.** `accent` is never text and never a hairline. Anything written or thinly stroked in orange uses `accent-ink`, which changes per theme to keep its contrast.

**The Decorative Line Rule.** `line` is exempt from contrast and carries no meaning alone. Anything a person must see to operate a control, a field border or a tick, uses `subtle` or stronger.

**The Inversion Rule.** Emphasis by state is ink for paper: a hovered or focused row, and a hovered action, swap `fg` and `bg`. No tint, no third colour.

**The Declared Ground Rule.** Artwork with a transparent ground is given the ground it was made for, and keeps it in both themes: the dark Ground behind light artwork, the paper Ground behind dark artwork. The tone is measured from the file when the page is built. An opaque image gets no ground of its own.

## Typography

**Display Font:** Geist Sans (with ui-sans-serif, system-ui, sans-serif)
**Body Font:** Geist Sans
**Label/Mono Font:** Geist Mono (with ui-monospace, SFMono-Regular, Menlo, monospace)
**Accent Font:** Geist Pixel Square (falls back to Geist Mono)

**Character:** Statements are tight, medium weight and large; data is small, monospaced and tabular. The pixel face appears in two places and nowhere else.

### Hierarchy
- **Display** (500, fluid up to 4rem, 0.98, -0.035em): the hero statement only. Set in two tones, `fg` then `subtle`, and balanced.
- **Title** (500, fluid up to 2.75rem, 1.08, -0.025em): section headings, featured project names, and the title of a case study or an index page.
- **Heading** (500, 1.375rem, 1.25, -0.015em): role titles, row names in the work list and the project index, the form legend, the headings of galleries and lists on a case study, the titles in previous and next and under an archive cover.
- **Lead** (regular, fluid up to 1.25rem, 1.5): the sentence under a statement, the first paragraph of a section, the summary in a case-study head and a quotation after the text. Kept to 46 to 54ch.
- **Body** (regular, 1rem, 1.6): running text, in `muted` for supporting copy and `fg` for the fact that matters. Kept to 52 to 58ch; the text of a case study is held to 56ch.
- **Data** (regular, 0.8125rem, 0.02em, Geist Mono, sentence case): dates, kinds, captions, addresses, the language switch, the stack of a case study, tables in running text.
- **Label** (500, 0.75rem, 0.06em, Geist Mono, uppercase): the term above a value in the title block, the fact block and definition lists, the term above a list of links or tools, and the text of an action.
- **Figure** (500, 0.75rem, 0.04em, Geist Pixel Square): figure numbers ("FIG. 02") and the step numbers inside FIG. 01.

Two sizes sit outside the tokens. A compact body size (0.9375rem) is used for navigation, the footer, title-block and fact-block values, field labels and notices, and on detail pages for summary sentences, the table of contents, index summaries, ruled sentence lists and the back link. Text inside a drawing is Geist Mono at 11px or 13px in drawing units. The footer wordmark and the contact email are sized from their container, not from the scale.

### Named Rules
**The Three Faces Rule.** Geist Sans states, Geist Mono labels and measures, Geist Pixel numbers the figures and signs the footer. The pixel face is never used for a heading, a sentence or a control.

**The Bare Heading Rule.** A heading stands alone: no label above it, no section number beside it. Uppercase mono labels belong to values, not to headings.

**The Four Rem Rule.** No statement is set larger than the display size. The footer wordmark, which fills its field in the heaviest sans, is the one mark that is larger, and it is a signature, not a heading.

**The footer.** A statement at title size, the way round the site, his profiles, and the two actions of the hero again (write to him, download the CV) with the address under them. Then his first name, "ikrar", in Geist Sans at weight 800 and -0.04em: as wide as the sheet and taller than its field, so the field cuts the letters off a little over half way down the x-height. The field is full ink behind a Bayer screen of 3px cells that is solid at the top and thins towards the foot (8 cells wide, 150 deep, never repeating down the field), so the letters are lit from above like the plates of FIG. 00 and dissolve where the field cuts them; it is never made faint with opacity. A letter raised by the pointer past half its lift turns to the accent, all at once, never a blend. Where scrolling can drive it, the screen gathers from sparse to dense as the page reaches its end. From 90rem, where the scale beside the sheet shows the reading position, the browser's own scrollbar is hidden.

## Layout

One centred field, 80rem at most, with a 1.5rem gutter that becomes 2.5rem from 48rem up. Sections stack in one column, each opened by its heading over a hairline, with 5rem above it (7rem from 48rem up).

From 64rem up a section's content sits on twelve columns with a 2.5rem gap. A figure takes seven and its text five; a role row is three, four, five; about is six and six; contact is seven and five. Below 64rem text and figure stack in one column in reading order; only ruled cells and images sit side by side there: the title block two across, the facts of a case study as many as fit at 10rem each, previous and next two across from 40rem, gallery and archive columns two across from 40rem. The hero is the exception: the statement takes the free width and FIG. 00 keeps its own drawn width beside it.

Rows are ruled, not boxed: a hairline above each, 1rem to 2rem of padding, baseline-aligned columns. The work list is one line of name, kind, fact, year and arrow from 64rem up, and name with year, then kind, then fact below it. The project index follows it: name, kind, summary, year and arrow on one line from 64rem up (four, two and six parts of the width), and name with year, then kind, then summary below. The title block is five cells across from 64rem up and two across below, with a rule between every pair of cells.

A case study runs in one order inside the same 80rem field: the back link, the head, the summary, the stack and links, the cover, the text, the galleries, the numbers and credits, previous and next. A study with a drawn figure shows the figure in place of a cover, on seven columns from 64rem up with the summary stacked beside it on five. Without a figure the summary is three across from 64rem up and stacked below. From 64rem up the table of contents takes three columns and stays in view, 1.5rem from the top of the window, while the text takes nine and is held to 56ch; below 64rem the contents are a plain ruled list above the text. Galleries and the single pieces of the archive are masonry columns, one, then two from 40rem, then three from 64rem, with every image at its real proportions; the archive's covers are a grid on the same counts, cropped to 4:3.

Every control is at least 2.75rem tall. Breakpoints in use: 40rem, 48rem, 64rem. The layout is checked down to 360px.

## Elevation & Depth

Flat. There are no shadows, no gradients, no blur, no translucency and no glow. Nothing floats above the sheet. Depth is said three ways only: a hairline rule between things, a second ground (`surface`) for the rare inset, and the Bayer dot density of a face in a figure, lighter on top and denser below.

### Named Rules
**The Flat Sheet Rule.** A surface is separated by a rule or by tone, never lifted. If something seems to need a shadow, it needs a rule.

## Shapes

Every corner is square (0px): actions, fields, frames, figure fields, markers, the site mark. Borders are 1px hairlines on all sides or on one edge as a rule between rows; a rule is never thickened into a coloured stripe on one side of a block.

The recurring forms are the frame (a hairline rectangle with an 8px open square tick centred on each corner), the ruled cell, and the pixel square: 8px squares as step indicators in figures, 12px and 32px accent squares as the highlighted part, a 16px square for a marker. Glyphs that belong to the system, the arrow, the mark and the marker signs, are drawn on a pixel grid with aliased edges. An image is a square-cornered rectangle inside a 1px hairline border, never masked to another shape.

## Components

### Actions
Flat, square, labelled in mono capitals. They read as stamped, not pressed.
- **Shape:** square corners (0px), 1px border, at least 2.75rem tall, 1.25rem side padding.
- **Primary:** orange fill and orange border with near-black label text. One per group; in the hero it is "View work".
- **Secondary:** transparent with an ink border and ink text.
- **Hover:** both invert to an ink ground with ground-coloured text.
- **Focus:** a 2px `accent-ink` outline, offset 2px, as on every focusable thing.
- **Sending:** the submit button drops to `surface` with a `line` border and `muted` text.

### Text Links
An ink-coloured word with a hairline underline in `line`, offset 0.3em, that darkens to `fg` on hover. Inside a 2.75rem tall target. A link that leads into a case study ends with the pixel arrow, which steps forward under the pointer. On a title in heading size (previous and next, an archive cover) the underline sits at 0.25em and the arrow runs in the line of the title, so it stays with the last word however the title wraps.
- **Back link:** the way out of a detail page, above its head: the same text link in compact size, led by the pixel arrow mirrored to point back. This arrow does not step; it leads away, not in.
- **Outside links:** the links of a case study (live site, code, report) are plain text links in a column; one that leaves the site opens in a new tab.

### Frame And Title Block
- **Frame:** a 1px `line` border with a registration tick at each corner: an 8px square, 1px `subtle` border, filled with the ground so it interrupts the frame.
- **Title block:** a ruled row of cells along the frame's bottom edge. Each cell is a mono uppercase label in `subtle` over a compact value in `fg`.
- **Case-study head:** the same frame around a study's title and its summary as a lead in `muted`; from 64rem up the title takes seven columns and the lead five, set on a shared bottom edge. Along the frame's bottom edge sits the fact block: year, kind, role, duration, team and client as cells of the title-block kind, as many across as fit at 10rem each, in a wrapping row whose cells grow, so every row fills the block and a short last row still closes it. The rules are the cells' own top and left borders, clipped at the block's edge. A fact the study does not state has no cell.

### Rows
- **Work row:** the whole row is the link. At rest, name in heading size, the rest in `muted`. On hover or focus the row inverts, ink for paper, with no transition.
- **Project index row:** the work row of the index page, with a summary in compact size in place of the fact. It inverts the same way and its arrow steps.
- **Role row:** period in mono data, title with organisation, then a summary. Not interactive as a whole.
- **Definition row:** a mono uppercase term in `subtle` beside or above its value, ruled above and below.
- **Summary rows:** problem, approach and result of a case study as definition rows: the term over a compact sentence in `fg`, held to 48ch, with 1.5rem above and below. Three across under one rule from 64rem up; stacked with a rule under each below that, or beside a figure. A point the study does not state is left out.
- **Stack and links row:** ruled above and below. The tools as a wrapping line of mono data under their label, on two thirds of the width from 64rem up, and the outside links on the last third.
- **Sentence list:** "In numbers" and the credits. A heading over a hairline, then one compact sentence in `fg` per ruled row, held to 54ch.
- **Previous and next:** a ruled pair at the foot of a case study, two across from 40rem with the next study set to the right. Each is a mono label over the study's title in heading size, underlined as a text link. The next study ends with the stepping arrow; the previous one starts with the back arrow, which does not step.

### Lead Work Entry
The first project of Selected work is set apart in a framed sheet with corner ticks, as the hero is: its name at display size from 64rem (title size below), the kind line in mono data, the description at lead size, its strongest fact in `fg`, and the way in as the primary action with the stepping arrow. Its drawn figure sits beside the text from 64rem and under it below. Along the foot, inside the frame, its facts stand in ruled cells in the manner of the fact block. Only one entry is a lead.

### Study Links And Downloads
- **Links out of a study** (live site, code, report, Behance, Dribbble) are actions in a wrapping row under the title, inside the header's frame: the live site is the one primary action, the rest secondary. A study with no public link has none. The stack row under the summary holds only the tools: the mono label in an 11rem column from 64rem (above them below that), and each tool as a square tag with a 1px `line` border in mono data, wrapping with a 0.5rem gap.
- **A link out set inside other text** (an organisation in a role row, the institute in the lead entry's cells) is in `accent-ink`, underlined, with the arrow turned 45 degrees outward, and opens in a new tab.
- **Downloads:** for a study that names a repository, a row of ruled cells in the manner of the fact block (mono label, the count in mono data with tabular numerals): the total first, then each kind that has been downloaded. Under it one line in small `muted` text says who counted, how often it is refreshed and what is left out. Left out entirely when GitHub gives nothing.

### Table Of Contents
A mono uppercase label over a ruled list of the study's sections: one compact link per row in `muted` that turns `fg` on hover, each row 2.75rem tall. From 64rem up it stays in view beside the text and scrolls on its own if it is taller than the window; below that it is the same list above the text. A study with no sections has none, and its text takes the full width.

### Running Text
The text of a case study, written in MDX and set only by the template.
- **Measure:** 56ch at most, in `fg`.
- **Headings:** weight 500, -0.015em. A section heading stops 1.5rem below the top of the window when it is jumped to.
- **Lists:** a small square marker in `subtle`.
- **Tables:** the mono face at data size with tabular numerals, hairline rules, the header in `fg` at 500, the first column flush with the text edge. A wide table scrolls inside its own block and stays a table.
- **Quotations:** a 1.5rem indent, upright, with no stripe.
- **Code:** on `surface`, square, with no backticks drawn around it; a long line scrolls inside its block.

### Images And Galleries
- **Image:** a 1px `line` border, square, at the file's real proportions. Transparent artwork sits on its declared ground (see the Declared Ground Rule).
- **Cover:** the full width of the field, under the stack and links row. A study with a drawn figure has no cover.
- **Gallery:** a heading over a hairline with the number of images in mono data at its right, an optional sentence in `muted`, then one row that moves sideways with a 1rem gap and proximity snapping. From 40rem every image has one height (`clamp(16rem, 52vh, 30rem)`) and its own width. Below that every image sits whole inside one frame 82vw wide: square when the set has an upright screen, 16:9 when it has none. The next image is cut by the edge on purpose.
- **Gallery bar:** under the row, a 44px square button with the back arrow, a hairline track with a 3px `fg` thumb whose length is the share of the row in view, and a 44px button with the forward arrow. A button at its end is marked unavailable (`aria-disabled`, so it keeps the keyboard focus) and drawn in `line`. It replaces the browser's scrollbar once the page is hydrated; without JavaScript the thin native bar stays. A row that fits has no bar.
- **Caption:** one sentence in small `muted` text under its image, wrapping inside the image's width. A captioned image has an empty `alt`.
- **Quotation:** after the galleries, under its own heading: the words in lead size in `fg`, then who said it in mono data.
- **Archive cover:** the cover cropped to 4:3, then the title in heading size with the stepping arrow and the year in mono data on one baseline, then the kind in mono data. The whole block is the link.
- **Single piece:** the image at its real proportions, then its title in compact medium weight with the year in mono data, and an optional caption in `muted`. Not a link.
- **A missing file:** left out. No placeholder, frame or broken image stands in for it, and a gallery left with no images is not shown.

### Notices
The note that a study is shown in English because it has no translation: one compact sentence in `muted` inside a 1px `line` border, between the back link and the head. It is a note, not a message, so it carries no marker.

### Inputs / Fields
- **Style:** transparent ground, 1px `subtle` border, square, body text, label above in compact medium weight.
- **Focus:** the shared 2px `accent-ink` outline.
- **Error:** the border becomes `fg` and doubles to 2px inward; the message sits below with a "problem" marker. Colour alone never carries the error.

### Markers
A 16px square with a sign drawn in 2-unit pixels, placed before a message. "Problem" is an ink square with an exclamation mark in the ground colour; "done" is an orange square with a tick in `on-accent`. The words beside it carry the meaning; the marker is hidden from assistive technology. This is the only way a message is marked.

### Navigation
A single ruled bar: the site mark and name on the left, three section links in `muted` that turn `fg` on hover, then the language switch and the theme switch in mono data. Below 40rem the section links move to their own ruled line under the name. Focus outlines sit inside the bar. The bar stays at the top of the window as the page scrolls, on solid `bg` with its hairline and no blur or shadow: from 40rem the whole row, 3.5rem and a hairline, with the mark at 32px (twice its pixel grid) and the name at 15px; below 40rem only the 2.875rem line of section links (the name and the two switches scroll away above it). Whatever the page scrolls to or pins starts below it (`--header-height`). The entry being read carries the mark: a 6px `accent` square in the link's own left padding, with the label in `fg`. On the landing page that is the section crossing a line two fifths of the way down the window (Experience reads under Work, Leadership under About; nothing is marked over the hero); on a case study it is Work.

### Figures
The signature component. A figure is a drawing, then a caption line: its number in the pixel face, then a mono caption in `muted`.
- **Drawn in code.** SVG or ruled HTML at one drawing unit per screen pixel. Drawings made of horizontals and verticals are aliased; a drawing with diagonals keeps aliased nodes on anti-aliased lines.
- **Tone.** Bayer dot patterns, 2px dots: ramps on the 8x8 matrix (`RampPattern`, lib/dither/core.ts) for faces that carry weight, even 4x4 screens at n sixteenths for small marks. In the ink colour, or in `accent-dot` for the one part in the accent. No opacity, no smooth gradient, no raster.
- **Field.** A drawn figure sits centred in a 1px `line` field that spans its column.
- **Two layouts.** Each drawn figure has a wide drawing (576 units) and a narrow one (304 units, for a 360px phone); CSS shows the one that fits. FIG. 00 is a single 320 by 500 drawing that scales down, with its labels on leader lines from 40rem up and in a ruled list below it on a phone. FIG. 01 is a column of ruled cells and reflows as text.
- **Accent.** At most one orange part per figure, the thing the figure is about (in FIG. 00 the whole stack is shaded in it, and the model is the one solid plate).
- **Motion.** A figure draws itself: lines are drawn end to end, bars rise from their foot, rows are laid down, marks grow from their centre, and the rest fades in, each part on its own 80ms beat and eased out. A figure plays once when 35% of it has scrolled into view. A figure already on screen at load, and every figure without JavaScript, is simply complete. FIG. 00 rests closed on a wide screen with a hovering pointer and opens in six held steps over 420ms on hover or focus, its labels arriving when it has opened; on a touch screen or a narrow window it is shown open. Four more moments use the same grammar. When the page opens the sheet plots itself: the rest of the statement, the sentence, the actions, the title block cell by cell and the plates of FIG. 00 from the data up arrive on beats 70ms apart, in CSS alone, and the first line of the statement is never held back. The footer wordmark prints row by row the first time it scrolls into view (seven steps over 420ms on one line, twenty-one over 630ms on a phone). The arrow of a link takes two steps forward, 4px in 120ms, under the pointer, while the link stays put. While a message is being sent three cells in the button light in turn, and the check that confirms it is drawn cell by cell, 45ms apart. Actions change colour at once. Text, components and images arrive as they are scrolled to, but nothing is tied to the scroll position: a block is held back below the window and let in once when it comes into view, then it is static, so scrolling itself costs nothing. A block appears in one step, never half transparent, and rises 1.25rem into place over 640ms; blocks that come into view together arrive 70ms apart. A section title is printed row by row in eight steps, and the rule under it is drawn from the left. A figure or image marked `data-resolve` resolves through the eight Bayer tiles (2px cells) in held steps over 640ms; the rows of the work list appear one after another; the footer wordmark gathers from sparse dots to dense. On a wide screen with a hovering pointer FIG. 00 comes apart once the hero has mostly scrolled away and closes when it is back. From 90rem a scale runs down the left edge of the sheet with an orange marker that slides with the reading position: the one thing that follows the scroll. A block that holds the keyboard focus is there at once, and a block passed on the way down a page opened part-way is simply there. None of it is in force without JavaScript, under reduced motion or in print. One motion is eased, by the owner's choice: under the pointer or keyboard focus FIG. 00 comes apart smoothly over 620ms (`cubic-bezier(0.22, 1, 0.36, 1)`) and closes on the same curve in 360ms, with its names arriving over the last third; how far it is open is the larger of that and the scroll position, which it follows continuously rather than in steps, as part of the same exception. **Pointing opens a figure** (the owner's ruling, 2026-12-04: every figure should come apart like FIG. 00). While its entry is pointed at, or a link in it has keyboard focus, a figure opens on a spring (stiffness 170, damping 26, mass 1, from `motion`; it turns round from where it is when the pointer leaves halfway), and a screen without hover opens and closes it with a tap. FIG. 01 parts into its seven slabs, 6px apart, leaning with the pointer, the wire joined through the gaps. FIG. 02 lifts the core and then each app off a dark base of its own size, 4px, each leaning 2px with the pointer. FIG. 03 recedes its fourteen ordinary links to `line` and thickens the strongest pair to 5px; pointing at one complaint lights its five links in `fg`. FIG. 04 lifts the growth off the taller bar by 18px and rules the old level across both bars in a dashed `accent` line. FIG. 05 frames the day pointed at and names its date and count in the corner, where the busiest day rests otherwise (a tap does the same on a touch screen). While FIG. 00 is open its plates and their names shift with the pointer by their depth, up to 7.5px across. The footer wordmark's letters rise out of their field under a mouse or pen, up to 0.14em with a raised-cosine falloff over 0.9em, on a quicker spring (stiffness 240, damping 22, mass 0.6), and a wave runs through the word once when the footer first comes into view. Only transforms and colours follow the pointer. Under reduced motion figures open at once and the wordmark stays still.

### Theme Change
The new theme grows over the old from the theme switch as a circle whose edge frays into 10px cells of ordered dither, in twelve held steps over 600ms (lib/theme/transition.ts draws one small mask per step, one pixel to a cell, scaled up without smoothing). A cell once shown stays shown. Where the browser has no view transitions, cannot draw the masks, or the person asked for less motion, the theme changes at once.

**FIG. 05, the year on GitHub.** A calendar, a column per week and a row per weekday, every day a square of `accent-dot` dots whose density is GitHub's quartile for it (0.2, 0.42, 0.66, solid), a little denser at the top of the square than its foot; a day with no work is a `surface` square. From 80rem it spans the sheet at 1120 units, a day 16 units (eight dots of two, a full 8x8 Bayer screen) on a 20-unit pitch, with the numbers in a ruled row of three under it; between 40rem and 80rem one band of 8-unit days; on a phone two bands. The busiest day is solid and stays framed. It arrives printed: week by week, left to right, each week laid down from the top in 180ms, 7ms apart (owner, 2026-12-04: the old calendar was too small to read and its fade-in looked weak; a weekly bar chart was tried and rejected for the calendar, which reads at once).

**The plotted lead.** When the lead project's sheet first comes into view, an 8px accent square runs once round its frame from the top left corner, clockwise, over 2.4s eased in and out, and rests on that corner, covering its tick: the one orange corner on the page marks the lead. It moves along the frame's box (`offset-path: border-box`); where that is unsupported, or the sheet was scrolled past, it simply sits on the corner.

**The site mark.** FIG. 00 in little: a block of three plates seen from above, drawn on a 32 by 32 pixel grid with square edges, its top in the accent, its sides in `fg` and `subtle` cut by two gaps into three plates. In the header it stands on the page in the theme's colours; as the favicon, the .ico and the home-screen icon it sits on a near-black tile so it reads on any browser tab. Chosen by a vote of three reviewers over a monogram I, a dotted i and dithered tiles.

### Footer Wordmark
The name in Geist Pixel Square capitals, sized to fill the field: three stacked words below 40rem, one line above. Decorative; the name is given as text beside it.

## Do's and Don'ts

### Do:
- **Do** treat both themes as the design. Check every new surface in dark and light, in English and Indonesian.
- **Do** use `accent` (#FF5A1F) as a fill and `accent-ink` for any orange text or thin stroke.
- **Do** draw anything a person needs to operate a control in `subtle` or stronger; keep `line` for rules and decoration.
- **Do** keep every corner square and every rule 1px.
- **Do** separate with a hairline or a change of ground, and show state by inverting ink and paper.
- **Do** draw figures in code at one unit per pixel, shade them with Bayer dots (ramps where a face carries weight) in the ink or the accent, and give a drawn figure a 576-unit and a 304-unit layout.
- **Do** number every figure in the pixel face and caption it in mono.
- **Do** move in held steps: `steps()` or zero-duration changes on a delay, 110ms per step in a figure.
- **Do** make every moving thing complete and still under `prefers-reduced-motion`, and complete without JavaScript.
- **Do** mark a message with the pixel-square marker and say the meaning in words beside it.
- **Do** keep targets at least 2.75rem tall and the focus outline visible: 2px `accent-ink`, offset 2px.
- **Do** write in the first person, plainly and specifically, with each number beside the project that earned it.
- **Do** keep the hero hook plain: "Building AI that works outside the notebook. From data and training to deployment."
- **Do** end every link that leads forward into a case study with the stepping pixel arrow: work rows, index rows, archive covers, the next study.
- **Do** leave the alt text empty on a cover inside a link that already names its study; give every other image alt text that says what it is.
- **Do** give transparent artwork its declared ground, the same in both themes.
- **Do** leave out a fact, a summary point, a link or an image the study does not have; the row or cell is simply absent.

### Don't:
- **Don't** use shadows, gradients, glass, blur or glow.
- **Don't** round a corner.
- **Don't** put a coloured stripe down one side of a block or a message.
- **Don't** publish a photograph of the owner, and don't dither a raster image; the bitmap look comes from drawing, not from filtering.
- **Don't** ease, fade, drift or bounce anything.
- **Don't** set text in `accent`, or draw a hairline in it.
- **Don't** put a label above a heading, number the sections, or build tiles of big numbers.
- **Don't** set a statement larger than 4rem.
- **Don't** use Geist Pixel for anything but figure numbers.
- **Don't** spread the bitmap look beyond figures, pixel-face labels, markers and the theme change.
- **Don't** add a second accent colour.
- **Don't** name a single field in the hero hook, add a joke to it, or present the owner as a RAG engineer only.
- **Don't** write the product name "UniAI"; say "the RAG assistant at Pokja AI, LTDKA Universitas Hasanuddin".
- **Don't** fake a screenshot, a testimonial or a result; a target is called a target.
- **Don't** put a `className` or a `style` in the body of a case study; the template sets the text, in both themes.
- **Don't** show a placeholder for an image whose file is missing.
- **Don't** put a stripe beside a quotation, or set running text wider than 56ch.
- **Don't** make the back arrow step, on the back link or on the previous study.
