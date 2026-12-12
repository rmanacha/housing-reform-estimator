# Fresh-clone reproduction, 2026-12-11

A stranger's first run, repeated on the December build: clone the public repository into an empty folder and use only the documented commands. Run on 2026-12-11 at commit `14c59a4`, with every cache empty so that nothing already installed on the machine could help: uv's package cache, uv's Python downloads (uv was told to use only a Python it downloads itself) and npm's cache all pointed at new, empty folders. The November run is kept beside this one (`fresh_clone_2026-11.md`).

**Result: every step passed in 48 seconds of wall time**, including downloading Python 3.12 and every package and running the submission checklist.

| Step | Command | Exit | Seconds | What it printed |
|---|---|---|---|---|
| Clone | `git clone https://github.com/rmanacha/housing-reform-estimator.git` | 0 | 1 | |
| Setup | `make setup` | 0 | 3 | Python 3.12 downloaded by uv; the locked packages installed |
| Test | `make test` | 0 | 16 | 330 passed, 2 skipped; nothing downloaded |
| Demo | `make demo` | 0 | 2 | the synthetic state ZZ built from fixtures and run through the baseline and all five reforms |
| Website | `make web` | 0 | 3 | `npm ci`, type check and the production build |
| Website tests | `make test-web` | 0 | 5 | 50 pass; 12 comparisons in ZZ, all equal |
| Checklist | `make check` | 0 | 18 | 14 pass, 0 fail, 2 pending (the release, and the live site until the Pages deploy of this commit landed) |
| Run | `make run` on a spare port, opened in a browser | | | the state page renders; the About page shows the bundle built from `35c8ddb` |

The tests ran offline. Before this run, one command-line test made `hre fetch` download 341 MB of Census files before it refused the demo state, and the suite took 31 seconds; with `hre fetch` refusing first, it takes 16. The two skipped tests need downloaded data, by design: the current-law coverage recomputation and the all-states golden run. `make data STATE=NH` and `make law-check` run them on a machine with the data.

## Machine

| | |
|---|---|
| Operating system | macOS 27.0.1, Apple silicon (arm64) |
| uv | 0.11.29 |
| Node and npm | 24.14.1, 11.11.0 |
| make, git | GNU Make 3.81, git 2.54.0 |
| Caches after the run | uv packages 107 MB, Python 66 MB, npm 18 MB |

## Exact commands

```bash
ROOT=/path/to/an/empty/folder
export UV_CACHE_DIR="$ROOT/cache/uv" UV_PYTHON_INSTALL_DIR="$ROOT/cache/python" UV_PYTHON_PREFERENCE=only-managed
export npm_config_cache="$ROOT/cache/npm"
cd "$ROOT"
git clone https://github.com/rmanacha/housing-reform-estimator.git repo
cd repo
make setup
make test
make demo
make web
make test-web
make check
```

Each step was timed with the shell clock (whole seconds).

## A second machine: CI and Docker on GitHub

This Mac has no Docker, so the container path is verified on GitHub's Ubuntu machines on every push. For the same commit `14c59a4` (2026-12-11):

| Job | Result | Started, finished (UTC) | Run |
|---|---|---|---|
| test: `scripts/setup.sh`, `uv lock --check`, lint, `scripts/test.sh`, `make demo`, the checklist, `make web`, `make test-web` on a clean Ubuntu runner | success | 15:44:18, 15:45:04 | https://github.com/rmanacha/housing-reform-estimator/actions/runs/48816936768/job/150095038305 |
| docker: `docker compose up --build`, requests for the site, the bundle and New Hampshire's results, the engine run inside the container | success | 15:44:18, 15:45:05 | https://github.com/rmanacha/housing-reform-estimator/actions/runs/48816936768/job/150095038995 |

## The data rebuild on a fresh clone, 2026-12-12

The same Mac (macOS 27.0.1, uv 0.11.29, Python 3.12.13 from uv), a fresh clone at commit `c376718`, an empty data cache and no `SSL_CERT_FILE` in the environment. uv's package cache was warm, so `make setup` took 1 second.

| Step | Command | Exit | Seconds | What it printed |
|---|---|---|---|---|
| Data | `make data STATE=VT` | 0 | 178 | 280 MB downloaded from the sources' own sites (the transit host included, with no certificate error); `data/processed/VT.json: valid`; no warning |
| Status | `git status --short` | 0 | | nothing: every downloaded file matched its committed manifest, so no manifest was rewritten |
| Fingerprint | `shasum -a 256 data/processed/VT.json` | 0 | | `d0a9a127be5d3a54a274a51bf3080bd97d8fd102562e27ff0dfe01d9bcfa4446`, the `input_sha256` the committed bundle records for Vermont |

## What this does and does not show

It shows that `make setup`, `make test`, `make demo`, `make check` and the website build that `make run` serves work from a clean copy with nothing cached, on macOS and on Ubuntu, and that the container builds and serves the site. The section above rebuilds one state's data on a stock Mac and gets the committed fingerprint; `make data STATE=XX` for other states downloads several hundred megabytes from public servers and is covered by the manifests in `data/manifests/`, which record every file's SHA-256. The on-demand workflow `.github/workflows/data.yml` repeats the Vermont rebuild on Ubuntu.
