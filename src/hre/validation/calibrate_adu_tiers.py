"""Calibrate the ADU home-value tiers from HCD Table A2 and ACS place values.

Ports the logic of the earlier build's ``download_data.py --california-adu`` (Housing
Reform Estimator v2.0) as its register describes it: the steps below are re-derived, and
every difference from its published numbers is reported in docs/evidence/adu_tiers.md.

1. Cities: every incorporated California city that appears in the de-duplicated
   HCD ADU table (``data/processed/CA_hcd_adu.json``) and has an ACS
   2020-2024 median home value (B25077) and a detached-home count (B25024).
   County (unincorporated) jurisdictions are left out. HCD names are matched to
   Census place names; seven need an alias (``ALIASES``).
2. Completions: the city's de-duplicated ADU completions in report years 2023-2025;
   a city with no row in a year counts zero for that year.
3. Rate: completions / (3 x detached homes), per detached home per year.
4. Tier bounds: inclusive quintiles (numpy linear interpolation) of city median
   values, Los Angeles excluded (it alone would set its tier's rate).
5. Tier rate (mid): sum of completions / (3 x sum of detached homes) over the tier's
   cities (home-weighted). Low and high: mid x (first-quartile city rate / median
   city rate) and mid x (third-quartile / median), "the spread from the first- to
   third-quartile city, relative to its median city, around that rate".
6. Value point: the tier's home-weighted average city median value, taken in logs
   (exp of the detached-home-weighted mean of log value). The tier's rates sit at this
   point; between points the engine interpolates in log value (``hre.model.tiers``).
7. City-split check: 1,000 random halves (seed ``SEED``); fit steps 4-6 on one half
   (always without LA), predict the other half's three-year completions on the curve at
   low, mid and high; count splits where the actual total is inside. Run with LA in the
   pool and without it. The earlier build's run: 953 of 1,000 with LA (median 1.31x the
   middle), 1,000 of 1,000 without (0.98x).
"""

from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from hre.data.fetch_acs import PREFIX_PLACE, load_geo_names, load_place_acs
from hre.model.tiers import curve_position, interpolate

YEARS = (2023, 2024, 2025)
LA = "LOS ANGELES"
SEED = 20261103
N_SPLITS = 1000
ALIASES = {
    "CATHEDRAL": "cathedral city", "SAINT HELENA": "st helena", "VENTURA": "san buenaventura ventura",
    "CARMEL": "carmel by the sea", "AMADOR": "amador city",
    "PASO ROBLES": "el paso de robles paso robles", "ANGELS CAMP": "angels",
}


@dataclass(frozen=True)
class Cities:
    name: list[str]
    value: np.ndarray        # ACS median home value
    detached: np.ndarray     # ACS single-family detached homes
    completed: np.ndarray    # HCD ADU completions over YEARS (de-duplicated)


