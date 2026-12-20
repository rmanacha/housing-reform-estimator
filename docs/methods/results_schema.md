# Results schema (`results/{ST}.json`)

Written by `hre run --state XX` (or `hre run --all`) (`src/hre/model/run.py`), checked by `validate_results` before it is written; the web front-end reads only this file. `results_schema_version` is `"1"`. Floats are rounded to 4 decimals when written, except inside each scenario's `components` block, which is written unrounded so the web page's rescale is exact; the engine never rounds. `hre run --set id=value` and `--level id=low|mid|high` (repeatable) run the engine with user values held in every assumption set; such a file carries `meta.overrides` and a different `build_id`. Every number sits under an `outcome` label from the fixed set in `src/hre/schema.py`: `permits`, `net_permits`, `completed_homes`, `stock_change`, `cost_response_proxy`.

## Top level

| Field | Meaning |
|---|---|
| `results_schema_version` | `"1"` |
| `meta` | `state`, `state_fips`, `build_id` (git short sha + hash of input and register, and of the user values when there are any), `git_sha` (`-dirty` if tracked files were modified), `run_date`, `input` and `input_sha256` (the processed file), `schema_version` (input schema), `vintages` (every input vintage, including the BPS backtest files and the HCD file behind the ADU tiers); `overrides` {`set`, `level`, `reading`} only when `hre run --set` or `--level` was used |
| `baseline` | the baseline block below |
| `scenarios` | `{name: scenario block}` for `adu`, `missing_middle`, `tod`, `parking`, `fees` (below); `cross_check` and `combined` sit beside it |
| `registers_used` | path and sha256 of `parameters.yaml` (and how many entries), `elasticities.yaml`, and `current_law/{ST}.yaml` (`sha256: null` when the state has no file) |
| `no_llm` | "No language model runs inside this tool: every result sentence is a fixed template filled with the engine's numbers (src/hre/model/drivers.py). AI tools helped the team build it, as docs/DISCLOSURES.md describes." |

## `baseline`

| Field | Meaning |
|---|---|
| `outcome` | `permits` |
| `horizon_years`, `window_years`, `forecast_years` | 5; the three data years averaged; the five forecast years |
| `county[]` | per county: `fips`, `name`, `low`, `mid`, `high`, `by_type{u1,u2,u34,u5}` (mid), `recent_annual{year: units}` |
| `state` | `low`, `mid`, `high`, `by_type`, `by_year[{year, low, mid, high}]` (flat: point ÷ 5); the counties plus `unassigned` |
| `unassigned` | permits Census reports for the state with no county (county code 000), averaged like a county: `low`, `mid`, `high`, `by_type`, `recent_annual{year: units}`; 0 in the 47 jurisdictions without such a line. No reform applies to it |
| `band_rule` | `name` (`empirical_p10_p90`), `low_ratio`, `high_ratio`, `reading`, `applied_to_counties`, `coverage_by_period[]` (`origins` [first, last], `runs`, `inside`, `above`, `below`, `share_inside`: the fixed band on origins 1990-99, 2000-04, 2005-10, 2011-15, 2016-20), `coverage_realtime` (`origins`, `runs`, `inside`, `share_inside`, `origins_under_5pct`: the band refitted each year on closed windows only), `reading_history` (the second reading sentence), `source`, `alternative`. Added as new keys before the website was built; `results_schema_version` stays "1" because nothing read version-1 files yet |
| `method`, `notes[]`, `narrative[]` | one-line method; county-years with no BPS row; 2-3 template sentences |
| `alternative_band` | the 20-year swing band (the earlier prototype's rule), shown in its own section: `available`; when true `outcome`, `credit`, `low`, `mid` (the last five years' total), `high`, `low_ratio`, `high_ratio`, `average_five_year_total`, `slowest_window` and `fastest_window` (`[first year, last year, total]`), `point_years`, `history`, `how_built`, `how_it_did`, `why_not_headline`, `applied_to_counties` (always false), `narrative[]`; when false, `reason` |

## `cross_check.housing_units_pep`

