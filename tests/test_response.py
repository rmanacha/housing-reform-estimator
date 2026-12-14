"""Builder response: hand-computed cases and the earlier build's NH fee example."""

import copy
from pathlib import Path

import numpy as np
import pytest

from hre.assumptions.loader import load_elasticities
from hre.model.response import (
    builder_response,
    county_supply_elasticity,
    kept_share,
    quantity_change,
    resolve_response,
    state_growth_5yr,
    stock_route_response,
    with_state_growth,
)


def test_composite_by_hand():
    # 1.75 x 0.65 / (1.75 + 0.65) = 0.473958; x 1.2 x 0.75 = 0.426563
    assert builder_response(1.75, -0.65, 1.2, 0.75) == pytest.approx(0.4265625)
    # perfectly inelastic supply: nothing moves
    assert builder_response(0.0, -0.65, 1.2, 0.75) == 0.0
    arr = builder_response(np.array([0.75, 1.61]), -0.65, 1.0, 1.0)
    assert arr == pytest.approx([0.75 * 0.65 / 1.4, 1.61 * 0.65 / 2.26])


def test_stock_route_matches_v2_high():
    assert stock_route_response(0.3, 0.5, 0.0529) == pytest.approx(2.8355, abs=1e-4)


def test_the_high_end_uses_the_states_own_growth(zz_state, params):
    # ZZ's housing units, July 2020 to July 2025: (21,000 + 10,500) / (20,000 + 10,000) - 1 = 0.05
    assert state_growth_5yr(zz_state) == pytest.approx(0.05)
    p = with_state_growth(params, zz_state)
    assert p.level_value("builder_response_override", "high") == pytest.approx(0.3 * 0.5 / 0.05)   # 3.0
    assert p.display("builder_response_override", "high") == "3.00% per 1%"
    assert [p.level_value("builder_response_override", lv) for lv in ("low", "mid")] == [0.0, 0.75]
    assert params.level_value("builder_response_override", "high") == 2.84          # the register is untouched


def test_kept_share_by_hand(params):
    # builders keep |e_d| / (e_s + |e_d|) of a cost cut once the price falls; e_s = 0.3 (Baum-Snow and Han)
    assert kept_share(params) == pytest.approx(0.65 / 0.95)                                   # 0.684
    assert kept_share(params.at({"demand_elasticity": "low"})) == pytest.approx(0.3 / 0.6)     # 0.5
    assert kept_share(params.at({"demand_elasticity": "high"})) == pytest.approx(1.0 / 1.3)    # 0.769


def test_quantity_change_nh_fee_example():
    # the earlier build's NH mid: 22,690 x 0.75 x 25,000 / (402,500 x 1.2546) = 842.5
    homes = quantity_change(22689.68, 25000, 402500 * 1.2546, 0.75)
    assert homes == pytest.approx(842.48, abs=0.05)
    assert quantity_change(1000, 0, 400000, 0.75) == 0.0
    assert quantity_change(np.array([1000.0, 1000.0]), 25000, np.array([0.0, 500000.0]), 1.0) == \
        pytest.approx([0.0, 50.0])


def test_override_is_primary_and_low_is_zero(params):
    r = resolve_response(params)
    assert (r["route"], r["value"]) == ("override", 0.75)
    assert resolve_response(params.at({"builder_response_override": "low"}))["value"] == 0.0
    assert resolve_response(params.at({"builder_response_override": "high"}))["value"] == 2.84


def test_composite_route_when_override_not_primary(params, zz_state):
    entries = {k: dict(v) for k, v in params.entries.items()}
    entries["builder_response_override"]["primary"] = False
    p2 = type(params)(entries)
    eps, origin = county_supply_elasticity(zz_state, p2, *load_elasticities())
    assert origin == ["metro_default", "nonmetro_default"]   # CBSA 99900 is not in Saiz
    assert list(eps) == [1.75, 3.0]
    r = resolve_response(p2, eps)
    assert r["route"] == "composite"
    assert r["value"] == pytest.approx([1.75 * 0.65 / 2.4 * 0.9, 3.0 * 0.65 / 3.65 * 0.9])


def test_saiz_scaling_at_low(params, zz_state):
    _by_cbsa, by_county = load_elasticities()
    eps_low, _ = county_supply_elasticity(zz_state, params.at({"supply_elasticity_metro_default": "low"}),
                                          {"99900": 0.75}, by_county)
    assert eps_low[0] == pytest.approx(0.75 * 0.6 / 1.75)


def test_the_high_end_is_capped_at_the_fee_stock_route(zz_state, params):
    """The high is at most what the fee's stock route implies, in homes: 0.15 x sum(stock / price) /
    (homes per permit x sum(five-year baseline permits / price)), each county's price its median x 1.2546."""
    s = copy.deepcopy(zz_state)
    for c in s.counties:                          # growth 1% (20,200 and 10,100 homes in 2025): 0.15 / 0.01 = 15
        c.housing_units_pep["2025"] = round(c.housing_units_pep["2020"] * 1.01)
    hpp = (1180 * 1.0 + 90 * 0.92 + 400 * 0.79) / 1670                       # ZZ's baseline mix: 0.9454
    cap = 0.15 * (20200 / 439110 + 10100 / 313650) / (hpp * (1380 / 439110 + 290 / 313650))   # 3.05
    assert with_state_growth(params, s).level_value("builder_response_override", "high") == pytest.approx(cap)
    # at ZZ's own 5% growth the high, 3.00, is under its route (3.17), so it stays
    assert with_state_growth(params, zz_state).level_value("builder_response_override", "high") == pytest.approx(3.0)


NJ = Path(__file__).resolve().parents[1] / "data" / "processed" / "NJ.json"


@pytest.mark.skipif(not NJ.exists(), reason="needs data/processed/NJ.json (make data STATE=NJ)")
def test_new_jerseys_fee_high_lands_on_its_stock_route(params):
    """New Jersey's growth would put its fee high at 42,241 permits, 2.1 times its stock route in homes; capped,
    the high in homes equals the route: 20,004 permits."""
    from hre.model.run import run_state
    from hre.schema import StateInputs

    r = run_state(StateInputs.from_json(NJ.read_text()), params, ["baseline", "fees"],
                  {"build_id": "x", "vintages": {}, "git_sha": "x", "run_date": "x"}, {})
    f = r["scenarios"]["fees"]
    high = f["increment"]["estimate"]["high"]
    hpp = f["increment"]["completed_homes_equivalent"]["high"] / high
    assert high * hpp == pytest.approx(f["diagnostics"]["stock_route"]["homes"], rel=1e-9)
    assert high == pytest.approx(20004, abs=1)
