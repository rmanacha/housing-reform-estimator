# Builder response (parking and fees)

Code: `src/hre/model/response.py`. Parameters: `builder_response_override`, `supply_elasticity_metro_default`, `supply_elasticity_nonmetro`, `demand_elasticity`, `fee_pass_through`, `adjustment_share_5yr`, `new_home_price_ratio`, `stock_supply_elasticity`, `stock_realization_share` (and `us_housing_growth_5yr`, the register's denominator for the high end); Saiz table `src/hre/assumptions/elasticities.yaml`.

**What it answers:** how many more homes get built over five years when a reform cuts a builder's cost, in *percent more homes over five years per 1% fall in cost relative to the price of a new home*.

    additional homes = baseline permits × response × (cost cut ÷ new-home price)
    new-home price   = county median value × new_home_price_ratio (1.25)

Apartment permits use the same single-family price: the Census publishes no sale price for new apartments, only the construction cost permits declare ($166,325 per apartment, $320,814 per single-family home, 2025).

## Route 1, primary: the measured response

| Level | Value | Source and arithmetic |
|---|---|---|
| Low | 0 | No response: some fees buy the approvals that let building happen (Burge and Ihlanfeldt 2006) |
| Mid | 0.75 | Mayer and Somerville (2000): a 1% price rise brings "a temporary 15 percent increase in new construction" over six quarters (p. 14). The team's step: 0.15 ÷ 20 quarters = 0.75% of five years' building |
| High | 2.84 for the U.S. | Baum-Snow and Han (2024), abstract: unit supply elasticities average 0.3 across urban neighborhoods. The team assumes half arrives within five years and divides by the state's own housing growth, July 2020 to July 2025: 0.3 × 0.5 ÷ 0.0529 = 2.84 for the nation, ÷ 0.0396 = 3.79 for Wisconsin |

Mayer and Somerville is read in its open working paper (https://realestate.wharton.upenn.edu/wp-content/uploads/2017/03/331.pdf, March 2000; its own page numbers); Baum-Snow and Han in the journal's abstract, since NBER's open draft did not answer on 2026-12-12.

**What each measured.** Mayer and Somerville: quarterly new single-family permits in 44 metro areas, 1985-96 (abstract; p. 12); the tool applies it to every structure type. Baum-Snow and Han: the long-run response of neighborhood housing stocks to labour-demand shocks.

**A price response stands in for a cost cut.** Mayer and Somerville's cost measures were never significant (p. 12, note 14), which they call typical of supply papers (p. 14), so their price response is used. At a fixed price, a cost cut of 1% of the price raises the builder's margin as a 1% price rise does. Where demand slopes down, part of the cut reaches buyers, so it overstates the response: with the register's demand elasticity (0.65) the high would be 1.94, and Saiz's metro default would give 4.48.

**The mid is small:** 0.75% of five years' building, about 5.29% of the stock, is a stock elasticity of about 0.04, against Baum-Snow and Han's 0.3.

**Why the low end is zero.** Mayer and Somerville test fees with a dummy for whether the metro's jurisdictions charge them; the coefficient is negative, not significant, and they "cannot rule out measurement error" (p. 16). They cite Skidmore and Peddle (1998): impact fees went with 25% fewer permits in DuPage County, Illinois (p. 6).

## Route 2, diagnostic: the composite of elasticities

    response = ε_s × |ε_d| ÷ (ε_s + |ε_d|) × pass-through (1.2) × five-year adjustment share (0.75)

ε_s is Saiz (2010) Table VI by metro, else 1.75 for other metro counties and 3.0 elsewhere; |ε_d| = 0.65 (Albouy, Ehrlich and Liu). Hillsborough NH: **0.43% per 1%**. Saiz measures the housing stock, so this falls inside route 1's range only because its units differ: converted as route 1's high is (÷ 0.0529), it is about 8% per 1%. It is kept for its pattern (tight metros respond less), not its level.

## Route 3, diagnostic: the stock route

Route 1's high scales the stock elasticity by the state's own growth since 2020. The fee diagnostic applies 0.3 × 0.5 to the state's housing stock instead, so the two differ only where the state's permits run ahead of or behind its growth in housing units (Wisconsin: 33,534 against a high of 32,253). It never widens the band.

## Cross-check

The earlier prototype's New Hampshire fee example, 22,690 × 0.75 × 25,000 ÷ (402,500 × 1.2546) = 842, is reproduced in `tests/test_response.py`.
