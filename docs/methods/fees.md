# Fee scenario: development and impact fees cut in half

Code: `src/hre/model/scenarios/fees.py`. Register ids: `total_fee_per_unit`, `fee_cut_share`,
`builder_response_override`, `new_home_price_ratio`, `actual_fee_per_unit`; diagnostics
`stock_supply_elasticity`, `stock_realization_share`.

**The formula:** permits = baseline permits × builder response × (fee cut × share
builders keep ÷ new-home price); fee cut = $50,000 × 50% = $25,000; builders keep 68% at the middle.

## Why the low end is zero

Burge and Ihlanfeldt (2006) found that some fees buy the approvals that let building happen, so a
fee cut can mean nothing for construction; Mayer and Somerville's fee test, a dummy for whether a
metro charges fees, is not significant. The mid (0.75% per 1%) is Mayer and Somerville's price
response read over five years; the high is Baum-Snow and Han's unit elasticity 0.3, half
assumed to arrive within five years, over the state's own housing growth since 2020 (2.84% at the
nation's 5.29%), and at most what the stock route below implies. `builder_response.md` quotes both
with their pages. Because growth is the divisor, the high is larger where housing grows slowly: across
the states it runs from 1.17% per 1% (Utah) to 11.07% (Illinois), and the stock-route cap sets it in
Hawaii, Illinois, New Jersey and Rhode Island.

**No pass-through on top.** The response applies to the share of the cut builders keep once prices
fall (68% at the middle), so the fee pass-through (NAHB $1.20 per $1) belongs to the composite route only.

## New Hampshire, worked

- 24,250 baseline permits. Hillsborough: builders keep 68.4% of the $25,000 cut, $17,105 ÷ $528,312 =
  3.24%; × 0.75 = 2.43% of its 4,810 permits ≈ 117. State: **639 permits** (0 to 3,673; joint favorable 5,180); total 24,889.
- **Reproducing the earlier prototype's number:** with its inputs (22,690 permits, statewide median $402,500 × 1.2546)
  the formula without the kept share gives 22,690 × 0.75 × 25,000 ÷ 504,977 = **842**, the prototype's
  published mid; with builders keeping 68% it gives 576
  (`tests/test_scenarios.py::test_fees_reproduce_v2_nh_number`). Ours is higher than 576 because our
  baseline is the 3-year mean of permits (24,250, not its 22,690 address-count pace) and each county
  uses its own price (cheaper counties respond more per dollar).
- **Actual-fee variant:** half of the national average fee in Duncan Associates' 2019 survey ($13,627 ÷ 2 = $6,814) gives 174 permits
  at mid (0 to 1,001): few places charge $50,000.
- **Stock route (diagnostic):** housing stock × 0.3 × 0.5 × kept cut ÷ price = 3,577 homes, 5.6 times the
  flow route. It applies a long-run stock elasticity to the whole housing stock rather than to five
  years of building, which is why it is shown for comparison only.

## Limits shown with the result

- The low end is zero: Mayer and Somerville found no significant impact-fee effect, and some fees
  buy the approvals that let building happen (Burge and Ihlanfeldt).
- The high end is wide in slow-growing states, because the long-run response to lower costs is
  spread over few new homes.
- The challenge assumes $50,000 a home in fees; impact fees alone averaged $13,627 in 2019 where
  they're charged (NAHB; about $16,394 projected for 2024).
- The model does not say who gains from a fee cut: builders and landowners, or buyers and renters
  through lower prices.
- Results are statewide; the model does not say which places will build.
