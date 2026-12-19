import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { countyTable, toCSV, viewTable } from './downloads.ts';
import { registerLookup, scenarioView } from './viewmodel.ts';
import { SCENARIOS, type Registers, type Results } from '../types/results.ts';

const DIR = fileURLToPath(new URL('../../public/results/', import.meta.url));
const UT = JSON.parse(readFileSync(`${DIR}UT.json`, 'utf8')) as Results;
const REG = registerLookup((JSON.parse(readFileSync(`${DIR}registers.json`, 'utf8')) as Registers).assumptions);

test('CSV escapes commas, quotes and new lines', () => {
  assert.equal(toCSV(['a', 'b'], [['x, y', 'say "hi"'], [1.23456, null]]), 'a,b\n"x, y","say ""hi"""\n1.2346,\n');
});

test('every downloaded row carries an outcome label', () => {
  const views = SCENARIOS.map((n) => scenarioView(UT, n, REG, {}, { kind: 'register_default' }));
  for (const t of [viewTable(UT, views, {}), countyTable(UT)]) {
    const col = t.header.indexOf('outcome');
    assert.ok(col >= 0);
    assert.ok(t.rows.length > 10);
    for (const row of t.rows) assert.ok(typeof row[col] === 'string' && (row[col] as string).length > 0, String(row));
  }
  const counties = countyTable(UT);
  assert.ok(counties.rows.every((r) => typeof r[counties.header.indexOf('caveats')] === 'string'));
});

test("the county download ends the baseline rows with the permits Census reports for the state with no county", () => {
  const NM = JSON.parse(readFileSync(`${DIR}NM.json`, 'utf8')) as Results;
  const base = (r: Results) => countyTable(r).rows.filter((row) => row[3] === 'baseline');
  const nm = base(NM);
  assert.deepEqual(nm.at(-1)!.slice(1, 4), ['35000', 'statewide, no county', 'baseline']);
  const sum = nm.reduce((t, row) => t + (row[5] as number), 0);
  assert.ok(Math.abs(sum - NM.baseline.state.mid) < 1e-6 * NM.baseline.state.mid);
  assert.equal(base(UT).length, UT.baseline.county.length);   // no row where Census reports none
});

test('a county baseline of 0 to 0 says why and that about half such counties later had permits; other rows are unchanged', () => {
  const NE = JSON.parse(readFileSync(`${DIR}NE.json`, 'utf8')) as Results;
  const t = countyTable(NE);
  const col = t.header.indexOf('caveats');
  const base = t.rows.filter((row) => row[3] === 'baseline');
  const zero = base.filter((row) => row[5] === 0);
  assert.equal(zero.length, 6);
  for (const row of zero) assert.match(row[col] as string, /no permits in the last three years, so its range is 0 to 0; about half/);
  for (const row of base.filter((r) => r[5] !== 0)) assert.equal(row[col], NE.baseline.band_rule.applied_to_counties);
});
