---
name: Ikrar Gempur Tirani
description: A notebook cell with eyes. Large flat grounds, one signal orange, and a drawn scene for every project.
colors:
  ink: "#0E0E0E"
  ink-2: "#1A1917"
  paper: "#F4F1EA"
  white: "#FFFFFF"
  signal: "#FF5A1F"
  signal-deep: "#C2410C"
  stone: "#5F5B53"
  stone-on-ink: "#B8B2A6"
  line-on-paper: "#CFC9BC"
  line-on-ink: "#2E2C28"
typography:
  display: { fontFamily: "Geist Sans", fontSize: "clamp(3rem, 8vw, 8rem)", fontWeight: 600, lineHeight: 0.95, letterSpacing: "-0.03em" }
  h2: { fontFamily: "Geist Sans", fontSize: "clamp(2rem, 5vw, 4.5rem)", fontWeight: 600, lineHeight: 1, letterSpacing: "-0.02em" }
  h3: { fontFamily: "Geist Sans", fontSize: "clamp(1.5rem, 2.4vw, 2rem)", fontWeight: 600, lineHeight: 1.15, letterSpacing: "-0.015em" }
  lead: { fontFamily: "Geist Sans", fontSize: "clamp(1.0625rem, 1.3vw, 1.25rem)", lineHeight: 1.5 }
  body: { fontFamily: "Geist Sans", fontSize: "1.0625rem", lineHeight: 1.55 }
  small: { fontFamily: "Geist Sans", fontSize: "0.9375rem" }
  data: { fontFamily: "Geist Mono", fontSize: "0.8125rem", lineHeight: 1.4, letterSpacing: "0.02em", fontFeature: "tnum" }
  label: { fontFamily: "Geist Mono", fontSize: "0.8125rem", fontWeight: 500, lineHeight: 1.3, letterSpacing: "0.06em" }
rounded: { card: "28px", button: "14px", chip: "999px" }
spacing: { page-max: "80rem", page-pad: "clamp(1.25rem, 5vw, 5rem)", section-pad: "clamp(5rem, 12vw, 10rem)" }
---

# Design System: Ikrar Gempur Tirani

## Overview

**Creative North Star: "A notebook cell with eyes"**

The mark is Sel: the two brackets of a notebook cell with a pair of eyes between them. It is the headline's brackets, the marker beside every section title, the small lockup in header and footer, and the face on the page for an address that leads nowhere. Around it the site is plain: large flat grounds in ink, paper and signal orange, big tight type, soft corners, and one drawn scene for every engineering project that tells what the project does.

Stylesheets: `styles/brand.css` holds every token and role. `lib/brand/colors.ts` and `lib/motion/tokens.ts` mirror them for code; `tests/unit/brand-tokens.test.ts` keeps them equal. The geometry of Sel and of the wordmark lives in `lib/brand/sel-geometry.ts` and `lib/brand/wordmark-paths.ts` and is never redrawn.

## Colors

Colour is given by ground, not by theme. A block names its ground with `data-ground` (`page`, `raised`, `surface`, `ink`, `contrast`, `signal`) and everything inside takes its roles from it: `fg`, `muted`, `subtle`, `line`, `accent` (a fill), `accent-ink` (orange as text or thin stroke). `tests/unit/tokens.test.ts` checks every role for contrast on every ground.

- **Signal** is for large shapes, the primary action, Sel's brackets and the one thing a scene is about. It is never text on a light ground; `accent-ink` is.
- Light and dark are equals. Neither is the lesser theme, and every surface is checked in both, in English and Indonesian.

## Typography

Geist Sans for everything that is read, Geist Mono for what is data: labels, dates, tables, numbers in a scene. Running text in a study keeps to about 75 characters a line (`--prose-measure`). No middle dot separates anything; a list of kinds is a row of chips.

## Components

- **Section title** (`components/landing/section-mark.tsx`, `components/site/marked-title.tsx`): Sel's brackets, empty, then a running star, then the section's number. On a page title they end as Sel itself. The title of a project has no mark.
- **Cell rail** (`components/site/nav-sections.tsx`): the header's way round the landing page; the current section is the running cell.
- **Work card** (`components/landing/work-card.tsx`): words on one side, the scene on the other, on its own ground, sized by the height of the window so it fits one screen.
- **Work list** (`components/landing/work-list.tsx`): rows that share one highlight block, which slides from row to row under pointer or focus. The same list is the index of projects.
- **Study** (`components/case-study/`): chip and year, title, one sentence, ways out, scene; the facts at the foot of the first window; problem, approach and result on one card; text beside its contents; numbers, galleries, credits; a compact call to write; previous and next.
- **Prose figures** (`components/case-study/flow/`, `prose/`): a flow written in a code block is drawn as one track with a stop for every step, in columns that hold from line to line; at the end of a line the track leaves the panel on the right and comes in again on the left; the ball rides it once and stands at the last stop; a branch is a paler siding it never takes; a table lays itself down row by row and scrolls by itself when it is too wide.
- **Closing band** (`components/site/cta-band.tsx`): the full band with the letter scene and the crowd of letters is on the landing page only. Studies end on a small card (`CtaClose`); indexes and the 404 have none.
- **Footer** (`components/site/footer.tsx`): the same on every page, thin, on ink in both themes, with the switch for less motion.

## Scenes

A scene is a story in code: `partsAt(t)` gives the pose of every part at a moment, the server renders the still frame, and a small client component plays it on the one shared clock (`lib/scene/engine.ts`). It plays only while in view, and `?t=3` holds it at three seconds. Scenes use solid fills from the tokens, lines of at least 2px with round ends, one thing in signal, and real words from the project. No mascot, no panel behind, no particles, no shaking camera, and no number the project does not state.

## Motion

Durations, curves and springs come from tokens. What enters eases out; what leaves is quicker. Only transform and opacity move, with short clip-paths where an edge opens. A block arrives once, when it is reached. Changing the theme opens the new one as a circle from the switch.

**Less motion** has one source, `lib/motion/calm.ts`: the device's own setting, or the switch in the footer, kept in `localStorage`. It sets `data-calm` on `<html>`. Every scene then stands at its still frame, the changing word stays the first one, the rail shows numbers only, and nothing waits for the scroll. CSS that moves sits inside `@media (prefers-reduced-motion: no-preference) { html:not([data-calm]) { … } }`.

## Do's and Don'ts

- **Do** take every colour, size, radius, duration and curve from a token.
- **Do** put a still frame in the server's HTML, so a scene reads without JavaScript.
- **Do** keep focus visible, targets at least 44px on touch, and moving things pausable.
- **Don't** use shading by dots, gradients, glass, glow or shadows for depth: a change of ground does it.
- **Don't** set orange text on paper in `signal`.
- **Don't** publish a photograph of the owner, invent a screenshot, or show a real screen of a company's internal project.
- **Don't** place a second star on a screen: one large movement at a time.
