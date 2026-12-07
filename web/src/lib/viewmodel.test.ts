import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cardLimitations, equalWeightsText, FEATURE_STATUS, featureStatusText, humanReviewText, lawCheckLead, rankIncrements, registerLookup, scenarioView } from './viewmodel.ts';
import type { Registers, Results } from '../types/results.ts';

const DIR = fileURLToPath(new URL('../../public/results/', import.meta.url));
const NH = JSON.parse(readFileSync(`${DIR}NH.json`, 'utf8')) as Results;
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

test('order flips are reported only for strict reversals', () => {
  const { order, flips } = rankIncrements([
    { name: 'adu', increment: { low: 40, mid: 277, high: 1556 } },
    { name: 'fees', increment: { low: 0, mid: 934, high: 3535 } },
    { name: 'parking', increment: { low: 0, mid: 157, high: 596 } },
  ]);
  assert.deepEqual(order, ['fees', 'adu', 'parking']);
  assert.deepEqual(flips, [{ above: 'fees', below: 'adu', level: 'low' }]);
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
    "1 of 2 benchmark features is in New Hampshire law; the law reaches 100% of the state's detached homes over 2026-2030; 43% of the reform is already in law and 57% is new.",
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
  assert.equal(featureStatusText(az.features[0]), 'in law from 2026-01-01');
  assert.equal(featureStatusText(az.features[2]), 'not in law');
  const wa = REGISTERS.current_law.WA.scenarios.adu!;
  const lim = cardLimitations(wa.features);
  assert.equal(lim.length, 1);
  assert.match(lim[0], /^A 2025 law \(chapter 204\)/);
  assert.deepEqual(cardLimitations(REGISTERS.current_law.AK.scenarios.adu!.features), ['Local ordinances that allow ADUs are not counted.']);
  assert.equal(equalWeightsText(4), 'Each of the 4 features counts a quarter of the reform; the model has no evidence on how much of the source policy\'s effect came from any one feature.');
});

test('a law record says what was checked: team reading, or who signed', () => {
  assert.deepEqual(humanReviewText({ status: 'team_only', by: null, date: null }), {
    tag: 'Team reading',
    text: "Quotes checked against the statute's page; the feature reading is the team's, not a lawyer's.",
  });
  assert.deepEqual(humanReviewText({ status: 'reviewed', by: 'A. Name', date: '2026-12-20' }), { tag: 'Reviewed', text: 'Reviewed by A. Name on 2026-12-20.' });
  assert.equal(humanReviewText(null), null);
});
