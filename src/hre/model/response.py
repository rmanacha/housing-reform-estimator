"""Builder response: percent more homes over five years per 1% fall in cost.

One module for the parking and fee scenarios. Units: an
elasticity is already "percent per percent", so a response of 0.75 means a 1%
cost cut (relative to the new-home price) adds 0.75% to five years' permits.

Three routes, documented in docs/methods/builder_response.md:

1. Primary: ``builder_response_override`` from the register,
   0 / 0.75 / 2.84 % per 1% (Mayer and Somerville 2000 for low and mid,
   Baum-Snow and Han 2024 for high; the arithmetic first set in the earlier build (v2.0),
   quoted from the papers in docs/methods/builder_response.md). Used whenever the entry
   has ``primary: true``. ``with_state_growth`` puts each state's own growth in the high
   end's denominator (2.84 is the U.S. value), capped where the fee's stock route is lower.

2. Composite (diagnostic, shown per county):
       eps_s * |eps_d| / (eps_s + |eps_d|) * pass_through * adjustment_share
   the textbook share of a supply shift that shows up as quantity, scaled by how
   much of a fee reaches the price and how much of the response arrives in five
   years. ``eps_s`` is Saiz's metro elasticity (elasticities.yaml) or the
   register default. Caution: Saiz measures the response of the housing STOCK, so
   the composite read as a share of five years' FLOW mixes units (converted, it is
   about 8% per 1%); it is kept for its geographic pattern, not its level.

3. Stock-elasticity diagnostic (the earlier build's): stock elasticity x realization share /
   five-year growth = 0.3 x 0.5 / 0.0529 = 2.84 for the nation (the high end of route 1;
   ``stock_route_response`` states the arithmetic, and the fee scenario's diagnostics
   apply the stock route to each state's housing stock).

``quantity_change`` turns a response into homes:
       base_units x response x (cost_cut / price)
NH check (the earlier build's mid): 22,690 x 0.75 x 25,000 / (402,500 x 1.2546) = 842.

The price step: a measured response to a price change is applied to the part of a cost cut builders
keep once the price falls, ``kept_share`` = |e_d| / (e_s + |e_d|), with Baum-Snow and Han's stock
elasticity (0.3, the high end's own source) and the demand elasticity: 0.65 / 0.95 = 0.684 at mid.
The parking and fee scenarios multiply their cost cut by it before ``quantity_change``.
"""

from __future__ import annotations

from typing import Any

import numpy as np

from hre.model.baseline import baseline
from hre.model.params import Params
from hre.schema import PERMIT_KEYS, StateInputs


def builder_response(eps_s: Any, eps_d: float, pass_through: float, adjustment_share: float) -> Any:
    """Composite route: percent more homes over five years per 1% cost fall (array-friendly)."""
    s = np.asarray(eps_s, dtype=float)
    d = abs(float(eps_d))
    out = s * d / (s + d) * pass_through * adjustment_share
    return float(out) if out.ndim == 0 else out


def stock_route_response(stock_elasticity: float, realization_share: float, growth_5yr: float) -> float:
    """Stock-elasticity diagnostic: percent of five years' building per 1% cost fall."""
    return stock_elasticity * realization_share / growth_5yr


def state_growth_5yr(state: StateInputs) -> float:
    """The state's housing-unit growth over the five years to its latest PEP year (July 2020 to July 2025),
    summed over the counties that have both years."""
    last = max(k for c in state.counties for k in c.housing_units_pep if k.isdigit())
    first = str(int(last) - 5)
    both = [c.housing_units_pep for c in state.counties if first in c.housing_units_pep and last in c.housing_units_pep]
    return sum(p[last] for p in both) / sum(p[first] for p in both) - 1


def stock_route_cap(params: Params, state: StateInputs, k: float) -> float:
    """The response at which the fee high, in completed homes, equals the fee's stock route:
    k x sum(stock / price) / (homes per permit x sum(five-year baseline permits / price)), county by county."""
    # the scenarios package imports this module, so its helpers are imported here
    from hre.model.scenarios.common import new_home_price
    from hre.model.scenarios.fees import homes_per_permit

    by_type = np.array([[c["by_type"][t] for t in PERMIT_KEYS] for c in baseline(state, params)["county"]], dtype=float)
    stock = np.array([c.housing_units_pep[max(y for y in c.housing_units_pep if y.isdigit())]
                      if any(y.isdigit() for y in c.housing_units_pep) else 0 for c in state.counties], dtype=float)
    price = new_home_price(state, params.all_at("mid"))
    ok = price > 0
    den = homes_per_permit(params, by_type) * (by_type.sum(axis=1)[ok] / price[ok]).sum()
    return float("inf") if den <= 0 else k * float((stock[ok] / price[ok]).sum()) / den


