"""Narrative drivers: fixed templates that turn a factor decomposition into 2-3 sentences.

No language model runs inside the tool; every result sentence comes from these templates. Each sentence is
filled from numbers the engine already computed, so the words can never say
something the numbers do not.

Rounding for display: below 1,000 to the nearest 10; otherwise to the nearest 100;
halves round away from zero (24,250 shows as 24,300).
"""

from __future__ import annotations

import math
from typing import Any

NO_LLM_STATEMENT = "No language model runs inside this tool: every result sentence is a fixed template filled with the engine's numbers. AI tools helped the team build it, as the disclosures describe."
BUST, RECOVERY = (2005, 2010), (2011, 2015)   # the two origin periods the band sentence names
TYPE_WORDS = {"u1": "single-family homes", "u2": "two-unit buildings", "u34": "three- and four-unit buildings",
              "u5": "buildings with five or more homes"}


def round_display(x: float) -> str:
    step = 10 if abs(x) < 1000 else 100
    return f"{math.copysign(math.floor(abs(x) / step + 0.5) * step, x):,.0f}"   # halves away from zero


def about(x: float) -> str:
    """A middle in a sentence, as the pages show it: "fewer than 5" for a positive value that rounds to 0."""
    return "fewer than 5" if x > 0 and round_display(x) == "0" else f"about {round_display(x)}"


def baseline_decomposition(b: dict[str, Any]) -> dict[str, Any]:
    """Factor shares behind the baseline: by county and by structure type."""
    total = b["state"]["mid"]
    top = max(b["county"], key=lambda c: c["mid"])
    by_type = b["state"]["by_type"]
    lead_type = max(by_type, key=by_type.get)
    return {
        "top_county": top["name"],
        "top_county_share": (top["mid"] / total) if total else 0.0,
        "lead_type": lead_type,
        "lead_type_share": (by_type[lead_type] / total) if total else 0.0,
    }


def baseline_narrative(b: dict[str, Any], state_name: str) -> list[str]:
    d = baseline_decomposition(b)
    y0, y1 = b["forecast_years"][0], b["forecast_years"][-1]
    w0, w1 = b["window_years"][0], b["window_years"][-1]
    s = b["state"]
    rule = b["band_rule"]
    return [
        (f"If current rules continue, {state_name} would permit about {round_display(s['mid'])} homes "
        f"over {y0}-{y1}: the {w0}-{w1} average carried forward {b['horizon_years']} years."),
        (f"The range is drawn so 80% of past five-year totals fall between {rule['low_ratio']:.2f} and "
        f"{rule['high_ratio']:.2f} times this kind of estimate, which here means "
        f"{round_display(s['low'])} to {round_display(s['high'])}; redrawn each year with only what was "
        f"known then, it caught {rule['coverage_realtime']['share_inside']:.0%}. It comes from history and "
        f"carries no probability."),
        (f"{d['top_county']} accounts for {d['top_county_share']:.0%} of the total, and "
         f"{TYPE_WORDS[d['lead_type']]} make up {d['lead_type_share']:.0%} of it."),
    ]


def alternative_band_narrative(alt: dict[str, Any], state_name: str) -> list[str]:
    """Sentences for the separate "another way to draw the range" section (the earlier build's swing rule)."""
    if not alt.get("available"):
        return [f"The 20-year swing range is not available for {state_name}: {alt['reason']}."]
    p0, p1 = alt["point_years"]
    h0, h1 = alt["history"]
    s0, s1, _ = alt["slowest_window"]
    f0, f1, _ = alt["fastest_window"]
    return [
        (f"Another way to draw the range, from the team's earlier prototype: start from "
         f"{state_name}'s {p0}-{p1} permits ({round_display(alt['mid'])}) and stretch them by the "
         f"state's own slowest five years ({s0}-{s1}, {alt['low_ratio']:.2f} times the {h0}-{h1} "
         f"average) and fastest ({f0}-{f1}, {alt['high_ratio']:.2f} times): "
         f"{round_display(alt['low'])} to {round_display(alt['high'])}."),
        alt["how_it_did"],
    ]


