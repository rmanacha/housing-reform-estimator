# Disclosures

Here is what we built Housing Reform Estimator with, what it depends on and the terms. We generate the dependency table from the SBOM that GitHub exports for this repository (`docs/sbom/sbom.spdx.json`), so it lists exactly what the lock files pin.

# AI-Assisted Code Generation

**Tools.** We used Claude Code (Anthropic) with the models Claude Fable 5.1 and Claude Opus 5.5. It helped with planning, writing code, drafting documentation and source research: reading statutes and papers, and checking quotes and locators. Commits written with it carry a `Co-Authored-By: Claude` line, so `git log` shows which ones. We didn't use GitHub Copilot in this repository.

**Terms.** Anthropic's consumer and commercial terms give the user Anthropic's rights, if any, in the outputs ([consumer terms](https://www.anthropic.com/legal/consumer-terms), [commercial terms](https://www.anthropic.com/legal/commercial-terms)). We license the code under Apache-2.0 and are responsible for it.

**Review.** We reviewed and tested all code in this repository, including the code written with AI help, and can explain it. The commit history says what each change did and why. The repository's Actions tab lists every CI run. Some commit messages cite "decision NNN". That refers to our planning log, which we keep outside this repository, and the message itself says what changed and why. More than 300 Python tests and 50 website tests run on every push. They recompute hand-worked examples, check that every assumption has a source, recompute every current-law strength and compare the website's arithmetic with the engine. The methods notes in `docs/methods/` explain every module in plain language.

**No language model runs inside the tool.** Every sentence the website shows about a result is a fixed template filled with the engine's numbers (`src/hre/model/drivers.py`). The engine, the website and the downloads make no call to any AI service.

# Pretrained Models, Weights, and Embeddings

None. The tool uses no pretrained model, weights, embeddings or model library.

| Model / asset | Source | License / terms | Restrictions |
| ------------- | ------ | --------------- | ------------ |
| none | | | |

# External APIs and Hosted Services

**To use the tool:** only a web host. GitHub Pages serves the public site, free for public repositories. The page is static. It sends nothing anywhere, sets no cookies and loads its fonts from its own folder. If Pages access lapsed, `make run` or `docker compose up` serves the same site from a copy of the repository.

**To rebuild the data** (not needed to use the tool or run the tests): the public download servers listed in [DATA_PROVENANCE.md](DATA_PROVENANCE.md). All are free and need no key or account. Any of them could move or change a file, so we record every download's URL and SHA-256 in `data/manifests/`. We don't use the Census Data API. It has required a key since May 2026, and every table the tool needs exists as a keyless bulk file.

**To develop:** GitHub (repository, Actions CI, CodeQL, Dependabot, the dependency graph), free for public repositories.

## Data terms that affect redistribution

Each dataset keeps its own terms, and the code licence doesn't change them. These datasets limit what we can publish:

| Dataset | Terms | How the tool complies |
|---|---|---|
| Utah Housing Unit Inventory (WFRC, MAG, UGRC) | Creative Commons Attribution 4.0 | County counts only, attributed on the data page and in the provenance |
| Maricopa County Assessor parcels; Pinal County TaxParcels | No licence stated (Maricopa: free to download, commercial resale needs a sublicence) | One count per county is used and published; no parcel row is downloaded or stored |
| NH Parcel Mosaic (NH DRA via GRANIT) | No licence stated; "estimation/planning purposes only" | Not used: the adapter stays disabled and New Hampshire uses the Census count of detached homes |
| Amtrak GTFS (Shore Line East stations) | No licence published | Station coordinates only; the feed file isn't committed or redistributed |
| CTtransit GTFS | Revocable right to use and redistribute; no trademarks | Station coordinates only |
| Census Bureau files | U.S. government works | "This product uses Census Bureau data but is neither endorsed nor certified by the Census Bureau." |

# Dependency Licenses

**The rule.** Every dependency, at run time or build time, must carry a permissive licence (MIT, ISC, BSD, Apache-2.0 or similar). We accept no copyleft licence (GPL, AGPL, LGPL, MPL, EUPL), with no exceptions. The SBOM is the source of truth. `tests/test_sbom.py` fails if the SBOM lists a package the lock files don't, misses one they do, or carries a licence outside the permissive list.

**Exceptions found and resolved.**

- **certifi (MPL-2.0)** is the certificate bundle the `requests` library depends on. Our licence review found it, so we removed `requests`. Downloads now use Python's standard library (`src/hre/data/net.py`) with the operating system's certificate store. We fetched the Census 2025 permit file and the Utah parcel count query again, and both match their recorded hashes and counts.
- **Vite 8** requires lightningcss (MPL-2.0). The website stays on Vite 7, and we told Dependabot to skip Vite's major versions.

**Notes on the table.** GitHub's SBOM reads et-xmlfile's licence as "0BSD AND BSD-3-Clause AND MIT AND Python-2.0". The package itself declares MIT. Python-2.0, like typing-extensions' Python-2.0.1, is the permissive PSF-style licence. numpy bundles code under 0BSD, MIT, Zlib and CC0-1.0, all permissive. The SBOM lists no licence for GitHub Actions. Each action's repository states MIT, and they run only on GitHub's CI machines. The SBOM also gives this project's own Python entry no licence, although `pyproject.toml` and `web/package.json` both declare Apache-2.0. `pypdf` (BSD-3-Clause) is the optional extra `law`. Only the quote check (`hre validate --law-quotes`) uses it. Its floor is 6.21.4, the first release with no published advisory when we added it.

**Cross-checks.** `uv run --with pip-licenses==5.5.5 pip-licenses` over the locked Python environment reports the same 23 packages with the same licences. The only exception was certifi, reported as MPL-2.0 before the fix. Each installed website package's own `package.json` licence field reads MIT (20), Apache-2.0 (2), ISC (1) or BSD-3-Clause (1). `web/scripts/licenses.test.mjs` checks all 94 lock-file entries for every platform on every push.

<!-- BEGIN generated:dependencies -->
| Package | Version | Licence (from the SBOM) | Where it is used |
|---|---|---|---|
| annotated-doc | 0.0.5 | MIT | runtime (engine and command line) |
| colorama | 0.4.6 | BSD-2-Clause AND BSD-3-Clause | runtime (engine and command line) |
| et-xmlfile | 2.0.0 | 0BSD AND BSD-3-Clause AND MIT AND Python-2.0 | runtime (engine and command line) |
| housing-reform-estimator | 0.1.0 | Apache-2.0 | this project |
| iniconfig | 2.3.1 | MIT | development only (tests, lint) |
| markdown-it-py | 4.2.0 | MIT | runtime (engine and command line) |
| mdurl | 0.1.2 | MIT | runtime (engine and command line) |
| mypy | 1.15.0 | MIT | development only (tests, lint) |
| mypy-extensions | 1.2.0 | MIT | development only (tests, lint) |
| numpy | 2.5.5 | BSD-3-Clause AND 0BSD AND MIT AND Zlib AND CC0-1.0 | runtime (engine and command line) |
| openpyxl | 3.1.5 | MIT | runtime (engine and command line) |
| packaging | 26.3 | Apache-2.0 OR BSD-2-Clause | development only (tests, lint) |
| pandas | 3.1.2 | BSD-3-Clause | optional extra `pipeline` |
| pluggy | 1.7.0 | MIT | development only (tests, lint) |
| pygments | 2.21.0 | BSD-2-Clause | runtime (engine and command line) |
| pypdf | 7.4.0 | BSD-3-Clause | optional extra `law` |
| pytest | 9.2.0 | MIT | development only (tests, lint) |
| python-dateutil | 4.0.0 | BSD-3-Clause | optional extra `pipeline` |
| pyyaml | 6.0.5 | MIT | runtime (engine and command line) |
| rich | 15.0.0 | MIT | runtime (engine and command line) |
| ruff | 0.17.7 | MIT | development only (tests, lint) |
| shellingham | 1.5.4 | ISC | runtime (engine and command line) |
| typer | 0.27.3 | MIT | runtime (engine and command line) |
| typing-extensions | 4.16.0 | Python-2.0.1 | development only (tests, lint) |
| tzdata | 2026.6 | Apache-2.0 | optional extra `pipeline` |
| react | 19.3.1 | MIT | website, served to the browser |
| react-dom | 19.3.1 | MIT | website, served to the browser |
| scheduler | 0.28.0 | MIT | website, served to the browser |
| @esbuild/* (26 platform builds; one is installed per machine) | 0.28.2 | MIT | website build only |
| @napi-rs/* (1 platform build) | 1.5.1 | MIT | website build only |
| @rollup/* (26 platform builds; one is installed per machine) | 4.67.4 | MIT | website build only |
| @types/estree | 1.0.10 | MIT | website build only |
| @types/node | 24.19.5 | MIT | website build only |
| @types/react | 19.3.4 | MIT | website build only |
| @types/react-dom | 19.3.0 | MIT | website build only |
| @typescript/* (20 platform builds; one is installed per machine) | 7.0.2 | Apache-2.0 | website build only |
| csstype | 3.2.3 | MIT | website build only |
| esbuild | 0.28.2 | MIT | website build only |
| fdir | 6.5.0 | MIT | website build only |
| fsevents | 2.3.3 | MIT | website build only |
| nanoid | 3.3.20 | MIT | website build only |
| picocolors | 1.1.1 | ISC | website build only |
| picomatch | 4.0.7 | MIT | website build only |
| postcss | 8.5.32 | MIT | website build only |
| rollup | 4.67.4 | MIT | website build only |
| source-map-js | 1.2.2 | BSD-3-Clause | website build only |
| tinyglobby | 0.2.17 | MIT | website build only |
| typescript | 7.0.2 | Apache-2.0 | website build only |
| undici-types | 7.24.6 | MIT | website build only |
| vite | 7.3.8 | MIT | website build only |
| actions/checkout | 3d3c42e5aac5ba805825da76410c181273ba90b1 | MIT (licence from the action's repository) | CI only (GitHub's machines); not shipped |
| actions/deploy-pages | 368f82528645a54fb793d4d04e342629a3f51346 | MIT (licence from the action's repository) | CI only (GitHub's machines); not shipped |
| actions/setup-node | 8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce | MIT (licence from the action's repository) | CI only (GitHub's machines); not shipped |
| actions/setup-python | 6d4fd22b20465ccc0f7354476588e8df7c9ca0e0 | MIT (licence from the action's repository) | CI only (GitHub's machines); not shipped |
| actions/upload-pages-artifact | fc324d3547104276b827a68afc52ff2a11cc49c9 | MIT (licence from the action's repository) | CI only (GitHub's machines); not shipped |
| astral-sh/setup-uv | 36300bab3f61b84e19f32b6bd26b7897f3c7e951 | MIT (licence from the action's repository) | CI only (GitHub's machines); not shipped |
| com.github.rmanacha/housing-reform-estimator | main | Apache-2.0 | this repository |

126 packages in docs/sbom/sbom.spdx.json (1 github, 6 githubactions, 94 npm, 25 pypi). Licences: MIT 90; Apache-2.0 24; BSD-3-Clause 4; ISC 2; 0BSD AND BSD-3-Clause AND MIT AND Python-2.0 1; Apache-2.0 OR BSD-2-Clause 1; BSD-2-Clause 1; BSD-2-Clause AND BSD-3-Clause 1; BSD-3-Clause AND 0BSD AND MIT AND Zlib AND CC0-1.0 1; Python-2.0.1 1. Every licence is permissive.
<!-- END generated:dependencies -->

**Fonts** (served with the website from `web/public/fonts/`, licence texts beside the files, SHA-256 in `manifest.json`):

| Asset | Licence | Use | Notes |
|---|---|---|---|
| Raleway (The Raleway Project Authors) | SIL Open Font License 1.1 | served font files | a font licence; bundling with any software is allowed |
| Asap Condensed (The Asap Project Authors) | SIL Open Font License 1.1 | served font file (Bold, the only weight the site uses) | a font licence; bundling with any software is allowed |

# Generated or Copied Code

**From the team's earlier prototype.** A team member built our earlier prototype on 2026-10-23, inside the Coding Period. Parts of the model started there: register entries, the ADU tier calibration, the 20-year backtest rule, the Seattle check and the parcel rules. We carried them into this repository with tests. They need no pre-existing open-source component declaration. We mark carried content where it lives: `ported_from: v2.0` in the register and the current-law files, and notes in the module docstrings of `src/hre/validation/backtest_baseline.py` and `src/hre/validation/calibrate_adu_tiers.py`.

**The organizers' starter template** (`theturnout/housing-challenge-starter-template`, Apache-2.0) supplied the initial repository layout, the document headings, the CI skeleton and the security guidance.

**The Community Solutions design system** (2026 brand refresh) gave us the website's color, spacing and type tokens and the props of 8 components. We rewrote them in TypeScript (`web/src/components/ds/`, `web/src/styles/tokens.css`) with the organization's permission. The site shows 2 of its brand assets with the organization's permission, cleared by Rishabh Manacha, Team Leader, on 2026-12-10. They are the Community Solutions wordmark in the header and a geometric motif. We committed both byte for byte under `web/public/brand/` with a manifest and a test. They are trademarks and brand assets of Community Solutions, outside the Apache-2.0 licence, under the terms in `NOTICE`. We use no photography, slogans or the commercial Biro Script typeface.

We wrote the rest of the code for this repository.
