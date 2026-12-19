"""The five scenarios on the synthetic state ZZ, by hand, plus the properties every scenario keeps.

ZZ: Alder County (99001, central metro, median value $350,000, 12,000 detached homes) and
Birch County (99003, outside any CBSA, $250,000, 8,000 detached). No current-law file, so
every scenario's newly affected share is 1.
"""

import copy

import numpy as np
import pytest

from hre.model.baseline import baseline
from hre.model.run import DEFAULT_LAW, run_state, scenario_context, validate_results
from hre.model.scenarios import SPECS, fees
from hre.model.scenarios.common import (
    crowd_out,
    evaluate,
    level_set,
    market_adjustment,
    run_scenario,
)
from hre.model.scenarios.tod import near_homes
from hre.model.tiers import county_adu_rates

META = {"build_id": "x", "vintages": {}, "git_sha": "x", "run_date": "2026-11-03"}
ALL = ["baseline", "adu", "missing_middle", "tod", "parking", "fees"]


@pytest.fixture(scope="module")
def zz_results(zz_state, params):
    return run_state(zz_state, params, ALL, META, {}, state_name="Zetaland")


@pytest.fixture(scope="module")
def zz_transit_wins(zz_state, params):
    """ZZ with transit's rate at 0.002 a home (mid 0.000117), so near Alder's stops transit gives more."""
    return run_state(zz_state, params.with_values({"tod_rate_per_home": 0.002}), ALL, META, {}, state_name="Zetaland")


@pytest.fixture(scope="module")
def ctx(zz_state, params):
    return scenario_context(zz_state, params, baseline(zz_state, params))


def test_results_validate_and_layers_are_ordered(zz_results):
    assert validate_results(zz_results) == []
    for name, s in zz_results["scenarios"].items():
        for layer in (s["benchmark"], s["increment"]["estimate"], s["total"]["estimate"]):
            assert layer["low"] <= layer["mid"] <= layer["high"], name
        assert s["increment"]["outcome"] == "permits" and s["increment"]["can_add_to_baseline"]
        assert s["benchmark"]["outcome"] != "permits" or name == "baseline"


def test_fee_and_parking_pages_say_why_the_high_end_is_wide():
    for name in ("fees", "parking"):
        assert "The high end is wide in slow-growing states, because the long-run response to lower costs is spread " \
               "over few new homes." in SPECS[name].limits


def test_adu_by_hand(zz_results, params):
    s = zz_results["scenarios"]["adu"]
    rate = params["adu_rate_tier_1"]                       # both counties are below tier 1's value point ($352,324)
    assert s["benchmark"]["mid"] == pytest.approx(20000 * rate * 5)
    ramp_sum = sum(params["ramp_adu"])                       # 0.25 + 0.40 + 0.55 + 0.70 + 0.85 = 2.75
    native = s["increment"]["native"]["mid"]                  # the crowd-out scale is by hand in test_crowd_out_by_hand
    assert native < 20000 * rate * ramp_sum                    # Birch builds slower than the nation
    assert s["increment"]["estimate"]["mid"] == pytest.approx(native * params["adu_permits_per_completion"])
    # high set: Alder takes tier 1's high
    alder_high = s["benchmark"]["by_county"][0]["high"]
    assert alder_high == pytest.approx(12000 * params.level_value("adu_rate_tier_1", "high") * 5)


SEATTLE_PLATEAU = 924 / 169497   # OPCD 2024 ADU report, Exhibit 2 (p. 6): year 3's permits over Seattle's 1-unit homes
SEATTLE_VALUE = 938600            # ACS 2020-2024 B25077, Seattle city, WA (place 5363000)


def test_seattle_counts_are_the_2024_reports(params):
    """OPCD's 2024 ADU report, Exhibit 2 (p. 6): 476, 762 and 924 permits in years 1-3 after the 2019 reform;
    the plateau is year 3's 924 over Seattle's 169,497 one-unit homes, and the ramp's high is the three years."""
    assert SEATTLE_PLATEAU == pytest.approx(0.00545, abs=5e-6)
    assert params.level_value("ramp_adu", "high") == pytest.approx([476 / 924, 762 / 924, 1, 1, 1], abs=0.005)