"Census housing-unit estimates: net change since April 2020", shown beside the permit
baseline and never added to it (`outcome` `stock_change`, `can_add_to_baseline` false).
Built by `hre.model.crosscheck.pep_cross_check` from the processed input's
`housing_units_pep` (input schema 3 keeps the April 1 2020 estimates base as `"2020-04"`).

| Field | Meaning |
|---|---|
| `label`, `measure`, `source` | what the panel shows and where it comes from |
| `available` | false when no county has both an April 2020 base and a July estimate |
| `end_year` | the latest July 1 estimate used (2025 for Vintage 2025) |
| `county[]` | `fips`, `name`, `april_2020`, `july_{end_year}`, `end_year`, `net_change`, `change_share` |
| `state` | `april_2020`, `end`, `net_change`, `change_share`, summed over the counties listed |
| `caveat` | "These estimates are built partly from building permits, so they are a consistency view; they do not measure homes added independently." |
| `narrative[]` | one template sentence plus the caveat |
| `notes[]` | counties left out and why |

NH (Vintage 2025): 638,800 in April 2020, 662,160 in July 2025, +23,360 (+3.7%); the 2021-2025
permit total was 24,225.

## Scenario block (`scenarios.<name>`)

One block per scenario (`adu`, `missing_middle`, `tod`, `parking`, `fees`), built by
`hre.model.scenarios.common.run_scenario` from the scenario's `Spec`. Every layer comes from one
function evaluated at the low, mid and high assumption sets, so the layers cannot disagree.

