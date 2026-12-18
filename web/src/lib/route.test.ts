import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildHash, caseKey, linkInView, parseHash, reveal, unknownPart, DEFAULT_VIEW } from './route.ts';

test('a share link restores the view', () => {
  const v = {
    ...DEFAULT_VIEW,
    page: 'scenario' as const,
    state: 'UT',
    scenario: 'fees' as const,
    caseSel: { kind: 'eligible' as const, share: 50 as const, delay: 1 as const },
    settings: { builder_response_override: { level: 'high' as const }, fee_cut_share: { value: 0.3 } },
  };
  const h = buildHash(v);
  assert.equal(h, '#/scenario?st=UT&sc=fees&case=50-1&set=builder_response_override:high,fee_cut_share:0.3');
  assert.deepEqual(parseHash(h), v);
  assert.equal(caseKey(v.caseSel), 'eligible_50_delay_1');
});

test('junk in the hash falls back to defaults', () => {
  const v = parseHash('#/nowhere?st=new&sc=x&case=7-9&set=a:b,:1,Bad-Id:2&show=zz&tour=x&at=Law_1');
  assert.deepEqual(v, DEFAULT_VIEW);
  assert.equal(buildHash(DEFAULT_VIEW), '#/explore');
});

test('the tour share link opens the tour at its first stop; closing it leaves the view as it was', () => {
  const v = parseHash('#/explore?st=NH&tour=1');
  assert.deepEqual(v, { ...DEFAULT_VIEW, state: 'NH', tour: 1 });
  assert.equal(buildHash(v), '#/explore?st=NH&tour=1');
  assert.equal(buildHash({ ...v, tour: 0 }), '#/explore?st=NH');
});

test('an on-this-page link names its section with at=, which the page drops once it has scrolled there', () => {
  const v = parseHash('#/scenario?st=NH&sc=adu&at=law');
  assert.deepEqual(v, { ...DEFAULT_VIEW, page: 'scenario', state: 'NH', at: 'law' });
  assert.equal(buildHash(v), '#/scenario?st=NH&sc=adu&at=law');
  assert.equal(buildHash({ ...v, at: null }), '#/scenario?st=NH&sc=adu');
});

test('a section inside a closed fold is opened before the page scrolls to it (the at= links and the tour)', () => {
  const fold = { open: false };
  const seen: boolean[] = [];
  const el = { closest: (sel: string) => (sel === 'details' ? fold : null), scrollIntoView: () => seen.push(fold.open) };
  reveal(el as unknown as Element);
  assert.deepEqual(seen, [true]);
  // a section outside any fold just scrolls
  const plain = { closest: () => null, scrollIntoView: () => seen.push(true) };
  reveal(plain as unknown as Element);
  assert.equal(seen.length, 2);
});

test('state codes work in lower case', () => {
  const v = parseHash('#/explore?st=wi');
  assert.deepEqual(v, { ...DEFAULT_VIEW, state: 'WI' });
  assert.equal(buildHash(v), '#/explore?st=WI');
});

test('a link to a page or reform the site does not have is named, so the page can say so', () => {
  assert.deepEqual(unknownPart('#/nowhere?st=WI'), { kind: 'page', name: 'nowhere' });
  assert.deepEqual(unknownPart('#/scenario?st=WI&sc=bogus'), { kind: 'reform', name: 'bogus' });
  for (const ok of ['', '#/', '#/explore', '#/scenario?st=WI&sc=fees', '#/brief?st=wi']) assert.equal(unknownPart(ok), null);
});

test('the second state for the side-by-side chart is kept in the link as vs=, in either case', () => {
  const v = parseHash('#/explore?st=WI&vs=ma');
  assert.deepEqual(v, { ...DEFAULT_VIEW, state: 'WI', compare: 'MA' });
  assert.equal(buildHash(v), '#/explore?st=WI&vs=MA');
  assert.equal(buildHash({ ...v, compare: null }), '#/explore?st=WI');
});

test("a link in the tour's text keeps the reader's state and settings, and closes the tour", () => {
  const view = parseHash('#/validation?st=CT&set=fee_cut_share:high&tour=5');
  assert.equal(linkInView('#/validation?at=austin-adu-2023-2025', view), '#/validation?st=CT&set=fee_cut_share:high&at=austin-adu-2023-2025');
  assert.equal(linkInView('#/methods', parseHash('#/explore?st=AL&tour=1')), '#/methods?st=AL');
});
