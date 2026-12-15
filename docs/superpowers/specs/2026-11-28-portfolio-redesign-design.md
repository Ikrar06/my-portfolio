# Portfolio redesign 2026 — design

Status: approved with corrections on 2026-11-28
Branch: `redesign-2026`
Date: 2026-11-28

## 1. Intent

Rebuild ikrar.dev from scratch as the portfolio of an AI engineer in his final
year, timed for the end of 2026. The current site reads as a generic dark
template and hides the strongest work: the RAG assistant built at Pokja AI
Unhas has no case study and Sulo is not on the site at all.

The new site has to be clean, tidy and professional first, and impressive
second. A recruiter for an AI role should understand who Ikrar is and what he
has shipped within 30 seconds of landing, and a peer should want to compliment
the craft.

## 2. Goals, non-goals, anti-goals

**Goals**

- One landing page that tells the whole story and routes to detail pages.
- AI engineering leads. Design work is one compact section plus an archive.
- A recognisable visual signature built on bitmap / dither, used sparingly.
- Light and dark themes of equal quality.
- English and Indonesian, including the case studies.
- Projects refreshed from github.com/Ikrar06, with the new work added.
- A codebase on current framework versions that builds with type and lint
  errors enabled, and has tests.

**Non-goals**

- No CMS, no blog, no chatbot or LLM feature on the site.
- No new design case studies; the existing six are kept as they are.

**Anti-goals** (the site fails if these happen, even if everything works)

- Bitmap everywhere. It must stay an accent.
- A standalone row of "proof numbers". Decided against, see section 5.
- Glow, glassmorphism, or the blue-on-black look of the current site.
- Content that is invisible until JavaScript runs or the user scrolls.
- A light theme that is an afterthought of the dark one.
- Numbers on the site that disagree with section 6.
- The product name "UniAI" appearing anywhere on the site (section 6).

## 3. Constraints

- Existing public URLs keep working (`/project/[slug]`, `/design/[slug]`), or
  redirect permanently.
- Deployed on Vercel from GitHub. Work happens on `redesign-2026` and reaches
  `main` only after the owner approves a preview.
- The owner's standing rules apply: immutable data patterns, files under 800
  lines, functions under 50 lines, validation at system boundaries, tests
  written first, 80% coverage.
- WCAG 2.2 AA contrast in both themes. Motion respects
  `prefers-reduced-motion`.

## 4. Approaches

Three directions were considered.

1. **Dithered Blueprint.** Every image is rendered as a 1-bit bitmap on a
   layout with blueprint hairlines and monospace labels. Calm, distinctive,
   inverts cleanly between themes. Risk: looks plain if the dither is mediocre.
2. **The Retrieval Pipeline.** The page itself is shaped like a RAG system,
   with a prompt hero and projects as retrieved documents. Highest wow, most
   literal about AI. Risk: the metaphor slows down a recruiter who is skimming,
   the glow aesthetic is weak in a light theme, and it is the heaviest to
   animate.
3. **Bento Console.** A product-style landing with a bento grid of mini demos.
   Familiar and scannable. Risk: the most common look right now, and every
   mini demo is bespoke work.

**Chosen: direction 1, restrained, with one borrowing.** The owner asked for
clean, tidy and professional, with bitmap that is not overdone. Direction 1 is
the only one that is distinctive while staying quiet, and the only one where
the light theme comes for free. From direction 2 it borrows a single section:
a diagram of the RAG pipeline. The bento row of proof numbers from direction 3
was dropped (section 5).

## 5. Decisions

### 5.1 Where bitmap appears, and nowhere else

