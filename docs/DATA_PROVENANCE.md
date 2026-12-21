# Data Provenance

This page lists every dataset Housing Reform Estimator uses: where it comes from,
which release we hold, its terms, what we did to it and what it can't tell you.
The code licence (Apache-2.0) does not relicense any of this data. Each row
carries its own terms. We commit no raw data. `data/manifests/<source>.json`
records the URL, SHA-256, size, fetch time and vintage of every file we
downloaded, and `hre fetch` reproduces the download (see `data/README.md`).

We accessed every row on **2026-11-03** (first full fetch), unless noted.
Every source is a public download that needs no API key or account.

# Dataset Inventory

| Dataset | Source | Version / vintage | Access date | License / terms | Category |
| ------- | ------ | ----------------- | ----------- | --------------- | -------- |
| Building Permits Survey, county and state annual files | U.S. Census Bureau, `https://www2.census.gov/econ/bps/County/co{YYYY}a.txt` and `.../State/st{YYYY}a.txt` | county 2016-2025, state 1980-2025 (2025 posted 2026-05-14) | 2026-11-03 | U.S. government work, public domain; no licence statement published | public |
| American Community Survey 5-year, table-based summary files B01003 (population, current-law coverage thresholds only), B25001, B25002, B25003, B25024, B25064, B25077 and the geography file | U.S. Census Bureau, `https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-{table}.dat` | 2020-2024 (2024 release) | 2026-11-03 | public domain; catalog entry tagged CC0 1.0 | public |
| Population Estimates, housing units by county | U.S. Census Bureau, `https://www2.census.gov/programs-surveys/popest/tables/2020-2025/housing/totals/CO-EST2025-HU.xlsx` | Vintage 2025 (July 1 2020 to July 1 2025) | 2026-11-03 | public domain | public |
| New Residential Construction, annual units authorized and completed (United States, by units in structure) | U.S. Census Bureau, `https://www.census.gov/construction/nrc/xls/permits_cust.xlsx`, `comps_permits_cust.xlsx`, `comps_cust.xlsx` | annual series through 2025 | 2026-11-03 | public domain | public |
| Address Count Listing Files (block-level housing-unit counts from the Master Address File) | U.S. Census Bureau, `https://www2.census.gov/geo/pvs/addcountlisting/{year}/{FIPS}_{State}_AddressBlockCountList_{mmyyyy}.txt` | 062022, 072023, 122023, 072024, 122024, 072025, 122025, 072026 | 2026-11-03 | public domain | public |
| 2020 centers of population by block group | U.S. Census Bureau, `https://www2.census.gov/geo/docs/reference/cenpop2020/blkgrp/CenPop2020_Mean_BG{SS}.txt` | 2020 Census | 2026-11-03 | public domain | public |
| Connecticut 2022 county subdivisions to 2020 block groups (relationship file) | U.S. Census Bureau, `https://www2.census.gov/geo/docs/maps-data/data/rel2022/acs22_cousub22_blkgrp20_st09.txt` | ACS 2022 relationship files (2022 towns, 2020 block groups) | 2026-11-03 | public domain | public |
| Gazetteer, counties and places | U.S. Census Bureau, `https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_counties_national.zip` and `.../2025_Gaz_place_national.zip` (place land area, used only for the near-downtown upper bound in current-law coverage) | 2025 | 2026-11-03 | public domain | public |
| Core-based statistical area delineation | OMB Bulletin 23-01 via Census, `https://www2.census.gov/programs-surveys/metro-micro/geographies/reference-files/2023/delineation-files/list1_2023.xlsx` | July 2023 | 2026-11-03 | public domain | public |
| National Transit Map, stops | Bureau of Transportation Statistics (NTAD), `https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_National_Transit_Map_Stops/FeatureServer/0` | feeds compiled September 2026 (per-stop `download_date` in the manifest) | 2026-11-03 | public domain for 1,237 of 1,239 agency feeds, CC-BY-3.0 US for 2; attribution to BTS/NTAD | public |
| CTrail Hartford Line GTFS (stations only) | Connecticut DOT, `https://ctrides.com/hlgtfs.zip` (linked from `https://www.cttransit.com/about/developers`) | feed current on the fetch date (service 2026-10-05 to 2027-10-04) | 2026-11-03 | CTtransit GTFS Data Terms of Use: non-exclusive, limited, revocable right to use, reproduce and redistribute; no CTtransit trademarks; as is | public (state) |
| Amtrak GTFS, Shore Line East stations only (agency 1230) | Amtrak, `https://content.amtrak.com/content/gtfs/GTFS.zip` (named by CTtransit as the current Shore Line East feed) | feed current on the fetch date (service 2026-11-04 to 2027-11-01) | 2026-11-03 | no licence or terms published for the feed; only station coordinates are used and the file is not redistributed | public (federal corporation) |
| National Transit Database, annual service by mode | U.S. DOT, `https://data.transportation.gov/resource/wwdp-t4re.json` | report year 2024 | 2026-11-03 | public domain | public |
| National Zoning and Land Use Database (NZLUD), metro and municipal tables | Mleczko and Desmond, `https://github.com/mtmleczko/nzlud` (`nzlud_msa.csv`, `nzlud_muni.csv`) | 2019-2022 survey, repository main branch | 2026-11-03 | MIT | third-party (academic) |
| Housing Element Annual Progress Report, Table A2 | California HCD via data.ca.gov, `https://publish.data.ca.gov/dataset/81b0841f-2802-403e-b48e-2ef4b751f77c/resource/fe505d9b-8c36-42ba-ba30-08bc4f34e022/download/tablea2.csv` | resource last modified 2026-10-30 (report years 2018-2025) | 2026-11-03 | data.ca.gov shows "License not specified"; HCD's APR data page states the data are public with no restrictions on use; provenance retained | public (state) |
| Utah Housing Unit Inventory (parcel adapter, counts only) | Wasatch Front Regional Council, Mountainland Association of Governments, Utah Geospatial Resource Center, `https://services1.arcgis.com/99lidPhWCzftIe9K/ArcGIS/rest/services/HousingUnitInventory/FeatureServer/0` (one grouped count query; manifest `ut_hui`) | live service as fetched | 2026-11-03 | Creative Commons Attribution 4.0 International (stated on the ArcGIS item); attribution WFRC, MAG, UGRC | public (regional) |
| Maricopa County Assessor parcels (parcel adapter, county total only) | Maricopa County Assessor's Office, `https://gis.mcassessor.maricopa.gov/arcgis/rest/services/Parcels/MapServer/0?f=json` (one distinct-count query; manifest `az_assessors`) | live service as fetched | 2026-11-03 | no licence stated; the data page says files are free to download, which is not a licence, and commercial resale needs a sublicence; only the county total is used | public (county) |
| Pinal County TaxParcels (parcel adapter, county total only) | Pinal County GIS, `https://gis.pinal.gov/mapping/rest/services/TaxParcels/FeatureServer/3?f=json` (one distinct-count query; manifest `az_assessors`) | live service as fetched | 2026-11-03 | no licence stated; disclaimer only; only the county total is used | public (county) |
| NH Parcel Mosaic CAMA table (parcel adapter, **disabled**) | NH Department of Revenue Administration via NH GRANIT, `https://nhgeodata.unh.edu/nhgeodata/rest/services/CAD/ParcelMosaic/MapServer/3` | not fetched | n/a | no licence stated; "estimation/planning purposes only", so the source is not used (`docs/methods/adapters.md`) | public (state), not used |
| State statutes and session laws (current-law register) | official legislature and code sites cited in each `src/hre/current_law/{ST}.yaml` (quotes checked by `hre validate --law-quotes`; pages cached under `data/raw/law_pages/`, never committed) | as of each file's access date | 2026-11-03 to 2026-12-12 (each source's own date in its file) | government edicts, not subject to copyright; HCD's ADU Handbook (California) and the DC Office of Zoning's compilation are official agency publications | public |
| City of Austin, Issued Construction Permits (frozen ADU holdout, counts only) | City of Austin, `https://data.austintexas.gov/resource/3syk-w9eu.json` (SoQL grouped counts by year; `validation/austin_adu_2023_2025/`) | dataset as of the fetch | 2026-11-04 | Public Domain U.S. Government (stated on the dataset) | public (city) |
| Synthetic demo state `ZZ` | this repository, `scripts/make_sample_zz.py` | n/a | n/a | Apache-2.0 (invented numbers, no real place) | team-created |