def test_seattle_is_inside_the_high_rate(params):
    """Seattle as a check: at Seattle's home value the curve's high rate is at least Seattle's plateau as
    completions (0.00545 / 1.18 = 0.00462), so a high case taking Seattle's rate would change nothing."""
    high = county_adu_rates([SEATTLE_VALUE], params, level="high")["rate"][0]
    assert high >= SEATTLE_PLATEAU / params["adu_permits_per_completion"]


def test_missing_middle_by_hand(zz_results):
    s = zz_results["scenarios"]["missing_middle"]
    bench = 12000 * 0.8 * 0.001705 * 1.0 * 5               # only Alder is central; code penalty 1.0 at mid
    assert s["benchmark"]["mid"] == pytest.approx(bench)
    market = (350000 / 581500) ** 0.5
    assert s["increment"]["estimate"]["high"] > 0 and s["benchmark"]["mid"] == pytest.approx(bench)
    assert s["increment"]["estimate"]["mid"] == pytest.approx(bench * market)   # Alder builds faster than the nation
    assert s["benchmark"]["by_county"][1]["mid"] == 0.0     # Birch is not in a metro
    # homes per permit in Portland's mix: 269 of 271 homes in buildings of two to four (0.92), 2 in a sixplex (0.79)
    homes = s["increment"]["estimate"]["mid"] * (269 * 0.92 + 2 * 0.79) / 271
    assert s["increment"]["completed_homes_equivalent"]["mid"] == pytest.approx(homes)
    assert s["label"] == "Missing middle: two to six homes on single-family lots"
    # high set moves only the band (rate and ramp): the gross ceiling x the mid net-new factor 0.76,
    # with the single-family-only share (0.8) and code penalty (1.0) at mid
    assert s["benchmark"]["high"] == pytest.approx(12000 * 0.8 * 0.004 * 0.76 * 1.0 * 5)
    # the joint favorable case moves everything: share 0.9, net 0.83, penalty 1.0, gamma 0 (Alder is below Portland)
    assert s["joint"]["favorable"]["value"] == pytest.approx(12000 * 0.9 * 0.004 * 0.83 * 1.0 * 5)


def test_crowd_out_by_hand(zz_results, ctx, params):
    """Each county's ADU and missing-middle increment scales by its permits a year per existing home
    against the nation's 0.009919, capped at 1; the high set keeps the whole increment (no crowd-out)."""
    per_year = ctx["baseline_by_type"].sum(axis=1) / 5
    scale = np.minimum(per_year / (np.array([21000.0, 10500.0]) * 0.009919), 1.0)   # July 2025 housing units
    mm = zz_results["scenarios"]["missing_middle"]
    bench = 12000 * 0.8 * 0.001705 * 1.0 * 5
    assert mm["increment"]["estimate"]["mid"] == pytest.approx(bench * (350000 / 581500) ** 0.5 * scale[0])
    adu = zz_results["scenarios"]["adu"]
    rate, ramp = params["adu_rate_tier_1"], sum(params["ramp_adu"])
    native = (12000 * scale[0] + 8000 * scale[1]) * rate * ramp
    assert adu["increment"]["native"]["mid"] == pytest.approx(native)
    for s in (mm, adu):                   # the high set keeps today's no-crowd-out value
        assert s["levels_used"]["high"]["crowd_out_floor"] == "high"
        hi = sum(c["high"] for c in s["increment"]["by_county"])
        assert hi == pytest.approx(s["increment"]["estimate"]["high"])
    assert zz_results["scenarios"]["missing_middle"]["components"]["by_county"][0]["market"] == pytest.approx(
        (350000 / 581500) ** 0.5 * scale[0])


