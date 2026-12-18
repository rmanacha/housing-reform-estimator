# The site tour

Five stops on the chosen state (New Hampshire from the landing), about three minutes. This file is the source: `cd web && npm run content`
turns it into `web/src/content/tour.json`, which the site reads, and a test fails when the two differ.
Each stop is a heading in the form `## Title (`target`, page)`, where the target names an element on
that page (`data-tour="..."` in `web/src/`), followed by one to three sentences. A Markdown link in the
text, written without a state, opens that page on the reader's state and closes the tour. The stops follow the state page from top to bottom (a test
checks the order), then step down to the reform page and the Validation page. The tour explains how to
read the tool; it never argues for a reform, and the result sentences on the reform page stay the engine's.

## If nothing changes (`baseline`, explore)

We took the annual average of homes permitted in 2023–2025 and extended it over five years. The bars
show how many more homes could get permits if the rules change.

## Which reform adds the most? (`compare`, explore)

Which reform has the largest middle estimate? Check the high estimates to see whether the same reform
still leads.

## One line per reform (`reading`, explore)

'How we got this number' shows the calculation and the state law behind each estimate.

## What's already law (`law`, scenario)

Look for the provisions already in state law. The estimate reflects what would change if the full
proposal passed. You can check our interpretation against the linked statute.

## Every check, including the misses (`ledger`, validation)

We estimated that Austin would issue 139 to 1,217 ADU permits a year. The recorded average was 117 a
year from 2023 through 2025. [See how we tested the estimate](#/validation?at=austin-adu-2023-2025).
