# ADU scenario: one accessory dwelling unit by right on every single-family lot

Code: `src/hre/model/scenarios/adu.py`. Register ids: `adu_rate_tier_1..5`, `adu_value_point_1..5`,
`adu_overlay_maine`, `ramp_adu`, `adu_permits_per_completion`.

**The formula:** ADUs completed = detached homes × curve rate × 5 years; increment =
that × crowd-out scale × newly affected share × ramp; permits = increment × HCD permits per completion.

## The three layers

| Layer | Unit | How |
|---|---|---|
| Benchmark | completed ADUs (`completed_homes`) | ACS single-family detached homes × the completion rate at the county's median home value, on a curve through the five California tier rates (HCD APR Table A2 2023-2025, `tiers.md`) × 5 |
| Increment | completed ADUs, then permits | benchmark by year × crowd-out scale (as for missing middle: the county's permit rate over the nation's, kept between 0 / 0.5 / 1 and 1) × (1 − current strength) × the ADU ramp (25/40/55/70/85% at mid); × HCD permits per completed ADU (1.00 / 1.18 / 1.40) |
| Total | permits | baseline + increment, low with low, high with high |

**Overlay.** In the low set each value point takes the smaller of its tier low and Maine's first year
(0.95 per 1,000, 0.00081 as completions), before the curve mixes two points; that lowers tiers 3 to 5.
Seattle is a check on the high end: its plateau (5.45 permits per 1,000 single-family homes in its 2024
report, 0.0046 completions after ÷ 1.18) is below the curve's high at Seattle's home value ($938,600), so
a high case that took Seattle's rate would change nothing. Seattle's first three years still set the ramp's
high.

**Conversions.** The rates count every ADU California's cities reported, garage and basement conversions
included, while the Census permit count behind the baseline counts new buildings. In the Center for
Community Innovation's 2021 survey of California ADU owners (*Implementing the Backyard Revolution*, p. 8,
Figure 4, 724 owners), 53% of ADUs were new detached buildings, 23% garage or other building conversions,
13% attached additions and 9% basement or attic conversions. If only new detached buildings counted, the
national ADU middle would be about 73,600 permits instead of 138,914; one state's survey can't set the
national share, so the estimate isn't cut.

**Ramp.** Both ends of the ramp are permit counts: California's statewide ADU building permits by report
year as a share of 2025's, and Seattle's permits after its 2019 reform. So the ramp follows permit timing,
and the time from permit to completion isn't counted twice when the completion rate is turned into permits.

**Market adjustment = 1.0**: the tiers already depend on home values; the increment's one county
factor is the crowd-out scale, as for missing middle. **Design modifiers** (owner
occupancy, ADU fees, discretionary review) are not separate factors: the benchmark uses the
challenge's terms, and a state's own rules enter through the current-law strength. Towns' own ADU
rules aren't netted out: the national zoning survey's town flag (NZLUD, 2019) counts a town that
allows ADUs anywhere, by any process, so it can't say which towns already allow them by right on
every lot.

## New Hampshire, worked (results run 2026-12-18)

- Exposure 410,440 detached homes. Four counties are valued below tier 1's point ($352,324) and take its
  rate (mid 0.0619% a year); the other six sit between tier 1's and tier 2's points ($514,035), so their rate
  mixes the two. Rockingham ($497,500) is 91% of the way from one point to the next, in logs:
  0.087 × 0.000619 + 0.913 × 0.001591 = 0.00151, and 89,774 × 0.00151 × 5 = 676 ADUs. The state benchmark is
  **556 / 1,997 / 5,132** completed ADUs (low / mid / high).
- Current law: RSA 674:72 already provides three of the four benchmark features, so strength 0.75
  and a newly affected share of 0.25 (each feature counts the same; review status "Team reading").
- Increment at mid: 1,997 ÷ 5 × 0.25 × (0.25 + 0.40 + 0.55 + 0.70 + 0.85) = 275 completed ADUs before
  the crowd-out scale; counties that build slower than the nation keep between half and all of theirs,
  which leaves 209; × 1.18 = **247 permits** (42 to 1,314; the joint favorable case, every assumption at its best end, is 1,559). Total **24,497** permits at mid.
- The assumption that moves it most: the tier 2 rate (0.056% to 0.455% a year gives 146 to 536), which
  Rockingham's and Hillsborough's rates draw on.
- The earlier prototype's NH benchmark was 700 / 2,000 / 4,700 with its tier rates (tier 1 mid 0.083%
  against our 0.062%, de-duplicated completions; `tiers.md`).

## Limits shown with the result

- California's ADU counts, which set these rates, include garage and basement conversions that the
  Census permit count behind the baseline leaves out, so this estimate counts some homes the baseline
  doesn't. In a 2021 survey of California ADU owners, 53% of ADUs were new detached buildings; one
  state's survey can't set that share everywhere.
- Rates come from California cities, and the fastest phase-in from Seattle; uptake elsewhere may be slower.
- Results are statewide; the model does not say which places will build.
- Where a county builds slower than the nation, the middle estimate keeps between half and all of its increment by its permit rate; the high end assumes no homes are crowded out.
- In a state with a statewide ADU law the baseline already carries current-law ADUs; the newly
  affected share removes that part.