The National Transit Database only flags rail agencies that have no stop on the map.

# Cleaning and Preparation

Every step is code in `src/hre/data/` (one module per source) and
`src/hre/build/build_state_inputs.py`. The output is `data/processed/{ST}.json`
(fields in `docs/methods/schema.md`). We keep geographic codes as zero-padded
strings throughout, and every join uses FIPS or GEOID. The one exception
is the PEP spreadsheet, which has no codes, so we join it by accent-stripped name.

**Building Permits Survey.** We skip the two header rows and the blank row. We
use the "estimates with imputation" block (reported plus the Census imputation
for non-responding places). We keep units for 1, 2, 3-4 and 5+ unit structures
and drop buildings and valuation. For each county we compute the share of units
in 5+ buildings over the latest five years. **Connecticut**: BPS reported the
eight legacy counties through 2022 and the nine planning regions from 2023. For
2016-2022 we allocate the statewide legacy total, by structure type, to each
planning region in proportion to its share of the 2023-2025 statewide total.
The rounding remainder goes to the largest region, and the county notes say so.
When a county has no row in a year (no permit-issuing place reported), we
record it as missing, with a note.

**ACS.** We stream files line by line and keep only rows for the requested state
and summary level (county, block group; places for California). Jam values
(negative sentinels for "not available") become null. Units in structure:
detached, attached, 2 to 4 (columns 4 and 5 summed), 5 or more (columns 6 to 9
summed), mobile. We don't store boats, RVs and vans, or margins of error.

