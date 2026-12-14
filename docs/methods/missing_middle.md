# Missing-middle scenario: two to six homes allowed on single-family lots

Code: `src/hre/model/scenarios/missing_middle.py`. Register ids: `mm_rate_per_lot`,
`mm_sf_only_share`, `mm_net_new_factor`, `mm_code_penalty`, `mm_source_city_value`,
`value_ratio_exponent`, `market_adjustment_bounds`, `ramp_missing_middle`; diagnostics
`mm_diag_minneapolis_gross`, `mm_diag_cluster`, `mm_diag_arlington`.

**The formula on the slide:** net permits = detached homes in central metro counties ×
single-family-only share × rate per lot × code penalty × 5 years; increment = that × market
adjustment × crowd-out scale × newly affected share × ramp.

## The three layers

| Layer | Unit | How |
|---|---|---|
| Benchmark | permits net of demolitions (`net_permits`) | detached homes in counties with `metro_role == "central"` × single-family-only share (0.7 / 0.8 / 0.9) × rate per lot (0 / 0.1705% / 0.4% a year, Portland) × code penalty for 3+ units (0.8 / 1.0 / 1.0) × 5. The high rate is Portland's gross ceiling and is multiplied by the net-new factor (0.69 / 0.76 / 0.83) |
| Increment | permits | benchmark by year × market adjustment × crowd-out scale × (1 − current strength) × ramp (mid: from year 1, because the rate is Portland's first year; low: Auckland's build-up) |
| Total | permits | baseline + increment; net permits enter as permits (conversion 1). Completed homes per permit follow Portland's mix: 269 of 271 homes at the 2-4 rate (0.92), 2 in a sixplex at the 5+ rate (0.79), so 0.919 |

**Net, beside gross counts:** the middle rate is Portland's 271 permitted homes less the 46 houses they replaced, so it counts homes added, while the baseline and the other reforms count permits before any demolition; read as a permit count like theirs, the middle estimate runs about a sixth low (225 against 271).

**Crowd-out scale:** each county keeps its permits a year per existing home over the nation's (0.99%), between a floor and 1: the floor is 0 / 0.5 / 1 (low / middle / high). No study measures crowd-out, so the middle sits halfway between full crowd-out and none; Wayne County, Michigan, building at 0.35 of the national rate, keeps half, and Franklin County, Ohio (1.41), keeps all.

**Single-family-only share:** 0.7 / 0.8 / 0.9 is a national judgment. The national zoning survey's only
local measure (NZLUD's `mf_per`, 2019) is the share of a town's zoning districts that allow multifamily
by right. Districts aren't lots, and single-family districts hold most lots, so it averages 0.644
against 0.8 and would lower every state for that reason alone; it isn't used.

**Market adjustment:** clip((county median value ÷ $581,500) ^ γ, 0.5, 1.5), with
Portland's ACS 2020-2024 median value and γ = 0.5. γ stays at 0.5 in the low, mid and high sets
because its effect changes sign with the county's value (cheaper than Portland: γ = 0 raises the
result; dearer: it lowers it); the tornado swings it from 0 to 1.

## New Hampshire, worked

- Central metropolitan counties: Hillsborough (100,545 detached homes) and Rockingham (89,774):
  190,319. Benchmark mid: 190,319 × 0.8 × 0.001705 × 0.9 × 5 = **1,168** net permits (0 to 2,083; the high is the gross ceiling × 0.76 net-new).
- Market adjustment: Hillsborough (421,100 ÷ 581,500)^0.5 = 0.851, Rockingham 0.925. Crowd-out scale:
  Hillsborough builds at 0.537 of the national rate, Rockingham 0.947. Increment mid: 617.1 × 0.851 ×
  0.537 + 551.0 × 0.925 × 0.947 = **765 permits** (0 to 1,845; joint favorable 2,843). Total 25,015.
- New Hampshire's current-law file finds no statewide middle-housing law (strength 0), so the newly affected share is 1.
- Diagnostics on the same chain, never in the band: Minneapolis gross 430, the
  Spokane/Austin/Charlotte cluster 1,302, Arlington 178; all metropolitan counties as the
  exposure (adds Strafford): benchmark 1,359.
- The earlier prototype's NH: 0 / 1,600 / 3,800 (190,319 × 0.001705 × 5 = 1,622, without a single-family-only
  share, code penalty or market adjustment).

## Limits shown with the result

- A county boundary does not say which lots are eligible; some western central counties are
  mostly empty land.
- The rate comes from one city's first year; Minneapolis saw almost no net effect and Arlington far less.
- Permits are not completions; about 92 of every 100 permitted homes are completed (Census NRC).
- Results are statewide; the model does not say which places will build.
- Where a county builds slower than the nation, the middle estimate keeps between half and all of its increment by its permit rate; the high end assumes no homes are crowded out.
