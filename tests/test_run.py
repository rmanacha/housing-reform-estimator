"""Orchestrator, results schema, drivers templates and the hre run command (on ZZ)."""

import json
import time

import pytest
import yaml
from typer.testing import CliRunner

from hre.assumptions.loader import load_entries
from hre.cli import app
from hre.current_law.loader import HERE as LAW_DIR
from hre.data.cache import sha256_of
from hre.model.drivers import (
    NO_LLM_STATEMENT,
    about,
    baseline_decomposition,
    round_display,
    scenario_narrative,
)
from hre.model.run import run_state, validate_results

META = {"build_id": "test", "vintages": {"bps": "x"}, "git_sha": "abc", "run_date": "2026-11-03"}


def test_zz_results_match_the_schema(zz_state, params):
    r = run_state(zz_state, params, ["baseline"], META, {"parameters": {}}, state_name="Zetaland")
    assert validate_results(r) == []
    assert r["scenarios"] == {} and r["no_llm"] == NO_LLM_STATEMENT
    assert r["meta"]["state"] == "ZZ" and r["baseline"]["state"]["mid"] == 1670.0
    json.dumps(r, allow_nan=False)


def test_validator_catches_problems(zz_state, params):
    r = run_state(zz_state, params, ["baseline"], META, {})
    r["baseline"]["outcome"] = "homes"
    r["baseline"]["state"]["low"] = 1e9
    r["scenarios"]["fees"] = {"benchmark": {"low": 1, "mid": 2, "high": 3, "outcome": "cost_response_proxy"},
                              "increment": {"outcome": "cost_response_proxy", "can_add_to_baseline": True},
                              "cases": {"no_change": {"outcome": "cost_response_proxy", "can_add_to_baseline": True}}}
    problems = " | ".join(validate_results(r))
    assert "outcome" in problems and "low <= mid <= high" in problems
    assert "missing tornado" in problems and "scenarios.fees: can_add_to_baseline needs outcome 'permits'" in problems
    assert "scenarios.fees.cases.no_change: can_add_to_baseline needs outcome 'permits'" in problems


def test_unknown_and_future_scenarios(zz_state, params):
    with pytest.raises(ValueError):
        run_state(zz_state, params, ["housing_vouchers"], META, {})
    r = run_state(zz_state, params, ["baseline", "adu"], META, {})      # only the scenarios asked for are run
    assert list(r["scenarios"]) == ["adu"]


def test_narrative_templates(zz_state, params):
    r = run_state(zz_state, params, ["baseline"], META, {}, state_name="Zetaland")
    text = " ".join(r["baseline"]["narrative"])
    assert "about 1,700 homes over 2026-2030" in text
    assert "carries no probability" in text and "Alder County accounts for 83%" in text
    d = baseline_decomposition(r["baseline"])
    assert d["top_county_share"] == pytest.approx(1380 / 1670)
    assert round_display(944) == "940" and round_display(24250) == "24,300"
    # a positive middle that rounds to 0 reads as the pages read it; zero and everything else keep "about"
    assert about(1.6) == about(0.4) == "fewer than 5"
    assert about(0) == "about 0" and about(5.0) == "about 10" and about(944) == "about 940"


def test_scenario_sentences_name_what_moves_the_estimate(zz_state, params):
    """The top assumption by name with its own swing; fees and parking put the builder response first."""
    r = run_state(zz_state, params, ["baseline", "adu", "fees", "parking"], META, {}, state_name="Zetaland")
    for name in ("adu", "fees", "parking"):
        s = r["scenarios"][name]
        t = s["tornado"][0]
        head = t["label"].split(", ")[0].split(" (")[0]
        head = head[0].lower() + head[1:] if head[1].islower() else head   # acronyms (ADU) keep their capitals
        head = load_entries()[t["id"]].get("phrase") or head
        assert (f"The estimate depends most on {head}. Changing that "
                f"assumption alone gives estimates from {round_display(t['at_low'])} to {round_display(t['at_high'])} "
                "additional homes permitted.") in s["narrative"]
    fees, parking = r["scenarios"]["fees"], r["scenarios"]["parking"]
    assert fees["narrative"][0] == (
        "We estimated how builders might respond to a $25,000 drop in fees per home. The middle estimate is about "
        f"{round_display(fees['benchmark']['mid'])} additional homes permitted over five years. If builders don't "
        "change their plans, the estimate falls to zero.")
    assert parking["narrative"][0].startswith("We estimated how builders might respond to no longer having to build")
    assert not any("source policy's activity" in t for t in fees["narrative"] + parking["narrative"])
    assert "/" not in NO_LLM_STATEMENT   # no source path in a sentence the brief prints
    # A register phrase replaces the label's head: "ADU ramp" never reaches a sentence.
    adu = r["scenarios"]["adu"]
    ramp = {**adu, "tornado": [{**adu["tornado"][0], "id": "ramp_adu", "label": "ADU ramp, share of the rate"}]}
    phrase = load_entries()["ramp_adu"]["phrase"]
    assert f"The estimate depends most on {phrase}. " in " ".join(scenario_narrative(ramp, "Zetaland", {"ramp_adu": phrase}))


