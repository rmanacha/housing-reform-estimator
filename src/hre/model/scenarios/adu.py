"""ADU scenario: one accessory dwelling unit by right on every single-family lot.

    ADUs completed = detached homes x curve rate (by county median value) x 5 years;
    increment = that x crowd-out scale x newly affected share x ramp; permits = increment x HCD permits per completion

Exposure: ACS single-family detached homes by county (a parcel count replaces it
where an adapter supplies one within tolerance). Rate: the HCD Table A2 completion rates of
California cities' five home-value tiers, each at its tier's value point, interpolated in log value
between points (``tiers.county_adu_rates``). Overlays act on the rate at a value point: in the high set,
for central metropolitan counties, the point of Seattle's tier takes the larger of the tier high and
Seattle's plateau; in the low set every point takes the smaller of its tier low and Maine's first year;
both overlays are permit rates and are converted to completions with the mid HCD permits per completion. No price adjustment (the tiers are already
price-dependent); the market factor is the crowd-out scale, ``common.crowd_out``. Design modifiers (owner occupancy, ADU fees, discretionary review)
are not separate factors: the benchmark uses the challenge's terms, and a state's current
law enters through the newly affected share.
"""

from __future__ import annotations

from typing import Any

import numpy as np

from hre.model.params import Params
from hre.model.scenarios.common import Core, Spec, crowd_out, flat_years
from hre.model.tiers import (
    TIER_IDS,
    county_adu_rates,
    curve_position,
    interpolate,
    tier_rates,
    value_points,
)
from hre.schema import StateInputs


def core(state: StateInputs, params: Params, ctx: dict[str, Any]) -> Core:
    exposure = np.array([c.sf_detached or 0 for c in state.counties], dtype=float)
    exposure = exposure - ctx.get("adu_exposure_removed", 0.0)          # combined package only
    exposure = np.maximum(exposure, 0.0)
    t = county_adu_rates([c.median_value for c in state.counties], params)
    ppc_mid = float(params.level_value("adu_permits_per_completion", "mid"))
    seattle = float(params["adu_overlay_seattle"]) / ppc_mid
    maine = float(params["adu_overlay_maine"]) / ppc_mid
    k, w = curve_position(float(params["adu_overlay_seattle_value"]), value_points(params))
    seattle_k = k - 1 + round(w)                    # the value point nearest Seattle's value, in logs
    point, tags = tier_rates(params), [""] * len(TIER_IDS)
    for i, pid in enumerate(TIER_IDS):
        if params.level_of(pid) == "low" and maine < point[i]:
            point[i], tags[i] = maine, "Maine first year"
    central, ctags = point.copy(), list(tags)
    if params.level_of(TIER_IDS[seattle_k]) == "high" and seattle > central[seattle_k]:
        central[seattle_k], ctags[seattle_k] = seattle, "Seattle plateau"
    is_central = [c.metro_role == "central" for c in state.counties]
    rate = interpolate(np.array([central if x else point for x in is_central]), t["tier"], t["weight"])
    overlay = []
    for j, x in enumerate(is_central):
        used = (ctags if x else tags)[int(t["tier"][j]) - 1: int(t["tier"][j]) + (1 if t["weight"][j] > 0 else 0)]
        overlay.append(next((g for g in used if g), ""))
    horizon = int(params["horizon_years"])
    notes = [f"{c.fips} {c.name}: {n}" for c, n in zip(state.counties, t["notes"]) if n]
    return Core(
        benchmark_by_year=flat_years(exposure * rate, horizon),
        market=crowd_out(state, params, ctx),
        conversion=float(params["adu_permits_per_completion"]),
        homes_per_permit=1.0 / float(params["adu_permits_per_completion"]),
        factors={"exposure": exposure.tolist(), "exposure_label": "single-family detached homes (ACS B25024)",
                 "tier": [int(x) for x in t["tier"]], "weight": [float(x) for x in t["weight"]],
                 "rate": rate.tolist(), "overlay": overlay,
                 "rate_unit": "completed ADUs per detached home per year", "notes": notes},
    )


SPEC = Spec(
    name="adu",
    label="Accessory dwelling units by right",
    outcome="completed_homes",
    ids=(*TIER_IDS, "ramp_adu", "adu_permits_per_completion", "crowd_out_floor"),
    band=(*TIER_IDS, "ramp_adu", "crowd_out_floor"),
    ramp_id="ramp_adu",
    core=core,
    formula=("ADUs completed = detached homes x curve rate x 5 years; increment = that x crowd-out scale x newly "
             "affected share x ramp; permits = increment x HCD permits per completion"),
    interpretation=("What California cities with similar home values completed, transferred to this "
                    "state's detached homes; it does not subtract what current rules already produce."),
    conversion_text=("Completed ADUs x California HCD permits per completed ADU (two-year lag, 1.18 at "
                     "mid): some permits are never built, so a completed ADU stands for more than one permit."),
    limits=(
        ("The Census Building Permits Survey undercounts ADUs (conversions and many attached units are "
        "not new-building permits), so the baseline and this increment are not measured the same way."),
        "Rates come from California cities and, at the high end, Seattle; uptake elsewhere may be slower.",
        "Results are statewide; the model does not say which places will build.",
        ("Where a county builds slower than the nation, the middle estimate keeps between half and all of its "
        "increment by its permit rate; the high end assumes no homes are crowded out."),
        ("In the law check every benchmark feature counts equally; the model has no evidence on how much of the "
        "source policy's effect came from any one feature."),
        ("The current-law quotes were checked against the statute's page. The feature reading is the team's own, "
        "and no lawyer has checked it."),
        ("In a state with a statewide ADU law the baseline already carries current-law ADUs; the newly "
        "affected share removes that part."),
    ),
    linear=("adu_permits_per_completion",),
)
