# Housing Reform Estimator v1.0.0-submission

This is the build we submitted to the Housing Data and Technology Innovation Challenge, sponsored by Arnold Ventures and run by The Turnout. The tool was called Permit Horizon until we renamed it on December 10, 2026, before this release. The package and the command keep the name `hre`, the initials of Housing Reform Estimator.

Housing Reform Estimator shows how many more homes would get building permits over 2026-2030 if a state passed one of five reforms (ADUs by right, missing middle, transit-oriented density, no parking minimums, fees cut in half), compared with current law, for every state and DC. Every number shows its unit, its range, its sources and what state law already provides.

**Open the tool:** https://rmanacha.github.io/housing-reform-estimator/ (no account, nothing to install).

**Watch the demo:** a 4-minute walkthrough of Ohio, with captions: https://www.loom.com/share/67290366001e4733a673c036c8da38e7 (no account needed).

## What's in this release

- The website: pick a state, compare the five reforms in building permits, change any assumption and watch the result move, see the statute behind each state's current law, and download the tables or a printable brief.
- The engine (`hre`): fetch, build and run any state from public data, one command per step. Every assumption sits in one register with its source, page and arithmetic.
- The documents: [Model & Assumptions Overview](MODEL_AND_ASSUMPTIONS.md), [Policy Scenario Comparison](POLICY_SCENARIO_COMPARISON.md), [Data Provenance](DATA_PROVENANCE.md), [Disclosures](DISCLOSURES.md), [Judge Guide](JUDGE_GUIDE.md) and the [Glossary](GLOSSARY.md).
- The validation ledger: every check of the model, hits and misses. For two frozen checks, we hashed and published the predictions before fetching the outcomes.

## Check it yourself

```bash
git clone https://github.com/rmanacha/housing-reform-estimator.git && cd housing-reform-estimator
make setup     # the exact Python environment from uv.lock
make test      # the automated tests, offline
make run       # build the website and serve it at http://localhost:8080
make check     # the submission checklist, item by item
```

`docker compose up` serves the same site without Node. With empty caches, these commands took 48 seconds on 2026-12-11 (`docs/evidence/fresh_clone_2026-12.md`).

## Attached to this release

- `Housing Reform Estimator Deck.pdf`: the slide deck (25 slides).
- `sbom.spdx.json`: the software bill of materials exported from GitHub's dependency graph (also at `docs/sbom/sbom.spdx.json`).
- `MODEL_AND_ASSUMPTIONS.pdf` and `POLICY_SCENARIO_COMPARISON.pdf`: the two page-limited documents as printed by `make pages`.

## Licence and disclosures

Apache-2.0. Every dependency is under a permissive licence. AI assistance (Claude Code) is disclosed in [DISCLOSURES.md](DISCLOSURES.md). No language model runs inside the tool. This product uses Census Bureau data but is neither endorsed nor certified by the Census Bureau.
