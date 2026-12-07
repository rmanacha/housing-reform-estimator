# Benchmark features

One line per feature id in the current-law register (`src/hre/current_law/`), across the five
reforms. The label describes what the benchmark reform asks of a state, never what a state's law
does ("No added parking", not "Washington still requires parking"); the text after the colon is
the challenge handbook's requirement. `cd web && npm run content` turns this file into
`web/src/content/features.json`, which the law-check checklist reads; a test fails when the JSON
is out of date, when a feature id in the bundle has no line here, or when the lines marked `core`
differ from the engine's gate features (the feature whose absence sets the whole reform's strength
to 0).

## ADUs by right

- **One ADU per lot** (`adu_per_lot`, core): Allow one ADU on a parcel with an existing single-family building.
- **Detached and attached ADUs** (`adu_forms`): Allow detached and semi-detached ADUs.
- **At least 600 square feet** (`adu_size`): Allow ADUs of at least 600 square feet.
- **No added parking** (`adu_parking`): Require no added parking for the ADU.

## Missing middle

- **Single-family lots included** (`mm_parcels`, core): Apply the reform to parcels currently limited to single-family use.
- **Two to six homes per lot** (`mm_units`): Allow two to six homes on each affected parcel.
- **Up to three stories** (`mm_height`): Allow buildings of up to three stories.
- **Setbacks and lot coverage fit** (`mm_envelope`): Setbacks and lot coverage do not prevent two to six homes.

## Transit-oriented density

- **More density near major stops** (`tod_density`, core): Increase permitted height, floor area ratio, or both near major transit stops.
- **Major stops defined** (`tod_geography`): Define major transit stops and justify the distance.
- **Less parking near transit** (`tod_parking`): Parking requirements near transit reduced or removed.

## No parking minimums

- **Minimums cut or removed** (`parking_minimum`, core): Reduce or remove parking minimums for new residential development.
- **Parking built without a mandate** (`parking_provision`): How much parking builders provide without a mandate.

## Fees cut in half

- **$50,000 in fees per home** (`fees_level`): Total fees of $50,000 per home for the comparison.
- **Fees cut by half** (`fees_cut`, core): Reduce total fees by 50%.
- **All fee categories** (`fees_categories`): Planning, environmental review, building and impact fees.
