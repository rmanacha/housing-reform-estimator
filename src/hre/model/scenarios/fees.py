"""Fee scenario: development and impact fees cut by half.

    permits = baseline permits x builder response x (fee cut x share builders keep / new-home price)
    fee cut = $50,000 x 50% (the challenge's premise)

Price: county median value x the new-home price ratio. Response: the measured override,
0 / 0.75% more homes over five years per 1% of the new-home price builders get, and at the high
end 0.3 x 0.5 / the state's own growth (2.84% for the nation), at most the stock route below. The cut is first turned into that
price change: builders keep |e_d| / (0.3 + |e_d|) of it once the price falls
(``response.kept_share``; 0.684 at mid). Fee pass-through, a component of the composite route, is
not applied on top. The composite per county is kept as the geography check. Low is zero: Mayer and Somerville found no significant impact-fee effect,
and Burge and Ihlanfeldt note that some fees buy approvals that let building happen.

Diagnostics outside the band: the same formula with a typical actual fee (half of Duncan Associates'
$13,627); and the stock-elasticity route (stock x 0.3 x 0.5 x cut / price): the high end's
long-run response (with the same price step) applied to the state's housing stock instead of its five years of permits,
so it differs from the high end where the state's permits run ahead of or behind its growth in
housing units since 2020.
"""

from __future__ import annotations

from typing import Any

import numpy as np

from hre.model.params import LEVELS, Params
from hre.model.response import geography_check, kept_share, quantity_change, resolve_response
from hre.model.scenarios.common import Core, Spec, flat_years, new_home_price, no_price_notes
from hre.schema import StateInputs

IDS = ("builder_response_override", "new_home_price_ratio", "ramp_immediate", "demand_elasticity")


def fee_cut(params: Params) -> float:
    return float(params["total_fee_per_unit"]) * float(params["fee_cut_share"])


def homes_per_permit(params: Params, by_type: np.ndarray) -> float:
    """Completed homes per permit for the baseline's mix of structure types."""
    t = by_type.sum(axis=0)
    if t.sum() == 0:
        return float(params["completions_per_permit_1unit"])
    w = (t[0] * float(params["completions_per_permit_1unit"])
         + (t[1] + t[2]) * float(params["completions_per_permit_2to4"])
         + t[3] * float(params["completions_per_permit_5plus"]))
    return float(w / t.sum())


def core(state: StateInputs, params: Params, ctx: dict[str, Any], cut: float | None = None) -> Core:
    c = fee_cut(params) if cut is None else cut
    p = new_home_price(state, params)
    resp = resolve_response(params, ctx.get("eps_s"))
    base = ctx["baseline_by_type"].sum(axis=1)
    kept = kept_share(params)
    homes = quantity_change(base, c * kept, p, resp["value"])
    horizon = int(params["horizon_years"])
    return Core(
        benchmark_by_year=flat_years(homes / horizon, horizon),
        market=np.ones(len(state.counties)),
        conversion=1.0,
        homes_per_permit=homes_per_permit(params, ctx["baseline_by_type"]),
        factors={"baseline_permits": base.tolist(), "fee_cut": c, "new_home_price": p.tolist(),
                 "cut_share_of_price": np.divide(c, p, out=np.zeros_like(p), where=p > 0).tolist(),
                 "response": resp["value"], "response_route": resp["route"], "kept_share": kept,
                 "geography_check": geography_check(resp), "notes": no_price_notes(state)},
    )


def fee_revenue(baseline_mid: float, increment_mid: float, params: Params) -> dict[str, Any]:
    """The fee receipts the cut gives up over the five years under the challenge's assumptions, every home paying
    the full fee before the cut and the cut fee after it: baseline x fee - (baseline + extra permits) x cut fee."""
    fee = float(params["total_fee_per_unit"])
    given_up = baseline_mid * fee - (baseline_mid + increment_mid) * (fee - fee_cut(params))
    return {"dollars": given_up, "per_extra_permit": given_up / increment_mid if increment_mid else None,
            "reading": ("Fee receipts the cut gives up over five years if every home pays the full fee before the cut "
                        "and the cut fee after it (middle baseline and fee estimate). Most of it is on homes that "
                        "would be built anyway; real fees and exemptions would change it. Shown for comparison only.")}


def diagnostics(state: StateInputs, params: Params, ctx: dict[str, Any]) -> dict[str, Any]:
    pm = params.all_at("mid")
    flow = float(core(state, pm, ctx).benchmark_by_year.sum())
    actual_cut = float(pm["actual_fee_per_unit"]) * float(pm["fee_cut_share"])
    actual = {lv: float(core(state, pm.at({"builder_response_override": lv}), ctx, cut=actual_cut)
                        .benchmark_by_year.sum()) for lv in LEVELS}
    stock = np.array([ctx["stock"].get(s.fips, 0) for s in state.counties], dtype=float)
    p = new_home_price(state, pm)
    share = np.divide(fee_cut(pm) * kept_share(pm), p, out=np.zeros_like(p), where=p > 0)
    stock_route = float((stock * float(pm["stock_supply_elasticity"]) * float(pm["stock_realization_share"])
                         * share).sum())
    return {
        "actual_fee_variant": {"fee_cut": actual_cut, "permits": actual, "outcome": "cost_response_proxy",
                               "reading": "The same formula with half of a typical actual fee (Duncan Associates' 2019 survey, $13,627) "
                                          "instead of half of the challenge's $50,000."},
        "stock_route": {"homes": stock_route, "flow_route_mid": flow, "outcome": "stock_change",
                        "ratio_to_flow": stock_route / flow if flow else None,
                        "reading": ("Stock route: housing stock x 0.3 x 0.5 x kept cut / price, the high end's long-run "
                                    "response applied to this state's housing stock instead of its five years of "
                                    "permits; it differs from the high end where the state's permits run ahead of or "
                                    "behind its growth in housing units since 2020. Shown for comparison only.")},
    }


SPEC = Spec(
    name="fees",
    label="Development and impact fees cut in half",
    outcome="cost_response_proxy",
    ids=IDS,
    band=("builder_response_override",),
    ramp_id="ramp_immediate",
    core=core,
    formula=("permits = baseline permits x builder response x (fee cut x share builders keep / new-home price); "
             "fee cut = $50,000 x 50%"),
    interpretation=("A cost-response proxy: the extra permits if builders respond to a $25,000 lower cost per "
                    "home as the measured studies say they respond to cost and price changes."),
    conversion_text="Computed on permits, so the conversion is 1 (the response is a share of baseline permits).",
    limits=(
        ("The low end is zero: Mayer and Somerville found no significant impact-fee effect, and some fees buy "
        "the approvals that let building happen (Burge and Ihlanfeldt)."),
        ("The high end is wide in slow-growing states, because the long-run response to lower costs is spread "
         "over few new homes."),
        "The challenge assumes $50,000 a home; impact fees averaged $13,627 where they're charged (Duncan Associates, 2019).",
        ("About a third of a fee cut reaches buyers as a lower price at the middle setting; the model doesn't "
        "say how builders and landowners split the rest."),
        "Results are statewide; the model does not say which places will build.",
        ("In the law check every benchmark feature counts equally; the model has no evidence on how much of the "
        "source policy's effect came from any one feature."),
        ("The current-law quotes were checked against the statute's page. The feature reading is the team's own, "
        "and no lawyer has checked it."),
    ),
    linear=("builder_response_override", "total_fee_per_unit", "fee_cut_share"),
    grid=("builder_response_override", "new_home_price_ratio"),
    diagnostics=diagnostics,
)
