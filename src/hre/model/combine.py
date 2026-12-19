"""Combined package: "if all five passed together (illustration)".

Rules, each applied at the same assumption set (low with low, high with high):

1. Near stations, whichever gives more: in each county, the detached homes in block groups within
   the TOD distance of a major stop count under TOD if TOD's permits there are at least the
   missing-middle permits those lots would give, and then leave the missing-middle exposure;
   otherwise they stay with missing middle and that county's TOD is not counted.
2. Missing middle before ADUs: the lots redeveloped under missing middle (its net units
   divided by Portland's 2.78 net units per lot) leave the ADU exposure.
3. Parking and fees share one builder response: the parking saving and the fee cut are one
   cost cut on each apartment permit, applied once. The response is linear in the cut, so
   this equals parking plus fees exactly; the rule is stated so nobody counts it twice.
4. Totals only in permits (each scenario's converted increment); native units are not mixed.

Result <= sum of the parts, asserted. Each reform's contribution is the package less the package
with that reform left out (the same rules). The earlier build (v2.0) did not combine reforms ("the
results cannot be added across reforms"); this view is labeled an illustration for that reason.
"""

from __future__ import annotations

from typing import Any

import numpy as np

from hre.model.params import LEVELS, Params
from hre.model.scenarios import SPECS
from hre.model.scenarios.common import evaluate, level_set
from hre.model.scenarios.missing_middle import eligible
from hre.model.scenarios.tod import near_homes
from hre.schema import StateInputs

LABEL = "If all five passed together (illustration)"
RULES = (
    ("In each county, detached homes within the transit distance of a rail or ferry stop count under whichever "
    "of transit-oriented density and missing middle gives more permits there."),
    "Lots redeveloped as missing middle (net units / 2.78 net units per lot) cannot also get an ADU.",
    ("The parking saving and the fee cut are one cost cut on each apartment permit, applied once "
    "(the response is proportional to the cut, so this equals the sum of the two)."),
    "Totals are added only in permits, after each scenario's conversion.",
)
LIMITS = (
    ("An illustration: reforms interact in ways no study has measured together, so this is not a "
    "forecast of a package. The team's earlier prototype did not combine them at all: \"the results cannot be "
    "added across reforms.\""),
    "Results are statewide; the model does not say which places will build.",
)


def _parts(state: StateInputs, params: Params, p: dict[str, Params], ctx: dict[str, Any], shares: dict[str, float],
           alone: dict[str, float], drop: str | None = None) -> tuple[dict[str, float], Any, Any]:
    """Each reform's permits in the package at one assumption set (rules 1 and 2), with `drop` left out; and
    the detached homes rule 1 moves and the lots rule 2 removes (None where the rule has nothing to apply)."""
    tod_sf = lots = None
    mm_ctx = ctx
    got = {n: v for n, v in alone.items() if n != drop}
    if drop not in ("tod", "missing_middle"):
        near = near_homes(state, float(p["tod"]["tod_distance_miles"]), "sf_detached") * eligible(state)
        mm_spec = SPECS["missing_middle"]
        mm_full = evaluate(mm_spec, state, p["missing_middle"], ctx, shares["missing_middle"])
        mm_near = evaluate(mm_spec, state, p["missing_middle"], {**ctx, "mm_exposure_removed": near},
                           shares["missing_middle"])
        tod = evaluate(SPECS["tod"], state, p["tod"], ctx, shares["tod"])
        mm_lost = (mm_full["inc"] - mm_near["inc"]).sum(axis=0) * mm_full["core"].conversion   # permits, by county
        tod_c = tod["inc"].sum(axis=0) * tod["core"].conversion
        tod_wins = tod_c >= mm_lost
        tod_sf = np.where(tod_wins, near, 0.0)
        mm_ctx = {**ctx, "mm_exposure_removed": tod_sf}
        got["tod"] = float(tod_c[tod_wins].sum())
    if drop != "missing_middle":
        mm = evaluate(SPECS["missing_middle"], state, p["missing_middle"], mm_ctx, shares["missing_middle"])
        lots = mm["inc"].sum(axis=0) / float(params["mm_units_per_lot"])
        got["missing_middle"] = mm["permits"]
        if drop != "adu":
            got["adu"] = evaluate(SPECS["adu"], state, p["adu"], {**ctx, "adu_exposure_removed": lots},
                                  shares["adu"])["permits"]
    order = ("adu", "missing_middle", "tod", "parking", "fees")
    return {n: got[n] for n in order if n in got}, tod_sf, lots


def combined(state: StateInputs, params: Params, ctx: dict[str, Any], law: dict[str, dict[str, Any]]) -> dict[str, Any]:
    shares = {n: 1.0 - float(law[n]["current_strength"]) for n in SPECS}
    est, parts, solo, adj, contrib = {}, {}, {}, {}, {}
    for lv in LEVELS:
        p = {n: level_set(params, s.band, lv) for n, s in SPECS.items()}
        alone = {n: evaluate(s, state, p[n], ctx, shares[n])["permits"] for n, s in SPECS.items()}
        got, tod_sf, lots = _parts(state, params, p, ctx, shares, alone)
        est[lv] = float(sum(got.values()))
        parts[lv], solo[lv] = got, alone
        adj[lv] = {"detached_homes_moved_from_missing_middle_to_tod": float(tod_sf.sum()),
                   "lots_removed_from_adu_exposure": float(lots.sum())}
        contrib[lv] = {n: est[lv] - float(sum(_parts(state, params, p, ctx, shares, alone, n)[0].values()))
                       for n in SPECS}
        if est[lv] > sum(alone.values()) + 1e-9:
            raise AssertionError(f"combined {est[lv]} exceeds the sum of the parts {sum(alone.values())}")
    base = ctx["baseline_state"]
    return {
        "label": LABEL,
        "outcome": "permits",
        "increment": {"estimate": est, "outcome": "permits", "can_add_to_baseline": True,
                      "status": "register_default"},
        "total": {"estimate": {lv: base[lv] + est[lv] for lv in LEVELS}, "outcome": "permits",
                  "pairing_rule": "Low with low, mid with mid, high with high; no probability is assigned."},
        "parts_in_package": parts,
        "parts_alone": solo,
        "sum_of_parts": {lv: float(sum(solo[lv].values())) for lv in LEVELS},
        "overlap_removed": {lv: float(sum(solo[lv].values()) - est[lv]) for lv in LEVELS},
        "adjustments": adj,
        "contribution": contrib,
        "rules": list(RULES),
        "limits": list(LIMITS),
    }
