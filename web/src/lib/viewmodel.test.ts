import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cardLimitations, chartMax, contributionText, feeRevenueText, sameAsLastYear, surveyFee, equalWeightsText, FEATURE_STATUS, featureStatusText, feeLine, humanReviewText, lawCheckLead, lawClause, lawHeadline, feeNote, overlapShows, rangeText, rankIncrements, rankViews, readingNote, registerLookup, plainSummary, yoursText, scenarioView, yearsNote } from './viewmodel.ts';
import { SCENARIOS, type LawScenario, type Registers, type Results } from '../types/results.ts';
import type { Settings } from './route.ts';

const DIR = fileURLToPath(new URL('../../public/results/', import.meta.url));
const NH = JSON.parse(readFileSync(`${DIR}NH.json`, 'utf8')) as Results;
const WA = JSON.parse(readFileSync(`${DIR}WA.json`, 'utf8')) as Results;
const AL = JSON.parse(readFileSync(`${DIR}AL.json`, 'utf8')) as Results;
const OH = JSON.parse(readFileSync(`${DIR}OH.json`, 'utf8')) as Results;
const PA = JSON.parse(readFileSync(`${DIR}PA.json`, 'utf8')) as Results;
const IA = JSON.parse(readFileSync(`${DIR}IA.json`, 'utf8')) as Results;
const KS = JSON.parse(readFileSync(`${DIR}KS.json`, 'utf8')) as Results;
const REGISTERS = JSON.parse(readFileSync(`${DIR}registers.json`, 'utf8')) as Registers;
const REG = registerLookup(REGISTERS.assumptions);
const YEARS = [2026, 2027, 2028, 2029, 2030];

test('register default: increment, total and homes come straight from the results file', () => {
  const v = scenarioView(NH, 'adu', REG, {}, { kind: 'register_default' });
  assert.deepEqual(v.increment, NH.scenarios.adu.increment.estimate);
  assert.equal(v.total.mid, NH.baseline.state.mid + NH.scenarios.adu.increment.estimate.mid);
  assert.ok(Math.abs(v.homes.mid - NH.scenarios.adu.increment.completed_homes_equivalent.mid) < 1e-9);
  assert.equal(v.status, 'register_default');
  assert.equal(v.share, 0.25);
});

test('a user case reads that case from the file', () => {
  const v = scenarioView(NH, 'fees', REG, {}, { kind: 'eligible', share: 50, delay: 1 });
  assert.deepEqual(v.increment, NH.scenarios.fees.cases.eligible_50_delay_1.estimate_permits);
  assert.equal(v.status, 'user_case');
  assert.equal(v.delay, 1);
});

test('the package is less than the sum only where the overlap reaches one permit: Ohio yes, Iowa no', () => {
  assert.equal(overlapShows(OH.combined!), true);
  assert.equal(overlapShows(IA.combined!), false);
});

test("the state page ranks on the reader's value: Kansas with a $13,627 fee ranks missing middle first", () => {
  const views = (settings = {}) => SCENARIOS.map((n) => scenarioView(KS, n, REG, settings, { kind: 'register_default' }));
  assert.equal(rankViews(views(), 0.1).order[0], 'fees');
  assert.equal(rankViews(views({ total_fee_per_unit: { value: 13627 } }), 0.1).order[0], 'missing_middle');
});

test("when the page can't compute a reader's change for some reform, it ranks nothing and names those still at their defaults", () => {
  // Alabama, price ratio 1 and demand response -0.30: the engine puts missing middle (3,839) just ahead of fees (3,831)
  const settings = { new_home_price_ratio: { value: 1 }, demand_elasticity: { value: -0.3 } };
  const views = SCENARIOS.map((n) => scenarioView(AL, n, REG, settings, { kind: 'register_default' }));
  const published = rankIncrements(SCENARIOS.map((n) => ({ name: n, increment: AL.scenarios[n].increment.estimate })));
  const { order, lead } = rankViews(views, 0.1);
  assert.deepEqual(order, published.order);
  assert.equal(
    lead,
    "This page can't compute your changes for No parking minimums and Fees cut in half, so those bars still show the default values. The bars keep the default order and no reform is named the largest.",
  );
});

