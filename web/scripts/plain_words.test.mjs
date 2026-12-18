// The plain-words rule for the site's own text (the headings, labels, paragraphs, tour, glossary and
// limits a reader sees; the engine's result sentences live in the bundle and are not scanned here):
//   1. A heading says what the section holds, in sentence case, with no period at the end. That covers
//      <h1>, <h2>, <h3>, every eyebrow (className "ds-eyebrow"), the content files' titles (a tour stop,
//      a limit, a glossary term, a feature, a reading line, a mover) and the document title. Three page
//      names keep their capitals wherever they appear: Reform Detail, Assumptions & Data, Methods & Limits.
//   2. None of these words: simply, just, easy, robust, seamless, leverage, unlock, empower, delve,
//      crucial, pivotal, holistic, landscape, harness, elevate, streamline.
//   3. None of these phrases: "one click down", "said out loud", "at a glance", "in plain words",
//      "with every assumption showing".
//   4. The reform page's plain top (components/PlainTop.tsx, and the viewmodel functions that write its
//      sentences) uses none of the model's words, which stay in the fold below it:
//      register default, benchmark, increment, newly affected share, current strength, cost-response
//      proxy, tornado, Grade A/B/R, band. Only what a reader sees is scanned (JSX text and strings).
// The rest of the rule cannot be checked by a machine and is in the writing: no heading that counts what
// sits under it ("Three limits"), no fragments run together as a paragraph, no "X, not Y" for effect
// (keep the contrast only where it is the fact, as two clauses or two sentences), no rule-of-three rhythm.
// Words quoted from a statute in the glossary are exempt (text inside quotation marks is skipped there).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep, win32 } from 'node:path';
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
// a repository path written with '/', so the names match on Windows too (where relative() gives '\\')
const slashes = (p, s = sep) => p.split(s).join('/');
const name = (p) => slashes(relative(REPO, p));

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

const PLAIN_TOP = join(REPO, 'web/src/components/PlainTop.tsx');
const PLAIN_TOP_FUNCTIONS = ['lawClause', 'plainSummary', 'yoursText'];
const MODEL_WORDS = /\b(register default|benchmark|increment|newly affected share|current strength|cost-response proxy|tornado|grade [abr]|band)\b/gi;

/** What a reader can see in source code: JSX text and string literals (comments, identifiers and ${...} left out). */
function visible(src) {
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/ \/\/ .*$/gm, '');
  const out = [];
  for (const m of code.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) out.push((m[1] ?? m[2] ?? m[3]).replace(/\$\{[^}]*\}/g, ' '));
  for (const m of code.matchAll(/(?<![=-])>([^<>{}]+)(?=<[/A-Za-z]|\{)/g)) out.push(m[1]);
  return out.join('\n');
}

/** One exported function's source, from its declaration to the closing brace at the start of a line. */
function fnSource(text, fn) {
  const start = text.indexOf(`export function ${fn}(`);
  return start < 0 ? '' : text.slice(start, text.indexOf('\n}\n', start) + 2);
}

test('a scanned file is named with forward slashes on Windows too', () => {
  assert.equal(slashes(win32.relative('C:\\repo\\', 'C:\\repo\\web\\src\\pages\\Explore.tsx'), win32.sep), 'web/src/pages/Explore.tsx');
});

test("the reform page's plain top uses none of the model's words", () => {
  const vm = readFileSync(join(REPO, 'web/src/lib/viewmodel.ts'), 'utf8');
  const sources = [[name(PLAIN_TOP), readFileSync(PLAIN_TOP, 'utf8')], ...PLAIN_TOP_FUNCTIONS.map((f) => [`web/src/lib/viewmodel.ts ${f}`, fnSource(vm, f)])];
  const bad = [];
  for (const [where, src] of sources) {
    assert.ok(src, `${where} not found`);
    for (const m of visible(src).matchAll(MODEL_WORDS)) bad.push(`${where}: "${m[0]}"`);
  }
  assert.deepEqual(bad, []);
  // the scan catches a word a reader would see, in JSX text or a string, and skips code and comments
  assert.equal(visible('<p className="small">The increment {fmtCount(v.increment.mid)}</p>').match(MODEL_WORDS)?.[0], 'increment');
  assert.equal(visible('const x = `${v.increment.mid} in a band`;').match(MODEL_WORDS)?.[0], 'band');
  assert.equal(visible('const mid = (v) => v.increment.mid < 50; // the increment').match(MODEL_WORDS), null);
});
