# Combined package: "if all five passed together (illustration)"

Code: `src/hre/model/combine.py`. Results: the top-level `combined` block of every results
file in which all five scenarios ran.

## Why it exists, and why it is labeled an illustration

Legislators ask what happens if a bill does all of it. No study has measured these five reforms
together, so the package is an arithmetic illustration with explicit overlap rules, not a
forecast. The team's earlier prototype (October 2026) did not
combine reforms at all and says so ("the results cannot be added across reforms"); the results
file quotes that in `combined.limits`.

## Rules (applied at the same assumption set: low with low, mid with mid, high with high)

1. **Near stations, whichever gives more.** Detached homes in block groups within the TOD distance
   of a rail, streetcar or ferry stop, in central metropolitan counties, count once. In each county
   the package compares, in permits, transit-oriented density's increment with the missing-middle
   permits those lots would give. If transit's is at least as large, the lots leave the
   missing-middle exposure and count under transit; otherwise they stay with missing middle and
   that county's transit increment isn't counted.
2. **Missing middle before ADUs.** Lots redeveloped as middle housing (the scenario's net units
   divided by Portland's 2.78 net units per lot, (271 - 46 demolished) / 81, register `mm_units_per_lot`) leave the ADU exposure.
3. **One builder response for parking and fees.** On an apartment permit the parking saving and
   the fee cut are one cost cut, and the response is applied once. The response is proportional
   to the cut, so this equals parking plus fees exactly; the rule is stated so nobody counts the
   saving twice or applies the response to a product of the two.
4. **Totals only in permits.** Each scenario's converted increment is added; native units
   (completed homes, stock change, net permits) are never added to one another.

The code asserts that the package is never larger than the sum of the parts, and the results
validator checks it again.

**What each reform adds.** `combined.contribution` gives, at each assumption set, the package less
the package with that reform left out under the same rules. Because rule 1 keeps whichever of transit
and missing middle gives more near stations, adding a reform never lowers the package: every
contribution is zero or more (`docs/evidence/results_overview.md`).

## Worked example: New Hampshire (results run 2026-12-20)

| Set | ADU | Missing middle | TOD | Parking | Fees | Sum of parts | Package |
|---|---|---|---|---|---|---|---|
| Low | 42.3 | 0 | 0 | 0 | 0 | 42.3 | 42.3 |
| Mid, alone | 247.0 | 849.4 | 3.0 | 61.3 | 638.7 | 1,799.5 | |
| Mid, in the package | 246.7 | 849.4 | 2.4 | 61.3 | 638.7 | | **1,798.7** |
| High, alone | 1,314.0 | 2,050.2 | 34.7 | 352.7 | 3,672.6 | 7,424.2 | |
| High, in the package | 1,310.6 | 2,046.8 | 34.7 | 352.7 | 3,672.6 | | **7,417.5** |

At mid, missing middle gives more than transit on the lots near New Hampshire's few rail and ferry
stops, so rule 1 leaves them with missing middle and counts transit only where it gives more (3.0 to
2.4 permits); rule 2 removes about 306 redeveloped lots from the 410,440 detached homes that could
add an ADU (247.0 to 246.7). At high, transit gives more there, so rule 1 moves those 302 detached
homes to transit (missing middle 2,050.2 to 2,046.8). The overlap is small
in New Hampshire because little housing sits near rail; in a state with large transit-served
central counties rule 1 moves far more. Rules 3 and 4 change nothing numerically and exist so the
sum is done in one unit and the cost cut is counted once.