| Key | Meaning |
|---|---|
| `label`, `formula` | the scenario's name and its one-line formula (the slide line) |
| `benchmark` | `low`, `mid`, `high` in the source's unit; `outcome` (`completed_homes`, `net_permits`, `stock_change` or `cost_response_proxy`); `interpretation`; `by_county[]` {fips, name, low, mid, high}; `by_year` {low, mid, high: five numbers} |
| `increment` | `status` (`register_default`); `estimate` {low, mid, high} **in permits**; `outcome` `permits`; `can_add_to_baseline` true (after conversion); `native` {low, mid, high, outcome} before conversion; `conversion` {factor{low, mid, high}, text}; `completed_homes_equivalent` {low, mid, high}; `newly_affected_share`; `current_law` {current_strength, source, note, human_review, file}; `ramp` {id, years{low, mid, high}}; `by_year`, `by_county`, `years`, `assumptions[]` |
| `total` | `estimate` {low, mid, high} = baseline + increment, low with low; `outcome` `permits`; `pairing_rule` |
| `cases` | every named case (`docs/methods/cases.md`), each with `estimate` (native) and `estimate_permits`; a case's `outcome` is the native unit, so its `can_add_to_baseline` is false: `estimate_permits` is the figure that adds to the baseline |
| `tornado[]` | one bar per assumption that moves the mid increment, largest swing first (`sensitivity.md`); gamma is swung for missing middle and TOD |
| `joint` | `favorable` and `unfavorable`: every assumption at its best (worst) end at once; starts from the high (low) set |
| `factors` | per-county inputs of the mid run (exposure, rate, tier and weight for the ADU curve, overlay, market, spaces, prices, response, `geography_check` for parking and fees, `notes`) |
| `components` | for exact in-page rescaling, written unrounded: `linear_in` {id: mid value} (each county's increment is proportional to these), `level_values` {id: [low, mid, high]} (the values this state's run used; the builder response's high end is the state's own), `linear_counties` {id: [fips]} (ids that multiply only the listed counties' terms: parking's `parking_low_density_factor` applies only outside central metropolitan counties; ids not listed multiply every county), `increment_mid_permits`, `newly_affected_share`, `ramp_mid`, `conversion_mid`, `by_county[]` {fips, benchmark_mid, market, increment_mid_permits}. New increment = Σ over counties of the county's increment × new value ÷ old value (only for the listed counties when the id is in `linear_counties`); `tests/test_rescale_contract.py` and `web/scripts/rescale_equality.mjs` check it against `hre run --set` |
| `grid` | parking and fees only: `params`, `levels`, `cells` {`"id=lv\|id=lv\|..."`: increment in permits} for every low/mid/high combination (parking 81 cells, fees 9) |
| `diagnostics` | outside every band: missing-middle comparison rates and the all-metro sensitivity; TOD quarter-mile count and boundary rate; fees actual-fee variant, stock route and `fee_revenue` {dollars, per_extra_permit, reading}: the fee receipts the cut gives up over five years if every home pays the full fee before the cut and the cut fee after it, baseline x fee - (baseline + fee increment) x cut fee, at the middle |
| `limits[]`, `notes[]`, `narrative[]` | the sentences a legislator must hear; data notes; four template sentences |
| `band_ids` | the register ids that move in the low and high sets (the scenario's `Spec.band`: the source rate with its ramp, or the builder response); the reform page tags them "band" and the Comparison's confidence line reads their register confidence |
| `levels_used` | which level each register id took in the low, mid and high sets |

Rules the validator checks: low ≤ mid ≤ high in every layer; outcome labels from the fixed set;
`can_add_to_baseline` only when the outcome is `permits`; every key present. The property tests
(`tests/test_golden.py`) add: the native increment keeps the benchmark's label; share 0 and
"after the horizon" give 0; no negative increment; joint favorable ≥ high set; combined ≤ sum.

## `combined` (`combined.md`)

Present when all five scenarios ran: `label` ("If all five passed together (illustration)"),
`increment` {estimate{low, mid, high}, outcome `permits`, can_add_to_baseline}, `total`,
`outcome` ("permits": every number in the block is in permits), `parts_in_package` and `parts_alone` per level, `sum_of_parts`, `overlap_removed`, `adjustments`, `contribution` per level {name: the package less the package with that reform left out, under the same rules; transit's can be negative},
`rules[]`, `limits[]`. The validator refuses a package larger than the sum of its parts.

## The web bundle (`hre export --out web/public/results/`)

| File | Contents |
|---|---|
| `{ST}.json` | the results file exactly as `hre run` wrote it (compact JSON), for the 50 states and DC; the synthetic ZZ only when it is the only file (the demo) |
| `index.json` | `states[]`: state, name, fips, `baseline` {low, mid, high}, `pep_net_change_since_2020`, `scenarios` {name: {increment{low, mid, high}, status, newly_affected_share, benchmark_mid, benchmark_outcome}}, `combined` {low, mid, high} |
| `registers.json` | `assumptions[]` (every register entry), `current_law` {ST: file}, `current_law_default`, `validation_ledger` (the entries of `validation/ledger.yaml`), `fee_survey` (`src/hre/assumptions/fee_survey.yaml`: `source` {title, url, locator, accessed, covers}, `national` and `states` {ST: {fee, places}}, the 2019 average total impact fee per single-family home where places charge fees and how many places it covers; it feeds no estimate), `sources[]` (one row per `data/manifests/*.json`: `id`, `title`, `license`, `notes`, `files`, `where` (the download folders), `accessed` [first, last date], `vintages`, `vintage_key` (the key of a results file's `meta.vintages`), `only_for` (states, when not all), `in_model`, `why_not`, `manifest`) |
| `meta.json` | results schema version, jurisdictions, export date, run dates, git shas, input schema versions, register sha256, vintages, the no-language-model statement |

The bundle is committed, so the website builds without running the engine: after any change to the engine, the register or the
inputs, run `make results-all export` from a clean checkout and commit it; `tests/test_bundle.py`
fails CI when it is stale. The Pages build only copies it.

## New Hampshire scenario example (trimmed from an earlier run of `results/NH.json`: the layout is current, the numbers are not; `web/public/results/NH.json` has today's)

The fee scenario, the combined package and the cross-check (lists cut to their first entry):

```json
{
 "scenarios": {
  "fees": {
   "label": "Development and impact fees cut in half",
   "formula": "permits = baseline permits x builder response x (fee cut / new-home price); fee cut = $50,000 x 50%",
   "benchmark": {
    "low": 0.0,
    "mid": 933.53,
    "high": 3534.9669,
    "outcome": "cost_response_proxy",
    "interpretation": "A cost-response proxy: the extra permits if builders respond to a $25,000 lower cost per home as the measured studies say they respond to cost and price chan...",
    "by_county": [
     {
      "fips": "33001",
      "name": "Belknap County",
      "low": 0.0,
      "mid": 70.3599,
      "high": 266.4295
     },
     "... 9 more"
    ],
    "by_year": {
     "low": [
      0.0,
      0.0,
      0.0,
      0.0,
      0.0
     ],
     "mid": [
      186.706,
      186.706,
      186.706,
      186.706,
      186.706
     ],
     "high": [
      706.9934,
      706.9934,
      706.9934,
      706.9934,
      706.9934
     ]
    }
   },
   "increment": {
    "status": "register_default",
    "estimate": {
     "low": 0.0,
     "mid": 933.53,
     "high": 3534.9669
    },
    "outcome": "permits",
    "can_add_to_baseline": true,
    "native": {
     "low": 0.0,
     "mid": 933.53,
     "high": 3534.9669,
     "outcome": "cost_response_proxy"
    },
    "conversion": {
     "factor": {
      "low": 1.0,
      "mid": 1.0,
      "high": 1.0
     },
     "text": "Computed on permits, so the conversion is 1 (the response is a share of baseline permits)."
    },
    "completed_homes_equivalent": {
     "low": 0.0,
     "mid": 869.4905,
     "high": 3292.4706
    },
    "newly_affected_share": 1.0,
    "current_law": {
     "current_strength": 0.0,
     "source": "register",
     "note": "New Hampshire limits impact fees to a proportional share of new capital costs but has not cut fees, so none of the 50% fee cut is in law and all of it would ...",
     "human_review": {
      "status": "team_only",
      "by": null,
      "date": null
     },
     "file": "NH.yaml"
    },
    "ramp": {
     "id": "ramp_immediate",
     "years": {
      "low": [
       1.0,
       1.0,
       1.0,
       1.0,
       1.0
      ],
      "mid": [
       1.0,
       1.0,
       1.0,
       1.0,
       1.0
      ],
      "high": [
       1.0,
       1.0,
       1.0,
       1.0,
       1.0
      ]
     }
    },
    "by_year": {
     "low": [
      0.0,
      0.0,
      0.0,
      0.0,
      0.0
     ],
     "mid": [
      186.706,
      186.706,
      186.706,
      186.706,
      186.706
     ],
     "high": [
      706.9934,
      706.9934,
      706.9934,
      706.9934,
      706.9934
     ]
    },
    "by_county": [
     {
      "fips": "33001",
      "name": "Belknap County",
      "low": 0.0,
      "mid": 70.3599,
      "high": 266.4295
     },
     "... 9 more"
    ],
    "years": [
     2026,
     2027,
     2028,
     2029,
     2030
    ],
    "assumptions": [
     "Assumptions selected for this calculation; legal rights and the time needed to build still need local evidence.",
     "... 4 more"
    ]
   },
   "total": {
    "estimate": {
     "low": 12990.725,
     "mid": 25183.53,
     "high": 42150.6669
    },
    "outcome": "permits",
    "pairing_rule": "Baseline low plus increment low, mid plus mid, high plus high; no probability is assigned to this range."
   },
   "cases": {
    "register_default": {
     "label": "Register default: newly affected share from current law",
     "status": "register_default",
     "newly_affected_share": 1.0,
     "delay_years": 0,
     "ramp": "ramp_immediate",
     "estimate": {
      "low": 0.0,
      "mid": 933.53,
      "high": 3534.9669
     },
     "by_year": {
      "low": [
       0.0,
       0.0,
       0.0,
       0.0,
       0.0
      ],
      "mid": [
       186.706,
       186.706,
       186.706,
       186.706,
       186.706
      ],
      "high": [
       706.9934,
       706.9934,
       706.9934,
       706.9934,
       706.9934
      ]
     },
     "assumptions": [
      "Assumptions selected for this calculation; legal rights and the time needed to build still need local evidence.",
      "... 4 more"
     ],
     "outcome": "cost_response_proxy",
     "can_add_to_baseline": false,
     "estimate_permits": {
      "low": 0.0,
      "mid": 933.53,
      "high": 3534.9669
     }
    },
    "...": "11 more cases"
   },
   "tornado": [
    {
     "id": "builder_response_override",
     "label": "Builder response to lower costs",
     "base": 933.53,
     "at_low": 0.0,
     "at_high": 3534.9669,
     "swing": 3534.9669,
     "low_text": "0.00% per 1%",
     "high_text": "2.84% per 1%",
     "favorable_end": "high"
    },
    {
     "id": "new_home_price_ratio",
     "label": "New home price compared with the median home value",
     "base": 933.53,
     "at_low": 1171.2067,
     "at_high": 743.9067,
     "swing": 427.3,
     "low_text": "1.00",
     "high_text": "1.57",
     "favorable_end": "low"
    }
   ],
   "joint": {
    "favorable": {
     "direction": "favorable",
     "value": 4434.9695,
     "levels": {
      "builder_response_override": "high",
      "new_home_price_ratio": "low"
     },
     "settings": [
      "Builder response to lower costs: 2.84% per 1%",
      "New home price compared with the median home value: 1.00"
     ],
     "reading": "Every assumption at its most favorable end at once, as an illustration of the extreme. It is not a likely outcome."
    },
    "unfavorable": {
     "direction": "unfavorable",
     "value": 0.0,
     "levels": {
      "builder_response_override": "low",
      "new_home_price_ratio": "high"
     },
     "settings": [
      "Builder response to lower costs: 0.00% per 1%",
      "New home price compared with the median home value: 1.57"
     ],
     "reading": "Every assumption at its least favorable end at once, as an illustration of the extreme. It is not a likely outcome."
    }
   },
   "factors": {
    "baseline_permits": [
     1765.0,
     2098.3333,
     798.3333,
     596.6667,
     2150.0,
     "... 5 more"
    ],
    "fee_cut": 25000.0,
    "new_home_price": [
     470349.54,
     487913.94,
     351413.46,
     236993.94,
     432209.7,
     "... 5 more"
    ],
    "cut_share_of_price": [
     0.0532,
     0.0512,
     0.0711,
     0.1055,
     0.0578,
     "... 5 more"
    ],
    "response": 0.75,
    "response_route": "override",
    "geography_check": {
     "composite_per_county": [
      0.4808,
      0.4808,
      0.4808,
      0.4808,
      0.4808,
      "... 5 more"
     ],
     "reading": "Composite of elasticities per county (diagnostic): supply-constrained metros respond less."
    },
    "notes": []
   },
   "components": {
    "formula": "permits = baseline permits x builder response x (fee cut / new-home price); fee cut = $50,000 x 50%",
    "increment_mid_permits": 933.5299949421365,
    "linear_in": {
     "builder_response_override": 0.75,
     "total_fee_per_unit": 50000,
     "fee_cut_share": 0.5
    },
    "newly_affected_share": 1.0,
    "ramp_mid": [
     1.0,
     1.0,
     1.0,
     1.0,
     1.0
    ],
    "conversion_mid": 1.0,
    "by_county": [
     {
      "fips": "33001",
      "benchmark_mid": 70.35990722984444,
      "market": 1.0,
      "increment_mid_permits": 70.35990722984444
     },
     "... 9 more"
    ]
   },
   "grid": {
    "params": [
     "builder_response_override",
     "new_home_price_ratio"
    ],
    "levels": [
     "low",
     "... 2 more"
    ],
    "outcome": "permits",
    "cells": {
     "builder_response_override=low|new_home_price_ratio=low": 0.0,
     "builder_response_override=low|new_home_price_ratio=mid": 0.0,
     "builder_response_override=low|new_home_price_ratio=high": 0.0,
     "...": "6 more"
    }
   },
   "diagnostics": {
    "actual_fee_variant": {
     "fee_cut": 6813.5,
     "outcome": "cost_response_proxy",
     "permits": {
      "low": 0.0,
      "mid": 254.4243,
      "high": 963.4199
     },
     "reading": "The same formula with half of a typical actual fee (Duncan Associates' 2019 survey, $13,627) instead of half of the challenge's $50,000."
    },
    "stock_route": {
     "outcome": "stock_change",
     "homes": 5228.4605,
     "flow_route_mid": 933.53,
     "ratio_to_flow": 5.6007,
     "reading": "Stock route: housing stock x 0.3 x 0.5 x cut / price, the high end's long-run response applied to this state's own housing stock instead of scaled by ..."
    }
   },
   "limits": [
    "The low end is zero: Mayer and Somerville found no significant impact-fee effect, and some fees buy the approvals that let building happen (Burge and Ihlanfe...",
    "... 4 more"
   ],
   "notes": [],
   "levels_used": {
    "low": {
     "builder_response_override": "low",
     "new_home_price_ratio": "mid",
     "ramp_immediate": "mid"
    },
    "mid": {
     "builder_response_override": "mid",
     "new_home_price_ratio": "mid",
     "ramp_immediate": "mid"
    },
    "high": {
     "builder_response_override": "high",
     "new_home_price_ratio": "mid",
     "ramp_immediate": "mid"
    }
   },
   "narrative": [
    "Development and impact fees cut in half: the source policy's activity, transferred to New Hampshire, comes to about 930 additional permits (a cost-response p...",
    "... 3 more"
   ]
  }
 },
 "combined": {
  "label": "If all five passed together (illustration)",
  "increment": {
   "estimate": {
    "low": 41.1071,
    "mid": 2336.0036,
    "high": 7304.1934
   },
   "outcome": "permits",
   "can_add_to_baseline": true,
   "status": "register_default"
  },
  "total": {
   "estimate": {
    "low": 13031.8321,
    "mid": 26586.0036,
    "high": 45919.8934
   },
   "outcome": "permits",
   "pairing_rule": "Low with low, mid with mid, high with high; no probability is assigned."
  },
  "parts_in_package": {
   "low": {
    "adu": 41.1071,
    "missing_middle": 0.0,
    "tod": 0.0,
    "parking": 0.0,
    "fees": 0.0
   },
   "mid": {
    "adu": 276.6236,
    "missing_middle": 1033.1436,
    "tod": 3.0487,
    "parking": 89.6578,
    "fees": 933.53
   },
   "high": {
    "adu": 1552.9024,
    "missing_middle": 1842.0859,
    "tod": 34.734,
    "parking": 339.5043,
    "fees": 3534.9669
   }
  },
  "parts_alone": {
   "low": {
    "adu": 41.1071,
    "missing_middle": 0.0,
    "tod": 0.0,
    "parking": 0.0,
    "fees": 0.0
   },
   "mid": {
    "adu": 276.898,
    "missing_middle": 1034.8581,
    "tod": 3.0487,
    "parking": 89.6578,
    "fees": 933.53
   },
   "high": {
    "adu": 1556.3309,
    "missing_middle": 1845.1429,
    "tod": 34.734,
    "parking": 339.5043,
    "fees": 3534.9669
   }
  },
  "sum_of_parts": {
   "low": 41.1071,
   "mid": 2337.9926,
   "high": 7310.679
  },
  "overlap_removed": {
   "low": 0.0,
   "mid": 1.989,
   "high": 6.4855
  },
  "adjustments": {
   "low": {
    "detached_homes_moved_from_missing_middle_to_tod": 302.0,
    "lots_removed_from_adu_exposure": 0.0
   },
   "mid": {
    "detached_homes_moved_from_missing_middle_to_tod": 302.0,
    "lots_removed_from_adu_exposure": 308.4011
   },
   "high": {
    "detached_homes_moved_from_missing_middle_to_tod": 302.0,
    "lots_removed_from_adu_exposure": 549.8764
   }
  },
  "rules": [
   "Detached homes within the transit distance of a rail or ferry stop count under transit-oriented density, not missing middle.",
   "... 3 more"
  ],
  "limits": [
   "An illustration: reforms interact in ways no study has measured together, so this is not a forecast of a package. The team's earlier prototype did not combin...",
   "Results are statewide; the model does not say which places will build."
  ]
 },
 "cross_check": {
  "housing_units_pep": {
   "label": "Census housing-unit estimates: net change since April 2020",
   "available": true,
   "outcome": "stock_change",
   "can_add_to_baseline": false,
   "measure": "July 1 estimate of the latest year minus the April 1 2020 estimates base",
   "end_year": 2025,
   "county": [
    {
     "fips": "33001",
     "name": "Belknap County",
     "april_2020": 38251,
     "july_2025": 39998,
     "end_year": 2025,
     "net_change": 1747,
     "change_share": 0.0457
    },
    "... 9 more"
   ],
   "state": {
    "april_2020": 638800,
    "end": 662160,
    "net_change": 23360,
    "change_share": 0.0366
   },
   "caveat": "These estimates are built partly from building permits, so they are a consistency view; they do not measure homes added independently.",
   "source": "Census Population Estimates, CO-EST2025-HU.xlsx (Vintage 2025)",
   "notes": [],
   "narrative": [
    "Census housing-unit estimates put New Hampshire's housing stock at 662,160 in July 2025, 23,400 more than in April 2020 (+3.7%).",
    "These estimates are built partly from building permits, so they are a consistency view; they do not measure homes added independently."
   ]
  }
 }
}
```

## New Hampshire baseline example (trimmed from an earlier run of `results/NH.json`: the layout is current, the numbers are not; `web/public/results/NH.json` has today's)

```json
{
 "results_schema_version": "1",
 "meta": {
  "state": "NH",
  "state_fips": "33",
  "build_id": "1320dba-37ff4817",
  "git_sha": "1320dba398dc4dbaa5c89ebfdbc62f9ebb5b4bd9",
  "run_date": "2026-12-11",
  "input_sha256": "e483c87a32ae0508306321b659c078f84551dc2bc41165b441cbeb1da462fb41",
  "vintages": {
   "bps": "annual files as posted 2026 (2025 posted 2026-05-14)",
   "acs": "ACS 5-year 2020-2024 (2024 release)",
   "hcd_adu_tiers": "HCD APR Table A2, resource last modified 2026-10-30 (tier rates in the register)"
  }
 },
 "baseline": {
  "outcome": "permits",
  "horizon_years": 5,
  "window_years": [
   2023,
   2024,
   2025
  ],
  "forecast_years": [
   2026,
   2027,
   2028,
   2029,
   2030
  ],
  "county": [
   {
    "fips": "33001",
    "name": "Belknap County",
    "low": 945.5105,
    "mid": 1765.0,
    "high": 2810.586,
    "by_type": {
     "u1": 1373.3333,
     "u2": 116.6667,
     "u34": 25.0,
     "u5": 250.0
    },
    "recent_annual": {
     "2023": 354.0,
     "2024": 282.0,
     "2025": 423.0
    }
   },
   "... 9 more"
  ],
  "state": {
   "low": 12990.725,
   "mid": 24250.0,
   "high": 38615.7,
   "by_type": {
    "u1": 15253.3333,
    "u2": 916.6667,
    "u34": 820.0,
    "u5": 7260.0
   },
   "by_year": [
    {
     "year": 2026,
     "low": 2598.145,
     "mid": 4850.0,
     "high": 7723.14
    },
    "... 4 more"
   ]
  },
  "band_rule": {
   "name": "empirical_p10_p90",
   "low_ratio": 0.5357,
   "high_ratio": 1.5924,
   "reading": "The range is drawn so 80% of past five-year totals (50 states and DC, forecast origins 1990-2015) fall inside it; redrawn each year with only what was known then, it caught 61%. It describes history and carries no probability."
  },
  "narrative": [
   "If current rules continue, New Hampshire would permit about 24,300 homes over 2026-2030: the 2023-2025 average carried forward 5 years.",
   "The range is drawn so 80% of past five-year totals fall between 0.54 and 1.59 times this kind of estimate, which here means 13,000 to 38,600; redrawn each year with only what was known then, it caught 61%. It comes from history and carries no probability.",
   "Rockingham County accounts for 27% of the total, and single-family homes make up 63% of it."
  ]
 },
 "scenarios": {},
 "registers_used": {
  "parameters": {
   "path": "src/hre/assumptions/parameters.yaml",
   "entries": 55
  },
  "current_law": {
   "path": "src/hre/current_law/NH.yaml",
   "sha256": "840a818db2003151acc466de79a872843907c618701e28dd3534cd8dfa6a9931"
  }
 },
 "no_llm": "No language model runs inside this tool: every result sentence is a fixed template filled with the engine's numbers (src/hre/model/drivers.py). AI tools helped the team build it, as docs/DISCLOSURES.md describes."
}
```
