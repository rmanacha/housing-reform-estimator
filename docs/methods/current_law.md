# Current law: what each state's statutes already do

Code: `src/hre/current_law/` (`schema.py` the rules, `loader.py` what the engine reads,
`coverage.py` the coverage arithmetic). Files: `src/hre/current_law/{ST}.yaml`, one per state,
blank form `_template.yaml`. Evidence: `docs/evidence/current_law_coverage.md`
(`uv run hre validate --law-coverage`).

## Why the register exists

Each reform has a **benchmark**: what the reform would produce if it were new everywhere. A
state that already has part of the reform in law gets only the rest of it. The **current
strength** is that part, a number from 0 (nothing in law) to 1 (the whole benchmark in law), and
the **increment over current law** is the benchmark times the newly affected share, 1 minus the
strength. Think of it as a dimmer switch: a state whose law already gives most of the reform
leaves the increment dim; a state with no law leaves it at full brightness.

The strength is never a judgment call typed into a cell. It comes from a feature table a
legislator can check line by line against the statute, the quote and the page it came from.

## Benchmark features, one row each

| Reform | Feature (id) | Benchmark requirement (challenge handbook) |
|---|---|---|
| ADU | one per lot (`adu_per_lot`, the gate) | Allow one ADU on a parcel with an existing single-family building. |
| | forms (`adu_forms`) | Allow detached and semi-detached ADUs. |
| | size (`adu_size`) | Allow ADUs of at least 600 square feet. |
| | parking (`adu_parking`) | Require no added parking for the ADU. |
| Missing middle | parcels (`mm_parcels`, the gate) | Apply the reform to parcels currently limited to single-family use. |
| | units (`mm_units`) | Allow two to six homes on each affected parcel. |
| | height (`mm_height`) | Allow buildings of up to three stories. |
| | envelope (`mm_envelope`) | Setbacks and lot coverage do not prevent two to six homes. |
| Transit-oriented density | density (`tod_density`, the gate) | Increase permitted height, floor area ratio, or both near major transit stops. |
| | geography (`tod_geography`) | Define major transit stops and justify the distance. |
| | parking (`tod_parking`) | Parking requirements near transit reduced or removed. |
| Parking | minimums (`parking_minimum`, the gate) | Reduce or remove parking minimums for new residential development. |
| | provision (`parking_provision`) | How much parking builders provide without a mandate. |
| Fees | level (`fees_level`) | Total fees of $50,000 per home for the comparison. |
| | cut (`fees_cut`, the gate) | Reduce total fees by 50%. |
| | categories (`fees_categories`) | Planning, environmental review, building and impact fees. |

The feature rows and ids are the earlier prototype's schema; its records seed the ADU
files and carry `ported_from: v2.0` with a re-check date.

## Status of each feature

- `supported_with_limits`: the statute delivers the requirement, with limits written in the
  row (an owner-occupancy option, a lot-size floor, places not covered). The limits are shown
  beside the status on the website.
- `differs`: the statute does not deliver it (allows one added parking space where the
  benchmark requires none; allows two floors where it requires three), or no statute addresses it.
- `not_yet_effective`: enacted, with an effective date after 2030 or not yet fixed. A law that
  takes effect inside the 2026-2030 horizon instead carries its substantive status and
  `in_effect_from`, and counts for the share of the horizon it is in force.
- `unknown`: the text does not settle it, or the row is a modeling assumption rather than a
  legal rule (parking provision, the fee level).

## The strength rule

```
strength = gate x feature share x coverage share
```

1. **Gate.** Each reform has one core feature (marked above). If it is not supported, nothing of
   the reform is in law and the strength is 0, whatever the other rows say. This is why a statute
   that lets towns allow ADUs but requires none scores 0, and why Utah's definition of station
   areas does not count without a density rule to apply in them.
2. **Feature share.** Every feature counts equally: 1 when supported with limits (times the share
   of 2026-2030 it is in force, counted from its own date or the gate's, whichever is later, since
   nothing counts until the core feature does), 0 otherwise. This is the starting rule the team set;
   New Hampshire's ADU law has three of four features, 0.75. The equal weight is an
   assumption, not a measurement: each feature counts the same share of the reform (a quarter of
   the ADU benchmark), and the model has no evidence on how much of the source policy's effect
   came from any one feature. The website says so beside every feature table.
3. **Coverage share.** The share of the state's detached single-family homes inside the places
   the law binds (ACS 2020-2024), 1 when it binds every city, town and county. Arizona's ADU law
   binds cities and towns over 75,000 people and the areas outside any city: 79.89% of the
   state's 2,048,854 detached homes.

Worked: Arizona ADUs, 4 of 4 features × 0.7989 = 0.80; Utah ADUs, 2 of 4 × 1 = 0.50; New
Hampshire ADUs, 3 of 4 × 1 = 0.75; Arizona middle housing, 3 of 4 × 0.0523 = 0.04.