def test_crowd_out_keeps_at_least_half_at_the_middle(zz_state, params, ctx):
    """Crowd-out is unmeasured, so the middle set keeps at least half a county's increment (floor 0.5); the low
    set scales fully and the high set not at all. Birch at a fifth of the U.S. rate: 0.5 / 0.2 / 1."""
    c = dict(ctx)
    c["baseline_by_type"] = ctx["baseline_by_type"].copy()
    c["baseline_by_type"][1] *= 0.2 * 10500 * 0.009919 * 5 / ctx["baseline_by_type"][1].sum()
    for lv, want in (("mid", 0.5), ("low", 0.2), ("high", 1.0)):
        assert crowd_out(zz_state, params.at({"crowd_out_floor": lv}), c)[1] == pytest.approx(want), lv


def test_tod_by_hand(zz_results):
    s = zz_results["scenarios"]["tod"]
    homes = 600 + 450                                        # Alder block groups within 0.5 mile
    assert s["benchmark"]["mid"] == pytest.approx(homes * 0.000117 * 5)
    market = (350000 / 921200) ** 0.5
    assert s["increment"]["estimate"]["mid"] == pytest.approx(homes * 0.000117 * 5 * market / 0.79)


def test_parking_by_hand(zz_results, ctx):
    s = zz_results["scenarios"]["parking"]
    u5 = ctx["baseline_by_type"][:, 3]
    kept = 0.65 / 0.95                                                         # share of the saving builders keep
    alder = u5[0] * 0.75 * (1.5 * 0.21 * 52000 * kept) / (350000 * 1.2546)          # NZLUD 1.5 spaces
    birch = u5[1] * 0.75 * (1.0 * 0.21 * 52000 * kept) / (250000 * 1.2546) * 0.5    # fallback 1 space, density 0.5
    assert s["increment"]["estimate"]["mid"] == pytest.approx(alder + birch)
    # the high end divides 0.3 x 0.5 by ZZ's own growth, 0.05 (3.00% per 1%), not the nation's 0.0529
    assert s["increment"]["estimate"]["high"] == pytest.approx((alder + birch) * 3.0 / 0.75)
    assert s["factors"]["spaces_source"] == ["NZLUD 99900", "register fallback"]


def test_fees_by_hand(zz_results, ctx):
    s = zz_results["scenarios"]["fees"]
    base = ctx["baseline_by_type"].sum(axis=1)
    cut = 25000 * 0.65 / (0.3 + 0.65)              # the price change builders respond to: they keep 68% of the cut
    want = base[0] * 0.75 * cut / (350000 * 1.2546) + base[1] * 0.75 * cut / (250000 * 1.2546)
    assert s["increment"]["estimate"]["mid"] == pytest.approx(want)
    assert s["increment"]["estimate"]["low"] == 0.0          # Mayer and Somerville: no significant effect
    assert s["increment"]["estimate"]["high"] == pytest.approx(want * 3.0 / 0.75)   # 0.3 x 0.5 / ZZ's growth 0.05
    d = s["diagnostics"]
    assert d["actual_fee_variant"]["fee_cut"] == pytest.approx(0.5 * 13627)
    assert d["stock_route"]["ratio_to_flow"] > 1


def test_fees_reproduce_v2_nh_number(zz_state, params):
    """The earlier build's NH fee mid with its inputs, 22,690 x 0.75 x 25,000 / (402,500 x 1.2546) = 842, times the
    share of the cut builders keep once prices fall, 0.65 / 0.95, which the earlier build did not apply: 576."""
    s = copy.deepcopy(zz_state)
    s.counties = s.counties[:1]
    s.counties[0].median_value = 402500
    ctx = {"baseline_by_type": np.array([[22690.0, 0, 0, 0]]), "eps_s": None}
    c = fees.core(s, params.all_at("mid"), ctx)
    assert c.benchmark_by_year.sum() == pytest.approx(842.48 * 0.65 / 0.95, abs=0.5)


