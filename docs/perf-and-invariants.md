# Performance, dead code, bug tests and invariants

Base: `41918fe` (`feature/landing-polish`). Measurements were taken against `16c25bc`, before the rebase. Branch: `feature/web-perf-invariants`.

## How it was measured

`node scripts/measure.mjs` builds nothing. Run `pnpm build` first. It starts `astro preview`, loads each page in headless Chromium as a Pixel 7 on throttled Slow 4G (150 ms RTT, 1.6 Mbps down), and reports the median of 3 runs. "Initial" counts the bytes transferred until the `load` event plus 3 s, with no scrolling. "Scrolled" scrolls the whole landing page.

## Results

| Metric (Slow 4G, Pixel 7) | Before  | After   | Change                                    |
| ------------------------- | ------- | ------- | ----------------------------------------- |
| `/` load event            | 9253 ms | 2226 ms | 4.2x faster                               |
| `/` LCP                   | 1384 ms | 1128 ms | 1.2x faster                               |
| `/` bytes, initial        | 1834 KB | 968 KB  | -47%                                      |
| `/` bytes, full scroll    | 1863 KB | 997 KB  | -46%                                      |
| `/ayuda/` load event      | 5003 ms | 755 ms  | 6.6x faster                               |
| `/ayuda/` bytes, initial  | 965 KB  | 99 KB   | 9.7x smaller                              |
| `dist/` size              | 8747 KB | 4058 KB | -54% (the GIF removal came from upstream) |
| Tracked repo bytes        | 8.86 MB | 4.35 MB |                                           |

The goal was 100x. The real gains are 4x to 10x. On `/`, 656 KB of the remaining 968 KB is the hero clip (`hero.webm`), which starts playing on load. Going further means a product decision about that clip, such as showing only its poster until the visitor taps or on Save-Data connections.

## What changed

- Fonts: the six TTF files (2.3 MB, Andika Bold alone was 658 KB on every page through the footer) are now Latin-subset WOFF2 (85 KB for the five used). Andika Regular was never rendered (every `font-school` use is bold) and is gone. `pnpm sync` now subsets with `uvx pyftsubset` (fonttools), so it needs `uv` on PATH.
- Dead assets: four screenshots that were never shown (each of those phones plays a clip) and the `existsSync` fallback that chose between a clip and a screenshot. `ClipPhone` now takes either a typed `clip` or a `screen`.
- Duplication: one `pages` list in `site.ts` feeds the sitemap and `llms.txt`. The footer columns moved to `site.ts` and reuse `nav`.
- Removed `/borrar-cuenta/`: account deletion lives in the app. It is now in the list of pages the e2e suite expects to return 404.
- Footer link label is now `llms.txt`.
- `llms.txt` and `llms-full.txt` are now a single `llms.txt` with the summary, the FAQ and the privacy summary.
- `public/_headers` serves `llms.txt` and `robots.txt` as UTF-8. Production served `llms.txt` as `text/plain` with no charset, so browsers showed «TÃº» instead of «Tú».

Hand-written code (excluding tests and the measure script) went from 2381 to about 2330 lines. The site was already small, and halving it would delete pages, not dead code. `feature/landing-polish` has since removed `public/clips/hero.gif` (2.3 MB, unused).

## Bugs found while writing the tests

| Found by                   | Bug                                                                                                                                   | Status                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| fast-check, `parseTheme`   | `const colorsDark = {…}` declared before `colors` made the sync read the wrong object (counterexample shrunk to one key)              | Fixed (`\b` after the name). The app does not do this today. |
| fast-check, width 320 px   | `/ayuda/` and `/borrar-cuenta/` scrolled sideways by 31 px. The `soporte@…` button could not wrap. Already present at the base commit | Fixed (`.btn` can wrap)                                      |
| fast-check, header targets | The logo link was 36 px tall under 640 px, and the desktop nav links were 40 px tall from 1024 px                                     | Fixed (44 px minimum)                                        |
| User report                | `llms.txt` mojibake (no charset)                                                                                                      | Fixed (`_headers`)                                           |

## Every fixed bug as a test

The web repo has 9 commits. These are its bug fixes:

| Commit      | Bug                                                      | Test                                                                                                                                                                                     |
| ----------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `a3d6d02`   | Sitemap and footer links had no trailing slash           | `src/lib/site.property.test.ts`: every internal href is canonical, resolves to a page and anchor, and for any date the sitemap lists every page once with an absolute trailing-slash URL |
| `6dae313`   | «Zona de papás» copy                                     | Same file: no page, FAQ, legal text or `llms.txt` says «papás»                                                                                                                           |
| `8d91c76`   | Small touch targets and sideways scroll on narrow phones | `tests/e2e/layout.property.spec.ts`: random widths from 320 to 1440 px, all pages, no sideways scroll, and header controls at least 44 px tall                                           |
| `cbeb380`   | Removed `/pantallas/`                                    | Existing e2e 404 check, now also for `/borrar-cuenta/`                                                                                                                                   |
| this branch | `llms.txt` without charset                               | Every `*.txt` endpoint needs a UTF-8 rule in `public/_headers`                                                                                                                           |

Mutation check: changing `/ayuda/` back to `/ayuda` and reintroducing «Zona de papás» each make exactly one test fail.

## Invariants

"Proven" means every case in a finite domain was checked. "Property" means fast-check sampled random cases (100 per run by default). It is evidence, not a proof.

| #   | Invariant                                                                                 | Status                                                                                                                                            |
| --- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Every internal href in `site.ts` (nav, footer, pages) is `/…/`, `/…/#id` or a static file | Proven. Hrefs written inline in `.astro` files are not covered.                                                                                   |
| 2   | Each of those hrefs points to an existing page, endpoint or anchor                        | Proven                                                                                                                                            |
| 3   | The public page list equals the routable `.astro` pages, minus 404                        | Proven                                                                                                                                            |
| 4   | The sitemap lists each page once, absolute, with a trailing slash, for any build date     | Property                                                                                                                                          |
| 5   | Every clip ships as webm, mp4 and a webp poster                                           | Proven                                                                                                                                            |
| 6   | Every character in `src/` is inside the WOFF2 subset                                      | Proven for source text. Text from outside `src/` is not checked.                                                                                  |
| 7   | No copy says «papás»                                                                      | Proven over the content corpus                                                                                                                    |
| 8   | No page scrolls sideways at widths from 320 to 1440 px                                    | Refuted, then fixed. After the fix, all 5605 cases (every integer width × 5 pages) were checked once by resizing. The suite runs 25 random cases. |
| 9   | Header controls are at least 44 px tall at any width                                      | Refuted at 320 px and 1024 px, then fixed. All widths were checked once. The suite runs 20 random cases.                                          |
| 10  | The FAQ JSON-LD matches the visible FAQ questions                                         | Proven (one static page)                                                                                                                          |
| 11  | With reduced motion, no clip plays                                                        | Tested (e2e)                                                                                                                                      |
| 12  | `parseTheme` reads back any theme the app can declare                                     | Refuted (prefix collision), then fixed. Property.                                                                                                 |
| 13  | `parseTheme` handles nested objects inside `colors`                                       | Refuted by reading the code: the lazy `\{…?\}` match stops at the first `}`. Not fixed because the app does not nest.                             |
| 14  | `parsePalette` resolves every literal and `colors.x` reference                            | Property                                                                                                                                          |
| 15  | `normalizeShape` keeps every field, and the stroke defaults to 3                          | Property                                                                                                                                          |
| 16  | `tokensCss` emits one variable per token                                                  | Property                                                                                                                                          |
| 17  | Every `.txt` endpoint is served as UTF-8                                                  | Proven for `_headers`. Checked against local `wrangler dev`, not against production.                                                              |
| 18  | The CSP allows every inline script                                                        | Open. Only covered indirectly by the e2e test that checks for no console errors.                                                                  |
| 19  | `og.png` is 1200×630 as the meta tags say                                                 | Open                                                                                                                                              |

## Notes

- In this environment `astro preview` detaches itself, so the Playwright `webServer` command exits early. Start `astro preview --port <p>` first, then run `PLAYWRIGHT_PORT=<p> pnpm test:e2e`, and stop it with `astro preview stop`.
