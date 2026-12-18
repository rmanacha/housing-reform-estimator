# Reading lines

One plain sentence per reform, the same for every state, shown under the reform's bar on the state
page (`#/explore?st=XX`). The page follows it with a law clause written from the current-law
register ("New Hampshire law doesn't require this statewide today", "already has 3 of the 4 parts of this reform").
The line says what the reform asks for, in words an entry-level employee in any field can read; the
engine's own result sentences stay on the reform page, unchanged. After `main:` each line names the
reform's main part: the feature the engine's gate rule treats as the core
(`GATES` in `src/hre/current_law/schema.py`). Where a state has some parts but not that one, the
clause names it. `cd web && npm run content` turns
this file into `web/src/content/readings.json`, which the state page reads; a test fails when the
JSON is out of date, when a reform has no line or main part, or when either uses internal wording.

- **ADUs by right** (`adu`, main: requiring towns to allow an ADU on every lot with a house): A small second home on any house lot.
- **Missing middle** (`missing_middle`, main: requiring towns to allow more homes on lots zoned for one): Two to six homes on lots zoned for one.
- **Transit-oriented density** (`tod`, main: requiring towns to allow more homes near stations): Taller buildings near train and ferry stops.
- **No parking minimums** (`parking`, main: cutting or removing the parking new homes must have): No required parking spaces for new homes.
- **Fees cut in half** (`fees`, main: cutting total fees per home by half): Builder fees cut from $50,000 to $25,000 per home.