def with_state_growth(params: Params, state: StateInputs) -> Params:
    """The register with the builder response's high end at this state's own growth: the register's rule,
    stock elasticity x realization share / growth, with the state's growth in place of the nation's, and at
    most what the fee's stock route implies (``stock_route_cap``)."""
    k = float(params.level_value("stock_supply_elasticity", "mid")) * float(params.level_value("stock_realization_share", "mid"))
    high = min(stock_route_response(k, 1.0, state_growth_5yr(state)), stock_route_cap(params, state, k))
    e = params.entry("builder_response_override")
    entries = {**params.entries, "builder_response_override": {**e, "high": high,
                                                               "levels": {**e["levels"], "high": f"{high:.2f}% per 1%"}}}
    return Params(entries, params.levels, params.values)


def kept_share(params: Params) -> float:
    """Share of a cost cut builders keep once the price falls: |e_d| / (e_s + |e_d|)."""
    d = abs(float(params["demand_elasticity"]))
    return d / (float(params["stock_supply_elasticity"]) + d)


def quantity_change(base_units: Any, cost_cut: Any, price: Any, response: Any) -> Any:
    """Additional homes = base x response x (cost_cut / price). Zero where price is zero or missing."""
    base = np.asarray(base_units, dtype=float)
    cut = np.asarray(cost_cut, dtype=float)
    p = np.asarray(price, dtype=float)
    share = np.divide(cut, p, out=np.zeros(np.broadcast(cut, p).shape), where=p > 0)
    out = base * np.asarray(response, dtype=float) * share
    return float(out) if out.ndim == 0 else out


def county_supply_elasticity(state: StateInputs, params: Params, saiz_by_cbsa: dict[str, float],
                             saiz_by_county: dict[str, float]) -> tuple[np.ndarray, list[str]]:
    """Each county's supply elasticity and where it came from (for the composite route).

    Order: explicit county in the Saiz table; else the county's 2023 CBSA in the table;
    else the register default for metropolitan or other counties. At the low or high
    assumption set every value is scaled by the default's low/mid or high/mid ratio.
    """
    metro_mid = float(params.level_value("supply_elasticity_metro_default", "mid"))
    scale = float(params["supply_elasticity_metro_default"]) / metro_mid
    vals, origin = [], []
    for c in state.counties:
        if c.fips in saiz_by_county:
            vals.append(saiz_by_county[c.fips] * scale)
            origin.append("saiz_county")
        elif c.cbsa and c.cbsa in saiz_by_cbsa:
            vals.append(saiz_by_cbsa[c.cbsa] * scale)
            origin.append("saiz_cbsa")
        elif c.cbsa_type == "metropolitan":
            vals.append(float(params["supply_elasticity_metro_default"]))
            origin.append("metro_default")
        else:
            vals.append(float(params["supply_elasticity_nonmetro"]))
            origin.append("nonmetro_default")
    return np.array(vals), origin


def geography_check(resp: dict[str, Any]) -> dict[str, Any] | None:
    """The composite per county as the results file's geography check; None without county elasticities."""
    c = resp.get("composite")
    if c is None:
        return None
    return {"composite_per_county": np.atleast_1d(c).tolist(),
            "reading": "Composite of elasticities per county (diagnostic): supply-constrained metros respond less."}


def resolve_response(params: Params, eps_s: Any = None) -> dict[str, Any]:
    """The response the scenarios use, with the route named.

    Primary: the override entry (``primary: true``). The composite is computed alongside
    when county elasticities are given, so the results file can show both.
    """
    composite = None
    if eps_s is not None:
        composite = builder_response(eps_s, params["demand_elasticity"], params["fee_pass_through"],
                                     params["adjustment_share_5yr"])
    if params.entry("builder_response_override").get("primary", False):
        value = float(params["builder_response_override"])
        route = "override"
    else:
        if composite is None:
            raise ValueError("composite route needs county supply elasticities")
        value = composite
        route = "composite"
    return {"route": route, "value": value, "composite": composite}
