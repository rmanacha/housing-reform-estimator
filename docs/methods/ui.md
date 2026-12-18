# The website: pages, how changes are computed, when to use the command line

The website in `web/` is a static site (Vite 7, React 19, TypeScript, in the Community Solutions design system) that reads the precomputed
results bundle committed in `web/public/results/`. It has no server and no
Python: the model runs ahead of time (`make results-all export`), and the page only reads its
output. Live copy: https://rmanacha.github.io/housing-reform-estimator/ (deployed by
`.github/workflows/pages.yml` on every push to `main`).

## Run it

| Command | What it does |
|---|---|
| `make run` | Builds the site (when Node 22.18+ is installed) and serves `web/dist` at http://localhost:8080 with Python's `http.server`. Without Node it serves a `web/dist` that already exists, or says how to get one. |
| `make web` | `npm ci` (the exact packages in `web/package-lock.json`), a type check, and `vite build` into `web/dist`. `web/dist` is never committed; CI and Pages build it. |
| `make web-dev` | The development server with live reload at http://localhost:5173. |
| `make test-web` | The web tests (below), then the equality test against `hre run --set`. |
| `docker compose up` | Builds the image (Node builds the site, Python serves it, the engine is installed) and serves http://localhost:8080. Verified in CI on every push (job `docker`). |

## Two tiers

The site reads in two tiers. The **state page** (`#/explore?st=XX`) is the simple tier, written for an
entry-level employee in any field: one baseline, one chart of the five reforms in permits, one plain
line under each bar, one line for all five together, what moves the numbers, what the tool cannot say,
four buttons. It carries no status tags, no law chips, no unit but permits and no model vocabulary. The
**reform page** (`#/scenario?st=XX&sc=YY`) is the detail tier, one page per reform, where every number
on the state page is defended: the year-by-year chart, the formula and the three layers, the law check
with the statute's quotes, the tornado, the reader's own assumptions, the limits. Nothing was deleted
in the move from one page to two tiers; everything that defends a number is on the reform page, behind
the chip "How we got this number".

## The six pages

Every page reads the same view from the address bar, so a copied link restores it:
`#/<page>?st=NH&sc=adu&case=50-1&set=builder_response_override:high,fee_cut_share:0.3`
(state, reform, case, assumption choices); `at=<section>` scrolls to a section of the reform or Methods
page once it has rendered and is then dropped from the link.