test("a chart's scale runs to its largest high end or reader's value; compare mode takes the larger of the two states'", () => {
  const views = (r: Results, settings: Settings = {}) => SCENARIOS.map((n) => scenarioView(r, n, REG, settings, { kind: 'register_default' }));
  const highs = (r: Results) => Math.max(...SCENARIOS.map((n) => r.scenarios[n].increment.estimate.high));
  assert.equal(chartMax(views(OH)), highs(OH));
  assert.equal(chartMax(views(OH), views(PA)), Math.max(highs(OH), highs(PA)));
  const big = views(OH, { total_fee_per_unit: { value: 500000 } }); // ten times the fee: the reader's middle passes every high end
  assert.equal(chartMax(big), big.find((v) => v.name === 'fees')!.adjusted.value);
});

test('once a setting moves a bar, its range is labeled as the published one', () => {
  const fees = (settings = {}) => scenarioView(OH, 'fees', REG, settings, { kind: 'register_default' });
  assert.match(rangeText(fees({ total_fee_per_unit: { value: 13627 } })), /^published range 0 to \d/);
  assert.match(rangeText(fees()), /^0 to \d/);
  assert.match(rangeText(scenarioView(OH, 'adu', REG, { total_fee_per_unit: { value: 13627 } }, { kind: 'register_default' })), /^\d[\d,]* to /);
});

test("the fees row names the fee and cut the bar shows (the reader's when it shows theirs) and the 2019 survey's average from the register", () => {
  const line = (settings: Settings) => feeLine(scenarioView(OH, 'fees', REG, settings, { kind: 'register_default' }), REG, settings);
  const rest = ' We use that starting fee for every state. The estimate depends most on how many more homes builders would plan at the lower cost. For comparison, impact fees alone averaged $13,627 per home where towns charged them in 2019 (Duncan Associates\' national survey).';
  assert.equal(line({ total_fee_per_unit: { value: 13627 } }), `Suppose fees fell from $13,627 to $6,814 per home.${rest}`);
  assert.equal(line({ fee_cut_share: { value: 0.25 } }), `Suppose fees fell from $50,000 to $37,500 per home.${rest}`);
  assert.equal(line({}), `Suppose fees fell from $50,000 to $25,000 per home.${rest}`);
  assert.equal(line({ total_fee_per_unit: { value: -5000 } }), `Suppose fees fell from $50,000 to $25,000 per home.${rest}`); // not computed, so the bar and its line stay published
  assert.equal(feeLine(scenarioView(OH, 'adu', REG, {}, { kind: 'register_default' }), REG, {}), null);
});

test('the ranking orders the reforms by their middle, largest first', () => {
  const { order } = rankIncrements([
    { name: 'adu', increment: { low: 40, mid: 277, high: 1556 } },
    { name: 'fees', increment: { low: 0, mid: 934, high: 3535 } },
    { name: 'parking', increment: { low: 0, mid: 157, high: 596 } },
  ]);
  assert.deepEqual(order, ['fees', 'adu', 'parking']);
});

