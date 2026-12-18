# ADU completion rates along a home-value curve

Code: `src/hre/model/tiers.py` (lookup), `src/hre/validation/calibrate_adu_tiers.py` (calibration). Evidence: `docs/evidence/adu_tiers.md`. Parameters: `adu_value_point_1..5`, `adu_rate_tier_1..5`. Rebuild: `make hcd` then `hre validate --adu-tiers --write-register`.

**Idea:** under one state law, California cities where homes are worth more completed more ADUs per detached home. A county anywhere gets the rate of California cities with a similar median home value.

## Formula

1. Cities: the 457 California cities in HCD Table A2's de-duplicated ADU rows with an ACS 2020-2024 median value, Los Angeles left out.
2. Tiers: five groups of cities split at the 20th, 40th, 60th and 80th percentiles of city median values ($430,100; $618,840; $825,060; $1,160,300).
3. Mid rate per tier = tier completions 2023-2025 ÷ (3 × tier detached homes).
4. Low and high = mid × (first-quartile city rate ÷ median city rate), and mid × (third-quartile ÷ median).
5. Value point per tier: the average of the tier's city median values, taken in logs and weighted by detached homes. The rate is home-weighted, so it belongs at the value of the tier's typical detached home: **$352,324; $514,035; $714,972; $944,900; $1,491,385**.
6. A county at a value point gets that tier's rate. Between two points its rate is interpolated in the log of its median value; below the first point it gets tier 1's rate, above the last tier 5's. A county with no median value uses tier 3's rate and gets a note.

| Tier | Cities' median value | Value point | Low | Mid | High |
|---|---|---|---|---|---|
| 1 | up to $430,100 | $352,324 | 0.011% | 0.062% | 0.132% |
| 2 | $430,100 to $618,840 | $514,035 | 0.056% | 0.159% | 0.455% |
| 3 | $618,840 to $825,060 | $714,972 | 0.119% | 0.244% | 0.421% |
| 4 | $825,060 to $1,160,300 | $944,900 | 0.157% | 0.256% | 0.483% |
| 5 | above $1,160,300 | $1,491,385 | 0.132% | 0.271% | 0.379% |

Rates are ADUs completed per detached home per year. Tier 1's arithmetic (all tiers are in the register's `citation`): 92 cities, 1,424 completions over 767,389 detached homes: 1,424 ÷ (3 × 767,389) = 0.000619 a year.

**Why a curve.** With five steps, a county valued at $430,100 got 0.000619 and one valued a dollar more got 0.001591, more than double, and an ACS sampling error can move a county across that line. On the curve the two rates differ by 0.0005%. The rates are the same fifteen numbers from the same California table; only the rule that turns a county's value into a rate changed. The other way, a new regression of city rates on home value, would add a new form with new parameters and fit the ends worse.

## Worked example: New Hampshire

Four counties are valued below tier 1's point (Cheshire, Coos, Grafton, Sullivan, $188,900 to $344,500) and take its rate. The other six sit between tier 1's and tier 2's points. Rockingham ($497,500) is 91% of the way along in logs: ln(497,500 ÷ 352,324) ÷ ln(514,035 ÷ 352,324) = 0.913.

    Rockingham:  89,774 × (0.087 × 0.000619 + 0.913 × 0.001591) × 5 =   676.4
    four counties at tier 1's rate: 86,974 × 0.000619 × 5           =   269.2
    five other counties between the points                          = 1,051.3
    NH benchmark, mid                                               = 1,997 ADUs completed over five years (low 556, high 5,132)

This is the benchmark layer (what California's rates would produce on NH's detached homes). The ADU scenario (`adu.md`) keeps a quarter of it as newly affected (NH current strength 0.75, `src/hre/current_law/NH.yaml`), applies the ramp and the crowd-out scale and converts to permits: 247 at mid. The team's earlier prototype gave 700 / 2,000 / 4,700 with its tier rates.

## Check: fit on half the cities, test on the other half

1,000 random halves (Los Angeles never in the fit). Without Los Angeles, the held-out half's actual 2023-2025 completions were inside the low-high range on the curve in **1,000 of 1,000** splits (median 0.99 times the mid), as with the five steps. With Los Angeles in the pool, **975 of 1,000** (median 1.21), also as with the steps; the misses come from Los Angeles, which completed ADUs at 0.914% a year, about three times its tier. The earlier prototype's run: 953 and 1,000. This checks calibration inside California; transfer to other states is checked on Seattle and Austin (`docs/evidence/validation.md`).

## Limits

California's law is mature and its prices are high; other states start slower (the ramp), Maine's first year brackets the low end, and Seattle's plateau would raise a high only where it topped its tier's (`adu.md`). Below tier 1's point the rate is flat, and the cheapest California city behind it is valued at $155,500, so below that the rate has no evidence. Detached homes are not eligible lots. City tiers describe an association, not a causal effect of value.