def test_engine_is_fast(zz_state, params):
    t0 = time.perf_counter()
    for _ in range(51):
        run_state(zz_state, params, ["baseline"], META, {})
    assert time.perf_counter() - t0 < 10.0


def test_cli_run_zz_offline(sample_dir, tmp_path):
    out = tmp_path / "ZZ.json"
    res = CliRunner().invoke(app, ["run", "--state", "ZZ", "--data-dir", str(sample_dir),
                                   "--scenarios", "baseline", "--out", str(out)])
    assert res.exit_code == 0, res.output
    r = json.loads(out.read_text())
    assert validate_results(r) == [] and r["meta"]["build_id"]
    assert r["registers_used"]["parameters"]["entries"] >= 30
    res = CliRunner().invoke(app, ["run", "--state", "ZZ", "--data-dir", str(sample_dir), "--out", str(out)])
    assert res.exit_code == 0, res.output                     # default: baseline and all five scenarios
    assert set(json.loads(out.read_text())["scenarios"]) == {"adu", "missing_middle", "tod", "parking", "fees"}
    res = CliRunner().invoke(app, ["run", "--state", "ZZ", "--data-dir", str(sample_dir),
                                   "--scenarios", "baseline,vouchers", "--out", str(out)])
    assert res.exit_code != 0


def test_cli_run_reads_an_edited_copy_of_the_law_folder(sample_dir, tmp_path):
    # An analyst copies a law file into a folder of their own, changes the reading and reruns.
    # ZZ has no file in the register, so its ADU strength is 0 until the copy is read.
    law = tmp_path / "law"
    law.mkdir()
    doc = yaml.safe_load((LAW_DIR / "NH.yaml").read_text())
    doc["state"] = "ZZ"
    (law / "ZZ.yaml").write_text(yaml.safe_dump(doc))
    runs = {}
    for key, extra in (("register", []), ("copy", ["--law-dir", str(law)])):
        out = tmp_path / f"{key}.json"
        res = CliRunner().invoke(app, ["run", "--state", "ZZ", "--data-dir", str(sample_dir), "--scenarios", "adu",
                                       "--out", str(out), *extra])
        assert res.exit_code == 0, res.output
        runs[key] = json.loads(out.read_text())
    strength = {k: r["scenarios"]["adu"]["increment"]["current_law"]["current_strength"] for k, r in runs.items()}
    assert strength == {"register": 0.0, "copy": 0.75}
    mids = {k: r["scenarios"]["adu"]["increment"]["estimate"]["mid"] for k, r in runs.items()}
    assert mids["copy"] == pytest.approx(0.25 * mids["register"], rel=1e-3)
    assert runs["copy"]["registers_used"]["current_law"]["sha256"] == sha256_of(law / "ZZ.yaml")


def test_band_history_is_in_every_results_file(zz_state, params):
    r = run_state(zz_state, params, ["baseline"], {"build_id": "x", "vintages": {}, "git_sha": "x",
                                                     "run_date": "2026-11-03"}, {})
    rule = r["baseline"]["band_rule"]
    assert [c["origins"] for c in rule["coverage_by_period"]][2] == [2005, 2010]
    assert rule["coverage_realtime"]["share_inside"] < 0.8 and "the bust" in rule["reading_history"]
    for text in (rule["reading"], rule["reading_history"], r["baseline"]["narrative"][1]):
        assert "80%" in text and "61%" in text and "known then" in text, text    # both figures, and how they differ
    del rule["coverage_by_period"]
    assert any("coverage_by_period" in p for p in validate_results(r))
