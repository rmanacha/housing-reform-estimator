# What moves these numbers most

One plain phrase per assumption that can top a reform's tornado (the assumption whose swing from
its low to its high value moves the increment most), keyed by the assumption's register id. The
state page shows "Reform: phrase" for each reform's top bar; the reform page shows the whole
tornado with its numbers. `cd web && npm run content` turns this file into
`web/src/content/movers.json`; a test fails when the JSON is out of date, when the top bar of any
reform in any state file has no phrase here, or when a phrase uses internal wording.

- **ADU completions per home, tier 1** (`adu_rate_tier_1`): how many homeowners build one each year
- **ADU completions per home, tier 2** (`adu_rate_tier_2`): how many homeowners build one each year
- **ADU completions per home, tier 3** (`adu_rate_tier_3`): how many homeowners build one each year
- **ADU completions per home, tier 4** (`adu_rate_tier_4`): how many homeowners build one each year
- **Missing-middle units per lot** (`mm_rate_per_lot`): how many eligible lots get redeveloped each year
- **Builder response to lower costs** (`builder_response_override`): how strongly builders respond when building gets cheaper
- **Housing response near transit** (`tod_rate_per_home`): how much new housing follows a zoning change near a stop
- **ADU ramp** (`ramp_adu`): how quickly homeowners start adding ADUs after the law changes
- **Crowd-out floor** (`crowd_out_floor`): how much construction in slow-growing counties would have happened even without the reform
- **Parking builders still provide** (`parking_built_share`): how much parking builders would still provide if the minimum went away
