// The site's glossary, limits, tour, feature labels, reading lines and mover phrases come from
// Markdown; these tests keep the JSON the site imports in step with it, make sure every term the
// components link to is defined, that every tour stop points at an element on its page and reads
// like the rest of the site, that the law-check checklist has a label for every feature in the
// register and words for every status the engine's schema allows, and that the state page has a
// reading line for every reform and a phrase for every assumption that tops a tornado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { render } from './build_content.mjs';
import { PAGES } from '../src/lib/route.ts';
import { SCENARIOS } from '../src/types/results.ts';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const SRC = join(REPO, 'web', 'src');

function sourceFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) sourceFiles(p, out);
    else if (/\.tsx?$/.test(name) && !name.endsWith('.test.ts')) out.push(p);
  }
  return out;
}

test('every content JSON (glossary, limits, tour, features, readings, movers) matches its Markdown source (fix: cd web && npm run content)', () => {
  for (const [path, text] of Object.entries(render())) {
    assert.equal(readFileSync(join(REPO, path), 'utf8'), text, `${path} is out of date`);
  }
});

test('every glossary id the site links to is defined in docs/GLOSSARY.md', () => {
  const glossary = JSON.parse(readFileSync(join(SRC, 'content', 'glossary.json'), 'utf8'));
  const ids = new Set(glossary.terms.map((t) => t.id));
  const missing = [];
  for (const f of sourceFiles(SRC)) {
    for (const m of readFileSync(f, 'utf8').matchAll(/term="([a-z0-9-]+)"|glossary: '([a-z0-9-]+)'/g)) {
      const id = m[1] ?? m[2];
      if (!ids.has(id)) missing.push(`${f.slice(SRC.length + 1)}: ${id}`);
    }
  }
  assert.deepEqual(missing, []);
});

// decision numbers, phase names, results keys and register ids never reach a reader (as tests/test_bundle.py checks the bundle)
const internal = /\bdecisions? \d|\bPhase \d|\b[a-z]+_[a-z_]+\b/;

test('every tour stop targets an element on a real page, with no internal wording', () => {
  const { stops } = JSON.parse(readFileSync(join(SRC, 'content', 'tour.json'), 'utf8'));
  assert.equal(stops.length, 5);
  const code = sourceFiles(SRC).map((f) => readFileSync(f, 'utf8')).join('\n');
  for (const s of stops) {
    assert.ok(code.includes(`data-tour="${s.target}"`), `stop "${s.title}": no element carries data-tour="${s.target}"`);
    assert.ok(PAGES.includes(s.page), `stop "${s.title}": unknown page ${s.page}`);
    assert.ok(s.text.split('. ').length <= 4, `stop "${s.title}": more than four sentences`);
    assert.equal(internal.exec(`${s.title} ${s.text}`), null, `stop "${s.title}" uses internal wording`);
  }
});

test('a permit count that stands alone on a card names its years (the headline, the total)', () => {
  const card = readFileSync(join(SRC, 'components', 'ScenarioCard.tsx'), 'utf8');
  const headline = /className="headline-number">\s*<Num [^>]*years=\{v\.years\}/.exec(card);
  assert.ok(headline, 'the card headline Num has no years prop');
  assert.ok(/<Num value=\{v\.total\.mid\} [^>]*years=\{v\.years\}/.test(card), 'the card total Num has no years prop');
  const num = readFileSync(join(SRC, 'components', 'Num.tsx'), 'utf8');
  assert.ok(num.includes('horizonText(years)'), 'Num renders the years through horizonText');
});

