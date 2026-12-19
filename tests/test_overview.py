"""hre validate --overview: the tables render and hand-written observations survive a rerun."""

import json

from hre.model.run import run_state
from hre.validation import results_overview as ov

META = {"build_id": "x", "vintages": {}, "git_sha": "x", "run_date": "x"}


def test_render_and_keep_observations(zz_state, params, tmp_path):
    r = run_state(zz_state, params, ["baseline", "adu", "missing_middle", "tod", "parking", "fees"], META, {})
    r["meta"]["state"] = "NH"                       # load() skips the synthetic state, so relabel it
    (tmp_path / "res").mkdir()
    (tmp_path / "res" / "NH.json").write_text(json.dumps(r))
    dest = tmp_path / "overview.md"
    assert ov.write(tmp_path / "res", dest, "2026-11-03") == 1
    text = dest.read_text()
    assert "| NH | 1,670 |" in text and "## 4. New Hampshire against the team's earlier prototype" in text
    dest.write_text(text + "1. A hand-written observation.\n")
    ov.write(tmp_path / "res", dest, "2026-11-04")
    again = dest.read_text()
    assert again.count(ov.MARKER) == 1 and again.endswith("1. A hand-written observation.\n")
    assert "on 2026-11-04" in again


def test_close_calls_use_the_page_rule():
    """The overview and the state page share one rule (web/src/content/close_call.json): the top two middles within
    10% of the leader."""
    def row(st, a, b):
        return {"state": st, "adu": {"increment": a}, "missing_middle": {"increment": b}, "tod": {"increment": 0},
                "parking": {"increment": 0}, "fees": {"increment": 0}}
    assert ov.CLOSE_CALL == 0.1
    calls = ov.close_calls([row("IN", 1000, 901), row("OUT", 1000, 899), row("ZERO", 0, 0)])
    assert [c[0] for c in calls] == ["IN"]
