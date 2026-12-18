"""ADU completion rates along a home-value curve.

California cities were split into five tiers by ACS median home value (Los Angeles
excluded); each tier's rate is its home-weighted ADU completions per detached home
per year, 2023-2025 (HCD APR Table A2), and sits at the tier's value point: the
home-weighted average of its cities' median values, taken in logs. The five points and
fifteen rates are in the register (``adu_value_point_1..5``, ``adu_rate_tier_1..5``), written by
``hre validate --adu-tiers --write-register`` (src/hre/validation/calibrate_adu_tiers.py).

A county between two points gets a rate interpolated in the log of its median value;
below the first point it gets tier 1's rate, above the last tier 5's. A county with no
ACS median value gets tier 3's rate and a note.

The tiers follow the earlier build's ``download_data.py --california-adu`` as described
in its v2.0 register (inclusive quintiles of city median values, Los Angeles left
out, home-weighted tier rate, low and high from the first- to third-quartile city
spread around the median city), re-derived here.
"""

from __future__ import annotations

from typing import Any

import numpy as np

from hre.model.params import Params

N_TIERS = 5
TIER_IDS = tuple(f"adu_rate_tier_{k}" for k in range(1, N_TIERS + 1))


POINT_IDS = tuple(f"adu_value_point_{k}" for k in range(1, N_TIERS + 1))


def value_points(params: Params) -> np.ndarray:
    return np.array([params[i] for i in POINT_IDS], dtype=float)


def curve_position(values: Any, points: Any) -> tuple[Any, Any]:
    """For each value, the tier (1-5) whose rate it starts from and the weight on the next tier's rate.

    Between points k and k+1 the weight is the value's place between them in logs; at or below the first
    point it is tier 1 with weight 0, at or above the last tier 5 with weight 0. Missing values (None or
    NaN) get tier 0, which callers treat as "no value: use tier 3".
    """
    lp = np.log(np.asarray(points, dtype=float))
    v = np.array([np.nan if x is None else x for x in np.atleast_1d(values)], dtype=float)
    lv = np.log(np.where(np.isnan(v), 1.0, v))
    k = np.clip(np.searchsorted(lp, lv, side="right") - 1, 0, N_TIERS - 2)
    w = np.clip((lv - lp[k]) / (lp[k + 1] - lp[k]), 0.0, 1.0)
    k, w = np.where(w == 1.0, k + 1, k), np.where(w == 1.0, 0.0, w)    # at or above a point: that point's tier
    t = np.where(np.isnan(v), 0, k + 1)
    w = np.where(np.isnan(v), 0.0, w)
    if np.ndim(values) == 0:
        return int(t[0]), float(w[0])
    return t, w


def tier_rates(params: Params, level: str | None = None) -> np.ndarray:
    """The five tier rates at the selected level (or a named level)."""
    if level is None:
        return np.array([params[i] for i in TIER_IDS], dtype=float)
    return np.array([params.level_value(i, level) for i in TIER_IDS], dtype=float)


def county_adu_rates(median_values: list[int | None], params: Params,
                     level: str | None = None) -> dict[str, Any]:
    """Per county: the tier it starts from, the weight on the next tier, annual completions per detached
    home, and notes."""
    tiers, w = curve_position(list(median_values), value_points(params))
    used = np.where(tiers == 0, 3, tiers)
    rates = interpolate(tier_rates(params, level), used, w)
    notes = ["no ACS median home value: tier 3 used" if t == 0 else "" for t in tiers]
    return {"tier": used, "weight": w, "rate": rates, "notes": notes, "outcome": "completed_homes"}


def interpolate(point_rates: Any, tiers: Any, weights: Any) -> np.ndarray:
    """(1 - weight) x the tier's rate + weight x the next tier's; ``point_rates`` is [5] or [counties, 5]."""
    r = np.asarray(point_rates, dtype=float)
    k = np.asarray(tiers) - 1
    nxt = np.minimum(k + 1, N_TIERS - 1)
    if r.ndim == 1:
        return (1 - weights) * r[k] + weights * r[nxt]
    j = np.arange(len(k))
    return (1 - weights) * r[j, k] + weights * r[j, nxt]