**What the equal weights do, worked on New Hampshire's ADUs.** Three of the four features are in
law; the missing one is no added parking, since towns may require one more space. With equal
weights that feature is a quarter of the reform, so 25% is new and the published middle is 219
permits over 2026-2030. The increment moves in proportion to the share that's new: if the parking
feature were 10% of the reform, the middle would be 88 (219 × 10 / 25), and if it were none of it,
0. Those two figures only illustrate the rule; the tool doesn't publish them. Each reproduces with
`hre run --state NH --law-dir` on a copy of the law files with New Hampshire's ADU strength set to
0.90 or 1. The local fact that would settle it: how many New Hampshire towns use their power to
require a parking space for an ADU, and how often that stops a project.

**Quantified strengths.** A file may store `strength_method: quantified` with the arithmetic in
`strength_arithmetic` when the detached-home measure would misstate the reform. Every parking law,
every transit law that binds part of a state, and the middle-housing laws whose rounded strength
changes when measured on that estimate's own homes use it: the strength is the share of the
reform's benchmark before current law, weighted county by county (the bundle's
`components.by_county`), that the law already delivers in the places it binds, with each part's
share of 2026-2030 in force. A parking cap removes 1 - cap / the county's required spaces; a removal
near stops takes the county's apartment homes within that distance of a rail, streetcar or ferry
stop. The feature rule would halve every parking law, because parking provision is a modeling
assumption, not law. New Hampshire's one-space cap: 0.43 (the rule would say 0.50). Oregon's
transit rules leave out the Portland area, where its rail stops are: 0.

**Rubric bands as a cross-check.** The brief's rubric (by-right statewide and equivalent 0.9 to
1.0; statewide with material limits 0.4 to 0.8; enabling or partial 0.1 to 0.3; none 0) is used
to check the rule's result, not to set it. Two systematic departures, both on purpose: an
enabling-only statute scores 0, not 0.1 to 0.3, because it requires nothing (the gate); and a law
that reaches few homes can fall below its band (Arizona middle housing, 0.04, at most 5% of homes).

## Coverage, measured

`coverage.rule` in a state file names the jurisdictions the law binds, and
`hre validate --law-coverage` recomputes the share from the cache and fails when it differs from
the stored `coverage.share`. The keys (all in `src/hre/current_law/coverage.py`):

| Key | Meaning | Used by |
|---|---|---|
| `above_population`, `min_population` | incorporated places over (or at least) a population | AZ, CO, ID, MT, NC, NV, OR, TX, WA |
| `places: all / none` | every incorporated place, or none | AR, CA, CO, CT, MA, ME, MT, NC, OR, VT, WA, WV |
| `unincorporated: all / cdp / none` | land outside cities; `cdp` counts census-designated places only, a stand-in for unincorporated urban areas (growth boundaries) | AZ, CO, CT, MA, NC, NV, WA; CA, CO, ME, OR, VT, WA |
| `cdp_min_population`, `county_min_population` | only CDPs, or only counties, of that size | CA, CO, OR; NV, OR, WA |
| `counties` | restrict everything to listed counties | CA, CO, NC, OR, TX, WA (for example metropolitan planning areas, Growth Management Act counties) |
| `county_in_effect_from` | counties the law reaches only later count their share of 2026-2030 | WA |
| `exclude_places`, `exclude_subdivisions` | named cities, or towns that opted out | MA (Boston), NC (coastal cities), OR, TX; CT (115 towns), MA (towns without rail) |
| `exclude_tribal` | homes on tribal land | AZ, NV, CT |
| `near_downtown_miles` | upper bound for the part of a rule that reaches land near downtown | AZ middle housing (its part for new developments isn't in existing homes, so it isn't counted) |

Places are Census places; a "CDP" is unincorporated and counts
with the areas outside cities. When a statute uses the decennial census for its threshold (Arizona,
A.R.S. 1-215), the ACS 2020-2024 set of places is compared with the 2020 Census set in the basis
text. A rule that reaches only the area near each downtown is an upper bound: a circle of radius
the rule's reach plus one mile at the place's average density of detached homes.

Where the census geography cannot express a law exactly, the file says which way the figure
leans: CDPs stand in for urban growth areas (an over-count where rural CDPs lie
outside them), a county list over-counts towns outside a planning boundary, and Virginia's
exemption for localities with an earlier ordinance is not subtracted (an upper bound).
Connecticut's opt-out list is the only one that exists, an advocacy group's 2023 survey; no state
agency collected one. The denominator is always the state's detached homes, although the
missing-middle estimate is exposed only in central metropolitan counties; for a middle-housing law
the share of *exposed* homes the law reaches is therefore a little higher. In Arizona it is 5.46%
of the 1,963,420 exposed homes against 5.23% of all 2,048,854, and the strength is 0.04 either way;
the gap errs toward a larger increment. Where the exposed stock changes the rounded strength
(California, Oregon, Washington and Montana middle housing), the entry is quantified on it.

