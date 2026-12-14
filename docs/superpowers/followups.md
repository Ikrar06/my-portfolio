# Follow-ups deferred from reviews

Minor findings a review raised and the build did not act on. Each is a candidate for phase 5 (quality pass) unless noted.

## Phase 1 review (2026-11-28)

- M3 loaders do not validate `locale` themselves (unreachable since dynamicParams=false on [locale]; add hasLocale check in resolveContentFile)
- M4 social images live under app/[locale]/ so the English og:image URL 307s before serving
- M5 NEXT_LOCALE is a session cookie; the language choice is forgotten when the browser closes
- M7 frontmatter validation is partial (missing year defaults to current year; slug format, duplicate slugs unchecked; zod available)
- M8 getProjectBySlug runs twice per page (metadata + page); wrap in React cache
- M9 duplication (two [slug]/page.tsx twins, SECTION map in three files, PREFIXES hardcoded in next.config.ts, 'en' literals in lib/mdx.ts)
- M10 LocaleSwitch drops the query string and hash
- M12 SITE_URL uses ?? so an empty env value gives an empty origin; confirm NEXT_PUBLIC_SITE_URL on Vercel is https://ikrar.dev or unset
- M13 next-intl also sends Link rel=alternate headers (two hreflang sources); consider alternateLinks: false
- M14 structured data: alumniOf for a current student; JSON not <-escaped (static today)

## Rulings made during phase 1

- Setup: Ruling: no separate worktree; work on branch redesign-2026 in the main checkout — owner asked for a new branch and approved inline execution there — cost if wrong: main checkout is occupied by this branch until done.
- - T6 getFileNameAliases -> T7 next.config.ts redirects: risk — next.config.ts cannot safely import lib/mdx.ts (alias + MDX/React imports). Ruling: put alias discovery in lib/content/paths.ts using only fs + gray-matter, imported by relative path from next.config.ts — spec only requires old URLs to redirect — cost if wrong: one extra helper to move.
- Task 1: Ruling: @types/node raised to 24 here instead of Task 2 — vitest 5 requires >=22 as a peer — cost if wrong: none, Task 2 pins the same major.
- Task 1: Ruling: app/api/contact/route.ts touched (catch any -> unknown) although the plan lists it as untouched — lint must exit 0 and behaviour is the same — cost if wrong: none; the route is hardened in phase 2.
- Task 1: Ruling: vitest config is vitest.config.mts, not .ts — avoids Vite's CommonJS-config warning — cost if wrong: none.
- Task 1: Ruling: after any dependency change, regenerate node_modules and package-lock.json from scratch and check the lock lists native bindings for darwin-arm64 and linux-x64-gnu — incremental npm operations drop optional native packages (npm bug 4828), which broke vitest locally and would break Tailwind 4 on Vercel — cost if wrong: versions float within their semver ranges on each regeneration.
- Task 1: Ruling: dropped the tag/year/range filters from lib/projects.ts and lib/shots.ts, and deleted lib/utils.ts and lib/seo.ts — no caller is left after the old pages went, and untested dead code kept coverage at 44% against the 80% floor — cost if wrong: phase 2 re-adds a filter or the cn helper with a test (Task 8 recreates lib/seo.ts anyway).
- Task 2: Ruling: ESLint 9, not 10 — the plugins nested in eslint-config-next 16.4.6 (import, jsx-a11y, react) declare peers up to ESLint 9, so npm ls reports eslint 10 as invalid; the spec says stay one major behind when a tool lacks support — cost if wrong: one later bump.
- Task 3: Ruling: 404 and fallback copy changed after a ux-writing pass — notFound.body 'This page doesn't exist or has moved.' / 'Halaman ini tidak ada atau sudah dipindahkan.', notFound.home 'Go to the home page' / 'Ke halaman utama', fallback.notice 'This case study isn't translated yet. You're reading the English version.' / 'Studi kasus ini belum diterjemahkan. Anda sedang membaca versi bahasa Inggris.' — plan's wording blamed the address and gave a vague action — cost if wrong: copy only.
- Task 3: Ruling: tests/e2e/locale.spec.ts was not run red before the implementation (only the unit tests were) — the routes it exercises did not exist, and a red run costs a full build — cost if wrong: an e2e assertion that can never fail goes unnoticed; from Task 5 on, e2e specs are run red first.
- Task 6: Ruling: in lib/content/paths.ts the root is an optional LAST parameter (listContentFiles(kind, root?), resolveContentFile(locale, kind, file, root?)), not the first as the plan's Interfaces block says; also added loadProjectIndex, readFrontmatter, contentLabel and ContentFrontmatterError — production calls then build paths as path.join(process.cwd(), 'content', ...) which Turbopack can scope, and a file without title/summary now fails the build instead of being skipped with a console warning — cost if wrong: Tasks 7 and 8 must use these signatures (they do; read this line).
- Task 7: finding + Ruling: switching ID -> EN through next-intl's Link (or its router) left the address bar on /en when / had been visited before (client router does not apply the server redirect to a cached route). LocaleSwitch is now a plain <a href='/<locale>/...'> so the browser makes a full request and the server sets the cookie and redirects — cost if wrong: language switches reload the page instead of soft-navigating.
- Final: Ruling: unknown addresses now get one static, bilingual 404 document (app/global-not-found.tsx, experimental.globalNotFound, dynamicParams = false, catch-all route removed) instead of a 404 in the visitor's language rendered on demand — the on-demand 404 was blank without JavaScript and cached per URL without bound; a static page cannot know the language, so it shows English then Indonesian — cost if wrong: relies on an experimental Next.js flag; fallback is to restore app/[locale]/[...rest]/page.tsx.
- Final: Ruling: /ID redirects to /id (next-intl matches prefixes case-insensitively) rather than 404 as the plan's Review Focus 1 said — a visitor who mistypes the case lands on the page they meant — cost if wrong: none.
- Final: Ruling: public/robots.txt deleted; app/robots.ts is the one source (it follows the site address). The static file's Crawl-delay: 1 is dropped — it shadowed the route and Google ignores Crawl-delay — cost if wrong: one line to add to robots.ts.

## Phase 2a (2026-11-28): rulings