test('the state page law clause takes one of seven branches: no file, nothing in law, parts without the main one, every part statewide, every part but not all in force, parts statewide, parts in a share of the state', () => {
  const cl = REGISTERS.current_law;
  assert.equal(lawClause(undefined, 'Washington'), 'Not checked: the estimate assumes none of this is law yet.');
  assert.equal(lawClause(cl.IN.scenarios.adu!, 'Indiana'), "Indiana law doesn't require this statewide today.");
  assert.equal(lawClause(cl.UT.scenarios.tod!, 'Utah', 'requiring towns to allow more homes near stations'), 'Utah has 1 of the 3 parts of this reform, but not the main one: requiring towns to allow more homes near stations. So the estimate counts none of it as in place.');
  assert.equal(lawClause(cl.CA.scenarios.adu!, 'California'), 'California already has all 4 parts of this reform, so none of it would be new.');
  assert.equal(lawClause(cl.NH.scenarios.adu!, 'New Hampshire'), 'New Hampshire already has 3 of the 4 parts of this reform, so only the rest counts.');
  assert.equal(lawClause(cl.MD.scenarios.tod!, 'Maryland'), 'Maryland already has all 3 parts of this reform. After allowing for where and when the rules apply, the estimate treats 95% of it as already in place.');
  assert.equal(lawClause(cl.WA.scenarios.adu!, 'Washington'), 'Washington already has 3 of the 4 parts of this reform in places holding 72% of its detached homes. After allowing for where and when the rules apply, the estimate treats 54% of it as already in place.');
  assert.equal(lawClause(cl.CT.scenarios.adu!, 'Connecticut'), 'Connecticut already has 3 of the 4 parts of this reform in places holding 29% of its detached homes. After allowing for where and when the rules apply, the estimate treats 21% of it as already in place.');
  // every reform in every state has a register entry; the no-file branch above is kept for a pair without one
  assert.equal(scenarioView(WA, 'parking', REG, {}, { kind: 'register_default' }).lawSource, 'register');
  assert.equal(scenarioView(WA, 'adu', REG, {}, { kind: 'register_default' }).lawSource, 'register');
});

test('the reform page law headline takes the same branches on the same five cases', () => {
  const cl = REGISTERS.current_law;
  assert.equal(lawHeadline(cl.WA.scenarios.adu!, 'Washington'), '3 of 4 parts are Washington law');
  assert.equal(lawHeadline(cl.NH.scenarios.adu!, 'New Hampshire'), '3 of 4 parts are New Hampshire law');
  assert.equal(lawHeadline(cl.UT.scenarios.tod!, 'Utah'), '1 of 3 parts is Utah law, but not the main one');
  assert.equal(lawHeadline(cl.IN.scenarios.adu!, 'Indiana'), "Indiana law doesn't require this statewide");
  assert.equal(lawHeadline(undefined, 'Washington'), 'Not checked');
  // a headline never ends in a period (the plain-words rule)
  for (const h of [lawHeadline(cl.WA.scenarios.adu!, 'Washington'), lawHeadline(cl.UT.scenarios.tod!, 'Utah'), lawHeadline(cl.IN.scenarios.adu!, 'Indiana'), lawHeadline(undefined, 'Washington')]) assert.doesNotMatch(h, /\.$/);
});

test('a "none found" entry has no features: the clause and headline say none of it is law', () => {
  const short = {
    record: { law: 'No statewide parking law found.', summary: 'Searched the state code on 2026-12-13.', url: 'https://example.gov/code', accessed: '2026-12-13' },
    current_strength: 0,
    strength_rationale: 'No statewide law was found, so all of the reform would be new.',
  } as LawScenario;
  assert.equal(lawClause(short, 'Alabama'), "Alabama law doesn't require this statewide today.");
  assert.equal(lawHeadline(short, 'Alabama'), "Alabama law doesn't require this statewide");
});

test('a quantified strength is measured where the reform would build: the sentences never state a reach that contradicts it', () => {
  const f = (id: string) => ({ id, challenge_requirement: '', observed_position: '', status: 'supported_with_limits', sources: [] });
  const base = { record: { law: '', summary: '', url: 'https://example.gov', accessed: '2026-12-12' }, features: [f('tod_density'), f('tod_geography'), f('tod_parking')], strength_rationale: '', strength_method: 'quantified' };
  // in law, but not where the transit estimate's homes are (Oregon's rules leave out the Portland area)
  const none = { ...base, coverage: { share: 0.2, basis: '' }, current_strength: 0 } as LawScenario;
  assert.equal(lawHeadline(none, 'Oregon'), '3 of 3 parts are Oregon law, but not where the homes would be built');
  assert.equal(lawClause(none, 'Oregon'), 'Oregon has 3 of the 3 parts of this reform, but not where its homes would be built, so the estimate counts none of it as in place.');
  assert.equal(lawCheckLead(none, 'Oregon', YEARS), '3 of 3 benchmark features are in Oregon law, but not where this reform\'s homes would be built, so none of the reform counts as in law: all of it is new.');
  // 80% in law although the law reaches 37% of the state's detached homes
  const most = { ...base, coverage: { share: 0.37, basis: '' }, current_strength: 0.8 } as LawScenario;
  assert.equal(lawCheckLead(most, 'California', YEARS), '3 of 3 benchmark features are in California law; weighted by where and when it applies, 80% of the reform is already in law and 20% is new.');
  // the state page's clause (also the reform page's plain top) gives the weighted share, never the detached-home reach
  assert.equal(lawClause(most, 'California'), 'California already has 3 of the 3 parts of this reform. Counting where and when it applies, current law covers 80% of the change; the estimate counts the other 20%.');
  assert.equal(lawClause(REGISTERS.current_law.CT.scenarios.parking!, 'Connecticut'), 'Connecticut already has 1 of the 2 parts of this reform. Counting where and when it applies, current law covers 47% of the change; the estimate counts the other 53%.');
});