test('every feature id in the register has a label, the core marks match the engine, and every status has words', () => {
  const { features } = JSON.parse(readFileSync(join(SRC, 'content', 'features.json'), 'utf8'));
  const labels = new Map(features.map((f) => [f.id, f]));
  const registers = JSON.parse(readFileSync(join(REPO, 'web', 'public', 'results', 'registers.json'), 'utf8'));
  const missing = new Set();
  for (const law of Object.values(registers.current_law)) {
    for (const sc of Object.values(law.scenarios)) for (const f of sc.features) if (!labels.has(f.id)) missing.add(f.id);
  }
  assert.deepEqual([...missing], [], 'feature ids with no line in web/src/content/features.md');
  // the engine's gate features and status values, read from src/hre/current_law/schema.py so they are written once
  const schema = readFileSync(join(REPO, 'src', 'hre', 'current_law', 'schema.py'), 'utf8');
  const gates = [...schema.match(/GATES = \{([^}]*)\}/)[1].matchAll(/"([a-z_]+)": "([a-z_]+)"/g)].map((m) => m[2]).sort();
  assert.deepEqual(features.filter((f) => f.core).map((f) => f.id).sort(), gates);
  const statuses = [...schema.match(/FEATURE_STATUSES = \(([^)]*)\)/)[1].matchAll(/"([a-z_]+)"/g)].map((m) => m[1]).sort();
  const viewmodel = readFileSync(join(SRC, 'lib', 'viewmodel.ts'), 'utf8');
  const words = [...viewmodel.match(/FEATURE_STATUS: [^=]+= \{([^}]*\}[^}]*\}[^}]*\}[^}]*\})/)[1].matchAll(/^\s*([a-z_]+): \{/gm)].map((m) => m[1]).sort();
  assert.deepEqual(words, statuses, 'FEATURE_STATUS in viewmodel.ts must map exactly the schema\'s status values');
});

test('the tour reads the Explore page from top to bottom: baseline, the ranked table, then each card (law check, then the folded layers)', () => {
  const { stops } = JSON.parse(readFileSync(join(SRC, 'content', 'tour.json'), 'utf8'));
  const explore = readFileSync(join(SRC, 'pages', 'Explore.tsx'), 'utf8');
  const card = readFileSync(join(SRC, 'components', 'ScenarioCard.tsx'), 'utf8');
  // how the page composes its sections and the card its parts
  const state = explore.slice(explore.indexOf('function ExploreState'));
  const sections = ['<BaselineCard', '<CompareTable', '<ScenarioCard'].map((tag) => state.indexOf(tag));
  assert.ok(sections[0] < sections[1] && sections[1] < sections[2], 'Explore composes baseline, compare table, cards');
  assert.ok(card.indexOf('<LawCheck') < card.indexOf('data-tour="layers"'), 'the card shows the law check before the folded layers');
  const pageOrder = ['baseline', 'compare', 'law-note', 'layers'];
  assert.deepEqual(stops.filter((s) => s.page === 'explore').map((s) => s.target), pageOrder);
});

test('the state page has a reading line for every reform and a phrase for every assumption that tops a tornado, with no internal wording', () => {
  const { readings } = JSON.parse(readFileSync(join(SRC, 'content', 'readings.json'), 'utf8'));
  assert.deepEqual(readings.map((r) => r.id).sort(), [...SCENARIOS].sort(), 'web/src/content/readings.md needs one line per reform');
  const { movers } = JSON.parse(readFileSync(join(SRC, 'content', 'movers.json'), 'utf8'));
  const phrases = new Set(movers.map((m) => m.id));
  const dir = join(REPO, 'web', 'public', 'results');
  const missing = new Set();
  for (const f of readdirSync(dir).filter((n) => /^[A-Z]{2}\.json$/.test(n))) {
    const r = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    for (const s of Object.values(r.scenarios)) if (s.tornado[0] && !phrases.has(s.tornado[0].id)) missing.add(s.tornado[0].id);
  }
  assert.deepEqual([...missing], [], 'top-mover ids with no line in web/src/content/movers.md');
  for (const l of [...readings, ...movers]) {
    assert.equal(internal.exec(`${l.label} ${l.text}`), null, `"${l.label}" uses internal wording`);
    assert.ok(l.text.length > 0 && l.text.split('. ').length <= 2, `"${l.label}": one sentence or phrase`);
  }
});