**PEP.** Rows with a leading dot are counties. We keep the April 1 2020
estimates base under the key `2020-04` (input schema version 3, for the "net
change since April 2020" cross-check) beside the July 1 estimates for 2020 to 2025.

**Address Count Listing Files.** We sum blocks to counties for each vintage
and normalise the header (the 2026 file uses underscores; the 2022 file has
extra group-quarters columns). "Known Limitations" covers the doubling we found
and the decision it forced.

**Centers of population.** We join the four code columns into a 12-digit
block-group GEOID and keep latitude, longitude and 2020 population.

**Connecticut block groups.** The 2020 centers of population carry Connecticut's
eight legacy county codes (09001-09015). The 2025 Gazetteer and the ACS 2020-2024
use the nine planning regions that replaced them in 2022 (09110-09190). Without a
recode, the county join drops every Connecticut block group. The Census
relationship file `acs22_cousub22_blkgrp20_st09.txt` lists each piece of a 2020
block group that falls in a 2022 town, with its land and water area. A town's
GEOID starts with its planning region's county code. Tract and block-group codes
did not change in 2022. So a block group's new GEOID is the planning-region code
followed by its old tract and block group (09013 528100 1 becomes 09110 528100 1),
which is how the ACS 2020-2024 names it. Three of the 2,716 block groups lie in
two regions. Each goes to the region holding more of its land, and water area
breaks the tie for the two water-only block groups in Long Island Sound. All
2,716 recoded GEOIDs match an ACS 2020-2024 block-group row. Code:
`src/hre/data/fetch_ct_crosswalk.py`, applied in `build_state_inputs.py`.

**Transit.** We save every stop in a bounding box 1.5 degrees around the state's
county internal points. At build time a stop is "major" when its GTFS route
types include 0 (tram, streetcar, light rail), 1 (subway), 2 (rail) or 4
(ferry) and its location type is a stop, platform or station. We drop
entrances, nodes and boarding areas. Distance from each block group's center of
population to the nearest major stop is the haversine great-circle distance in
statute miles. Method and limits: `docs/methods/transit.md`.

**Rail stops the National Transit Map lacks.** The map has no feed for
Connecticut's CTrail Hartford Line or Shore Line East. So for Connecticut the
build adds the stations those lines' trips serve, from the operators' own GTFS
feeds: 9 Hartford Line stations from CTDOT's feed and 11 Shore Line East
stations from Amtrak's feed, where Shore Line East is agency 1230. Code:
`src/hre/data/fetch_rail_supplement.py`, with one manifest per feed
(`gtfs_ct_hartford_line.json`, `gtfs_amtrak.json`). CTDOT's feed also lists
Shore Line East stops, but with no trips, the bus route type and station names
attached to the wrong points. That's why we use Amtrak's feed for that line.

**OMB delineation.** We map each county to its CBSA. `metro_role` is "central"
or "outlying" only inside metropolitan statistical areas; micropolitan counties
get "none".

**NZLUD.** We attach metro values (`parking_median`, `parking_mode`, `adu`,
`min_lot_size`, `responses`) to each county by its CBSA code. NZLUD uses 2010
CBSA codes. Codes that changed by 2023 don't match, and the state notes list
them. The metro file has no multifamily-share column.

**HCD Table A2 (California ADUs).** We use only rows with `UNIT_CAT == "ADU"`,
and only the aggregate columns (entitlements, building permits, certificates of
occupancy, the data dictionary's "Number of Units Issued Certificates of
Occupancy"). Street addresses and coordinates stay in the raw cache and never
enter an output. A project is re-reported in every year it has activity, often
at the same stage (9 to 23 percent of ADU rows per year repeat an earlier row).
Our **de-duplication rule**:

1. Project key = (jurisdiction, APN) when an APN is present; otherwise
   (jurisdiction, local tracking id); otherwise (jurisdiction, street address).
   We keep rows with none of the three as unique.
2. Within one report year, rows with the same key are summed (two ADUs on one
   lot are two units).
3. Across years, each key counts its entitlement units once (first report year
   with entitlements > 0), its permit units once (first year with permits > 0)
   and its completion units once (first year with completions > 0). We drop
   later repeats.

Effect on the statewide series (this vintage; raw = summed by report year):

| Report year | Permitted, raw | Permitted, de-duplicated | Completed, raw | Completed, de-duplicated |
|---|---|---|---|---|
| 2018 | 9,008 | 9,008 | 3,316 | 3,316 |
| 2019 | 15,086 | 13,100 | 6,428 | 6,357 |
| 2020 | 16,041 | 12,957 | 8,601 | 8,221 |
| 2021 | 24,640 | 20,731 | 10,806 | 10,304 |
| 2022 | 31,805 | 25,294 | 15,000 | 13,842 |
| 2023 | 35,720 | 27,749 | 18,548 | 17,532 |
| 2024 | 39,074 | 29,647 | 21,470 | 20,017 |
| 2025 | 41,973 | 31,228 | 24,416 | 22,526 |

HCD's own ADU handbook reports 30,354 ADU permits for 2024. Our de-duplicated
figure is 2.3 percent below it, and the raw figure is 29 percent above it. The
2025 report year is provisional because jurisdictions revise. The output
`data/processed/CA_hcd_adu.json` carries both series per jurisdiction-year.

**New Residential Construction.** We read only the `Annual` sheet's United States
columns (thousands of units; `(NA)` becomes missing). Completions per permit =
cumulative completions ÷ cumulative permits over 1995-2024 and 2010-2024. We use
completions in permit-issuing areas so both sides cover the same places as our
BPS baseline, and report all-area completions beside them. We show the 2-4 unit
completion series but don't use it. The Survey of Construction reclassifies
townhouses that permit offices filed as multifamily into one-unit structures
(Census, "Data Relationships between Permits, Starts, and Completions"). Output:
`docs/evidence/completions_per_permit.md` and three register entries (`hre validate --nrc`).

# Known Limitations

**Address Count Listing Files read double from July 2023 on.** We checked every
state on 2026-11-03. In the June 2022 file, the published
`TOTAL HOUSING UNITS` column equals the 2020 Census housing-unit count (New Hampshire
638,795). From the July 2023 file on, it sums to roughly twice the state's
housing stock (New Hampshire 1,295,974 in July 2023 and 1,334,294 in July
2026, against Census Population Estimates of 653,193 and about 667,000). For
every state and vintage, we computed the ratio of the published total to the
PEP housing-unit estimate for the same date (July files exact; December files
interpolated; July 2026 extrapolated one year beyond PEP). We set the rule
before computing any ratio: store the series divided by two only if every
state's ratio from July 2023 on is 2.0 ± 0.05; otherwise store nothing.
Result: the ratio varies around 2.0. It starts well below 2
in fast-growing states and rises toward 2.0 by 2026 (Utah 1.894 in July 2023,
2.001 in July 2026; Arizona 1.938 to 1.991; New Hampshire 1.984 to 2.001;
California 1.970 to 1.993). Across all 50 states and DC, 37 pass the band and
14 do not. The July 2023 ratio runs from 1.894 (Utah) to 2.013 (West Virginia),
and by July 2026 from 1.979 (South Dakota) to 2.110 (DC): low where
housing grows fastest and above 2 where it grows slowest. The June 2022 file
matches the 2020 Census count in every state (ratio 0.94 to 1.00 against the
2022 estimate). A halved series that lags the estimated stock by up to five
percent and then catches up would overstate recent growth exactly where growth
is fastest. So **the series is excluded from `data/processed/{ST}.json` for
every state** (`address_units` is empty and the state notes say why). The full
ratio tables are in `docs/evidence/aclf_ratio_check.md` (NH, UT, AZ, CA) and
`docs/evidence/aclf_ratio_check_all_states.md`, and `make validate-aclf` reruns
the check. The July 2023 and July 2024 files also exclude transitory units. If
the Census Bureau documents the change in what the column counts, we can
revisit the decision by rerunning the check and setting `SERIES_APPROVED` in
`src/hre/data/fetch_aclf.py`.

**Permits are not homes.** BPS counts units authorised by permits. Some are
never built, and conversions and many ADUs are never permitted as new units.
We exclude non-permit areas (under one percent of units nationally, more in
some states). Non-respondents are imputed. Names are truncated to 30
characters, so joins use FIPS.

**Connecticut's 2023 geography change** (above) means its 2016-2022 county
permits are allocated from the statewide total.

**ACS block-group estimates carry large margins of error.** We use them only
as sums over many block groups (homes within half a mile of a major stop).
Block groups are 2020 geography, and the 2020-2024 ACS uses the same geography.
For New Hampshire, Utah and Connecticut (after the planning-region recode
above), every center-of-population block group has an ACS row.

**Block-group land area is not available** without the TIGER shapefiles, which
we chose not to download (no estimate needs them). `land_sqmi` is null for
block groups and present for counties.

**Transit:** GTFS can't identify bus rapid transit, so we don't count it.
Service frequency is unknown, and only stops in current feeds appear.
Details in `docs/methods/transit.md`.

**NZLUD** is a natural-language extraction from zoning codes. It is thin
outside the 2006 Wharton survey metros, keyed by 2010 CBSA codes, and has no
multifamily share at the metro level.

**PEP housing-unit estimates are built partly from building permits**, so they
aren't independent of BPS. We use them only as stock denominators and as the
reference in the address-count check.

**HCD Table A2** is self-reported by jurisdictions, and the latest report year
is provisional. Counties and cities are separate jurisdictions, so Los Angeles
County covers only the unincorporated area.

# Restricted, Sensitive, or Personal Data

**No personal data is used, stored or published.** No dataset the tool uses is
restricted or confidential, and none needed permission beyond its public terms.
The processed files hold county and block-group totals from published Census
tables. We only ever sum block-group figures over many block groups, so no
small cell is shown. HCD Table A2 lists projects with street addresses and
coordinates. Only jurisdiction-year sums of ADU units leave the raw cache, and
we never commit the raw file.

The parcel adapters (`docs/methods/adapters.md`) never download parcel
rows. The Utah, Maricopa and Pinal services, and New Hampshire's CAMA table,
carry owner names and mailing or street addresses. Each adapter sends one count
query (grouped or distinct counts computed by the server) that names none of
those fields, and writes only the resulting county totals
(`data/processed/{st}_parcels_summary.json`). Austin's permit dataset lists
applicants and contractors. Our frozen holdout asked only for counts by year.

# Excluded Sources

Downloaded and then excluded on quality grounds:

- **Census Address Count Listing Files** (block-level housing-unit counts): from
  July 2023 on, the published total sums to about 2 times each state's housing
  stock. The ratio ranges from 1.89 in Utah to 2.11 in DC, so halving can't
  repair the series. We excluded it for every state. `make validate-aclf`
  reruns the check, and the tables are in
  `docs/evidence/aclf_ratio_check_all_states.md`. Census housing-unit estimates
  take its place as the cross-check beside the baseline.

Considered and rejected on licence or access grounds:

- **National Zoning Atlas**: terms bar downloading, reproduction and
  scraping, and bulk data is sold. Replaced by NZLUD (MIT).
- **HUD aggregated USPS vacancy data**: registered users only ("proprietary
  USPS data"). Replaced by ACS vacancy tables.
- **Transitland API**: non-commercial licence and quotas. Replaced by the
  National Transit Map.
- **Legacy Microsoft building footprints**: ODbL (share-alike). Not needed.
- **Tennessee statewide parcels**: automated downloads prohibited.
- **Wharton Residential Land Use Regulation Index 2018**: no stated terms, so
  not redistributed.
- **Impact-fee schedules**: no open national dataset. Fees are a
  user-supplied parameter with a documented default (the challenge's $50,000 a
  home) and a variant with the national average fee.
- **Census API**: has required a key since May 2026. Every table we need exists
  as a keyless bulk file, so we skip the API.