def _key(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return " ".join(re.sub(r"[^a-z0-9 ]", " ", s).split())


def load_cities(data_dir: Path | None = None) -> Cities:
    """Join the HCD ADU table to ACS place values (needs `make hcd` and the ACS cache)."""
    table = json.loads(Path("data/processed/CA_hcd_adu.json").read_text(encoding="utf-8"))
    names = load_geo_names(PREFIX_PLACE, "06", data_dir)
    acs = load_place_acs("06", data_dir)
    places: dict[str, str] = {}
    for geoid, nm in names.items():
        m = re.match(r"^(.*) (city|town), California$", nm)
        if m:
            places[_key(m.group(1))] = geoid
    completed: dict[str, int] = {}
    for r in table["rows"]:
        j = r["jurisdiction"]
        if j.endswith(" COUNTY"):
            continue
        completed.setdefault(j, 0)
        if r["year"] in YEARS:
            completed[j] += int(r["completed"])
    out_n, out_v, out_d, out_c = [], [], [], []
    unmatched = []
    for j in sorted(completed):
        geoid = places.get(ALIASES.get(j, _key(j)))
        if geoid is None:
            unmatched.append(j)
            continue
        a = acs.get(geoid, {})
        if not a.get("median_value") or not a.get("sf_detached"):
            continue
        out_n.append(j)
        out_v.append(a["median_value"])
        out_d.append(a["sf_detached"])
        out_c.append(completed[j])
    if unmatched:
        raise ValueError(f"HCD jurisdictions with no Census place: {unmatched}")
    return Cities(out_n, np.array(out_v, float), np.array(out_d, float), np.array(out_c, float))


@dataclass(frozen=True)
class TierFit:
    bounds: np.ndarray        # 4 cut points (quintiles of city value)
    points: np.ndarray        # 5 value points where the tier rates sit
    mid: np.ndarray           # 5 home-weighted rates
    low: np.ndarray
    high: np.ndarray
    n_cities: np.ndarray      # per tier
    detached: np.ndarray      # per tier
    completed: np.ndarray     # per tier
    q1: np.ndarray            # first-quartile, median, third-quartile city rate per tier
    q2: np.ndarray
    q3: np.ndarray


def assign(values: np.ndarray, bounds: np.ndarray) -> np.ndarray:
    """Tier index 0-4 (value <= bound k goes to tier k), same rule as hre.model.tiers."""
    return np.searchsorted(bounds, values, side="left")


def fit_tiers(value: np.ndarray, detached: np.ndarray, completed: np.ndarray) -> TierFit:
    bounds = np.percentile(value, [20, 40, 60, 80])
    t = assign(value, bounds)
    years = len(YEARS)
    rate = completed / (years * detached)
    mid, low, high, n, det, comp, q1s, q2s, q3s, pts = ([] for _ in range(10))
    for k in range(5):
        sel = t == k
        m = completed[sel].sum() / (years * detached[sel].sum())
        q1, q2, q3 = np.percentile(rate[sel], [25, 50, 75])
        mid.append(m)
        low.append(m * q1 / q2 if q2 > 0 else 0.0)
        high.append(m * q3 / q2 if q2 > 0 else m)
        n.append(int(sel.sum()))
        det.append(detached[sel].sum())
        comp.append(completed[sel].sum())
        q1s.append(q1)
        q2s.append(q2)
        q3s.append(q3)
        pts.append(np.exp(np.average(np.log(value[sel]), weights=detached[sel])))
    a = np.array
    return TierFit(bounds, a(pts), a(mid), a(low), a(high), a(n), a(det), a(comp), a(q1s), a(q2s), a(q3s))


def fit_without_la(c: Cities) -> TierFit:
    keep = np.array([n != LA for n in c.name])
    return fit_tiers(c.value[keep], c.detached[keep], c.completed[keep])


def predict(fit: TierFit, value: np.ndarray, detached: np.ndarray) -> dict:
    t, w = curve_position(value, fit.points)
    return {lv: float((detached * interpolate(getattr(fit, lv), t, w)).sum() * len(YEARS))
            for lv in ("low", "mid", "high")}


def split_check(c: Cities, include_la: bool, n_splits: int = N_SPLITS, seed: int = SEED) -> dict:
    """Fit on a random half (without LA), predict the other half; count totals inside."""
    names = np.array(c.name)
    pool = np.arange(len(names)) if include_la else np.flatnonzero(names != LA)
    rng = np.random.default_rng(seed)
    inside, ratios, la_held = 0, [], 0
    half = len(pool) // 2
    for _ in range(n_splits):
        perm = rng.permutation(pool)
        train, test = perm[:half], perm[half:]
        train = train[names[train] != LA]
        fit = fit_tiers(c.value[train], c.detached[train], c.completed[train])
        pred = predict(fit, c.value[test], c.detached[test])
        actual = float(c.completed[test].sum())
        inside += pred["low"] <= actual <= pred["high"]
        ratios.append(actual / pred["mid"])
        la_held += bool((names[test] == LA).any())
    r = np.array(ratios)
    return {"splits": n_splits, "inside": int(inside), "median_ratio": float(np.median(r)),
            "min_ratio": float(r.min()), "max_ratio": float(r.max()), "la_in_test": la_held,
            "cities": len(pool)}


# ---------------------------------------------------------------- register and report

V2 = {  # the earlier build's register (v2.0, payload build v2.0-a3d61961fd76), for comparison only
    "bounds": [453700, 647820, 847440, 1201720],
    "mid": [0.000828, 0.001601, 0.002773, 0.002492, 0.002905],
    "low": [0.000181, 0.000818, 0.001481, 0.001422, 0.001566],
    "high": [0.001819, 0.003951, 0.004766, 0.004440, 0.004102],
}


def _money(x: float) -> str:
    return f"${x:,.0f}"


def _tier_range(fit: TierFit, k: int) -> str:
    if k == 0:
        return f"up to {_money(fit.bounds[0])}"
    if k == 4:
        return f"above {_money(fit.bounds[3])}"
    return f"{_money(fit.bounds[k - 1])} to {_money(fit.bounds[k])}"


def register_block(fit: TierFit, n_cities: int, la_rate: float, run_date: str, seattle_value: float,
                   seattle_rate: float) -> str:
    """YAML for the 10 curve entries (replaces the generated block in parameters.yaml)."""
    src = ("      - title: California HCD Annual Progress Report Table A2 (ADU rows), de-duplicated, California cities only\n"
           "        url: https://data.ca.gov/dataset/housing-element-annual-progress-report-apr-data-by-jurisdiction-and-year\n"
           "        locator: \"report years 2023-2025, UNIT_CAT == ADU, certificates of occupancy; data/processed/CA_hcd_adu.json\"\n"
           f"        accessed: \"{run_date}\"\n"
           "      - title: ACS 2020-2024 five-year, tables B25077 (median value) and B25024 (units in structure), California places\n"
           "        url: https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/\n"
           "        locator: \"place summary level 160, B25077_E001 and B25024_E002\"\n"
           f"        accessed: \"{run_date}\"\n"
           "      - title: Housing Reform Estimator ADU tier calibration (docs/evidence/adu_tiers.md)\n"
           "        url: https://github.com/rmanacha/housing-reform-estimator/blob/main/docs/evidence/adu_tiers.md\n"
           "        locator: \"tier table and city-split check\"\n"
           f"        accessed: \"{run_date}\"\n")
    out = ["  # ---- ADU value tiers (generated by `hre validate --adu-tiers --write-register`; do not edit by hand)\n"]
    for k in range(5):
        p = fit.points[k]
        out.append(
            f"  - id: adu_value_point_{k + 1}\n"
            f"    label: Home value where tier {k + 1}'s ADU rate applies\n"
            f"    description: A county with this median home value gets tier {k + 1}'s ADU rate. Between two points the rate is interpolated in the log of the county's value; below the first point a county gets tier 1's rate, above the last tier 5's.\n"
            f"    unit: dollars, median value of owner-occupied homes\n"
            f"    low: {p:.0f}\n    mid: {p:.0f}\n    high: {p:.0f}\n"
            f"    scope: county\n    scenarios: [adu]\n    grade: R\n    confidence: high\n    direction: 0\n"
            f"    sources:\n{src}"
            f"    citation: >-\n"
            f"      The average of the median home values of tier {k + 1}'s {fit.n_cities[k]} cities ({_tier_range(fit, k)}),\n"
            f"      taken in logs and weighted by detached homes: {_money(p)}. The tiers are inclusive quintiles\n"
            f"      (numpy linear interpolation) of the median values of {n_cities} California cities, Los Angeles\n"
            f"      left out. Computed by `hre validate --adu-tiers` on {run_date}.\n"
            f"    rationale: The tier's rate is home-weighted, so it sits at the value of the tier's typical detached home.\n"
            f"    transferability: A county's median value places it on the curve beside California cities of similar value.\n"
            f"    levels: {{low: \"{_money(p)}\", mid: \"{_money(p)}\", high: \"{_money(p)}\"}}\n")
    seattle_tier = int(np.searchsorted(fit.bounds, seattle_value, side="left")) + 1   # the tier whose cities hold Seattle's value
    for k in range(5):
        # Seattle's plateau (as completions) applies at its tier's point in central counties only where it tops the tier's high
        seattle = " (Seattle's in central metro counties)" if k + 1 == seattle_tier and seattle_rate > fit.high[k] else ""
        out.append(
            f"  - id: adu_rate_tier_{k + 1}\n"
            f"    label: ADU completions per detached home per year, tier {k + 1} (cities {_tier_range(fit, k)}; applies at {_money(fit.points[k])})\n"
            f"    description: Home-weighted ADU completion rate of the tier's California cities, 2023-2025; applied to a county's detached homes at the tier's value point, and mixed with the next tier's rate between points.\n"
            f"    unit: ADUs completed per single-family detached home per year\n"
            f"    low: {fit.low[k]:.6f}\n    mid: {fit.mid[k]:.6f}\n    high: {fit.high[k]:.6f}\n"
            f"    scope: county\n    scenarios: [adu]\n    grade: B\n    confidence: moderate\n    direction: 1\n"
            f"    sources:\n{src}"
            f"    citation: >-\n"
            f"      {fit.n_cities[k]} cities, {fit.completed[k]:,.0f} ADU completions 2023-2025 over {fit.detached[k]:,.0f}\n"
            f"      detached homes: {fit.completed[k]:,.0f} / (3 x {fit.detached[k]:,.0f}) = {fit.mid[k]:.6f} per year (mid).\n"
            f"      City rates: first quartile {fit.q1[k]:.6f}, median {fit.q2[k]:.6f}, third quartile {fit.q3[k]:.6f};\n"
            f"      low = {fit.mid[k]:.6f} x {fit.q1[k]:.6f} / {fit.q2[k]:.6f} = {fit.low[k]:.6f}; high = {fit.mid[k]:.6f} x\n"
            f"      {fit.q3[k]:.6f} / {fit.q2[k]:.6f} = {fit.high[k]:.6f}. Los Angeles ({100 * la_rate:.3f}% a year) is left\n"
            f"      out because it alone would set its tier's rate. The value in the team's earlier prototype for this tier:\n"
            f"      {V2['mid'][k]:.6f} (raw completions, 403 cities).\n"
            f"    rationale: Under the same state law, California cities where homes are worth more completed more ADUs per detached home.\n"
            f"    transferability: California's mature ADU law and high prices; other states start slower (ramp) and the Seattle and Maine overlays bracket it where they apply.\n"
            f"    levels: {{low: \"{100 * fit.low[k]:.3f}% (Maine's rate where lower)\", mid: \"{100 * fit.mid[k]:.3f}%\", "
            f"high: \"{100 * fit.high[k]:.3f}%{seattle}\"}}\n")
    out.append("  # ---- end ADU value tiers\n")
    return "".join(out)


def write_register_tiers(block: str, path: Path) -> None:
    text = path.read_text(encoding="utf-8")
    start_tag = "  # ---- ADU value tiers"
    end_tag = "  # ---- end ADU value tiers\n"
    a = text.index(start_tag)
    b = text.index(end_tag) + len(end_tag)
    path.write_text(text[:a] + block + text[b:], encoding="utf-8")


def render_markdown(c: Cities, fit: TierFit, with_la: dict, without_la: dict, run_date: str) -> str:
    names = np.array(c.name)
    la = names == LA
    la_rate = float(c.completed[la].sum() / (3 * c.detached[la].sum())) if la.any() else float("nan")
    n = int((~la).sum())
    L = [
        "# ADU completion rates along a home-value curve (California HCD Table A2)",
        "",
        (f"Generated by `hre validate --adu-tiers` on {run_date}. Code: "
        "`src/hre/validation/calibrate_adu_tiers.py`; engine lookup: `src/hre/model/tiers.py`."),
        "",
        (f"Cities: {n} incorporated California cities in the de-duplicated HCD ADU table with an ACS "
        "2020-2024 median value and detached-home count (Los Angeles shown separately). Completions: "
        "report years 2023-2025, de-duplicated as `hre build --hcd` does. Rate = completions ÷ "
        "(3 × detached homes), per detached home per year."),
        "",
        ("Missing reports: a city that never appears in the HCD ADU table is left out, and a city with no ADU "
        "row in a year counts zero for that year. The table can't tell a year with no ADUs from a report that "
        "was never filed, so the first rule can push the rates up and the second can pull them down."),
        "",
        "## Tiers and value points (written into the register)",
        "",
        ("Each tier's rates sit at its value point: the average of its cities' median values, taken in logs and "
        "weighted by detached homes, because the tier's rate is home-weighted. A county between two points gets a "
        "rate interpolated in the log of its median value; below the first point it gets tier 1's rate, above the "
        "last tier 5's. The curve has no jump where one tier of cities ends and the next begins."),
        "",
        "| Tier | Cities' median value | Value point | Cities | Detached homes | ADU completions 2023-25 | Low | Mid | High | Earlier prototype mid (low-high) |",
        "|---|---|---|---|---|---|---|---|---|---|",
    ]
    for k in range(5):
        L.append(f"| {k + 1} | {_tier_range(fit, k)} | {_money(fit.points[k])} | {fit.n_cities[k]} | {fit.detached[k]:,.0f} | {fit.completed[k]:,.0f} | "
                 f"{100 * fit.low[k]:.3f}% | **{100 * fit.mid[k]:.3f}%** | {100 * fit.high[k]:.3f}% | "
                 f"{100 * V2['mid'][k]:.3f}% ({100 * V2['low'][k]:.3f}-{100 * V2['high'][k]:.3f}%) |")
    L += [
        "",
        (f"Los Angeles: {c.completed[la].sum():,.0f} completions over {c.detached[la].sum():,.0f} detached homes "
        f"= {100 * la_rate:.3f}% a year, about three times its tier's rate (earlier prototype: 0.938%, raw completions)."),
        "",
        ("Arithmetic for each rate (mid = tier completions ÷ (3 × tier detached homes); low and high scale the mid "
        "by the first- and third-quartile city rate over the median city rate) is in each register entry's "
        "`citation`."),
        "",
        "Bounds in the earlier prototype: " + ", ".join(_money(b) for b in V2["bounds"]) + " (403 cities). Ours: "
        + ", ".join(_money(b) for b in fit.bounds) + f" ({n} cities). Differences: we use de-duplicated "
        "completions (its Los Angeles rate matches the raw series) and every city in the HCD ADU table with an "
        "ACS value; its city filter is not documented in the payload.",
        "",
        "## City-split check (1,000 random halves)",
        "",
        ("Fit the tiers and value points on a random half of the cities (Los Angeles never in the fit), predict "
        "the other half's 2023-2025 completions on the curve at the low, mid and high rates, and count the splits "
        f"whose actual total is inside the low-high range. Seed {SEED}. The last two columns give the same check "
        "with each city taking its tier's rate (the five tiers before the curve, run on 2026-12-11 with the same "
        "seed) and the earlier prototype's run."),
        "",
        "| Pool | Cities | Splits inside | Median actual ÷ mid | Range of actual ÷ mid | Splits with LA held out | Five tiers, no curve | Earlier prototype |",
        "|---|---|---|---|---|---|---|---|",
        (f"| With Los Angeles | {with_la['cities']} | {with_la['inside']} of {with_la['splits']} | "
        f"{with_la['median_ratio']:.2f} | {with_la['min_ratio']:.2f} to {with_la['max_ratio']:.2f} | "
        f"{with_la['la_in_test']} | 975 of 1,000; median 1.21 (0.70 to 2.02) | 953 of 1,000; median 1.31 (0.69 to 2.08) |"),
        (f"| Without Los Angeles | {without_la['cities']} | {without_la['inside']} of {without_la['splits']} | "
        f"{without_la['median_ratio']:.2f} | {without_la['min_ratio']:.2f} to {without_la['max_ratio']:.2f} | "
        f"0 | 1,000 of 1,000; median 0.99 (0.68 to 1.43) | 1,000 of 1,000; median 0.98 |"),
        "",
        ("Reading: the range is wide enough to hold a held-out half of California's cities in "
        f"{without_la['inside'] / without_la['splits']:.0%} of splits without Los Angeles; when Los Angeles lands "
        "in the held-out half, its rate (about three times its tier) can push the total above the high end. "
        "This is a calibration check inside California, not a test of transfer to other states; the Seattle "
        "and Austin checks (`docs/evidence/validation.md`) are those tests."),
        "",
    ]
    return "\n".join(L)
