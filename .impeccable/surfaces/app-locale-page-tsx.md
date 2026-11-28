---
version: 1
slug: "app-locale-page-tsx"
primary_target: "app/[locale]/page.tsx"
related_targets: []
---

# Landing page

Scope: `app/[locale]/page.tsx` and the sections it composes. Visitor mode: Persuade.

## Audience and job

A recruiter or hiring manager for an AI/ML role, skimming for under a minute from a CV, LinkedIn or GitHub link. Freelance clients and researchers read the same page. Action: open a case study, download the CV, or write to Ikrar.

## Content and proof

In order: hero, selected work (three large entries, then an indexed list with one headline metric each), how I build (the RAG pipeline as a diagram), experience, about, design and leadership, contact, footer. Every number sits beside the project that earned it; there is no standalone numbers section. Screenshots for Cirebon Kuring Cafe, ICONNET and the Pokja AI assistant do not exist yet and are not faked.

## Constraints

English and Indonesian, light and dark, readable without JavaScript, WCAG 2.2 AA. Bitmap appears in four places only: the hero portrait, project covers, small labels and the footer wordmark, and the theme transition. No glow, glass or gradients.

## Direction contract

THESIS: One engineer's drawing sheet. The page is a single technical sheet for one person: a framed field, a title block, numbered figures. It refuses the dark-glow developer portfolio and the row of equal project cards.

OWN-WORLD: Ink on paper, inverted for dark: ground #0A0A0A or paper #F6F5F0, hairline rules, corner ticks, one lime fill (#C6F54A) for the primary action and markers only. Geist Sans, tight, for statements; Geist Mono uppercase for labels; Geist Pixel for figure numbers and the footer wordmark. Every photograph and screenshot is a 1-bit ordered dither in the ink colour until it is touched.

STORY: In one screen a recruiter learns that Ikrar builds retrieval systems and ships the products around them, believes it because each figure sits beside its project, then opens a case study, downloads the CV, or writes.

FIRST VIEWPORT: A framed sheet. A two-tone statement at display size across eight columns, with no label above it. In the right four columns, the dithered portrait captioned FIG. 00. Along the bottom edge, a five-cell title block: Role, Currently, Education, Based in, Open to. The primary action, View work, in lime with Download CV beside it, bottom-left above the title block. The first selected-work entry starts at the fold.

FORM: Technical drawing sheet with a title block. Signature interaction, "resolve": a dithered image steps from 1-bit to the photograph under pointer or focus, in discrete steps. Motion grammar: stepped, like a display refreshing; nothing glows or drifts. seed: none (pinned) — the approved design doc: "Dithered Blueprint. Every image is rendered as a 1-bit bitmap on a layout with blueprint hairlines and monospace labels" and "Hero. Label, two-tone headline, one or two sentences, two actions (view work, download CV), dithered portrait, facts strip"; the owner: "konsep porto clean dan rapih dan professional dan keren ... bitmapnya tidak berlebihan".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- What the Pokja AI case study may show beyond the CV's level of detail.
- Screenshots the owner will send later (list in the design doc, section 7).