test('the reading notes fire only where a bundle field supports them', () => {
  // the brief prints the engine's one fee sentence (the bundle's limit that names $50,000)
  assert.ok(feeNote(NH).includes('$50,000') && NH.scenarios.fees.limits.includes(feeNote(NH)));
  assert.equal(readingNote(NH, 'fees', 'New Hampshire'), null); // the fees row says it all (feeLine)
  assert.equal(readingNote(NH, 'tod', 'New Hampshire'), "Fewer than 2% of New Hampshire's detached homes are within half a mile of a rail, streetcar or ferry stop, so this estimate is small.");
  assert.equal(readingNote(AL, 'tod', 'Alabama'), "In Alabama, the model counts no homes within half a mile of a rail, streetcar or ferry stop. That's why this estimate is zero. Bus routes aren't counted.");
  assert.equal(readingNote(WA, 'tod', 'Washington'), null); // 10% of its detached homes are near a stop
  assert.equal(readingNote(NH, 'adu', 'New Hampshire'), null);
});

test('the leaders line names the reform that leads under the middle, low and high assumptions, only when they differ', () => {
  const CT = JSON.parse(readFileSync(`${DIR}CT.json`, 'utf8')) as Results;
  const rows = (r: Results) => SCENARIOS.map((n) => ({ name: n, increment: r.scenarios[n].increment.estimate }));
  assert.equal(
    rankIncrements(rows(CT)).lead,
    'Under the middle assumptions, Missing middle has the largest estimate (+2,505). Under the low assumptions, ADUs by right leads (+172). Under the high assumptions, Fees cut in half leads (+9,680).',
  );
  // one reform leads in all three sets: no line
  assert.equal(rankIncrements([{ name: 'fees', increment: { low: 5, mid: 900, high: 3000 } }, { name: 'adu', increment: { low: 1, mid: 200, high: 900 } }]).lead, '');
  // a tie names both; every reform at zero under the low assumptions says none shows an increase
  assert.equal(
    rankIncrements([
      { name: 'fees', increment: { low: 0, mid: 900, high: 3000 } },
      { name: 'adu', increment: { low: 0, mid: 200, high: 3000.2 } },
    ]).lead,
    'Under the middle assumptions, Fees cut in half has the largest estimate (+900). Under the low assumptions, none shows an increase. Under the high assumptions, Fees cut in half and ADUs by right lead (+3,000).',
  );
});

test('the law-check lead sentence counts the features in law, the coverage and the strength', () => {
  const wa = REGISTERS.current_law.WA.scenarios.adu!;
  assert.equal(
    lawCheckLead(wa, 'Washington', YEARS),
    "3 of 4 benchmark features are in Washington law; the law reaches 72% of the state's detached homes over 2026-2030; 54% of the reform is already in law and 46% is new.",
  );
  const nhParking = REGISTERS.current_law.NH.scenarios.parking!;
  assert.equal(
    lawCheckLead(nhParking, 'New Hampshire', YEARS),
    "1 of 2 benchmark features is in New Hampshire law; weighted by where and when it applies, 43% of the reform is already in law and 57% is new.",
  );
  // the gate: a feature in law without the core one counts nothing
  assert.equal(
    lawCheckLead(REGISTERS.current_law.UT.scenarios.tod!, 'Utah', YEARS),
    '1 of 3 benchmark features is in Utah law, but not the core one, so none of the reform counts as in law: all of it is new.',
  );
  assert.equal(
    lawCheckLead(REGISTERS.current_law.IN.scenarios.adu!, 'Indiana', YEARS),
    '0 of 4 benchmark features are in Indiana law, so none of the reform counts as in law: all of it is new.',
  );
});