def test_increment_zero_when_current_law_is_full(zz_state, params, ctx, zz_results):
    law = {**DEFAULT_LAW, "current_strength": 1.0, "source": "register"}
    for spec in SPECS.values():
        r = run_scenario(spec, zz_state, params, ctx, law)
        assert r["increment"]["estimate"] == {"low": 0.0, "mid": 0.0, "high": 0.0}, spec.name
        # the benchmark layer does not depend on current law: it equals the no-law run's
        assert r["benchmark"]["mid"] == zz_results["scenarios"][spec.name]["benchmark"]["mid"], spec.name


def test_cases_agree_with_the_increment(zz_results):
    for name, s in zz_results["scenarios"].items():
        d = s["cases"]["register_default"]["estimate_permits"]
        for lv in ("low", "mid", "high"):
            assert d[lv] == pytest.approx(s["increment"]["estimate"][lv]), name
        assert s["cases"]["after_horizon"]["estimate_permits"]["high"] == 0.0


def test_tod_no_stops_gives_zero_and_more_stops_more(zz_state, params, ctx):
    far = copy.deepcopy(zz_state)
    for b in far.block_groups:
        b.dist_major_stop_miles = 99.0
    assert evaluate(SPECS["tod"], far, params, ctx, 1.0)["permits"] == 0.0
    near = copy.deepcopy(zz_state)
    for b in near.block_groups:
        b.dist_major_stop_miles = 0.1
    base = evaluate(SPECS["tod"], zz_state, params, ctx, 1.0)["permits"]
    assert evaluate(SPECS["tod"], near, params, ctx, 1.0)["permits"] > base


def test_parking_zero_without_apartment_baseline(zz_state, params, ctx):
    c = dict(ctx)
    c["baseline_by_type"] = ctx["baseline_by_type"].copy()
    c["baseline_by_type"][:, 3] = 0.0
    assert evaluate(SPECS["parking"], zz_state, params, c, 1.0)["permits"] == 0.0


def test_monotone_in_the_rate(zz_state, params, ctx):
    for spec, pid in ((SPECS["missing_middle"], "mm_rate_per_lot"), (SPECS["tod"], "tod_rate_per_home"),
                      (SPECS["fees"], "builder_response_override")):
        lo, hi = (evaluate(spec, zz_state, params.with_values({pid: v}), ctx, 1.0)["permits"] for v in (0.001, 0.002))
        assert hi >= lo


def test_band_moves_only_the_evidence_range(zz_results):
    s = zz_results["scenarios"]["parking"]
    assert s["band_ids"] == ["builder_response_override"]
    assert s["levels_used"]["high"]["parking_cost_per_space"] == "mid"
    assert s["joint"]["favorable"]["value"] > s["increment"]["estimate"]["high"]


def test_level_sets_follow_direction(params):
    s = level_set(params, ("parking_built_share", "builder_response_override"), "high")
    assert s.level_of("parking_built_share") == "low"       # direction -1: fewer spaces built raises the result
    assert s.level_of("builder_response_override") == "high"


def test_combined_is_at_most_the_sum_and_rules_bite(zz_results, zz_transit_wins):
    c = zz_results["combined"]
    for lv in ("low", "mid", "high"):
        assert c["increment"]["estimate"][lv] <= c["sum_of_parts"][lv] + 1e-9
    # rule 1, where transit gives more: Alder's detached homes within half a mile (360 + 270) leave missing middle
    assert zz_transit_wins["combined"]["adjustments"]["mid"]["detached_homes_moved_from_missing_middle_to_tod"] == 630
    assert c["overlap_removed"]["mid"] > 0
    # rule 3: parking and fees are linear in the cut, so the package keeps them whole
    assert c["parts_in_package"]["mid"]["fees"] == c["parts_alone"]["mid"]["fees"]
    assert "cannot be added across reforms" in " ".join(c["limits"])