def band_period_reading(by_period: list[dict[str, Any]]) -> str:
    """The second band sentence, filled from the coverage-by-period table."""
    d = {tuple(c["origins"]): c["share_inside"] for c in by_period}
    if BUST not in d or RECOVERY not in d:
        raise ValueError(f"coverage_by_period needs the origins {BUST} and {RECOVERY}: the sentence names them")
    calm = [v for k, v in d.items() if k not in (BUST, RECOVERY)]
    return (f"Drawn with hindsight, the range held {d[BUST]:.0%} of the time for forecasts made in 2005-2010, the bust, "
            f"and {d[RECOVERY]:.0%} for 2011-2015, the recovery, against {min(calm):.0%} to {max(calm):.0%} in other "
            "periods; a range fitted on history does not foresee a turn in the market.")


def band_realtime_reading(rt: dict[str, Any]) -> str:
    """The real-time test in one sentence, from the register's ``coverage_realtime`` record."""
    a, b = rt["origins"]
    s = (f"Redrawn each year with only what was known then, the range caught {rt['share_inside']:.0%} of totals "
         f"forecast in {a}-{b} (it is drawn to catch 80%)")
    w = rt.get("origins_under_5pct") or []
    return s + (f", and under 5% of those forecast in {w[0]}-{w[-1]}." if w else ".")


def cross_check_narrative(xc: dict[str, Any], state_name: str) -> list[str]:
    """One sentence for the "net change since April 2020" panel, plus the caveat."""
    if not xc.get("available"):
        return [f"Census housing-unit estimates are not available for {state_name} in this input."]
    s = xc["state"]
    return [
        (f"Census housing-unit estimates put {state_name}'s housing stock at {s['end']:,} in July "
         f"{xc['end_year']}, {round_display(s['net_change'])} more than in April 2020 "
         f"({s['change_share']:+.1%})."),
        xc["caveat"],
    ]


OUTCOME_WORDS = {"permits": "permits", "net_permits": "permits net of demolitions",
                 "completed_homes": "completed homes", "stock_change": "homes added to the housing stock",
                 "cost_response_proxy": "additional permits (a cost-response proxy)"}


def _lower_first(s: str) -> str:
    """Lower-case the first letter for mid-sentence use, but keep acronyms (ADU, TOD) as they are."""
    return s[0].lower() + s[1:] if len(s) > 1 and s[1].islower() else s


def _plain_label(label: str) -> str:
    """A tornado row's register label as a sentence names it: its head, before any comma or bracket."""
    return _lower_first(label.split(", ")[0].split(" (")[0])


def scenario_narrative(res: dict[str, Any], state_name: str, phrases: dict[str, str]) -> list[str]:
    """Four template sentences: benchmark, increment, the assumption that moves it most, one limit.
    ``phrases`` maps a register id to its ``phrase`` field, used in place of the label's head when present."""
    b, inc = res["benchmark"], res["increment"]
    e = inc["estimate"]
    share = inc["newly_affected_share"]
    if b["outcome"] == "cost_response_proxy":   # fees and parking: a builder response, not a policy measured elsewhere
        cut = res["factors"].get("fee_cut")
        what = (f"a ${cut:,.0f} drop in fees per home" if cut is not None
                else "no longer having to build the parking local rules require")
        first = (f"We estimated how builders might respond to {what}. The middle estimate is "
                 f"{about(b['mid'])} additional homes permitted over five years. If builders don't change "
                 f"their plans, the estimate falls to {'zero' if b['low'] == 0 else round_display(b['low'])}.")
    else:
        first = (f"{res['label']}: the source policy's activity, transferred to {state_name}, comes to "
                 f"{about(b['mid'])} {OUTCOME_WORDS[b['outcome']]} over five years "
                 f"({round_display(b['low'])} to {round_display(b['high'])} across the low and high assumption sets).")
    out = [
        first,
        (f"Over current law the register default counts {share:.0%} of it as newly affected"
         + ("" if share == 1 else f" (current strength {1 - share:.2f})")
         + f", which gives {about(e['mid'])} more permits "
         f"({round_display(e['low'])} to {round_display(e['high'])}). Low and high are an assumption set; "
         "they carry no probability."),
    ]
    if e["high"] == 0 and share > 0:   # nothing to build on: the result's own notes say why
        out += [n for n in res["factors"]["notes"] if "zero" in n][:1]
    if res["tornado"]:
        t = res["tornado"][0]
        name = phrases.get(t["id"]) or _plain_label(t["label"])
        out.append(f"The estimate depends most on {name}. Changing that assumption alone gives "
                   f"estimates from {round_display(t['at_low'])} to {round_display(t['at_high'])} additional homes "
                   "permitted.")
    out.append(res["limits"][0])
    return out
