import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fmtCount, fmtShare, horizonText, midText, outcomeLabel } from './format.ts';

test('counts, shares and labels', () => {
  assert.equal(fmtCount(24250), '24,250');
  assert.equal(fmtCount(276.898), '277');
  assert.equal(fmtCount(0.3), 'under 1');
  assert.equal(fmtCount(0), '0');
  assert.equal(fmtShare(0.0366), '3.7%');
  assert.equal(fmtShare(0.136), '14%');
  assert.equal(fmtShare(0.000126), 'under 0.1%');
  assert.equal(outcomeLabel('cost_response_proxy'), 'cost-response permits');
  assert.equal(outcomeLabel('completed_homes'), 'completed homes');
});

test('every page shows the middle of an increment the same way: below 50 permits, to the nearest 10 as the engine rounds', () => {
  assert.equal(midText(1.6), 'fewer than 5'); // Wisconsin's transit middle: positive, so never "about 0"
  assert.equal(midText(0.4), 'fewer than 5');
  assert.equal(midText(0), 'about 0');
  assert.equal(midText(5.0), 'about 10'); // Maryland's transit middle: the engine's sentence says "about 10"
  assert.equal(midText(27.4), 'about 30');
  assert.equal(midText(44.9), 'about 40');
  assert.equal(midText(50), '+50');
  assert.equal(midText(1035.4), '+1,035');
});

test('a standalone permit count names its years, never a per-year average', () => {
  assert.equal(horizonText([2026, 2027, 2028, 2029, 2030]), 'over 2026-2030');
});
