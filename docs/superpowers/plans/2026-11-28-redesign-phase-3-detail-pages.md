# Portfolio Redesign, Phase 3: Case Studies, Project Index and Design Archive — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the plain detail pages with designed ones in the landing page's visual language: one case-study template for engineering and design work, an index of all engineering work, and a design archive that includes the shots.

**Architecture:** Server components only, statically generated. One `CaseStudy` template reads `ProjectMeta` and the compiled MDX; small pure helpers under `lib/content/` extract the table of contents and resolve images (existence and pixel size) at build time, so a missing file is skipped instead of shown broken. The only client code is an optional scroll-spy for the table of contents.

**Tech Stack:** as phases 1 and 2 (Next.js 16.4 App Router, Tailwind 4, next-intl, next-mdx-remote, sharp at build time, Vitest, Playwright).

**Spec:** `docs/superpowers/specs/2026-11-28-portfolio-redesign-design.md` (sections 5.4, 5.5, 5.7, 7)
**Design system:** `DESIGN.md`. **Product truth:** `PRODUCT.md`. **Rulings so far:** `docs/superpowers/followups.md`.

## Global Constraints

- Everything in the Global Constraints of the earlier plans still holds: square corners, hairlines, one blue, Geist Sans / Mono / Pixel, held-step motion only, no eyebrow above a heading, no section numbers, no big-number tiles.
- Never "UniAI"; GPA 3.93; no team structure; no photograph of the owner; the two ICONNET repositories are never linked.
- Readable without JavaScript; WCAG 2.2 AA in both themes; no sideways scroll at 360px.
- No fact is invented: a field that is empty in the frontmatter produces no element. An image whose file is missing is skipped, never shown broken, and no placeholder is faked.
- Text is left-aligned, never justified. Measure of running text at most 70ch.
- A commit happens only after `typecheck`, `lint`, `test` and `test:e2e` each exit 0, checked by exit code.

## Review Focus

1. A case study whose frontmatter names images that do not exist (Cirebon Kuring, both ICONNET studies, one in Nexus, three in Saung): the page renders with no broken image and no empty gallery heading.
2. A case study with no cover, no links and no metrics (the Pokja AI assistant): the header and summary still read as complete, with no empty cells.
3. An untranslated study on `/id`: the notice is in Indonesian, the article keeps `lang="en"`, and the template's own labels are Indonesian.
4. Headings that repeat or contain punctuation: table-of-contents ids are unique and match the headings they link to.
5. Very long titles and tool lists at 360px: nothing overflows.

## Decisions

**Header as a sheet.** The case study opens like the landing hero: a framed sheet with the title, the summary as the lead, and a title block of facts (Year, Role, Duration, With, For), each cell shown only if the frontmatter has it.

**Summary block.** Problem (`challenges`), Approach (`solutions`), Result (`impact`) as three ruled columns under the header; a column appears only if its field is filled. Stack (`tools`) and links (live, repository, report, Behance, Dribbble) follow as one ruled row.

**Figure at the top.** The three featured studies show their drawn figure (FIG. 01–03 from the landing page). Others show their cover image if the file exists. Otherwise nothing: no placeholder (this overrides spec 5.5's "neutral dithered placeholder", by the phase 2a ruling against dithered rasters).

**Body.** The MDX in the `prose` mapping, left-aligned, with a table of contents built from its level-2 headings: sticky in a side column from 64rem, a plain list above the text below that. With JavaScript the current section is marked; without it the links still work.

**Galleries.** For design work and the older product studies: each non-empty image list becomes a labelled gallery (`final`, `applications`, `explorations`, `socialMediaSections`, `eventMaterials`, `eventDocumentation`, `eventPromotion`, `campaigns`, `brandMaterials`, `socialPosts`), images at their real aspect ratio with width and height set, lazy-loaded. `metrics` and `credits` are short ruled lists; a `testimonial` is a quotation with its attribution.

**Foot.** Previous and next study in the same section, and a link back to the index.

**Project index (`/project`).** Every engineering study as a ruled row: title, category, year, one-line summary; newest first.

**Design archive (`/design`).** The six design studies as a grid of covers with title and year, then the shots as a second grid with captions.

---

### Task 1: Content helpers

**Files:** Create `lib/content/headings.ts`, `lib/content/images.ts`, `lib/content/galleries.ts`, tests in `tests/unit/`.

**Interfaces:**
- `slugify(text: string): string`; `extractHeadings(source: string): Array<{ id: string; text: string }>` (level-2 headings of an MDX source outside code fences; duplicate ids get `-2`, `-3`).
- `resolveImage(src: string, publicDir?: string): Promise<{ src: string; width: number; height: number } | null>` (null when the file is missing or unreadable).
- `getGalleries(meta: ProjectMeta, publicDir?: string): Promise<Array<{ id: GalleryId; title?: string; images: ResolvedImage[] }>>` (missing images dropped; empty galleries dropped).

- [ ] Failing tests for each, including duplicate headings, headings inside code fences, a missing file, a file that is not an image, and a gallery that ends up empty.
- [ ] Implement; verify; commit `feat: add table-of-contents and image helpers for case studies`.

### Task 2: Case-study template

**Files:** Rewrite `components/case-study/case-study.tsx`; create `components/case-study/{study-header,study-summary,study-toc,study-gallery,study-foot}.tsx`, `components/case-study/toc-spy.tsx` (client); modify `lib/mdx.ts` (heading ids via MDX `components`), both `[slug]/page.tsx`, `messages/*.json`, `styles/globals.css`; tests.

- [ ] Failing unit tests: facts cells only for filled fields; summary columns only for filled fields; links only for filled URLs and never to an ICONNET repository; toc lists the level-2 headings and each link's target exists; galleries render only resolved images with width, height and alt text; fallback notice and `lang` as today; prev and next.
- [ ] Failing e2e: every study in both languages returns 200 with one `h1`, no broken image (`naturalWidth > 0` for all), no sideways scroll at 360; the toc is beside the text at 1440 and above it at 390; a toc link lands on its heading; axe in both themes on a design study and an engineering study.
- [ ] Implement, look at it (an engineering study with a figure, one with a cover, one with nothing, a design study with galleries; both themes; 1440, 768, 390), verify, commit `feat: add the designed case-study template`.

### Task 3: Project index and design archive

**Files:** Rewrite `components/case-study/project-list.tsx`; create `components/case-study/design-archive.tsx`; modify the two index pages, messages; tests.

- [ ] Failing tests: the index lists all sixteen studies newest first, each a link with title, category and year; the archive shows six covers and the shots with captions; missing images are skipped.
- [ ] Implement, look, verify, commit `feat: add the project index and the design archive`.

### Task 4: Finish

- [ ] Capture the three surfaces per breakpoint into `.impeccable/review/detail/`; `impeccable detect --json`; fix what is mechanical.
- [ ] One finish review and one whole-phase code review by fresh reviewers; one fix pass, each fix test-first.
- [ ] Update `DESIGN.md` for the new components; record rulings and deferred minors in `docs/superpowers/followups.md`; report to the owner.