1. The hero figure: an AI system drawn as a stack of plates with dither-dot fills, which comes apart on hover. (Changed on 2026-11-28 at the owner's request: he prefers not to show his portrait. The accent colour is blue, also his choice.)
2. Project covers and thumbnails, dithered at rest and resolving to the real
   image on hover or focus.
3. Small labels and the footer wordmark, set in a pixel typeface.
4. The transition when the theme changes.

Everything else is plain: generous whitespace, hairline rules, one accent
colour, no gradients, no shadows used for decoration.

### 5.2 No proof-number section (builder's call, delegated by the owner)

The owner said to keep the numbers section only if it is truly good. It is
not, for three reasons: the strongest figure for the RAG assistant is a
load-test target ("toward 500 concurrent users"), not a result; the 1M+ views
figure belongs to creative leadership, not AI; and unrelated numbers lined up
in a row read as vanity metrics. Instead, each number sits next to the work
that earned it: one headline metric per project row, and a short facts strip
in the hero (currently, education, based in, open to).

### 5.3 Structure

| Route | What it is |
|---|---|
| `/` | Landing page |
| `/project` | Full index of engineering work |
| `/project/[slug]` | Case study |
| `/design` | Archive of design projects and shots |
| `/design/[slug]` | Design case study |

`/about` and `/contact` redirect to `/#about` and `/#contact`. `/shots`
redirects to `/design`. Indonesian lives under `/id/...`; English has no
prefix.

Landing sections, in order:

1. **Nav.** Wordmark, Work, About, Contact, language switch, theme switch.
2. **Hero.** Label, two-tone headline, one or two sentences, two actions
   (view work, download CV), dithered portrait, facts strip.
3. **Selected work.** Three large entries (the Pokja AI RAG assistant, Sulo,
   NYC 311), then an indexed list of the rest: number, title, year, category,
   one headline metric. A link to the full index.
4. **How I build.** The RAG pipeline as a diagram: ingestion, embedding,
   retrieval, reranking, safety layers, serving. Each stage names the real
   component.
5. **Experience.** Rows from a single data source.
6. **About.** Short bio and grouped skills.
7. **Design and leadership.** A compact strip of thumbnails, the GDGoC
   results, and a link to the archive.
8. **Contact.** Email, social links, and the form.
9. **Footer.** Oversized wordmark in the pixel typeface.

### 5.4 Project tiers

- **Large entries:** the Pokja AI Unhas RAG assistant, Sulo, NYC 311 pattern
  mining.
- **Indexed list:** Smartfarm Tonasa, financial sentiment analysis,
  e-commerce trust simulation, Chatbot PUSTU, self-driving car RL, ICONNET
  finance dashboard, Cirebon Kuring Cafe, agent-hub.
- **Index page only:** dehazing with Dark Channel Prior, the two Kaggle
  entries, restaurant API, LockIn, MyFriends, QR generator.

New case studies to write: the Pokja AI RAG assistant, Sulo, Smartfarm Tonasa,
self-driving car RL, agent-hub, dehazing. Coursework repositories are left
out.

### 5.5 Case-study pages

One shared template for engineering and design case studies, replacing two
near-identical files of about 1,080 lines each. Sticky table of contents on
wide screens, left-aligned text (no justification), figures with captions, and
a summary block at the top: problem, approach, result, stack, links.

A case study without screenshots yet (section 7) shows a neutral dithered
placeholder cover and no gallery; nothing is left visibly broken.

### 5.6 Technical choices

- **Framework versions (owner allowed upgrades):** move to the current stable
  line while the site is being rebuilt anyway: Next.js 16.4, React 19.3,
  Tailwind CSS 4.3, and current versions of the remaining dependencies. Each
  upgrade follows its official migration guide. If a tool does not yet
  support a new major (TypeScript 7 and ESLint 10 are the ones to check),
  stay one major behind for that tool only.
- **Languages:** `next-intl` 4, English default without a prefix, Indonesian
  under `/id`. UI strings in `messages/en.json` and `messages/id.json`. MDX
  content split by locale. `hreflang` alternates and a sitemap that covers
  both.
- **Themes:** `next-themes`, class strategy, follows the device on first
  visit, dark otherwise. All colour through CSS variables with one token set
  per theme, replacing the three overlapping naming systems in
  `styles/globals.css`.
- **Type:** Geist Sans for text, Geist Mono for labels, Geist Pixel for the
  bitmap accents, all from the `geist` package through `next/font` (verified:
  `geist` 1.9.2 exports `font/pixel`). Poppins and its CSS `@import` go.
- **Dither:** a build script using `sharp` turns each source image into a
  1-bit ordered-dither mask. The page shows it as a CSS mask filled with the
  current text colour, so it follows the theme with no JavaScript, and
  crossfades to the real image on hover or focus.
- **Motion:** one library (`motion`, the successor of `framer-motion`). `gsap`
  and `ogl` are removed unless a kept component needs them. React Bits is used
  for at most two effects: `DecryptedText` on the language switch, and a pixel
  wipe on the theme switch built on the View Transitions API with an instant
  fallback.
- **Content data:** experience, skills and facts move out of components into
  typed, localised data files, so nothing is written twice.
- **Contact API:** schema validation with `zod`, a rate limit, and a honeypot
  field.
- **Build hygiene:** remove `ignoreBuildErrors` and `ignoreDuringBuilds`, fix
  the existing type error, delete the ten unused components and the unused
  dependency.
- **Images:** recompress `public/images` (50 MB today), serve through
  `next/image`, drop the 1.8 MB GIF from the nav.
- **Tests:** Vitest for content loading, locale routing and validation;
  Playwright for the landing page, language switch, theme switch, a case
  study, and the contact form.

### 5.7 Budgets

- Landing page transfer under 600 KB on first load (2.3 MB today).
- Largest Contentful Paint under 2.5 s on a mid-range phone.
- No layout shift from fonts or images.

## 6. Facts confirmed by the owner (2026-11-28)

These override the CV and the current site wherever they differ.

| Fact | Value | Source |
|---|---|---|
| GPA | 3.93 / 4.00 | Owner |
| Financial sentiment analysis | 90.6% accuracy and 0.907 F1-macro on 2,916 validation pairs, split by unique headline; 10,686 headlines, 14,409 aspect-sentiment pairs. Call it validation, not test: the same set drove early stopping. The earlier 86.67%, 100% on negatives and 96.25% confidence came from 15 hand-written headlines and are not results. | `ABSA.ipynb`, corrected by the owner on 2026-12-15 |
| E-commerce trust simulation | 530 fake reviews, 1,200 genuine reviews, 1,730 reviews in total, 6,000 shopper decisions, 20 iterations | Repository results (`data/results/summary_20251122_011614.csv`) |
| Cirebon Kuring Cafe | June 2025 – January 2026 (owner is fairly sure, not certain) | Owner |
| GDGoC Head of Creative Media | August 2025 – August 2026, finished | Owner |
| AI internship employer | Pokja AI, LTDKA (Lembaga Transformasi Digital dan Kecerdasan Artifisial), Universitas Hasanuddin. Until July 2026 the unit was DSITD (Direktorat Sistem Informasi dan Transformasi Digital). | Owner; LTDKA's existence and the July 2026 change checked against ltdka.unhas.ac.id and a news report of 7 July 2026 |
| AI internship entry | **One** experience entry, February 2026 – Present, because the job and the work did not change: "AI Engineer Intern · Pokja AI, LTDKA Universitas Hasanuddin", with the note "DSITD until July 2026". Do not describe the institution's structure beyond that. | Builder's call, owner asked to keep it simple |

| AI internship team structure | Do not mention team numbers or how the teams are divided ("Team 2", "three-team organization"). The structure changed under LTDKA and is no longer clear. Describe the work only. | Owner |

Two consequences:

- The simulation's "7,580 agents" on the current site does not match the
  repository: 1,200 + 530 + 6,000 is 7,730. Use 7,730, or avoid a total and
  state the three parts.
- **Never write "UniAI".** Refer to the work as the institutional academic RAG
  assistant built at Pokja AI Unhas (LTDKA). Its case study describes the
  system at the level of detail already public in the CV, with an
  architecture diagram and no screenshots.

The CV PDF in `public/cv/` still carries the old values (GPA 3.91, "UniAI",
DSITD, GDGoC "Present"). Replacing it is the owner's task; the site must not
contradict the table above in the meantime.

## 7. Assets the owner will send later

Raw screenshots are enough: PNG at native resolution (1920×1080 for desktop,
native size for phone and tablet), no device mockups, dummy data only.

| Project | Minimum | Ideal | What |
|---|---|---|---|
| Cirebon Kuring Cafe | 4 | 9 | Minimum: owner dashboard, customer menu (phone), tablet kitchen or cashier, employee attendance (phone). Ideal adds: customer checkout, customer order status, owner analytics, owner inventory, the other tablet screen. Optional: 2 photos of the system in use at the cafe. |
| ICONNET finance dashboard | 3 | 8 | Minimum: OPEX overview, cash-advance list or detail, PAGU overview. Ideal adds: login, OPEX upload with the review step, the other cash-advance screen, varcost chart, vehicle monitoring. Optional: 1 dark-mode screen. Needs the supervisor's permission. |
| Self-driving car RL | 2 | 2 | Split-screen DQN vs PPO training, and the track builder. Optional: one short clip. |
| agent-hub | 2 | 2 | The mission-control web monitor during a run, and the VS Code panel. |

Total from the owner: 11 minimum, 21 ideal.

Not needed from the owner: Sulo (public images in its repository), Smartfarm
Tonasa (captured from the live demo; 1–2 photos of the real greenhouse are a
welcome extra), dehazing (images in the repository), the Pokja AI RAG
assistant (diagram only).

## 8. Left to the builder

- Exact accent colour, checked for contrast in both themes.
- Spacing and type scale.
- The dither threshold pattern and cell size.
- Copy for the hero headline and section titles, in both languages.
- The Indonesian translation of all case studies, for the owner to review.

## 9. Order of work

1. Foundation: upgrades, cleanup, tokens, fonts, themes, languages, redirects.
2. Landing page.
3. Case-study template and the two index pages.
4. Content: new case studies, corrected facts, translation.
5. Quality pass: accessibility, performance, tests, review on a preview URL.
