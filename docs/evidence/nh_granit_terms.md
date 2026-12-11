# NH GRANIT Parcel Mosaic: may we publish county counts?

Status (2026-12-11): **Not sent; the parcel source is not used. New Hampshire uses the Census count of detached homes.**
The draft below is kept as a record of what would have been asked.

## What the request would have asked

The New Hampshire adapter (`src/hre/adapters/nh.py`) would count parcels coded "11 Single Family
Home" in the Parcel Mosaic CAMA table, one total per county, using a grouped count query that
returns ten numbers and no parcel rows. The table carries a `Name` field and street addresses; the
query never requests them and nothing is written to disk but the ten counts.

The service states no licence. Its only terms are a disclaimer: the data "are for
estimation/planning purposes only and are not intended for legal use" (service item description,
`https://nhgeodata.unh.edu/nhgeodata/rest/services/CAD/ParcelMosaic/MapServer`; copyright text
"NHDRA, Axiomatic, Inc."). Publishing derived county counts in a public repository may or may not
be within that. The data belong to the NH Department of Revenue Administration; GRANIT serves them.

## The draft email (not sent)

To: the GRANIT contact on https://granit.unh.edu (Contact page). Cc nobody.
Subject: Parcel Mosaic: publishing county-level counts of single-family parcels

> Hi,
>
> I'm building Housing Reform Estimator, an open-source tool that estimates how state housing reforms
> would change home building (https://github.com/rmanacha/housing-reform-estimator, Apache-2.0). It's our
> team's entry in the Housing Data and Technology Innovation Challenge.
>
> We'd like to use the NH Parcel Mosaic CAMA table for one number per county: the count of
> parcels with state land use code 11 (Single Family Home). We'd get it with a grouped count query
> on the service, so we never download parcel records, owner names or addresses. The ten county
> counts would be published in our repository and on the tool's website, with GRANIT and the
> Department of Revenue Administration credited as the source.
>
> Is that use OK under the Parcel Mosaic's terms? If it needs a different credit line, or the
> Department of Revenue Administration's permission, just let me know who to ask.
>
> Thanks so much,
> Rishabh Manacha
> Community Solutions

## Reply

None: the email was not sent.

## What this means for the tool

The adapter stays disabled (`enabled: false` in `src/hre/adapters/rules/nh.yaml`), and New
Hampshire keeps the ACS detached count in every county; `docs/methods/adapters.md` says why. If
someone sends the request later and the answer is yes: set `enabled: true`, run
`uv run hre build --state NH`, and the 30% tolerance rule decides county by county.