Limits: the share is statewide, so the engine applies one strength to every county; a county
with mostly uncovered towns gets the state's average. Local ordinances that go further than the
statute are not counted anywhere: the register measures state law only, and every card says so.

## Every quote is checked against its page

`uv run hre validate --law-quotes --fetch` fetches every cited page once and searches for each
quote word for word (`docs/evidence/current_law_quotes.md`); statutes published as PDFs are read
with the optional `law` extra (pypdf). Five official sites cannot be read by a script:
California's leginfo and New York's nysenate.gov refuse scripted requests, and the Alabama,
Indiana and South Dakota code sites draw their text with JavaScript. Their quotes were read by
hand and are recorded with date and method in `docs/evidence/current_law_hand_checks.yaml`; the
check reports them as "checked by hand", never as found. Pages Python cannot fetch (in December
2026: Connecticut, Illinois, Tennessee's public chapters and one Colorado page, whose certificate
chains fail its TLS check) are fetched with curl into the same cache and searched by the script.
Indiana's enrolled bill opens in a browser, but on December 14, 2026 the site sent any script,
curl included, a web page in its place; the check counts a web page sent for a PDF link as a failed
fetch.

## What the website shows

The state page puts one sentence from the entry under each reform's bar ("Washington already has 3 of
the 4 parts of this reform. Counting where and when it applies, current law covers 35% of the change;
the estimate counts the other 65%"), and the reform page repeats it in its plain top under "Current law". Inside the
reform page's fold ("See the law, calculations and assumptions"), "What's already law" gives a headline ("3 of 4 parts are Washington
law"), a lead sentence (the features in law, the reach and the share already in law), one line per
feature with its status in words (in law, not in law, not yet in force, unknown; labels in
`web/src/content/features.md`), the limitation lines of the features not in law, the review status,
the record (law, summary, quote with a link, in effect), the equal-weights assumption, the feature
table with limits and sources, and "Current strength X, so Y is newly affected" followed by
`strength_rationale` verbatim. That text, the feature rows and the record are written for
legislators: plain sentences, no decision numbers, no ids (a test rejects them). Internal notes
go in `notes` or in YAML comments, which the page never shows. For a quantified strength the lead
says the share is weighted by where and when the law applies (where the reform's homes would be
built, and the share of 2026-2030 each part is in force), in place of the detached-home reach. Where the search found no statewide law, the entry is short (the law line,
what was searched and when, the code's link) and the page shows those with strength 0 and no
feature table. A pair with no entry would read "Not checked: the estimate assumes none of this is
law yet." and strength 0; every state and DC files all five reforms (a test enforces it).

## Review status (`human_review`)

Every entry states what was checked. `team_only`, shown as "Team reading" (every record today; a
short "none found" entry has no quotes, and its check is the search it records): the quotes were checked
against the statute's page, by script or by hand (`docs/evidence/current_law_quotes.md`), the
coverage share reproduces from the cache, and the feature reading is the team's own, which no lawyer has checked;
no policy specialist signed it. The website shows this beside every feature table and once in
each reform's limits. `reviewed` (none yet): a policy teammate went through the checklist below
and signed with `by` and `date`. The 15 showcase signatures planned for Utah, New Hampshire and
Arizona were skipped before submission, so the submission gate is that every
record states its status, not that it is signed.

For each reform in the file, a reviewer who signs:

1. Open every source link; the quote appears on the page and the locator points to it.
2. The law citation, chapter number and effective dates match the official page.
3. Each feature's status follows the rules above; the limits name what the text does not deliver.
4. Coverage: the places the statute binds match the rule (population threshold and its census
   year, counties, exclusions).
5. The strength equals the rule (the tests enforce the arithmetic) or the quantified arithmetic
   is right and its reason is stated.
6. The rationale reads as plain sentences a legislator would accept.
7. Search for later amendments (the state legislature's session laws for 2025 and 2026).

Then set `human_review: {status: reviewed, by: <name>, date: <YYYY-MM-DD>}`; the card then
shows "Reviewed by <name> on <date>". Nothing is marked reviewed by the software.

## Adding a state

`ME.yaml` is a worked example of all four kinds of entry: middle housing with features that start
inside 2026-2030, a quantified parking cap, fees read at 0 and a short "none found" for transit.
Copy `_template.yaml` to `{ST}.yaml`, fill one reform from the official statute page, run
`uv run pytest -q tests/test_current_law.py` (schema, rule, plain text), commit, then regenerate
the bundle (`make results-all export` from a clean checkout) and commit it on its own. The
staleness test fails CI until the bundle is regenerated.
