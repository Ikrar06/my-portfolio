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

In order: hero, selected work (three large entries each with a drawn figure, then an indexed list with one headline fact each), experience, about, leadership and design, contact, footer. Every number sits beside the project that earned it; there is no standalone numbers section. "How I build" was dropped: the hero figure and FIG. 01 already say it. Screenshots for Cirebon Kuring Cafe, ICONNET and the Pokja AI assistant do not exist yet and are not faked.

## Constraints

English and Indonesian, light and dark, readable without JavaScript, WCAG 2.2 AA. The bitmap look appears in four places only: the figures drawn in code (hero and work), small labels and the footer wordmark, the message markers, and the theme transition. No photograph of the owner is published and no raster image is dithered. No glow, glass or gradients.

## Direction contract

Revised on 2026-11-28 after the owner's rulings during the build (docs/superpowers/followups.md): blue accent, no portrait, a plain hook that names no single field, figures drawn in code.

THESIS: One engineer's drawing sheet. The page is a single technical sheet for one person: a framed field, a title block, numbered figures. It refuses the dark-glow developer portfolio and the row of equal project cards.

OWN-WORLD: Ink on paper, inverted for dark: ground #0A0A0A or paper #F6F5F0, hairline rules, corner ticks, square corners, one orange fill (#FF5A1F) for the primary action, the model plate and markers only. Geist Sans, tight, for statements; Geist Mono uppercase for labels; Geist Pixel for figure numbers and the footer wordmark. Every figure is drawn in code at one unit per pixel with aliased edges and shaded with 4x4 Bayer dot patterns in the ink colour.

STORY: In one screen a recruiter learns that Ikrar is an AI/ML engineer who takes work from data and training to a deployed product, believes it because each figure sits beside the project it describes, then opens a case study, downloads the CV, or writes.

FIRST VIEWPORT: A framed sheet. A two-tone statement at display size on the left, with no label above it. On the right, FIG. 00: an AI system drawn as a closed stack of plates that comes apart into six named layers under pointer or focus, the model plate in blue. Along the bottom edge, a five-cell title block: Role, Currently, Education, Based in, Open to. The primary action, View work, in blue with Download CV beside it, below the statement. On a laptop the sheet fills the first screen from under the nav to the foot of the window; the selected work begins only after a scroll (owner, 2026-11-29: "perbaiki hero karena muncul 'selected work' duluan").

FORM: Technical drawing sheet with a title block. Signature interaction, "take apart": a figure opens or plays through its parts under pointer or focus, in discrete held steps; on a touch screen it is shown open. Motion grammar: stepped, like a display refreshing, including the theme change, which wipes in through a Bayer pattern; nothing eases, glows or drifts. seed: none (pinned) — the approved design doc: "Dithered Blueprint ... a layout with blueprint hairlines and monospace labels"; the owner: "konsep porto clean dan rapih dan professional dan keren ... bitmapnya tidak berlebihan" and "di hero jangan pakai bitmap foto saya, cari apa kek gituu yang keren dan bagus dan ada efek di hovernya yaitu terbongkar".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- What the Pokja AI case study may show beyond the CV's level of detail.
- Screenshots the owner will send later (list in the design doc, section 7).
