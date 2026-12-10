# The site tour

Five stops on New Hampshire, about three minutes. This file is the source: `cd web && npm run content`
turns it into `web/src/content/tour.json`, which the site reads, and a test fails when the two differ.
Each stop is a heading in the form `## Title (`target`, page)`, where the target names an element on
that page (`data-tour="..."` in `web/src/`), followed by two or three sentences. A Markdown link in the
text opens another page and closes the tour. The stops follow the state page from top to bottom (a test
checks the order), then step down to the reform page and the Validation page. The tour explains how to
read the tool; it never argues for a reform, and the result sentences on the reform page stay the engine's.

## If nothing changes (`baseline`, explore)

The banner is the starting point: if New Hampshire's rules stay as they are, about 24,250 homes get
permitted over 2026-2030, the last three years averaged and carried forward. The range, 12,991 to 38,616,
is as wide as 35 years of history say it should be: in 80% of past five-year periods the actual total
landed inside a range this wide. It's a reading of history, with no probability attached.

## Which reform adds the most? (`compare`, explore)

Each bar is one reform's middle estimate of the homes it would add over 2026-2030, largest first; the thin
line runs from its low to its high end. The small line under the bars says where the order changes
between the low, middle and high assumption sets: a ranking that flips isn't one to repeat on its own.
"All five together" is less than the sum, because the reforms overlap.

## One line per reform (`reading`, explore)

Under each bar, one sentence says what the reform asks for and what New Hampshire already has: its ADU
law carries three of the four parts, so only the fourth would be new here. The chip "How we got this
number" opens the page behind the bar, with its arithmetic, the statute and the quotes.

## What's already law (`law`, scenario)

The tour opened the reform page at its law check. One line per benchmark part says whether it is in
New Hampshire law, then the limits of the reading, the statute's own words with a link, and the tag that
says who checked it: the team read the law, and no lawyer has checked the reading. Each part counts the
same; that is an assumption we chose.

## Every check, including the misses (`ledger`, validation)

This ledger lists every check we ran against real places, misses included. The Austin check was written down
and fingerprinted before the count was fetched: the model said 139 to 1,217 ADU permits a year, Austin issued
117, and the miss stays on the page. The [Methods and limits](#/methods?st=NH) page lists what the tool can't
tell you: which towns will build, prices or rents, or how likely any number is.