# Cases ZZ does not cover, each varied from ZZ inside the test (a planted bug in each rule fails one).

def test_parking_density_factor_outside_metro_cores(zz_state, params, ctx):
    """ZZ's Birch County has no 5+ permits, so give both counties 100: Birch, outside any metro, gets half."""
    c = dict(ctx)
    c["baseline_by_type"] = ctx["baseline_by_type"].copy()
    c["baseline_by_type"][:, 3] = 100.0
    kept = 0.65 / 0.95
    alder = 100 * 0.75 * (1.5 * 0.21 * 52000 * kept) / (350000 * 1.2546)
    birch = 100 * 0.75 * (1.0 * 0.21 * 52000 * kept) / (250000 * 1.2546) * 0.5
    assert evaluate(SPECS["parking"], zz_state, params, c, 1.0)["permits"] == pytest.approx(alder + birch)


def test_missing_middle_leaves_out_outlying_metro_counties(zz_state, params, ctx):
    s = copy.deepcopy(zz_state)
    s.counties[1].cbsa, s.counties[1].cbsa_type, s.counties[1].metro_role = "99900", "metropolitan", "outlying"
    assert SPECS["missing_middle"].core(s, params, ctx).benchmark_by_year[:, 1].sum() == 0.0


def test_market_adjustment_is_clipped_to_its_bounds(params):
    """(value / source value) ** 0.5 at mid, held between 0.5 and 1.5; 1.0 where a county has no value."""
    got = market_adjustment([100000, 350000, 2000000, None], 581500, params)
    assert got.tolist() == pytest.approx([0.5, (350000 / 581500) ** 0.5, 1.5, 1.0])


def test_adu_low_set_takes_maine_where_it_is_lower(zz_state, params):
    """Tier 3's low rate is above Maine's first year (0.00095 permits / 1.18), so the low set takes Maine;
    tier 1's low rate is already below it."""
    s = copy.deepcopy(zz_state)
    s.counties[0].median_value = int(params["adu_value_point_3"])
    f = SPECS["adu"].core(s, level_set(params, SPECS["adu"].band, "low"), {}).factors
    assert f["tier"] == [3, 1] and f["overlay"] == ["Maine first year", ""]
    assert f["rate"] == pytest.approx([0.00095 / 1.18, params.level_value("adu_rate_tier_1", "low")])


def test_tod_counts_a_block_group_exactly_at_the_distance(zz_state):
    s = copy.deepcopy(zz_state)
    for b in s.block_groups:
        b.dist_major_stop_miles = 99.0
    s.block_groups[0].dist_major_stop_miles = 0.5
    assert near_homes(s, 0.5).tolist() == [600.0, 0.0]


def test_homes_per_permit_weights_every_structure_type(params):
    by_type = np.array([[10.0, 20.0, 30.0, 40.0]])          # 1 unit, 2 units, 3-4 units, 5+ units
    want = (10 * 1.0 + (20 + 30) * 0.92 + 40 * 0.79) / 100
    assert fees.homes_per_permit(params, by_type) == pytest.approx(want)


def test_the_package_counts_lots_after_demolitions(zz_results, params):
    """The lot line divides net units (the rate per lot is Portland's 271 units less 46 demolished homes) by
    net units per lot, (271 - 46) / 81 = 2.78, at every assumption set."""
    assert params["mm_units_per_lot"] == round((271 - 46) / 81, 2) == 2.78
    c = zz_results["combined"]
    for lv in ("low", "mid", "high"):
        mm = c["parts_in_package"][lv]["missing_middle"]
        assert c["adjustments"][lv]["lots_removed_from_adu_exposure"] == pytest.approx(mm / 2.78)