| Page | What it shows | Bundle keys |
|---|---|---|
| **Explore** (the state page) | Without a state, the landing: a Sand hero with the question, the state picker (choosing a state opens its page; the other pages carry the picker at their top) and the pill "Show me around" (the tour); a Navy band with the five reforms' reading lines (from `readings.json`) beside the brand motif; every state's baseline (from `index.json`) as a table; a close with three sentences on how it's built, the three limits the state page lists (one constant in `site.ts`) and a link to Methods. With a state, top to bottom: a navy banner with the baseline (`baseline.state`, the range, a link to Validation) and the state picker at the right of its eyebrow; "Which reform adds the most?", the five reforms ranked by the middle each bar shows, the reader's own where the page computes one (`rankViews`), each a bar on one shared scale with a paler band from low to high behind it, "+middle" (below 50 permits, "about 10" to the nearest 10, as the engine's sentences round), the range (labeled the published range once a setting moves the bar), and the chip "How we got this number" to the reform page; under each bar a reading line: the reform's fixed description from `web/src/content/readings.md` (for fees, a row of its own: the fee and cut supposed, the reader's when the bar shows them, what the estimate rests on and the NAHB average fee) plus a law clause written from the register's feature statuses, coverage share and strength (`lawClause`: "Not checked: the estimate assumes none of this is law yet." where no file covers the reform, "Indiana law doesn't require this statewide today", "... but not the main one: {the main part from readings.md}", "already has 3 of the 4 parts", "... in places holding 72% of its detached homes"), plus a note where a bundle field supports it (few or no homes near a rail, streetcar or ferry stop); one small line naming the reform that leads under the middle, low and high assumptions, shown when the leader differs; "All five together" at default assumptions, with one overlap example where the package is less than the sum and a link to the Methods page's package section; "What moves these numbers most" (each reform's `tornado[0]` as a plain phrase from `web/src/content/movers.md`, else the assumption's own label); "What this can't tell you" (three fixed lines and a link to the full list); four buttons (Assumptions & Data, the brief, the downloads, the tour); a footer line. If the reader changed an assumption or chose a case on another page, one note above the chart says so with a reset, and the bars show the adjusted middle where the page can compute it. | `baseline`, `scenarios.*.{increment, tornado, factors.exposure, diagnostics}`, `combined`, `registers.json` `current_law` |
| **Reform Detail** (the reform page) | A breadcrumb back to the state page, the reform tabs, an "On this page" list, then in order: the number ("219 more homes permitted over 2026-2030 (34 to 1,067)", the case, the increment by year); in words ("Why the {reform} estimate changes": the engine's narrative sentences); how it's built (the formula, exposure, years, the three layers: benchmark in its own unit, increment with its status tag and the ADU completed-homes equivalent, total, the conversion to permits); what's already law (the lead sentence, the checklist with status tags, the limitation lines, the review tag, then the statute card with its quote, effective date, the equal-weights sentence, the feature table with every quote and source, and the strength; "No law check on file" where the register has no entry); what matters most (the tornado); try your own assumptions (every assumption with low/middle/high controls and a value box where the page can compute any value, with source, locator, grade, confidence and arithmetic; the result under the reader's assumptions and how it was computed; the cases table, 25/50/100% by 0/1/2-year delay plus "starts after the five years" and "no change", with each case's assumption sentences; "What if all assumptions change together?", the most and fewest additional homes); this reform's limits, with the share of the baseline; the parking and fee geography check and other diagnostics. | `scenarios.*`, `registers.json` `assumptions` and `current_law` |
| **Assumptions & Data** | The full register with level selectors; every data source for the state (vintage, licence, access date, download folders, manifest); parcel data (the Utah and Arizona county counts, and why New Hampshire's are not used, `docs/methods/adapters.md`); sources downloaded and excluded (the Address Count Listing Files); the county housing-unit estimates with their caveat. | `registers.json` `assumptions`, `sources`; `meta.vintages`; `cross_check` |
| **Methods & Limits** | The no-language-model statement (read from `meta.json`), one formula line per estimate, why all five together is less than the sum (the package's rules and limits; the state page's "Why" lands here), how the page computes changes, what the tool cannot tell you (`docs/methods/limits.md`; the state page's "full list of limits" lands here), the states with current-law files, and the glossary (`docs/GLOSSARY.md`). | `no_llm`, `baseline.method`, `scenarios.*.formula`, `combined.rules`, `combined.limits` |
| **Validation** | How often the actual total fell within the range (the 80% target and the real-time test's count, read from the bundle), then the backtest by the year each forecast was made (hits, above, below), the history reading, the baseline's method line, and the Census housing-unit cross-check (homes added since April 2020, shown beside the forecast, never added to it); the 20-year swing range under its own heading, never on the headline; the validation ledger (every check, its evidence class, prediction and result, `docs/evidence/validation.md`). | `band_rule.coverage_by_period`, `coverage_realtime`, `baseline.method`, `cross_check.housing_units_pep`, `baseline.alternative_band`, `registers.json` `validation_ledger` |
| **About** | Team and credits, the build (commit, schema versions, register fingerprint, the state's build id, vintages), how to run it, links to the documents, licence and privacy. | `meta.json`, `meta.build_id` |

A printable brief (`#/brief`: the baseline, the five increments with their ranges and the
package, the key assumptions, the cannot-say list, the sources) and three downloads (the page's
numbers as CSV and JSON; the county table in long form with `outcome` and `caveats` columns) sit
behind the state page's buttons. Downloads are built in the browser; nothing is sent anywhere.

## The tour

Five stops on New Hampshire, about three minutes, in the order the state page reads and then one
step down: the banner and its range; the chart of five bars and the line about the order; one
reform's reading line and its chip (ADUs); the reform page's "What's already law" section (a
cross-page stop); the validation ledger with a miss and a link to the limits. **Show me around** on
the landing and the state page opens `#/explore?st=NH&tour=1`. The stop lives in the address bar
(`tour=N`), never in cookies or browser storage, so a link opens the tour at any stop, and closing it
(Done or Escape) drops the parameter. Each stop outlines one element (`data-tour="..."` in the page
markup), scrolls to it and moves focus to a dialog with the stop's title and text, so screen readers
read it; Next, Done and Escape work from the keyboard. On phones the panel is a sheet at the bottom
of the screen, under the outlined element. The tour explains how to read the tool and never argues
for a reform; the result sentences on the reform page stay the engine's. The text is
`web/src/content/tour.md` (`cd web && npm run content` turns it into `tour.json`), and
`scripts/content.test.mjs` checks that every stop's element exists on its page, that the stops follow
the page order, and that the text carries no internal wording.

## Rules the code enforces

- **Every number carries its outcome label** (`permits`, `net permits`, `completed homes`,
  `homes added to the stock`, `cost-response permits`), and numbers with different labels are
  never added or ranked together. Permits come first; a share of the baseline is a secondary
  label only, because it reads high in states that build slowly.
- **One place for styling**: colors, spacing and fonts live only in `web/src/styles/tokens.css`;
  components carry class names, never inline styles (`scripts/style_rules.test.mjs`).
- **The Community Solutions design system** (2026 brand refresh, applied to every
  page): `tokens.css` holds its tokens, with the site's own names mapped onto them; Raleway
  (headings 900, body 400) and Asap Condensed Bold (eyebrows, buttons, tags, labels) are self-hosted
  in `web/public/fonts/` from the official Google Fonts files, with their SIL Open Font License texts
  and a manifest (`scripts/fonts.test.mjs` checks every file's SHA-256); the components the pages
  use (Button, Tag, Card, StatCallout, Tabs, Select, Input), and Checkbox, are ported to TypeScript in
  `web/src/components/ds/` with their props checked against the system's own declarations
  (`scripts/ds-reference/index.d.ts`, `scripts/ds_props.test.mjs`). The look: one Navy header row on
  every page (the wordmark drawn white, a hairline, the name, then the menu in Raleway, sentence case,
  Home first and the current page in bold on a 4px Sky rule along the header's bottom edge; below 1180px
  the menu takes its own row; Home and the name both open the landing with no state); the state picker,
  a larger field, in the top line of the state page's Navy banner and the Assumptions page's Sand banner,
  and in a white bar under the header on the pages that open on white (the landing's hero has its own); full-bleed Sand, Sand 50 and Navy fields with the 1200px container inside (`.band`,
  `.band-inner`; plain pages sit in `.page`); every section an eyebrow, a headline and a 4px Navy rule
  (`.sec`); pills for buttons, tabs and filters; square corners and flat surfaces; 2px navy form
  borders. Contrast rule: running text is Charcoal or Navy; Sky is for fills, rules and large
  headings; text on bright fills is Navy; on Navy, text is white or Sand and eyebrows Lime. The two
  brand assets in `web/public/brand/` (the wordmark as an `<img>` with alt text in the header, the
  quarter-circle motif as a CSS mask filled with Lemon, 56px on the landing's Navy band and 44px in
  the reform page's number block, nowhere else) are committed byte for byte with a manifest;
  `scripts/brand.test.mjs` checks their SHA-256s, that nothing else from the brand kit is shipped
  (no Biro Script, moodboard, photography or program marks) and that `NOTICE` names them as brand
  assets outside Apache-2.0. No photography, slogans or Biro Script.
- **Charts** (`web/src/components/charts.tsx`): plain SVG, one series per chart (increments in
  Sky, range lines in Navy, a solid baseline), the value as text on every bar, a hover readout,
  and a table view. The palette was checked with the dataviz validator: Sky is 2.3:1 on white and
  Lime too light to read as a mark, so the text labels and table carry the numbers and the
  combined package is a line of text rather than a bar. The state page's five bars
  are one small SVG per row on a shared scale, with the number, the range and the reading line as
  text in the same row, so the row is the table view.
- **Licences**: every npm package, on every platform, must be MIT, ISC, BSD or Apache-2.0
  (`scripts/licenses.test.mjs` reads `package-lock.json`). Each installed package's own licence
  field on 2026-12-11: MIT 20, Apache-2.0 2, ISC 1, BSD-3-Clause 1 (24 packages, plus the site
  itself, Apache-2.0). Vite 8 is avoided because it requires lightningcss (MPL-2.0).
- **Accessibility basics**: semantic headings and landmarks, a skip link, labels on every control
  (each level button names its assumption and value), visible keyboard focus, a table view for every
  chart, and text beside every bar so color is never the only cue.

## How the page changes an estimate without Python (`web/src/engine/rescale.ts`)

When a user moves an assumption, the page recomputes the middle increment of each reform from what
the engine exported, and labels how:

1. **Multiplicative assumptions, exact.** `components.linear_in` lists the ids each county's
   increment is proportional to; new = Σ county increment × new value ÷ old value, and an id in
   `components.linear_counties` multiplies only the counties listed (parking's density factor
   applies outside central metropolitan counties). A typed value works from 0 to ten times the
   assumption's high end (every value a reader can type is 0 or more); outside that, as from a crafted
   link, the page says it is not computed. The `components` block
   is written unrounded for this.
2. **Parking and fee grids.** The engine ran every low/mid/high combination of their assumptions
   (81 and 9 cells), so levels are a lookup (exact) and a value between two levels is interpolated
   linearly and labeled **interpolated**.
3. **One other assumption at its low or high end**: the tornado bar, which the engine computed
   exactly, times any multiplicative changes.
4. **Anything else** is not computed in the browser; the page shows the command that computes it,
   for example `uv run hre run --state UT --set builder_response_override=1.2` or
   `--level ramp_adu=high` (repeatable; the results file records the values in `meta.overrides`).

A selected case (share and delay) combines only with multiplicative changes (case × ratio, exact);
the combined package is shown at the register default only.

**Checks.** `web/src/engine/rescale.test.ts` reproduces every tornado bar and all 4,590 grid
cells in the 51 committed state files. `web/scripts/rescale_equality.mjs` (`make test-web`) runs
`hre run` for NH, UT and the demo state ZZ, applies three sets of multiplicative changes in
TypeScript, runs `hre run --set/--level` with the same values and compares every reform: 36
comparisons on 2026-11-03, the largest relative difference 4e-16 (the test allows 1e-9); the
lookup routes agree to the 4 decimals the bundle stores. CI runs ZZ (no processed state files
there); NH and UT run wherever `data/processed/` exists. `tests/test_rescale_contract.py` checks
the same contract inside the Python suite.

## When to use the command line

The page covers the register's low, middle and high values, a multiplicative assumption at
any value in those bounds, and values between levels for the parking and fee assumptions. For anything else (a
custom ADU rate, two non-multiplicative assumptions at once, a case combined with them), run
`uv run hre run --state XX --set id=value` from a clone after `make setup` and `make data STATE=XX`;
it writes `results/XX.json` with the same layout.

## Where the text comes from

Results sentences come from the bundle (fixed templates in `src/hre/model/drivers.py`). Site
text that is not a result lives in Markdown: the glossary in `docs/GLOSSARY.md`, the limits in
`docs/methods/limits.md`, the tour's stops in `web/src/content/tour.md`, the benchmark features'
labels in `web/src/content/features.md`, the state page's reading line per reform in
`web/src/content/readings.md` and the plain phrase for each assumption that tops a tornado in
`web/src/content/movers.md`, turned into `web/src/content/*.json` by `cd web && npm run content`
(`scripts/content.test.mjs` fails when they drift, when a reform has no reading line, or when a
top-mover id in the bundle has no phrase; an assumption's `phrase` in the register, which the engine's "depends most on" sentence uses in place of its label, must match its line here). The law clause under each bar and the reform page's law headline are templated in
`web/src/lib/viewmodel.ts` from the register's fields, never written by hand. Team, credits,
document links and the three limits the state page and the landing share are in
`web/src/content/site.ts`.

## Tests (`make test-web`)

| File | What it checks |
|---|---|
| `src/engine/rescale.test.ts` | the rescale reproduces every tornado bar and grid cell in all 51 states; interpolation, typed values, cases, the county-scoped factor, the command text |
| `src/data/bundle.test.ts` | every committed bundle file has the keys and types the site reads |
| `src/lib/viewmodel.test.ts`, `route.test.ts`, `format.test.ts`, `downloads.test.ts` | cases, rankings, the flips line, the state page's law clause and the reform page's law headline on the same five register branches, the reading notes; share links round-trip, the tour link opens the tour and `at=` names a section; number formats and labels; every download row has an outcome |
| `scripts/style_rules.test.mjs`, `licenses.test.mjs`, `content.test.mjs` | no inline styles or stray colors; permissive licences only; glossary, limits, tour, features, readings and movers in step with their Markdown, every tour stop's element on its page and the stops in page order, a reading line per reform and a phrase per top mover, the state page free of the detail tier's tags and controls, and the landing reading its limits and reading lines from the same sources as the state page |
| `scripts/plain_words.test.mjs` | the plain-words rule on every site-text source: no heading, eyebrow or content title ends in a period, and none of the banned words or set phrases appears |
| `scripts/ds_props.test.mjs`, `fonts.test.mjs`, `brand.test.mjs` | the design-system port keeps the system's props; the fonts are the manifest's files with their licences; the brand folder holds exactly the manifest's two files at their SHA-256s, nothing else from the kit, and NOTICE names them |
| `scripts/rescale_equality.mjs` | the page's arithmetic against `hre run --set` |
