# Security gates, 2026-11-04 (alert counts refreshed 2026-12-12)

The challenge's pass/fail gates for security: no committed secrets with secret scanning on, Dependabot and CodeQL on with no unaddressed critical or high finding, and pinned, current dependencies. This page records what was checked, how, and what is left for the repository owner, whose sign-in the alert pages need.

## What was verified without a sign-in

| Gate | Status | How it was checked |
|---|---|---|
| CodeQL runs on every push | yes | GitHub's default setup (the "CodeQL" workflow) analyses Python, JavaScript and TypeScript, and the workflow files; all three passed on every pushed commit checked, for example https://github.com/rmanacha/housing-reform-estimator/actions/runs/41849728015 |
| Dependabot on | yes | "Dependabot Updates" and "Dependency Graph" workflows active; `.github/dependabot.yml` covers GitHub Actions, uv, npm and Docker |
| Private vulnerability reporting | on | `GET /repos/rmanacha/housing-reform-estimator/private-vulnerability-reporting` returns `{"enabled": true}` |
| Known vulnerabilities in pinned packages | none | All 116 exact versions in `uv.lock` (22 packages besides the project) and `web/package-lock.json` (94 entries) sent to the OSV database (`api.osv.dev/v1/querybatch`, the open database GitHub's advisories feed): no advisory for any of them |
| Secrets in the history | none | All 281 commits on every branch searched on 2026-12-14 (`git log --all -p`) for AWS, GitHub, Slack, Google, Anthropic and OpenAI key patterns and private-key headers: 0 matches. No `.env`, key, certificate or credentials file was ever committed; the only environment file is `.env.example`, which holds no values |
| Dependencies pinned | yes | `uv sync --frozen` from `uv.lock` (CI also runs `uv lock --check`), `npm ci` from `web/package-lock.json`, Docker base images by digest, actions by commit SHA (since 2026-12-12) |
| Copyleft dependencies | none | `tests/test_sbom.py` checks every licence in the stored SBOM; certifi (MPL-2.0) was removed with `requests` |

## Dependabot items and their resolution

| Item | Resolution |
|---|---|
| 67 alerts on `pypdf` 5.9.0 (raised when the quote checker first locked it) | Resolved by the floor `pypdf>=6.21.4` (commit `772812f`); OSV lists no advisory for 6.21.4. To confirm: the Dependabot page should show them under Closed, as fixed |
| Pull request "Bump node from 24-slim to 26-slim" (Dockerfile) | Not taken: the container builds the site with the same Node 24 that CI and Pages use, and Node 24 has security support until April 2028. Digest and minor updates still come through; `.github/dependabot.yml` now skips Node's major versions. Close the pull request with that reason |
| Pull request "Bump @types/node from 24.19.2 to 26.6.6 in /web" | Not taken: the type definitions follow the Node major the site runs on (24). `.github/dependabot.yml` now skips its major versions. Close the pull request with that reason |
| Vite 8 | Skipped since the website was built: it requires lightningcss (MPL-2.0) |
| Nine pull requests open on 2026-12-12 (pandas, pyshp, pypdf 7, ruff, vite 7.3.8, two type packages, the node image digest, setup-uv) | Taken: the same versions committed on `main` (`cdc12fa`), with the tests passing |
| Pull request #6, "Bump python from 3.12-slim to 3.13-slim" | Closed by the owner on 2026-12-12: the project pins Python 3.12 (CI, `uv.lock`, `requires-python`), and the image serves the static site and runs the offline tests, taking no input from the internet |
| Pull request #10, "Bump typer from 0.27.3 to 0.29.3" | Closed by the owner on 2026-12-12: typer only parses the `hre` command's own flags, typed by the person running it; no advisory is filed against 0.27.3 |
| Seven pull requests open on 2026-12-18 (pypdf 7.4.0, pyyaml 6.0.5, ruff 0.17.7, @types/react 19.3.4, @types/node 24.19.5, pyshp 3.2.0, typer 0.29.3) | Taken: pypdf, pyyaml, ruff and the two type packages, committed on `main` with the tests passing and every state's inputs rebuilt byte for byte. pyshp removed rather than updated: nothing in the code imports it. typer 0.29.3 not taken: it adds four packages (pydantic, pydantic-core, annotated-types, typing-inspection) the tool doesn't need; closed by the owner with that reason |
| mypy 1.16 and later | Skipped: they depend on pathspec (MPL-2.0); the type check stays on mypy 1.15, and `.github/dependabot.yml` ignores later versions |

## Code scanning alerts dismissed on 2026-12-12

Both were open and rated High when the owner read the page on 2026-12-12. Neither is reachable by anyone outside the repository, so the owner dismissed each with the reason below.

| Alert | Where | Reason given |
|---|---|---|
| Incomplete multi-character sanitization | `web/scripts/plain_words.test.mjs`, which strips tags with one regular expression to read the site's text | Used in tests: it reads the site's own source files, and its output is never shown on a page or run |
| Cache poisoning via execution of untrusted code | `.github/workflows/pages.yml`, which builds the commit CI tested | False positive: since `bea8d1e` the build job runs only after a CI run on a push to `main` in this repository (its `if:` checks `workflow_run.event` and the head repository), so the commit it checks out is one the owner pushed; no pull request or fork code reaches it |

## For the repository owner: four pages to open and one block to fill in

Each page needs the owner's sign-in. Expected counts are all zero.

1. **Code scanning**: https://github.com/rmanacha/housing-reform-estimator/security/code-scanning. Read the number beside "Open" at the top of the list.
2. **Dependabot**: https://github.com/rmanacha/housing-reform-estimator/security/dependabot. Read the "Open" count; then click "Closed" and check that the pypdf alerts read "Fixed".
3. **Secret scanning**: https://github.com/rmanacha/housing-reform-estimator/security/secret-scanning. Read the "Open" count.
4. **Settings**: https://github.com/rmanacha/housing-reform-estimator/settings/security_analysis. Check that Dependabot alerts, secret scanning (Secret Protection), push protection and private vulnerability reporting are enabled, and that CodeQL analysis says "Default setup".
5. Close the two Dependabot pull requests above with the reason given (https://github.com/rmanacha/housing-reform-estimator/pulls), then write the counts below and commit. `make check` reads this block; `make check STRICT=1` fails until every line is filled and every count is 0 (or the line says why a finding is justified).

<!-- filled in by the repository owner -->
- Code scanning open alerts: 0 (two High alerts dismissed on 2026-12-12 because neither is reachable from outside the repository; reasons in the table above)
- Dependabot open alerts: 0 (67 closed)
- Secret scanning open alerts: 0
- Push protection: on (read on the settings page on 2026-11-04; not reread on 2026-12-12)
- Checked by and date: Rishabh Manacha, 2026-12-12