def test_package_overlap_by_hand(zz_transit_wins, params):
    """Rules 1 and 2 at mid, where transit gives more: Alder's 630 detached homes near a stop leave missing
    middle, then the lots missing middle redevelops (its permits / 2.78 net units per lot) leave the ADU exposure."""
    c = zz_transit_wins["combined"]
    alone = c["parts_alone"]["mid"]
    mm = alone["missing_middle"] * (12000 - 630) / 12000      # only Alder is eligible; linear in its lots
    assert alone["missing_middle"] - mm < alone["tod"]        # transit gives more on those lots
    lots = mm / params["mm_units_per_lot"]
    alder_adu = zz_transit_wins["scenarios"]["adu"]["increment"]["by_county"][0]["mid"]   # Alder's 12,000 homes alone
    adu = alone["adu"] - lots * alder_adu / 12000             # the lots leave Alder's exposure, at Alder's rate
    assert c["parts_in_package"]["mid"]["missing_middle"] == pytest.approx(mm)
    assert c["adjustments"]["mid"]["lots_removed_from_adu_exposure"] == pytest.approx(lots)
    assert c["parts_in_package"]["mid"]["adu"] == pytest.approx(adu)
    rest = alone["tod"] + alone["parking"] + alone["fees"]
    assert c["increment"]["estimate"]["mid"] == pytest.approx(adu + mm + rest)


def test_each_reforms_contribution_is_the_package_less_the_package_without_it(zz_results, params):
    """At mid on ZZ: parking and fees add their own amounts; ADUs add their package part; leaving missing middle
    out gives the ADUs back their lots; leaving transit out changes nothing, since missing middle gives more near
    Alder's stop and keeps those lots."""
    c = zz_results["combined"]
    alone, part = c["parts_alone"]["mid"], c["parts_in_package"]["mid"]
    pkg = c["increment"]["estimate"]["mid"]
    alder_adu = zz_results["scenarios"]["adu"]["increment"]["by_county"][0]["mid"]
    adu_after = lambda mm: alone["adu"] - mm / params["mm_units_per_lot"] * alder_adu / 12000
    rest = alone["parking"] + alone["fees"]
    want = {"adu": part["adu"], "parking": alone["parking"], "fees": alone["fees"],
            "missing_middle": pkg - (alone["adu"] + alone["tod"] + rest),
            "tod": pkg - (adu_after(alone["missing_middle"]) + alone["missing_middle"] + rest)}
    got = c["contribution"]["mid"]
    assert got.keys() == want.keys()
    for n, w in want.items():
        assert got[n] == pytest.approx(w), n
    assert set(c["contribution"]) == {"low", "mid", "high"}


def test_near_stops_the_package_counts_whichever_reform_gives_more(zz_results):
    """On Alder's lots near a stop missing middle would build more than transit adds (3.3 against 0.5 permits at
    mid), so the package keeps missing middle there and drops Alder's transit; adding transit never lowers it."""
    c = zz_results["combined"]
    for lv in ("mid", "high"):
        alone, part = c["parts_alone"][lv], c["parts_in_package"][lv]
        assert part["missing_middle"] == pytest.approx(alone["missing_middle"])
        assert part["tod"] == 0
        assert c["adjustments"][lv]["detached_homes_moved_from_missing_middle_to_tod"] == 0
    for lv in ("low", "mid", "high"):
        assert all(v >= -1e-9 for v in c["contribution"][lv].values()), lv


def test_fee_revenue_a_half_cut_gives_up_by_hand(zz_results):
    """Every home pays $50,000 before the cut and $25,000 after: ZZ's 1,670 baseline permits and its fee
    increment give 1,670 x 50,000 - (1,670 + increment) x 25,000 over five years."""
    inc = zz_results["scenarios"]["fees"]["increment"]["estimate"]["mid"]
    assert zz_results["baseline"]["state"]["mid"] == pytest.approx(1670)
    got = zz_results["scenarios"]["fees"]["diagnostics"]["fee_revenue"]
    assert got["dollars"] == pytest.approx(1670 * 50000 - (1670 + inc) * 25000)
    assert got["per_extra_permit"] == pytest.approx(got["dollars"] / inc)
