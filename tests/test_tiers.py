"""ADU price curve: lookup rule, fitting arithmetic and the city-split check, on synthetic cities."""

import numpy as np
import pytest

from hre.model.tiers import TIER_IDS, county_adu_rates, curve_position, value_points
from hre.validation import calibrate_adu_tiers as cal

POINTS = [100.0, 200.0, 400.0, 800.0, 1600.0]


def test_curve_position_edges():
    tier, w = curve_position([50, 100, 200 * 2 ** 0.5, 400, 1600, 5000, None], POINTS)
    assert list(tier) == [1, 1, 2, 3, 5, 5, 0]
    assert w == pytest.approx([0, 0, 0.5, 0, 0, 0, 0])     # halfway in the log between 200 and 400
    assert curve_position(150, POINTS)[0] == 1


def test_county_rates_from_register(params):
    r = county_adu_rates([300000, None, 2_000_000], params)
    assert list(r["tier"]) == [1, 3, 5] and list(r["weight"]) == [0, 0, 0]
    assert r["rate"][0] == params["adu_rate_tier_1"] and r["rate"][2] == params["adu_rate_tier_5"]
    assert r["rate"][1] == params["adu_rate_tier_3"]
    assert "tier 3" in r["notes"][1] and r["outcome"] == "completed_homes"
    low = county_adu_rates([300000], params, level="low")
    assert low["rate"][0] == params.level_value("adu_rate_tier_1", "low")


def test_no_jump_at_the_old_tier_line_and_each_point_takes_its_tier_rate(params):
    """A dollar at $430,100 (the old tier 1 bound, where the rate more than doubled) moves the rate by a
    tiny amount; at each value point the rate is that tier's rate, at every level."""
    r = county_adu_rates([430100, 430101], params)["rate"]
    assert 0 < r[1] - r[0] < 1e-8
    pts = list(value_points(params))
    for lv in ("low", "mid", "high"):
        at = county_adu_rates(pts, params, level=lv)["rate"]
        assert at == pytest.approx([params.level_value(i, lv) for i in TIER_IDS], rel=1e-12)


def _cities(n_per_tier=4, la=False, uniform=False):
    """Tier k (k=0..4) cities: value 100k*(k+1)+i, 1,000 detached homes, rate 0.001*(k+1) a year
    (or 0.002 everywhere when ``uniform``)."""
    names, vals, det, comp = [], [], [], []
    for k in range(5):
        for i in range(n_per_tier):
            names.append(f"C{k}{i}")
            vals.append(100_000 * (k + 1) + i)
            det.append(1000.0)
            comp.append(3 * 1000 * (0.002 if uniform else 0.001 * (k + 1)))
    if la:
        names.append(cal.LA)
        vals.append(250_000)
        det.append(1000.0)
        comp.append(3 * 1000 * 0.03)     # ten times any tier
    return cal.Cities(names, np.array(vals, float), np.array(det), np.array(comp))


def test_fit_by_hand():
    c = _cities()
    fit = cal.fit_tiers(c.value, c.detached, c.completed)
    assert list(fit.n_cities) == [4, 4, 4, 4, 4]
    assert fit.mid == pytest.approx([0.001, 0.002, 0.003, 0.004, 0.005])
    assert fit.low == pytest.approx(fit.mid) and fit.high == pytest.approx(fit.mid)   # no spread
    # quintile cut 1 = 20th percentile of the 20 values (linear interpolation)
    assert fit.bounds[0] == pytest.approx(np.percentile(c.value, 20))


def test_fit_spread_by_hand():
    # one tier: city rates 0.001, 0.002, 0.003, 0.004 with equal homes
    v = np.array([1.0, 2, 3, 4] * 5) + np.repeat(np.arange(5) * 10, 4)
    comp = np.tile([3.0, 6.0, 9.0, 12.0], 5)
    fit = cal.fit_tiers(v, np.full(20, 1000.0), comp)
    mid = 30 / (3 * 4000)                      # 0.0025
    q1, q2, q3 = np.percentile([0.001, 0.002, 0.003, 0.004], [25, 50, 75])
    assert fit.mid[0] == pytest.approx(mid)
    assert fit.low[0] == pytest.approx(mid * q1 / q2) and fit.high[0] == pytest.approx(mid * q3 / q2)


def test_la_is_never_fitted_and_split_logic():
    assert cal.fit_without_la(_cities(la=True)).mid == pytest.approx([0.001, 0.002, 0.003, 0.004, 0.005])
    c = _cities(la=True, uniform=True)   # every split predicts exactly unless LA is held out
    without = cal.split_check(c, include_la=False, n_splits=50, seed=1)
    assert without["inside"] == 50 and without["median_ratio"] == pytest.approx(1.0)
    with_la = cal.split_check(c, include_la=True, n_splits=50, seed=1)
    # LA held out pushes the actual total above a zero-spread range; otherwise inside
    assert with_la["inside"] == 50 - with_la["la_in_test"]
    assert 0 < with_la["la_in_test"] < 50


def test_register_block_round_trips():
    import yaml

    from hre.assumptions.loader import check_entry

    c = _cities()
    fit = cal.fit_tiers(c.value, c.detached, c.completed)
    block = cal.register_block(fit, 20, 0.01, "2026-11-03", seattle_value=float(fit.bounds[3]) - 1,
                               seattle_rate=float(fit.high[3]) + 0.001)
    entries = yaml.safe_load("parameters:\n" + block)["parameters"]
    assert len(entries) == 10
    for e in entries:
        assert check_entry(e) == [], e["id"]
    # only the tier holding Seattle's value (just below the fourth bound: tier 4) names Seattle's plateau
    assert [("Seattle" in e["levels"]["high"]) for e in entries[5:]] == [False, False, False, True, False]
    assert [e["mid"] for e in entries[:5]] == [round(x) for x in fit.points]
    # and only where the plateau tops that tier's own high, which is the only place it applies
    lower = cal.register_block(fit, 20, 0.01, "2026-11-03", seattle_value=float(fit.bounds[3]) - 1,
                               seattle_rate=float(fit.high[3]) - 0.001)
    assert not any("Seattle" in e["levels"]["high"] for e in yaml.safe_load("parameters:\n" + lower)["parameters"][5:])
