"""Baseline: permits over the next five years if current rules continue.

Point, per county and structure type (1, 2, 3-4, 5+ units):
    mean of the latest ``baseline_window_years`` annual BPS totals x ``horizon_years``.
The state total is the sum of the counties plus the permits Census reports for the state with no
county (BPS county code 000, ``unassigned``), averaged the same way; no reform applies to that
part, so it moves the baseline and nothing else. The per-year series is flat (the
point divided by the horizon in each year): this is a no-change continuation,
not a business-cycle forecast.

Band: the point times the 10th and 90th percentile of actual / forecast from the
backtest (``baseline_band_ratio`` low and high, docs/evidence/baseline_backtest.md).
The ratios are estimated on state totals and applied to every county as well; a
county's own error is larger, which the results file says. The band reads "drawn so
80% of past five-year totals fall inside it; redrawn each year with only what was known
then, it caught 61%": it describes history and carries no probability.

Alongside the headline band, ``alternative_band`` shows the second rule from the
backtest: the earlier build's (v2.0) 20-year swing rule, computed exactly as
it was tested there on the state's own permit history (``state_permits_history``):
point = the last five years' total; low and high = that point x the slowest and
fastest rolling five-year totals of the last ``baseline_alt_band_history_years``
years, each divided by their average. It is state-level only and is shown in its
own section, never mixed into the headline numbers.

A county-year with no BPS row (no permit-issuing place reported that year) counts
as zero and is listed in ``notes``.

Arrays are shaped [years, counties] so every state runs in milliseconds.
"""

from __future__ import annotations

from typing import Any

import numpy as np

from hre.model.drivers import band_period_reading, band_realtime_reading
from hre.model.params import Params
from hre.schema import PERMIT_KEYS, StateInputs


def permit_years(state: StateInputs) -> list[str]:
    """Every year with at least one county row, sorted."""
    return sorted({y for c in state.counties for y in c.permits})


def permit_cube(state: StateInputs, years: list[str]) -> np.ndarray:
    """Units authorised, shaped [years, counties, 4 structure types]; missing rows are 0."""
    cube = np.zeros((len(years), len(state.counties), len(PERMIT_KEYS)), dtype=float)
    for j, c in enumerate(state.counties):
        for i, y in enumerate(years):
            cell = c.permits.get(y)
            if cell:
                cube[i, j, :] = [cell[k] for k in PERMIT_KEYS]
    return cube


def baseline_point(cube: np.ndarray, window: int, horizon: int) -> np.ndarray:
    """[counties, 4] five-year point: mean of the last ``window`` years x ``horizon``."""
    if cube.shape[0] < window:
        raise ValueError(f"need {window} years of permits, have {cube.shape[0]}")
    return cube[-window:].mean(axis=0) * horizon


def swing_band(history: dict[str, int], history_years: int, horizon: int) -> dict[str, Any] | None:
    """The earlier build's 20-year swing rule on one state's annual totals; None if the history is too short."""
    if not history:
        return None
    last = max(int(y) for y in history)
    need = range(last - history_years + 1, last + 1)
    if not all(str(y) in history for y in need):
        return None
    series = np.array([history[str(y)] for y in need], dtype=float)
    windows = np.array([series[i:i + horizon].sum() for i in range(history_years - horizon + 1)])
    avg = windows.mean()
    lo_i, hi_i = int(windows.argmin()), int(windows.argmax())
    point = float(series[-horizon:].sum())
    first = last - history_years + 1
    return {
        "point": point,
        "low": point * windows[lo_i] / avg,
        "high": point * windows[hi_i] / avg,
        "low_ratio": float(windows[lo_i] / avg),
        "high_ratio": float(windows[hi_i] / avg),
        "average_five_year_total": float(avg),
        "slowest_window": [first + lo_i, first + lo_i + horizon - 1, float(windows[lo_i])],
        "fastest_window": [first + hi_i, first + hi_i + horizon - 1, float(windows[hi_i])],
        "point_years": [last - horizon + 1, last],
        "history": [first, last],
    }


