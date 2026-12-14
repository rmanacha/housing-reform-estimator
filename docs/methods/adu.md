# ADU scenario: one accessory dwelling unit by right on every single-family lot

Code: `src/hre/model/scenarios/adu.py`. Register ids: `adu_rate_tier_1..5`, `adu_value_bound_1..4`,
`adu_overlay_seattle`, `adu_overlay_maine`, `ramp_adu`, `adu_permits_per_completion`.

**The formula on the slide:** ADUs completed = detached homes × tier rate × 5 years; increment =
that × crowd-out scale × newly affected share × ramp; permits = increment × HCD permits per completion.

## The three layers

| Layer | Unit | How |
|---|---|---|
| Benchmark | completed ADUs (`completed_homes`) | ACS single-family detached homes × the completion rate of California cities in the county's home-value tier (HCD APR Table A2 2023-2025, `tiers.md`) × 5 |
| Increment | completed ADUs, then permits | benchmark by year × crowd-out scale (as for missing middle: the county's permit rate over the nation's, kept between 0 / 0.5 / 1 and 1) × (1 − current strength) × the ADU ramp (25/40/55/70/85% at mid); × HCD permits per completed ADU (1.00 / 1.18 / 1.40) |
| Total | permits | baseline + increment, low with low, high with high |

**Overlays.** In the high set a central metropolitan county in Seattle's home-value tier (tier 4,
$825,060 to $1,160,300; Seattle's median is $938,600) takes the larger of its tier high and Seattle's
plateau (5.45 permits per 1,000 single-family homes in its 2024 report, 0.0046 completions after
÷ 1.18). Tier 4's own high, 0.0048, is the larger, so the plateau changes no county's high today. In the low set
every county takes the smaller of its tier low and Maine's first year (0.95 per 1,000, 0.00081 as
completions). Seattle's rate was measured in a dense, high-value central city, so other counties keep
their tier high.

**Market adjustment = 1.0**: the tiers already depend on home values; the increment's one county
factor is the crowd-out scale, as for missing middle. **Design modifiers** (owner
occupancy, ADU fees, discretionary review) are not separate factors: the benchmark uses the
challenge's terms, and a state's own rules enter through the current-law strength. Towns' own ADU
rules aren't netted out: the national zoning survey's town flag (NZLUD, 2019) counts a town that
allows ADUs anywhere, by any process, so it can't say which towns already allow them by right on
every lot.

## New Hampshire, worked (results run 2026-12-12)

- Exposure 410,440 detached homes. Nine counties are tier 1 (mid 0.0619% a year), Rockingham
  ($497,500) tier 2 (0.159%): Rockingham 89,774 × 0.00159 × 5 = 714 ADUs; the state benchmark is
  **420 / 1,707 / 4,167** completed ADUs (low / mid / high; no New Hampshire county is in Seattle's
  home-value tier, so its plateau doesn't apply).
- Current law: RSA 674:72 already provides three of the four benchmark features, so strength 0.75
  and a newly affected share of 0.25 (each feature counts the same; review status "Team reading").
- Increment at mid: 1,707 ÷ 5 × 0.25 × (0.25 + 0.40 + 0.55 + 0.70 + 0.85) = 235 completed ADUs before
  the crowd-out scale; counties that build slower than the nation keep between half and all of theirs,
  which leaves 186; × 1.18 = **219 permits** (34 to 1,067; the joint favorable case, every assumption at its best end, is 1,266). Total **24,469** permits at mid.
- The assumption that moves it most: the tier 2 rate, Rockingham's (0.056% to 0.455% a year gives 148 to 423).
- The earlier prototype's NH benchmark was 700 / 2,000 / 4,700 with its tier rates (tier 1 mid 0.083%
  against our 0.062%, de-duplicated completions; `tiers.md`).

## Limits shown with the result

- The Census Building Permits Survey undercounts ADUs (conversions and many attached units are not
  new-building permits), so the baseline and this increment are not measured the same way.
- Rates come from California cities and, at the high end, Seattle; uptake elsewhere may be slower.
- Results are statewide; the model does not say which places will build.
- Where a county builds slower than the nation, the middle estimate keeps between half and all of its increment by its permit rate; the high end assumes no homes are crowded out.
- In a state with a statewide ADU law the baseline already carries current-law ADUs; the newly
  affected share removes that part.