test('feature statuses have words, a date when in force later, and a card shows limits on the features not in law, once', () => {
  assert.deepEqual(Object.keys(FEATURE_STATUS).sort(), ['differs', 'not_yet_effective', 'supported_with_limits', 'unknown']);
  const az = REGISTERS.current_law.AZ.scenarios.missing_middle!;
  assert.equal(featureStatusText(az.features![0]), 'in law from 2026-01-01');
  assert.equal(featureStatusText(az.features![2]), 'not in law');
  const wa = REGISTERS.current_law.WA.scenarios.adu!;
  const lim = cardLimitations(wa.features!);
  assert.equal(lim.length, 1);
  assert.match(lim[0], /^A 2025 law \(chapter 204\)/);
  assert.deepEqual(cardLimitations(REGISTERS.current_law.AK.scenarios.adu!.features!), ['Local ordinances that allow ADUs are not counted.']);
  assert.equal(equalWeightsText(4), 'Each of the 4 features counts a quarter of the reform; the model has no evidence on how much of the source policy\'s effect came from any one feature.');
});

test('a law record says what was checked: team reading, or who signed', () => {
  assert.deepEqual(humanReviewText({ status: 'team_only', by: null, date: null }), {
    tag: 'Team reading',
    text: "Quotes checked against the statute's page; the feature reading is the team's own, and no lawyer has checked it.",
  });
  assert.deepEqual(humanReviewText({ status: 'reviewed', by: 'A. Name', date: '2026-12-20' }), { tag: 'Reviewed', text: 'Reviewed by A. Name on 2026-12-20.' });
  assert.equal(humanReviewText(null), null);
});

test('the year chart says the years are unequal only when the years shown differ', () => {
  assert.equal(yearsNote([1277.2, 1277.2, 1277.2, 1277.2, 1277.2]), undefined); // fees: no phase-in
  assert.equal(yearsNote([1.5, 1.6, 1.7, 2.2, 2.4]), undefined); // all show as 2
  assert.match(yearsNote([336, 537, 739, 941, 1142]) ?? '', /^The years are unequal because activity builds up/);
});

test('the reform page summary names the reform, the published middle and range; the reader\'s own estimate is labeled apart', () => {
  const rules = 'the proposed statewide cut in builder fees';
  const range = { low: 0, mid: 845.4, high: 9680.2 };
  assert.equal(
    plainSummary('Connecticut', rules, YEARS, range, false, false),
    'Under the proposed statewide cut in builder fees, we estimate Connecticut could permit 845 more homes from 2026 through 2030. Estimates range from 0 to 9,680.',
  );
  // where part of the reform is already law, the number is what the rest would add
  assert.equal(
    plainSummary('Washington', 'the proposed statewide rules for accessory dwelling units (ADUs)', YEARS, { low: 0, mid: 7096.6, high: 12655.4 }, true, false),
    'Beyond what Washington law already allows, under the proposed statewide rules for accessory dwelling units (ADUs), we estimate Washington could permit 7,097 more homes from 2026 through 2030. Estimates range from 0 to 12,655.',
  );
  // below 50 permits the page rounds to the nearest 10, and a positive middle that rounds to 0 says "fewer than 5"
  assert.match(plainSummary('Wisconsin', rules, YEARS, { low: 0, mid: 1.61, high: 18.29 }, false, false), /could permit fewer than 5 more homes/);
  // with the reader's assumptions the summary keeps the published middle, and the next sentence gives theirs and the published range
  assert.equal(
    plainSummary('Connecticut', rules, YEARS, range, false, true),
    'Under the proposed statewide cut in builder fees, we estimate Connecticut could permit 845 more homes from 2026 through 2030.',
  );
  assert.equal(yoursText(range, 9680.2, null), 'With your assumptions, the estimate changes from 845 to 9,680. The published range is 0 to 9,680.');
  assert.equal(
    yoursText(range, 422.7, 'Half the eligible places, one year late'),
    'With your assumptions and the case "Half the eligible places, one year late", the estimate changes from 845 to 423. The published range is 0 to 9,680.',
  );
});