def baseline(state: StateInputs, params: Params) -> dict[str, Any]:
    """The baseline block of the results file (outcome: permits)."""
    horizon = int(params["horizon_years"])
    window = int(params["baseline_window_years"])
    lo_ratio = float(params.level_value("baseline_band_ratio", "low"))
    hi_ratio = float(params.level_value("baseline_band_ratio", "high"))

    years = permit_years(state)
    win_years = years[-window:]
    cube = permit_cube(state, years)
    point = baseline_point(cube, window, horizon)            # [counties, 4]
    county_mid = point.sum(axis=1)                           # [counties]
    un_cube = np.array([[state.unassigned_permits.get(y, {}).get(k, 0) for k in PERMIT_KEYS] for y in years],
                       dtype=float).reshape(len(years), len(PERMIT_KEYS))
    un_point = un_cube[-window:].mean(axis=0) * horizon      # [4]
    un_mid = float(un_point.sum())
    first = int(years[-1]) + 1
    forecast_years = [first + k for k in range(horizon)]
    annual = np.repeat((county_mid / horizon)[None, :], horizon, axis=0)  # [horizon, counties]

    missing = [f"{c.fips} {c.name}: no BPS row for {', '.join(y for y in win_years if y not in c.permits)}"
               for c in state.counties if any(y not in c.permits for y in win_years)]

    counties = []
    for j, c in enumerate(state.counties):
        counties.append({
            "fips": c.fips,
            "name": c.name,
            "low": float(county_mid[j] * lo_ratio),
            "mid": float(county_mid[j]),
            "high": float(county_mid[j] * hi_ratio),
            "by_type": {k: float(point[j, t]) for t, k in enumerate(PERMIT_KEYS)},
            "recent_annual": {y: float(cube[years.index(y), j].sum()) for y in win_years},
        })
    state_mid = float(county_mid.sum()) + un_mid
    state_annual = annual.sum(axis=1) + un_mid / horizon
    ours_cov = params.entry("baseline_band_ratio")["coverage"]
    by_period = [{"origins": list(c["origins"]), "runs": c["runs"], "inside": c["inside"], "above": c["above"],
                  "below": c["below"], "share_inside": c["share_inside"]}
                 for c in params.entry("baseline_band_ratio")["coverage_by_period"]]
    realtime = {k: v for k, v in params.entry("baseline_band_ratio")["coverage_realtime"].items()
                if k != "groups"}
    alt_cov = params.entry("baseline_alt_band_history_years")["coverage"]
    hist_years = int(params["baseline_alt_band_history_years"])
    swing = swing_band(state.state_permits_history, hist_years, horizon)
    if swing is None:
        alternative = {"name": "swing_20yr", "available": False,
                       "reason": f"needs {hist_years} years of state permit history; the input has "
                                 f"{len(state.state_permits_history)}"}
    else:
        alternative = {
            "name": "swing_20yr",
            "available": True,
            "outcome": "permits",
            "credit": "Rule from the team's earlier prototype (October 2026).",
            "low": swing["low"], "mid": swing["point"], "high": swing["high"],
            **{k: v for k, v in swing.items() if k not in ("low", "high", "point")},
            "how_built": (f"Point = permits in {swing['point_years'][0]}-{swing['point_years'][1]}. "
                          f"Low and high stretch it by the state's own slowest and fastest five-year "
                          f"totals of {swing['history'][0]}-{swing['history'][1]}, each divided by their "
                          f"average."),
            "how_it_did": (f"Rerun on past years, the actual total fell inside in {alt_cov['inside']} of "
                           f"{alt_cov['runs']} state forecasts ({alt_cov['inside'] / alt_cov['runs']:.0%}) and "
                           f"in {alt_cov['test_share_inside']:.0%} of 2016-2020 forecasts; its high end was "
                           f"typically {alt_cov['test_median_width']:.2f} times its low end. The headline band: "
                           f"{ours_cov['test_share_inside']:.0%} and {ours_cov['test_median_width']:.2f} times."),
            "why_not_headline": ("It is narrower, but it makes no fixed promise about how often it holds, and "
                                 "it missed 31 of 51 states for the five years after 2005. It was tested with "
                                 "its own starting point, so it is shown on its own, exactly as tested, "
                                 "rather than mixed into the headline."),
            "applied_to_counties": False,
        }
    return {
        "outcome": "permits",
        "horizon_years": horizon,
        "window_years": [int(y) for y in win_years],
        "forecast_years": forecast_years,
        "county": counties,
        "state": {
            "low": state_mid * lo_ratio,
            "mid": state_mid,
            "high": state_mid * hi_ratio,
            "by_type": {k: float(point[:, t].sum() + un_point[t]) for t, k in enumerate(PERMIT_KEYS)},
            "by_year": [{"year": y, "low": float(v * lo_ratio), "mid": float(v),
                         "high": float(v * hi_ratio)} for y, v in zip(forecast_years, state_annual)],
        },
        "unassigned": {
            "low": un_mid * lo_ratio,
            "mid": un_mid,
            "high": un_mid * hi_ratio,
            "by_type": {k: float(un_point[t]) for t, k in enumerate(PERMIT_KEYS)},
            "recent_annual": {y: float(un_cube[years.index(y)].sum()) for y in win_years},
        },
        "band_rule": {
            "name": "empirical_p10_p90",
            "low_ratio": lo_ratio,
            "high_ratio": hi_ratio,
            "reading": (f"The range is drawn so {ours_cov['estimation_share_inside']:.0%} of past five-year "
                        f"totals (50 states and DC, forecast origins 1990-2015) fall inside it; redrawn each "
                        f"year with only what was known then, it caught {realtime['share_inside']:.0%}. It "
                        "describes history and carries no probability."),
            "applied_to_counties": ("The ratios come from state totals and are applied to every "
                                    "county; a single county's past errors are larger."),
            "coverage_by_period": by_period,
            "coverage_realtime": realtime,
            "reading_history": band_period_reading(by_period) + " " + band_realtime_reading(realtime),
            "source": "docs/evidence/baseline_backtest.md",
            "alternative": "see the 20-year swing range (the rule of the team's earlier prototype), shown separately",
        },
        "alternative_band": alternative,
        "method": (f"Mean of {win_years[0]}-{win_years[-1]} Census BPS units authorised "
                   f"(estimates with imputation), by county and structure type, x {horizon}"
                   + (f", plus {un_mid:,.0f} permits Census reports for the state with no county."
                      if un_mid else ".")),
        "notes": missing,
    }
