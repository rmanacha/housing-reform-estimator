// The plain-words rule for the site's own text (the headings, labels, paragraphs, tour, glossary and
// limits a reader sees; the engine's result sentences live in the bundle and are not scanned here):
//   1. A heading says what the section holds, in sentence case, with no period at the end. That covers
//      <h1>, <h2>, <h3>, every eyebrow (className "ds-eyebrow"), the content files' titles (a tour stop,
//      a limit, a glossary term, a feature, a reading line, a mover) and the document title.
//   2. None of these words: simply, just, easy, robust, seamless, leverage, unlock, empower, delve,
//      crucial, pivotal, holistic, landscape, harness, elevate, streamline.
//   3. None of these phrases: "one click down", "said out loud", "at a glance", "in plain words",
//      "with every assumption showing".
// The rest of the rule cannot be checked by a machine and is in the writing: no heading that counts what
// sits under it ("Three limits"), no fragments run together as a paragraph, no "X, not Y" for effect
// (keep the contrast only where it is the fact, as two clauses or two sentences), no rule-of-three rhythm.
// Words quoted from a statute in the glossary are exempt (text inside quotation marks is skipped there).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('../../', import.meta.url));

function tsx(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) tsx(p, out);
    else if (/\.tsx$/.test(name)) out.push(p);
  }
  return out;
}

/** Every file that holds site text a reader can see (the engine's strings are in the bundle, not here). */
const FILES = [
  ...tsx(join(REPO, 'web/src/pages')),
  join(REPO, 'web/src/app/App.tsx'),
  ...tsx(join(REPO, 'web/src/components')),
  ...['site.ts', 'tour.md', 'features.md', 'readings.md', 'movers.md'].map((f) => join(REPO, 'web/src/content', f)),
  join(REPO, 'docs/methods/limits.md'),
  join(REPO, 'docs/GLOSSARY.md'),
  join(REPO, 'web/src/lib/viewmodel.ts'),
  join(REPO, 'web/src/lib/downloads.ts'),
  join(REPO, 'web/index.html'),
];

const read = (p) => {
  const text = readFileSync(p, 'utf8');
  // the glossary may quote a statute's words; quoted text is the statute's, not the site's
  return p.endsWith('GLOSSARY.md') ? text.replace(/"[^"\n]*"|“[^”\n]*”/g, '""') : text;
};
const name = (p) => relative(REPO, p);

/** The text of a JSX heading: tags and {expressions} removed, whitespace collapsed. */
const plain = (s) => s.replace(/<[^>]*>/g, '').replace(/\{[^{}]*\}/g, '').replace(/\s+/g, ' ').trim();

function headings(p, text) {
  const out = [];
  if (p.endsWith('.tsx')) {
    for (const m of text.matchAll(/<(h1|h2|h3)\b[^>]*>([\s\S]*?)<\/\1>/g)) out.push(plain(m[2]));
    for (const m of text.matchAll(/<(p|h2|h3)\b[^>]*className="[^"]*\bds-eyebrow\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)) out.push(plain(m[2]));
  } else if (p.endsWith('.md')) {
    for (const m of text.matchAll(/^# (.+)$/gm)) out.push(m[1].trim());
    for (const m of text.matchAll(/^## (.+?)(?: \(`[a-z-]+`, [a-z]+\))?$/gm)) out.push(m[1].trim());
    for (const m of text.matchAll(/^- \*\*(.+?)\*\*/gm)) out.push(m[1].trim());
  } else if (p.endsWith('.html')) {
    for (const m of text.matchAll(/<title>([^<]*)<\/title>/g)) out.push(m[1].trim());
  }
  return out.filter(Boolean);
}

test('no heading, eyebrow or content title ends in a period', () => {
  const bad = [];
  for (const p of FILES) for (const h of headings(p, read(p))) if (/\.$/.test(h)) bad.push(`${name(p)}: "${h}"`);
  assert.deepEqual(bad, []);
});

const WORDS = /\b(simply|just|easy|robust|seamless|leverage|unlock|empower|delve|crucial|pivotal|holistic|landscape|harness|elevate|streamline)\b/gi;
const PHRASES = /one click down|said out loud|at a glance|in plain words|with every assumption showing/gi;

test('none of the banned words or set phrases appears in site text', () => {
  const bad = [];
  for (const p of FILES) {
    const text = read(p);
    text.split('\n').forEach((line, i) => {
      for (const re of [WORDS, PHRASES]) for (const m of line.matchAll(re)) bad.push(`${name(p)}:${i + 1}: "${m[0]}"`);
    });
  }
  assert.deepEqual(bad, []);
});

test('the scan covers the pages, the components, the content files, the glossary, the limits and the document title', () => {
  const names = FILES.map(name);
  for (const f of ['web/src/pages/Explore.tsx', 'web/src/pages/Scenario.tsx', 'web/src/components/Tour.tsx', 'web/src/content/site.ts', 'web/src/content/tour.md', 'docs/GLOSSARY.md', 'docs/methods/limits.md', 'web/index.html']) {
    assert.ok(names.includes(f), `${f} is not scanned`);
  }
  // the extractor sees the kinds of heading the site uses
  assert.deepEqual(headings('x.tsx', '<h2 id="a">Where the numbers come from</h2>\n<p className="ds-eyebrow">Its limits</p>\n<h1>\n  <Term term="adu">{s.label}</Term>\n</h1>'), ['Where the numbers come from', 'Its limits']);
  assert.deepEqual(headings('x.tsx', '<h2 className="ds-eyebrow">Three sentences.</h2>'), ['Three sentences.', 'Three sentences.']);
  assert.deepEqual(headings('x.md', '# The site tour\n\n## If nothing changes (`baseline`, explore)\n\n- **Which places will build**: text\n- **Baseline** (`baseline`): text'), ['The site tour', 'If nothing changes', 'Which places will build', 'Baseline']);
});