test("the fees page names the 2019 survey's average for the state, or the national one where the survey has no places there", () => {
  const survey = REGISTERS.fee_survey;
  assert.deepEqual(surveyFee(survey, 'CA', 'California'), {
    fee: 37471,
    text: 'For comparison, in a 2019 national survey the 37 California places that charge impact fees averaged $37,471 a home. Places with no fees aren\'t in that average.',
  });
  assert.equal(surveyFee(survey, 'DE', 'Delaware').text, 'For comparison, in a 2019 national survey the one Delaware place that charges impact fees charged $3,299 a home. Places with no fees aren\'t in that average.');
  assert.deepEqual(surveyFee(survey, 'NY', 'New York'), {
    fee: 13627,
    text: 'For comparison, a 2019 national survey has no New York places; the 270 places it covers that charge impact fees averaged $13,627 a home. Places with no fees aren\'t in that average.',
  });
});

test('a close call: the line says when the top two middles are within 10% of the leader (Hawaii 9.9%), and not otherwise (Michigan 11.5%)', () => {
  const read = (st: string) => JSON.parse(readFileSync(`${DIR}${st}.json`, 'utf8')) as Results;
  const views = (r: Results) => SCENARIOS.map((n) => scenarioView(r, n, REG, {}, { kind: 'register_default' }));
  const share = JSON.parse(readFileSync(new URL('../content/close_call.json', import.meta.url), 'utf8')).share;
  assert.equal(share, 0.1);
  assert.match(rankViews(views(read('HI')), share).lead, /ADUs by right and Missing middle are within 10% of each other here, so a different local input could swap them\.$/);
  assert.doesNotMatch(rankViews(views(read('MI')), share).lead, /within 10%/);
});

test('the package line gives what each reform adds (all five less the other four); none lowers the package', () => {
  assert.equal(
    contributionText(OH.combined!, ['missing_middle', 'fees', 'adu', 'parking', 'tod']),
    'What each reform adds to it (all five less the other four): Missing middle +7,001, Fees cut in half +6,344, ADUs by right +4,624, No parking minimums +1,700, Transit-oriented density +2.',
  );
});

test('the fee receipts a half cut gives up, by hand for Ohio: 153,948 x $50,000 - (153,948 + 6,344) x $25,000', () => {
  const fr = OH.scenarios.fees.diagnostics.fee_revenue as { dollars: number; per_extra_permit: number };
  assert.ok(Math.abs(fr.dollars - (153948.3333 * 50000 - (153948.3333 + 6344.4154) * 25000)) < 10);
  assert.equal(
    feeRevenueText(fr, 50000, 0.5, YEARS),
    'If every home paid $50,000 in fees before the cut and $25,000 after it, the cut would give up about $3.7 billion in fee receipts over 2026-2030, about $582,000 per extra permit. Most of that is on homes that would be built anyway, and real fees and exemptions would change it.',
  );
});

test('beside the frozen 2026 prediction, the simplest comparison: 2026 equals 2025 (New Mexico 7,747 permits in 2025)', () => {
  const NM = JSON.parse(readFileSync(`${DIR}NM.json`, 'utf8')) as Results;
  const e = REGISTERS.validation_ledger.entries.find((x) => x.id === 'bps_2026_states')!;
  assert.deepEqual(e.prediction_by_state!.NM, { high: 8365.9388, low: 2814.3892, mid: 5253.6667 }); // the protocol's, not today's bundle
  assert.equal(
    sameAsLastYear(NM, e.prediction_by_state!.NM, 'New Mexico'),
    'For New Mexico the frozen 2026 prediction is 5,254 permits (2,814 to 8,366). The simplest comparison, 2026 equals 2025, gives 7,747. Neither is scored until the Census publishes the 2026 total.',
  );
});
