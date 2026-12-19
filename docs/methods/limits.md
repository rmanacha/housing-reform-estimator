# What this tool cannot tell you

The plain-language limits shown on the website's Methods & Limits page. This file is the
source: `cd web && npm run content` turns it into `web/src/content/limits.json`. Each scenario
also carries its own limits in the results file (`limits[]`), shown on its Reform Detail page.
Each line is `- **Short title**: sentence`.

- **Which places will build**: Results are statewide totals built from county figures; the tool does not say which towns, neighborhoods or lots will see new homes.
- **How likely each number is**: For each reform, the low, middle and high estimates show what happens under different assumptions. The model doesn't assign a probability to any of them. The baseline's range is separate: it comes from past forecast errors.
- **A turn in the market**: The baseline range is fitted on history. It held in most past periods, but for forecasts made in 2005-2010, the bust, the actual total fell inside only 56% of the time, and a range drawn at the time would have missed almost every state in 2005-2008.
- **Local rules and local opposition**: The tool reads state law only. Local zoning, fee schedules, how fast towns issue permits and local opposition are not modeled, and a town can comply with a state law on paper while still slowing building.
- **Prices, rents and homelessness**: The tool estimates building permits. It does not estimate prices, rents, affordability, homelessness or who moves in.
- **Permits are not homes**: A permit is not a finished home; about 79 of every 100 apartment permits and nearly all house permits lead to a finished home. Where the page shows homes, it says how the conversion was made.
- **What the permit survey misses**: The Census survey misses homes built where permits aren't required and many conversions to ADUs. The ADU estimate comes from California's counts, which include garage and basement conversions, so it and the all-five total count some homes the baseline doesn't. In a 2021 survey of California ADU owners, 53% of ADUs were new detached buildings; if only those counted, the national ADU estimate would be about 73,600 instead of 138,914, but one state's survey can't set the national share.
- **The fee and parking high in slow-growing states**: The high end of the fee and parking estimates divides a long-run builder response by the state's housing growth since 2020, so it's larger where housing grew slowly: from 1.17 in Utah to 11.07 in Illinois, against 0.75 at the middle. A cap from the state's housing stock limits it in Hawaii, Illinois, New Jersey and Rhode Island.
- **Which reform leads**: Nationally, missing middle stops leading fees if the share of single-family lots zoned only for one home falls from 80% to about 76.2%. Where a state's two largest estimates are within 10% of each other, its page says a different local input could swap them.
- **After 2030**: Every estimate stops at five years; anything a reform produces after 2030 is outside it.
- **Two to six homes, as Portland built them**: The rate counts Portland's first year, when 269 of the 271 new homes were in buildings of two to four and 2 in a sixplex; places that build more six-home buildings could add more.
- **Reforms together**: The combined package is an illustration. No study has measured the five reforms passed together, so the overlaps are removed by rules the team set, and no evidence sets their size.
- **Bus rapid transit**: Only rail, streetcar and ferry stops count for transit-oriented density, because the national stop map cannot identify bus rapid transit.
- **Small numbers**: Increments of a few dozen permits are within the uncertainty of the inputs; read them as "about zero".
- **The data's date**: Every figure reflects the data releases listed on the Assumptions & Data page (for example, permits through 2025 and the 2020-2024 American Community Survey).