- Setup: Ruling: same branch redesign-2026, no worktree — continues phase 1 — cost if wrong: none.
- Setup: Ruling: the site icon is redesigned in Task 3 (pixel-grid monogram) — owner asked whether the old blue glass "I" should change; it contradicts the new world — cost if wrong: one asset to revert (old file is in git history as public/icon.ico).
- Task 1: Ruling: each dithered image ships in two polarities with baked token colours instead of one mask tinted by CSS: `ink` (dark areas drawn, for the light theme) and `lit` (bright areas drawn, for the dark theme); the portrait's white wall is removed by a flood fill from the image edges — one ink-on-paper bitmap tinted light on a dark page reads as a photographic negative, and the portrait source is a mirror photo against a white wall — cost if wrong: twice the (tiny) PNG files; the script reads the colours from styles/tokens.css so a token change needs `npm run dither`.
- Task 1: Ruling: the script is scripts/dither.mts run with Node's built-in TypeScript support, not .mjs — it imports lib/design/dither.ts directly, so the tested function is the one that runs — cost if wrong: needs Node >= 23.6 (engines already require 24).
- Task 2: Ruling: the type scale (plan Task 3) is added here because the figure caption uses text-figure and text-data; DitherFigure takes  and reads the photograph from the manifest instead of a  prop; the resolve runs 270ms (three held 90ms states) — follows from the Task 1 ruling — cost if wrong: none.
- Task 2: Ruling: the type scale (plan Task 3) is added here because the figure caption uses text-figure and text-data; DitherFigure takes a `resolve` boolean and reads the photograph from the manifest instead of a `photo` prop; the resolve runs 270ms (three held 90ms states) — follows from the Task 1 ruling — cost if wrong: none.
- Task 2: Ruling: a figure rests on the FINE dither, not the coarse one; the coarse dither appears only as a one-time entrance (coarse, then fine) on figures marked `enter`, and hover or focus goes from the fine dither to the photograph after one held step — seen in the render, 6px blocks at rest were too abstract and too loud for "bitmap that is not overdone"; this also makes the entrance the page's one authored motion moment — cost if wrong: the plan's three-step hover resolve becomes two steps.
- Task 2: Ruling: finer dither on the owner's request mid-build ("kecil kecil saja titiknya, really small, but not too small"): fine grid 288 on the long side drawn at 2px per dot from 768px up and 1px below (was 192 at 3px/2px); the coarse entrance grid is 144 — cost if wrong: one constant in scripts/dither.mts and one class.
- Task 3: Ruling: the hero portrait source is the owner's studio photograph (sent mid-build; copied from ~/Downloads/'Salinan FJR_5614.JPG' and reduced to 2000x3000 as assets/portrait-studio.jpg), shown as the whole seated figure, 274x288 fine dots. Its background is removed with a subject mask made on-device by scripts/subject-mask.swift (macOS Vision), because the white jacket and shirt are as light as the studio wall and the edge flood fill erased them; the photograph the dither resolves to is cut out with the same mask — cost if wrong: the mask needs macOS 14+ to regenerate (it is committed, so builds do not need it).
- Task 3: Ruling: the portrait is dither only. No photograph of the owner is published: the source opts out with `photo: false`, the figure has no photo layer and no resolve, the JSON-LD `image` is removed, and assets/ (the studio photograph and its mask) is gitignored because the repository is public — the owner said mid-build "perlu kah wajah asli? saya malu malu"; the resolve interaction stays for project covers — cost if wrong: one option to flip and `npm run dither`; a fresh clone cannot re-render the portrait without the source photograph.
- Task 4: Ruling: owner changes made while watching the build, all applied: (1) accent is blue, not lime (#2B59FF fill, #86A5FF / #1D3FD6 for accent text, white on the fill; contrast-tested) — "saya mau biru dong jangan hijau"; (2) the hero figure is no longer his portrait but an AI system that comes apart on hover (components/figure/exploded-system.tsx) — "jangan pakai bitmap foto saya ... ada efek di hovernya yaitu terbongkar"; (3) the hook is a plain portfolio statement, "AI engineer specializing in NLP. I train models and ship them as products." — he rejected two earlier hooks and asked for a normal one that names NLP as his strongest field and does not present him as a RAG engineer only; the figure's layers were generalised from a RAG system to an AI system for the same reason — cost if wrong: copy and tokens only. The plan's hero copy table and its "dithered portrait" are superseded by this line.
- Task 4: Ruling: final hook, chosen by the owner from four options with a request for a little humour: "Building AI that works outside the notebook. “It worked in Colab” doesn't count." (ID: "Membangun AI yang tetap jalan di luar notebook. “Di Colab jalan kok” tidak dihitung."). The supporting sentence lists the fields without ranking them, because he also asked not to name NLP explicitly — cost if wrong: copy only.
- Task 4: Ruling: the joke in the hook's second line is removed (owner: "terlalu cringe humornya"); final hook: "Building AI that works outside the notebook. From data and training to deployment." / "Membangun AI yang tetap jalan di luar notebook. Dari data dan training sampai deployment." — cost if wrong: copy only.
- Task 5: Ruling: the hero figure's layers are now the general ML lifecycle (Data, Training, Model, Evaluation, Serving, Product); 'Retrieval' and 'Llama Guard' were the last RAG/LLM-specific parts — owner asked whether the stack was general enough — cost if wrong: copy only.
- Task 5: Ruling: the landing page's one-line facts, short names and kinds live in data/work.ts in both languages, not in a frontmatter 'fact' field as the plan said, and the list has nine projects (dehazing added) — the landing page must read fully in Indonesian while case studies are still English, and the owner asked not to be shown as a RAG engineer only, so computer vision is listed — cost if wrong: copy moves into frontmatter later. A sixth short case study (dehazing) is written for the same reason.
- Task 5: Ruling: the first featured project is named "University academic assistant" / "Asisten akademik kampus", without "RAG" in the name; the NYC 311 figure is the upper rows of the lift heatmap, drawn with the same polarity in both themes (a chart's strong values stay dense) — owner asked not to be shown as a RAG engineer only — cost if wrong: copy and one crop.
- Task 5: Ruling: the six new case studies end with "Status" or "Limits" taken from each repository's README instead of the plan's "what I would do next" — writing his intentions for him would be invention — cost if wrong: he adds that section himself. Their facts come only from the READMEs and the CV and need his read-through.
- Task 5: Ruling: the hero figure rests closed only on a wide screen with a hovering pointer; on narrow windows it is open — closed, it left a tall empty box above the label list — cost if wrong: one media query.

## Phase 2a: notes

- Task 2: note: Task 2 was first marked complete with 2 e2e failures (routes.spec 'without JavaScript › / is readable and dark') because a command chain did not stop on the failing run; fixed in the next commit — the test now waits for the CSS entrance and ignores aria-hidden decorative layers. From here every commit is gated on the e2e result explicitly.
- Task 3: note: the old photographs public/images/foto-ikrar.jpg and foto-ikrar-pixelated.PNG are still in the repository and on the live site's About page. They are unreferenced on this branch; whether to delete them is the owner's call (raised in the checkpoint).
- Task 3: note: e2e hover/resolve assertions in tests/e2e/figure.spec.ts are marked fixme until Task 5 puts a resolving figure on the page. Unit tests cover the photo layer with a fixture manifest.
- Task 3: note: tests/e2e/shell.spec.ts was written before the implementation but first run after it (the build type-checks test files, so a red e2e run needs the components to exist). Its 360px assertion did go red and found a real overflow: Geist Pixel is proportional, not monospaced; the wordmark is now sized from measured widths.
- Task 4: note: the dithered portrait files (public/dither/portrait-*.png) and their generator remain but nothing references them. Keep or remove is raised with the owner at the checkpoint (possible use in the About section).

## Phase 2b (2026-11-28): rulings

- Setup: Ruling: experience, about and leadership were built and committed as one pass with one full verification, each still test-first — cost if wrong: a coarser commit to bisect.
- Task 4: Ruling: the contact form's fields are disabled until the page is interactive, so a browser can never submit a message into a URL on its own; a `noscript` note points to email — cost if wrong: a visitor on a very slow connection waits a moment before typing.
- Task 4: Ruling: messages are marked with a small pixel square (`components/sheet/marker.tsx`), with no error red and no side stripe — cost if wrong: errors read quieter than a red would; the words and the heavier field border still carry them.
- Task 4: Ruling: the rate limiter is in memory, which on a serverless host is per instance; a platform firewall rule is the real bound (listed below) — cost if wrong: a determined sender can exceed 5 messages in 10 minutes across instances.
- Task 5: Ruling: the wipe logic lives in `lib/theme/transition.ts`, and its mask tiles are built from the Bayer matrix and set on `<html>` only while a wipe runs — cost if wrong: a strict `style-src`/`img-src` policy without `data:` would block the masks and the theme would change with no wipe.
- Task 6: Ruling: figures are complete at rest and without JavaScript, play once as they scroll into view and replay on hover or focus (finish review, fix 1). This replaces "hidden until hovered" from phase 2a — cost if wrong: one CSS block and `components/figure/played-figure.tsx`.
- Task 6: Ruling: FIG. 02, 03 and 04 each carry a second, narrow drawing (304 units) for phones, at one unit per pixel (finish review, fix 3) — cost if wrong: two layouts to keep in step when a figure changes.
- Task 6: Ruling: the hero figure stays closed at rest only from 64rem with a hovering pointer; from 40rem its names sit beside the plates, and on a phone they are one ruled column — cost if wrong: one media query.
- Task 6: Ruling: the finish reviewer's "ceiling" ideas (zone marks, revision cells, dimension lines, a legend for the dot densities) are not built — the owner asked that the bitmap look not be overdone — cost if wrong: the sheet reads plainer than a full drawing sheet would.
- Final: Ruling: the outdated CV PDF (code review I1) is a release gate, not a code fix. `public/cv/Ikrar-Gempur-Tirani-CV.pdf` still says GPA 3.91 and "UniAI"; the corrected source is `cv/Ikrar-Gempur-Tirani-CV.tex` and no TeX is installed here. The Download CV action is kept — cost if wrong: if the branch is deployed before the owner replaces the file, the hero serves a CV that contradicts the page.
- Final: Ruling: the ICONNET sales case study keeps "February to June 2026" (code review I4). The private repository's commits run from 2026-02-25 to 2026-06-22, while the experience row ends the internship in April 2026 as the CV does. Only the owner knows which is right — cost if wrong: a reader sees two end dates one click apart until he answers.
- Final: Ruling: code review M16 was re-graded Important and fixed: the Cirebon Kuring case study said "June 2025 – March 2026" and "10 months"; the owner confirmed January 2026, so it now says January 2026 and 8 months.
- Final: Ruling: "I spent five years in design" (code review I3) was removed from the bio in both languages: no source states it. The sentence now says he worked in design and led creative teams — cost if wrong: one true number left out until he confirms it.
- Final: Ruling on what the code reviewer declined to judge: visual craft is the finish review's; transfer and LCP budgets, Indonesian copy by a native reader, security headers, the locale switch dropping the hash and old Tailwind classes in older MDX all belong to phases 3 to 5 as planned; team sizes at other organisations ("team of six") are not the Pokja AI team structure the owner asked to leave out.

## Phase 2b: for the owner

1. Replace `public/cv/Ikrar-Gempur-Tirani-CV.pdf` with a PDF compiled from `cv/Ikrar-Gempur-Tirani-CV.tex` before this branch is deployed.
2. ICONNET: did the internship end in April 2026 (CV) or did the sales dashboard work run to June 2026 (repository)?
3. Design: how many years, if he wants a number in the bio.
4. Delete `public/images/foto-ikrar.jpg` and `foto-ikrar-pixelated.PNG`? They are unreferenced here but still served, and still on the live About page.
5. Read the seven new case studies for facts, roles and durations; the ICONNET sales one draws on a private repository.
6. Add a platform rate rule for `POST /api/contact` (Vercel Firewall) as the real bound on message volume.

## Phase 2b: deferred minor findings (whole-branch code review)

- Contact API: take the client address from `x-vercel-forwarded-for` or `x-real-ip` rather than the first `x-forwarded-for` hop, and note the assumption; requests with no address share the key `unknown`.
- Contact API: the honeypot is named `website`, which identity autofill can fill; a hit is answered as sent and nothing is logged. Rename it to something with no autofill meaning and count drops.
- Contact API: an oversized body is reported as three invalid fields; `request.text()` still reads a body that lies about its length.
- Contact API: the name filter lets U+0085, U+2028/2029 and bidi controls through (cosmetic: mail goes through a JSON API); a non-ASCII email address gets the generic message.
- Contact API: a new mail client is built per request; the parameter `accepted` shadows a Map of the same name in `lib/contact/rate-limit.ts`.
- Contact form: no timeout on the request, so a hung connection leaves "Sending…"; the submit button is `disabled` while sending (some browsers drop focus; `aria-disabled` keeps it); the rate-limit message ignores `Retry-After`; if JavaScript is enabled but fails to load the form stays disabled with no note.
- Theme: `transition.ready` has no handler, so a skipped transition may log an AbortError in the console.
- Figures: the hero hint says "Hover" though focus works too; the hero group is a tab stop with no action.
- Markup: `<time dateTime={role.start}>` wraps a whole date range in `role-row.tsx` and `leadership.tsx`.
- Content: `data/experience.ts` says "the university's first national informatics competition"; the CV says "inaugural national-level" and the design case study says first by the department.
- Housekeeping: `allowImportingTsExtensions` in `tsconfig.json` and a `.gitignore` comment still refer to the deleted dither script; `type Locale` is redefined in four data files; `selected-work.tsx` repeats the `Section` markup (it now has its own top padding, so a prop on `Section` would remove the copy).
- Budget: the contact form brings zod into the client bundle; measure it against the 600 KB budget in phase 5.
- Figures: in the narrow FIG. 03 the "lift 12.4" label's ground halo cuts a small notch in the blue link it names (the wide drawing has the same condition); moving the label a few units left clears it. Noted by the finish reviewer's verdict pass, which ended in "ship".
- Copy: the Indonesian figure label was "Bulan rekor", a literal rendering the owner did not recognise; it is now "Rekor bulanan". All Indonesian copy needs a native read in phase 4.

## Phase 2b: where the build departs from its own system (found while writing DESIGN.md)

DESIGN.md records the build as it is. These are left for the phase 5 quality pass; none changes what a visitor can do.

- (Fixed with the motion pass.) `components/sheet/action.tsx` had `transition-colors duration-100`, the only eased motion in the build.
- The strongest link in FIG. 03 is drawn in `--accent` at 3px; text and thin strokes are meant to use `--accent-ink`.
- FIG. 03's lines are anti-aliased (diagonals between nodes); only its nodes are crisp.
- The theme toggle's icon is a round half-disc, unlike the pixel-grid mark, arrow and markers.
- `text-[0.9375rem]` appears in fourteen places without a token of its own.
- An invalid form field doubles its border with an inset `box-shadow`; it is a second pixel of border, not elevation.
- The North Star line and the colour names in DESIGN.md come from the direction contract and have not been put to the owner.

## Phase 2b: owner's answers (2026-11-28)

- CV: compiled here with Tectonic (`brew install tectonic`) and placed at `public/cv/Ikrar-Gempur-Tirani-CV.pdf`: two pages, GPA 3.93, no product name. Two changes to the source made that possible: the pdfTeX-only lines are now guarded so XeTeX compiles it too, and the text block is 0.15in taller so the Achievements section stays on page two. The CV shows his phone number, as the old public PDF did.
- ICONNET: "as the CV says". The sales case study now reads February to April 2026; the facts guard forbids "February to June 2026".
- Design: he has designed since class 10 (first year of senior high school). The bio says that, with no number of years.
- Old photographs: his call was "whatever is best"; both files are deleted from `public/images/`. They stay on the live site until this branch is deployed.
- Still open: the read-through of the seven new case studies, a platform rate rule for the contact endpoint, a native read of the Indonesian copy.

## Motion pass (2026-11-28, at the owner's request: "jangan lupa buat animasi animasinya")

- Ruling: four moments were added, all in held steps and all CSS (no Framer, no motion library): the hero plots itself on page open, link arrows step forward on hover, the submit button ticks while sending and the sent check is drawn, and the footer wordmark prints row by row on entering view. Sections do not animate in as they scroll past: one authored entrance and quiet feedback, not a reveal on every block — cost if wrong: the owner may want more; each is one CSS block to extend.
- Ruling: the first line of the hero statement is never animated, so the page's main content paints at once — cost if wrong: none for the visitor.
- Not yet done: a review of the motion by a fresh reviewer; LCP has not been measured with the entrance in place (phase 5).

- Owner, after seeing the motion pass: "masih kurang wow sih animasinya, tidak ada animasi scroll, tapi isokey kerja nanti saja" — the motion is not yet impressive enough and he wants scroll animation. Deferred by him, not dropped: plan a scroll-driven pass (still in held steps) after phase 3, and treat "restraint" as less binding for motion than for the bitmap look.

## Phase 3 (2026-11-28): rulings

- Setup: Ruling: a study without images shows no cover and no gallery; there is no placeholder (this overrides spec 5.5's "neutral dithered placeholder") — phase 2a ruled out dithered rasters and nothing may be faked — cost if wrong: studies still waiting for screenshots open with text only.
- Task 2: Ruling: the scroll-spy that marks the current section in the table of contents is not built; the contents are plain links that stay in view on a laptop — the owner asked for scroll animation as a later pass, and the two belong together — cost if wrong: a reader of a long study does not see where they are in the list.
- Task 2: Ruling: a `#` heading in a study's body is a section of the page, listed in the contents like a `##` — the page already has its one top-level heading — cost if wrong: none visible.
- Final: Ruling: the styling attributes in the seven older study bodies were removed from the content (markup only, no wording changed) rather than neutralised at render time — a unit test now forbids them, so the template alone sets a study in both themes — cost if wrong: a table that relied on a layout class reads as a plain table.
- Final: Ruling: an image file that exists but cannot be read as an image now fails the build; only a file that is not there is skipped. An image path must match the file's exact letter case, as the server requires — cost if wrong: a corrupt screenshot stops a deploy until it is replaced, which is the point.
- Final: Ruling: transparent artwork is given a ground chosen from its own tone (dark behind light work, light behind dark), the same in both themes — the Founding Father logo vanished on the light theme — cost if wrong: a piece meant to sit on the page colour gets a tile behind it.

## Phase 3: deferred minor findings (whole-phase code review)

- `study-summary.tsx`: a `liveUrl` written without `https://` becomes a relative link; validate link fields when content is loaded.
- `lib/mdx.ts` defaults a missing category to "Uncategorized" and a missing year to the current year, and the template now shows both as facts. No study lacks either today.
- On an `/id` page that falls back to English, some template text inside `lang="en"` is Indonesian (the summary's accessible name, generated alt text, the drawn figures' labels), and previous/next assume the neighbours share the study's language.
- A table in running text is `display: block` so it can scroll; a scrolling wrapper would keep table semantics in every screen reader.
- `sharp` is a devDependency but is imported by `lib/content/images.ts`; a build with dev dependencies omitted would fail (Vercel's default install is unaffected).
- Tests: no assertion that the last study has no "next"; "newest first" is checked against the loader's own output; one test wraps its assertions in `if`; no synthetic long-title or twenty-tool case at 360px.
- Each study page compiles its MDX twice (metadata and page) and reads every sibling's frontmatter; harmless at 44 pages.
- Only the first image of a single piece is shown in the archive; every piece has one today.
- The fact block's rules are uneven when the last row is not full (the rule above the second row spans only its cells).
- `text-[0.9375rem]` still has no token (now used on the detail pages too).

## Phase 4 (2026-11-29): translation

- All sixteen engineering studies and all six design studies have an Indonesian text in `content/id/`. The eight single pieces have Indonesian titles and captions; their bodies, which no page shows, are still English.
- Convention used: technical terms that Indonesian engineers say in English stay in English (retrieval, reranker, embedding, pipeline, upsert, load test, reward); dataset labels such as the NYC complaint types, status names and role names in code are data and are not translated; decimals use a comma and thousands a point; the reader is addressed as "Anda".
- Tests: a translation must keep its source's slug, year, tools, cover and links, and must differ from it in its title. The fallback to English is still covered by unit tests with a synthetic study and a temporary content folder; the four end-to-end fallback tests skip themselves now that nothing is untranslated.
- One change of substance, not just language: the Saung study said the name means "house"; the Indonesian text says "pondok", which is what the word means. The English source still says "house".
- Not done: a read by the owner or another native speaker. He was asked to read two studies before the rest were translated and replied "okee lanjutt"; that is a go-ahead, not a review.
- Not done in phase 4: deepening the case studies. Their content is as it was; only the language was added.

## Scroll motion pass (2026-11-29, the owner's "masih kurang wow ... tidak ada animasi scroll")

- Ruling: five scroll-driven effects were added with CSS scroll-driven animations (`animation-timeline`), no JavaScript and no library: figures and images resolve through the Bayer tiles, section rules are drawn, work rows arrive one at a time, FIG. 00 comes apart as the hero scrolls away, and a scale with a stepping marker sits beside the sheet from 90rem — cost if wrong: one block in styles/globals.css to tune or remove.
- Ruling: browsers without scroll-driven animations (Firefox at the time of writing) get the page whole, with the earlier time-based motion only. No JavaScript fallback was written — cost if wrong: those visitors see less motion, never a broken page.
- Ruling: the rows of the work list are at zero opacity until they scroll in. It is CSS alone, so it holds without JavaScript, but a row below the fold is not painted until reached — cost if wrong: a full-page screenshot or print taken without scrolling shows those rows blank.
- Not done: a review of this motion by a fresh reviewer; no measurement of scroll performance on a low-end phone; the owner has not seen it yet.
- Owner, on seeing the scroll pass: "perbaiki hero karena muncul 'selected work' duluan". Ruling: on a laptop the hero sheet now fills the first screen (`.hero-screen`, a minimum height of the window less the nav) and the selected work starts below the fold. This reverses finish-review fix 4 of phase 2b, which had tightened the hero so the heading showed; the owner's word decides — cost if wrong: one CSS rule and the hero tests.
- Owner, in the same pass: "masih kurang animasi teks dan komponen muncul saat di scroll". Ruling: blocks marked `data-reveal` (work entry text, role rows, bio and skills, leadership, contact, case-study summary and lists, index rows, section headings in running text) step up into place as they scroll in, and section titles print row by row. This is the per-block scroll reveal the first motion pass deliberately left out; he asked for it — cost if wrong: remove the attribute where it is too much.
- Found by the tests while adding it, and fixed: a block must never be half transparent on its way in (contrast), and a scroll range must end when the block is fully on screen, or the last block of a page (the contact form on a phone) never finishes.
- Owner: "perbaiki fig 00 agar smooth saat di hover, jangan langsung terbuka". Ruling: the hero figure now eases open and closed under the pointer (the one eased motion on the site); its openness is a registered number, the larger of the hover value and the scroll value, so the two never fight — cost if wrong: one rule to put the steps back.

## Phase 5 (2026-11-29): quality pass, first batch

- Measured on a local production build: the landing page transfers 418 KB on first load and 523 KB after scrolling to the end (budget 600 KB; 2.3 MB before the redesign); LCP is the first line of the hero statement, 36 to 132 ms locally; layout shift 0 on the landing page, a design study, the archive and an engineering study. Not measured: a mid-range phone on a real network.
- Fixed from the deferred lists: the contact API keys its limiter on the platform's own address header before the forwarded one; the hidden field is no longer named `website` and a dropped message is counted in the logs without its content; the form's request has a 15 s limit; a skipped view transition leaves no unhandled rejection; a role's period is two machine-readable dates; `text-[0.9375rem]` is now the token `text-small`; running text uses the body leading and the heading size; the hero hint says "Hover or scroll".
- Still deferred: `sharp` as a devDependency (moving it means regenerating the lockfile), the scrolling wrapper for tables, link-field validation, `Locale` redefined in four data files, the duplicated `[slug]` pages, and a review of all motion by a fresh reviewer.

## Footer and scrollbar (2026-11-29, the owner's references and questions)

- Owner sent two references and asked for a footer like them, "mungkin 'ikrar' saja", with bitmap and low opacity; then asked whether capitals were better and whether a fade or low opacity was a bad idea. Ruling: the footer is a statement, an Explore list, his profiles and "Write to me" as the action, then IKRAR in capitals in the pixel face, cut off at the foot of its field, in full ink that dissolves downward through bands of the Bayer pattern. Capitals because the lower-case word left most of the band empty (only the dot of the i and the k reached the top) and capitals match the figure numbers; a dot fade instead of low opacity because the faint version failed the contrast check on every page and read as grey mud — cost if wrong: one class and one mask to change back.
- Owner: "karena ada seperti scroll bar di kiri kayaknya scrollbar bawaan matiin aja deh". Ruling: the browser's scrollbar is hidden only where the scale is shown (from 90rem, with scroll-driven animations, without reduced motion); elsewhere there would be nothing left to show the reading position — cost if wrong: on a wide screen a person who relies on dragging the scrollbar has none; the page still scrolls by wheel, keys and touch.
- Owner, on the first version of the new footer: "kok jelek ya, coba perbaiki dan buat benar benar bebas anda berekspresi asal hasilnya sempurna". What was wrong: Geist Pixel has thin strokes and wide spacing, so the giant word looked gaunt, and the dissolve read as noise. Ruling: the wordmark is now "ikrar" in Geist Sans at weight 800, tightly set and cut off at the foot like his first reference, behind an even Bayer screen so it is shaded like the figures; the pixel face is kept for figure numbers only. The top block uses the hero's two actions instead of a large blue link — cost if wrong: the footer no longer uses the pixel face at all, which the first design doc had planned.


## Galleries and installed screenshots (2026-11-29)

- Ruling: a gallery is one sideways strip, not a wall of images. Laptop: every image at one height. Phone: every image whole inside one frame (square when the set has upright screens, 16:9 when it has none), so the row keeps one height and an unloaded image holds its place.
- Ruling: the strip has its own bar (a hairline track with a thumb) and two 44px arrow buttons, which also say that the row moves sideways. Without JavaScript the native thin scrollbar stays.
- Ruling: each screenshot has a one-line caption from the `captions` frontmatter; a captioned image has an empty `alt`.
- Not installed: Cirebon Kuring `owner-dashboard.png` (shows a bug: cards read zero), duplicate covers, `self-driving/training.mp4`. The archive's `_repos/dashboard-iconnet-src.tgz` is company source and is never copied into the repo.
- For the owner: the agent-hub manifest says the pipeline engine is a stub in the repo, while the case study says a mocked end-to-end run passes; the Smartfarm demo shows "no data for 70 days"; the cafe attendance screen shows the cafe's coordinates.

## Phase 5, second batch (2026-11-29): motion review and deferred minors

- A fresh reviewer read all motion (source only; it could not run a browser, so its findings were checked here with tests). Fixed: scroll reveals ran over the block's own height at the window's bottom edge, so they were hardly seen and tall blocks kept hopping while being read; every arrival now runs over a fixed distance inside the window (`cover <length>`). Scroll-driven motion is screen-only, so print is whole. A block holding keyboard focus is settled at once. FIG. 00 closes in 360 ms and opens in 620 ms. Gallery end buttons are `aria-disabled` and keep focus. Gallery images no longer carry an inert `data-resolve`.
- Ruling: FIG. 00 opening with scroll stays linear, not stepped — it follows the reader's own scroll, and stepping it beside the smooth hover the owner asked for would read as a stutter. DESIGN.md names it as part of the same exception — cost if wrong: one `steps()` to put back.
- Ruling: the gallery's arrow buttons scroll smoothly (native scrolling, as a swipe does); reduced motion gets a jump.
- Final: minor (deferred): the rule under a section heading rests half drawn in the lower third of the window; beat lengths differ between moments (40, 45, 70, 110, 240 ms); `.exploded:focus` rather than `:focus-visible`; the gallery bar appears after hydration; the five text parts of a work entry rise separately.
- Fixed from the deferred lists: a table in running text stays a table and its wrapper scrolls; a link field without its scheme is completed and anything that is not a web address or a site path stops the build.
- Tried and undone: moving `sharp` to `dependencies`. `npm install` rewrote the lockfile without the other platforms' optional binaries (rolldown, fsevents), which would break tests on Linux. Still deferred; Vercel's default install is unaffected.
- For the owner: one study links to a bare IP address over http (`http://44.216.9.251`).

## GitHub activity, CV link, LTDKA (2026-11-29)

- Owner asked for a custom GitHub activity display through the API. Ruling: FIG. 05 in About, a year as a calendar of Bayer-dot cells with the busiest day as the one blue mark, three figures beside it as ruled rows. Asked on the server with `GITHUB_TOKEN` (classic token, `read:user`), cached for a day. With no token, or when GitHub fails, the figure is left out and the reason is logged without the token — cost if wrong: a failed daily refresh hides the figure until the next one. `GITHUB_TOKEN` must also be set in Vercel.
- Owner: the CV should open in a new tab, not download. The two actions are now "View CV (PDF)" / "Lihat CV (PDF)" with `target="_blank"`; `Action` lost its `download` prop.
- Owner asked for LTDKA to be spelled out. Confirmed from the university's own site (ltdka.unhas.ac.id): Lembaga Transformasi Digital dan Kecerdasan Artifisial. The English rendering "Institute for Digital Transformation and Artificial Intelligence" is a translation made here, not an official English name. It sits in the role's note and in the case study's client field; tight places (the hero's title block, titles, the work list) keep the acronym.

## Scrolling felt heavy (2026-11-29)

- Owner: "experience scrolling seperti tidak smooth, seperti tersendat sendat kayak berat". Measured with a traced scroll at 4x CPU slowdown: without scroll motion the page does no style, layout or paint work per frame; with it, style was recalculated on every frame, 99 layouts and about 350 paints over 520 frames. Main-thread time was small (well under 1 ms a frame unthrottled), and the dropped-frame count in headless Chrome was unstable (0 or 73 between runs), so real jank is not proven here.
- Ruling: movement tied to scroll is now continuous instead of stepped (blocks rising, the heading rule, the scale marker), and the scale marker moves by transform instead of `top`. Stepping a block five times while the page moves under it reads as a stutter whatever the frame rate. Appearances stay in held steps — cost if wrong: the reveals lose some of the "plotted" character; one timing function each to restore.
- Still on the main thread every scroll frame: the dither on figures (`mask-image`), the title print (`clip-path`), FIG. 00's openness (a registered custom property). If the owner still feels weight on his own machine, the dither on large figures is the next thing to lighten, then FIG. 00's scroll opening. Not measured: a real phone, Safari, a 120 Hz display.

## The header stays (2026-11-29)

- Owner: "header atau navbar diatas memang bagus begitu, tidak ikut scroll atau gimana baiknya? coba pikirkan mendalam konsepnya lagi". Ruling: it stays. The landing page is one long page whose navigation is its sections, and case studies are long; a header that scrolls away costs a trip to the top to change section, language or theme. It is a sheet's running title strip: thin (2.875rem), solid, ruled, no blur. It also says where the reader is with the blue square. On a phone only the section row stays, so it costs 46px, not 90 — cost if wrong: one class to make it static again; the offsets are one variable.
- Considered and not done: hiding it on the way down and showing it on the way up. It adds motion and script to save 46px.
- The tests for this were written before the code but were not seen failing first (they ran once, after the change).

## Job title at Pokja AI; a retired link (2026-11-29)

- Owner was unsure "intern" fits: the work is paid, meetings are paid, it has no end date and can continue after graduation, but an appointment letter (SK) can only be issued once he is no longer a student. He left the choice here ("pakai yang terbaik saja menurut anda"). Ruling: "AI Engineer (Part-time)" / "AI Engineer (Paruh Waktu)" on the site (hero, experience, case study) and in the CV, which was recompiled (2 pages). Not an internship, not yet appointed staff — cost if wrong: if his supervisor would describe it as an internship, the title should go back; he was advised to ask, and to match LinkedIn.
- The Restaurant API study linked to a bare Elastic IP that now answers 403 "User is not authorized" on every path, which reads as an address no longer his. The live link and the address are removed; the deployment is still described.
- Measured after the additions: landing 458 KB first load (budget 600), CLS 0 on every page, LCP 28–212 ms locally except the design archive at about 980 ms, which preloading its first row of covers did not improve.

## Study links, a whole-site sweep, Sulo downloads (2026-11-29)

- Owner: the live-site and code links were not prominent enough. They are now actions; the live site is primary.
- Owner: "periksa semuanya". A sweep of all 50 pages in both languages at two sizes (status, console and page errors, failed requests, broken images, missing alt, duplicate ids, unnamed links, anchors to nothing, raw message keys, sideways scroll) found nothing but the Vercel analytics scripts, which exist only on Vercel. Of 98 distinct links, one was dead for visitors: the Cirebon Kuring repository is private, so its link is removed ("Repository: private"). LinkedIn answers 999 to any automated check; not a fault.
- Owner asked for Sulo's real downloads, live, and for Chrome Web Store installs through an API. Ruling: release downloads are read from GitHub's Releases API for the repository a study names in `releases` (Sulo: `Ikrar06/sulo`), cached for an hour, shown under the stack row. They are labelled downloads, not users. The Chrome Web Store has no API for install statistics (its API publishes items); its figure cannot be read by the site, live or otherwise, and is named as not included — cost if wrong: none; a dated, hand-written figure could be added to the study's text if he wants one.

## Visual pass over every page (2026-11-29)

- All 25 English pages were photographed in full at 1440px (light) and 390px (dark) and looked at as contact sheets. Layout is consistent across the studies. One fix: the agent-hub cover was a full screenshot whose lower half is empty and nearly the site's own ground, so it read as an empty frame; the cover is now the top 640px of the same screenshot (`monitor-cover.png`); the gallery keeps the full one.
- Seen and left: LockIn's "Explorations" are low-fidelity wireframes, half white by nature; galleries with two or three images do not fill the row. The 390px sheets are too small to judge detail; phones rest on the end-to-end tests and the close-ups taken during the day. The Indonesian pages were not photographed.

## The indexed work list gets drawings (2026-11-29)

- Compared side by side with the live old site, the redesign had one real loss: the landing page showed no pictures of the ten listed projects (the old one had thumbnail cards). First tried the studies' cover images as thumbnails; the owner found them uneven ("ada yang cover ada yang ss aplikasi"), and three studies only have posters and one has no image. He proposed a designed card instead. Ruling: each listed project is led by a small code-drawn glyph (144×88, the figures' dots and lines, one blue mark), ten different drawings on one sheet. The section again loads no raster image — cost if wrong: the glyphs are schematic, not evidence; the real screenshots stay one click away in the studies.

## Figures draw themselves (2026-11-29)

- Owner: "improve semua animasi di fig ... fig lain masih jelek animasinya". The figures' parts used to blink in on a 110 ms beat. Ruling: each part now arrives in a way that says what it is — lines are drawn end to end (`line`), bars rise from their foot (`grow`), rows are laid down (`wipe`), marks grow from their centre (`mark`), the pipeline's wire falls from layer to layer (`fall`), the rest rises a little (`pop`) — eased out, on an 80 ms beat. This is a second eased motion beside FIG. 00, by his choice. A figure is marked `played` 3.6 s after it enters, so nothing is left running and a hover's end cannot restart the entrance — cost if wrong: the "held step" character of the figures is gone; the old rule is in git.
- FIG. 01: a wire is laid layer to layer and each mark lights as it arrives. FIG. 02: the connectors are drawn from the core, then each app's rows are laid down. FIG. 03: fourteen links are drawn one after another, then the strongest, slower, then its name. FIG. 04: the first bar rises, then the taller, then the change and the record. FIG. 05: the year sweeps in week by week, then the busiest day. FIG. 00 is unchanged.

## Scrolling still felt heavy: arrival is no longer tied to the scroll position (2026-11-29)

- Owner, after the first fix: "scroll masih terasa patah patah dan berat". Ruling: nothing but the scale's marker follows the scroll any more. A block is held back below the window and let in once when it comes into view (`lib/motion/arrive.ts`, `data-seen`), then it is static. The dither on figures and images, the printed titles, the heading rules, the rows of the work list and the footer wordmark all arrive this way; FIG. 00 opens once the hero has mostly left the window. The holding back is turned on by a script in the head only where it can be undone, and lifted after 4 s if the page script never takes over.
- Measured (headless Chrome, 4x CPU slowdown, landing page at 1440px). A pass over a page whose blocks have all arrived: 23 paints and 37 layouts in 515 frames, against about 350 paints and 99 layouts before. Below 90rem, where there is no scale, style is recalculated 41 times in 511 frames; with the scale it is still recalculated on every frame, because a scroll-driven marker costs that whatever it animates. A first pass, while blocks and figures are arriving, does more painting than before (842 paints against 349) in short bursts that do not depend on scrolling. No measurement here, before or after, showed frames being dropped: the heaviness he feels was never reproduced.
- Not ruled out as the cause of what he feels: he reads the site through `next dev` (the development badge is in his screenshots), and through the whole session builds and browser test suites were running on the same machine, each for a minute or more. Not measured: his own browser, Safari, a 120 Hz display.
- Next if it is still heavy on the production build with nothing else running: remove the scale's marker (the last thing tied to scroll), then the figures' own drawing animations.
- Also fixed on the way: the hero's entrance used `1ms linear`, which a frame could catch at a faint in-between value (it failed contrast in a test run); it is now a true held step.

## The landing page's selection is curated (2026-11-29)

- Owner, after asking what makes a portfolio stand out: curate what is on the landing page. Ruling: the indexed list goes from ten to six, strongest evidence first — the ICONNET finance dashboard (work for a company), Cirebon Kuring (work for a client), Smartfarm and the anamnesis chatbot (live systems), then the financial-news sentiment model and the self-driving car (model work). Off the page, still in the index: the ICONNET sales dashboard (one system per employer), agent-hub (its engine is reported as a stub), the e-commerce simulation and dehazing. The link under the list now says how many there are in all ("See all 16 projects") — cost if wrong: the list is one array in `data/work.ts`; the four removed glyphs are in git.
- Not done from the same advice, by his word: deepening the Pokja AI study (the application is not finished). Still open and his to supply: a recommendation from a supervisor, a screen recording of the private systems with dummy data, when he graduates and can start; READMEs of the public repositories and a technical note or two were suggested and not asked for.

## The university assistant leads the work (2026-11-29)

- Owner: make the university academic assistant "lebih menonjol dan wow karena itu benar benar official dan tergabung dengan unhas". Ruling: it is the lead of Selected work, set apart from the other two featured studies in a framed sheet of its own, as the hero is: its name at display size ("Hasanuddin University's academic assistant" / "Asisten akademik Universitas Hasanuddin"), described as an official university system, FIG. 01 beside it, the way in as the primary action, and six ruled cells along the foot (for whom, where it is built, his part, how it is served, the load target, the status). Every cell repeats what the case study states; it says "In development" and names 500 concurrent users as a target, because neither is a result yet. "Official" is his word for it — cost if wrong: if the unit would not call the system official in public, the kind line should lose the word.
- The product's own name is still never written, and nothing about the team.

## Role scope, links that can be checked, study links at the head (2026-11-29)

- Owner: since the move to LTDKA the whole assistant is his responsibility — he designs the frontend, the backend and all the AI processing; one colleague also works on it, whom he does not want foregrounded. Ruling: "My part" and every description of the role now say he builds it end to end (interface, backend, AI pipeline), on the site and in the CV (recompiled, 2 pages). The wording states the breadth of the work and does not claim he works alone — cost if wrong: a reader may infer a solo project; if asked, the honest answer is one colleague.
- Each organisation in Experience links to where it can be checked: LTDKA to its site on the university's domain, ICONNET to the account of the Sulawesi unit he worked in (the company has many units), Cirebon Kuring to its account. The lead entry's "Built at" cell and the study link to LTDKA as well. A link set inside other text is now plainly a link (link colour, underline, outward arrow), after he found the first version not visibly clickable.
- Owner: the live-site and code actions were lost beside the tool list. They now stand under the study's title, inside the header's frame; the stack row holds only the tools.
- Asked and advised against, not built: a marquee of logos (Unhas, ICONNET, Sulo) under the hero, and logos in place of text for the tech stack.

## A study's sections no longer repeat its summary (2026-11-29)

- Owner noticed that on a case study the pattern problem, approach, result appears twice: the short summary at the top and again as the headings of the text. True for the seven newer, shorter studies (Pokja AI, Sulo, agent-hub, dehazing, ICONNET sales, self-driving car, Smartfarm), whose sections were headed "The problem / The approach / The result". Ruling: the summary stays as the short version; those sections are now headed by what they say (for Sulo: "Coursework scattered across course pages", "How it earns trust", "What a student gets"), in both languages. Only headings changed, not the text under them. A test fails if a study heads two or more sections with the summary's own labels — cost if wrong: the table of contents is less uniform across studies; it is more informative.
- A test of FIG. 00 closing was sampling from outside the page and had become marginal once the close was shortened to 360 ms; it now samples every frame inside the page.

## A recording on the self-driving study (2026-11-29)

- The archive of screenshots held a 12-second clip of real training (2000×700, H.264, 0.8 MB) that had not been installed. It is now shown on the self-driving study under "In motion": a video the visitor starts, never one that starts by itself, with the still in its place and nothing loaded until asked (`clip` in the frontmatter, `lib/content/clips.ts`). A study that names no clip, or a file that is missing, has no player. Playback itself is not covered by a test: the test browser has no H.264 decoder; the file is served as `video/mp4` and the markup is tested.

## SEO audit (2026-11-29)

- Owner asked whether SEO is in order. Audited what the built site serves. Sound already: titles, canonical addresses, hreflang for both languages and x-default, a sitemap of 50 addresses with alternates, robots, the Person structured data, 404s, permanent redirects for the old addresses, icons.
- Fixed: case studies and the two indexes had no picture for link previews (their own `openGraph` replaced the parent's image); each now has a generated card with its own title (`lib/og-card.tsx`, an `opengraph-image` beside each page). The indexes repeated the home page's description; they now describe themselves. A description for search results is cut at a word within 160 characters; the link preview keeps the whole sentence. A case study now tells search engines what it is (CreativeWork) and where it sits (BreadcrumbList).
- While doing this an existing end-to-end spec (`tests/e2e/seo.spec.ts`) was overwritten by a new file of the same name; noticed from the test count, restored, and the new tests live in `sharing.spec.ts`.
- For deployment: robots and the sitemap take their host from `NEXT_PUBLIC_SITE_URL`. Locally that is localhost; on Vercel it must be unset or `https://ikrar.dev`.
- Not done: `lastmod` in the sitemap, a web manifest. The build prints a tracing warning for the file checks in `lib/content/` (it reads `public/` by a computed path).

## FIG. 00's layers, checked against sources (2026-11-29)

- Owner asked whether the layers of FIG. 00 are right and sent three infographics. Checked: Google Cloud's MLOps guide gives the order of building an ML system as data extraction, analysis, preparation, training, evaluation, validation, serving, monitoring; Intel, IBM and an ACM paper describe a stack with infrastructure at the base, then data, models, and the application on top. Bottom to top the figure reads Data, Training, Model, Evaluation, Serving, Product: the same order as Google's steps, with the application on top as in the stack view. Ruling: the six layers and their order stay.
- What it is not: a standard. No single canonical layering exists, and the figure mixes stages of work (training, evaluation) with things (model, product). Its caption now says what the order means ("An AI system, from data to product") instead of implying fixed layers.
- Not adopted: the "seven layers of AI architecture" infographics (Physical, Data Link, Computation, Knowledge, Learning, Representation, Application). They borrow the OSI network model's names, no original source could be found for them, and their order is not a dependency order (API integration sits below computation; data preparation sits above training). The third image he sent is the layers of a computer system, not of an AI system.
- Left out on purpose: monitoring (Google's last step) and a separate infrastructure layer. The site makes no claim about monitoring in production, and the hardware is named inside Serving.

## What the server ships with each page (2026-11-29)

- The build warned that the file checks in `lib/content` made it trace the whole project. Measured: every case-study and design page's server bundle carried the tests, the coverage report and the source folders along with the public folder, 102 MB each. The path into the public folder is now written out (`publicFile` in `lib/content/images.ts`), so the build ships only `public/` and `content/` with those pages: the warnings are gone and the junk with them (98.6 MB, nearly all of it the images those pages read when they are regenerated, and `node_modules`). Pages that read no image stay at 37 MB.
- Why the public folder has to ship at all: the Sulo study and the landing page are regenerated on the server (hourly and daily, for the GitHub numbers), and a study reads its images' sizes when it is rendered. If those files were not shipped, a regenerated page would silently lose its images. Not verified on Vercel itself; verified here that the files are in each page's trace.

## The address decides the language (2026-11-29)

- After the redesign went live the owner asked for English as the default when ikrar.dev is opened. Until then a device set to Indonesian was sent to `/id`. Ruling: the device's language is no longer followed (`localeDetection: false`); ikrar.dev is English for everyone and Indonesian is one press away, and stays chosen as the visitor moves through the site because the links carry `/id`. Search engines still learn of the Indonesian pages from the alternates on every page — cost if wrong: an Indonesian reader has to press the switch once.
- 2026-12-04: Ruling (owner): every figure comes apart under the pointer like FIG. 00, using `motion` (Framer Motion) springs; this replaces "replay on hover or focus". The footer wordmark's letters rise under the pointer. Motion stays CSS for everything that plays by itself; `motion` drives only pointer-following values (`--open`, `--px`, `--py`, the wordmark letters). Cost if wrong: `components/figure/use-figure-open.ts`, `exploded-lean.tsx`, `components/site/wordmark.tsx`, and the "FIG. 0x opens" CSS blocks.

## One orange, and less on the hero (2026-12-04)

- Ruling (owner, then by vote): the accent is signal orange #FF5A1F in both themes, with near-black text on it; ink #FF8A5C on dark, #A93509 on paper. The owner found blue with violet "weird" and said changing the blue was allowed; three reviewer agents judged screenshots of blue, orange and vermilion (orange 2, vermilion 1, blue 0). Supersedes the 2026-11-28 "accent is blue" ruling. Cost if wrong: token values, og cards and icons only.
- Ruling (owner): the coloured, moving dither field behind FIG. 00 was "too much" and is removed entirely (`lib/dither/field.ts`, `components/dither/`). Colour lives in the figures themselves, in one hue: the plates are density ramps in the accent. Every new effect is checked on a screenshot for "too much" and for whether it belongs to the sheet.
- Even half-tone checkerboards on large faces read as boring to the owner ("kotak kotak catur"); faces that carry weight (FIG. 00's plates, FIG. 02's core, FIG. 04's bars, the footer wordmark) are now ramps on the 8x8 Bayer matrix.
- Site icon: the owner rejected a pixel "I"; three reviewers voted among six drawings, two for a block of plates with an orange top (FIG. 00 in little). Its checkered top was replaced by a solid one for the same reason as above.
- Lead project: instead of a looping border beam (rejected as likely too much), a one-time plotter head traces the frame and rests on its top left corner.
- Header from 40rem: 3.5rem row, 32px mark, 15px name. Below 40rem the stuck row stays 2.875rem.

## Redesign "Sel", hero and section markers (2026-12-14)

- Ruling (owner): header, hero and fact strip fill exactly one screen on every device (svh), unlocked under 560px of height. Where it does not fit with a headline of 2.25rem or more, the headline keeps its size and the strip is cut a little (owner, 2026-12-14); since the phone header became one row that is only Indonesian at 360x640, by 52px. The distances in the hero are fixed and the height to spare is above the name label. Replaces the ruling of the same morning that the hero is as tall as what it holds.
- Ruling (owner): the bracket in the headline is the mascot and the pause button; the big Sel and the separate button are gone. Its eyes play a fixed sequence and do not follow the pointer.
- Ruling (owner): the rail of section markers is gone; each section after the hero has a marker by its title, numbered from 1.
- Ruling (owner): no middle dot as a separator in anything made or changed from now on.
- For phase 6: the footer's "reduce motion" button must also stop the turns in the headline; DESIGN.md still describes the old look.
- Ruling (owner, 2026-12-14, after the phase 3 rework): on a phone the header is one row of 56px with Sel alone, the three sections and the two switches; the facts are a grid of three rows (Currently; Education and GPA; Based in and Open to); the brackets in the headline can be hit on 44 x 44px; a marker that a jump went past is its number at once.
- A block on a ground of its own takes the page's colour while the last empty pixels of it pass under the header (`leave` in `styles/shell.css`), so no bright line shows there. It needs scroll-driven animations; a browser without them still shows the line.
