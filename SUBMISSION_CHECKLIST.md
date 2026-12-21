# Submission Checklist

This checklist is advisory and is not a guarantee that a submission will be deemed complete. Refer to the [Official Rules](https://housingchallenge.turnout.rocks/rules.html) for all submission requirements.

Status on 2026-12-21. Each ticked box says where it is shown; the [Judge Guide](docs/JUDGE_GUIDE.md) has the same items in more detail, and `make check` re-verifies the automated ones.

## Eligibility gates

- [x] Reproducible setup from documented commands (README, "Command contract"; a timed run from an empty folder in `docs/evidence/fresh_clone_2026-12.md`)
- [x] Automated tests covering core logic, with a documented run command (`make test` and `make test-web`, in the README; CI runs them on every push, `.github/workflows/ci.yml`)
- [x] No committed secrets; secret scanning enabled, zero unresolved alerts (`docs/evidence/security_gates.md`: the history scan and the owner's record of the alert pages)
- [x] Dependabot alerts and CodeQL enabled; no unaddressed critical/high findings (`docs/evidence/security_gates.md`)
- [x] Approved OSI-compliant license (Apache-2.0 default; MIT/BSD-2/BSD-3 allowed) (Apache-2.0: `LICENSE`)

See docs/REPO_SETUP_GUIDE.md for turning on the repository security settings.

## Deliverables

- [x] Interactive tool (functional) (https://rmanacha.github.io/housing-reform-estimator/; `make run` or `docker compose up` locally)
- [x] Slide deck (≤ 30 slides, PDF) (25 slides, attached to the release `v1.0.0-submission`)
- [x] Demo video (5 minutes, viewable without an account) (4:15 with captions, on Loom: https://www.loom.com/share/67290366001e4733a673c036c8da38e7)
- [x] Model & Assumptions Overview (≤ 25 pages) (`docs/MODEL_AND_ASSUMPTIONS.md`, 23 pages; `docs/evidence/page_counts.json`)
- [x] Source code (public GitHub repo) (https://github.com/rmanacha/housing-reform-estimator)
- [x] Software Bill of Materials (SBOM) (`docs/sbom/sbom.spdx.json`, GitHub's export, checked against both lock files)
- [x] The SBOM attached to the release `v1.0.0-submission` (`sbom.spdx.json`, attached with the deck when the release is created)
- [x] Policy scenario comparison (≤ 4 pages) (`docs/POLICY_SCENARIO_COMPARISON.md`, 4 pages)

## Scope and disclosures

- [x] Baseline + at least three benchmark scenarios modeled at the state level (the baseline and all five reforms for every state and DC; `docs/MODEL_AND_ASSUMPTIONS.md`)
- [x] Data provenance documented (`docs/DATA_PROVENANCE.md`)
- [x] AI tools, models, APIs, and dependencies disclosed (`docs/DISCLOSURES.md`)
