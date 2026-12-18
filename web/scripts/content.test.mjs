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
    // the attribute is a literal, or an expression that names the target (the ADU row on the state page)
    assert.ok(new RegExp(`data-tour=(?:"${s.target}"|\\{[^}]*'${s.target}')`).test(code), `stop "${s.title}": no element carries data-tour="${s.target}"`);
    assert.ok(PAGES.includes(s.page), `stop "${s.title}": unknown page ${s.page}`);
    assert.ok(s.text.split('. ').length <= 4, `stop "${s.title}": more than four sentences`);
    assert.equal(internal.exec(`${s.title} ${s.text}`), null, `stop "${s.title}" uses internal wording`);
  }
});

test('a permit count that stands alone names its years: the reform page headline and the state page chart', () => {
  const top = readFileSync(join(SRC, 'components', 'PlainTop.tsx'), 'utf8');
  assert.ok(/className="headline-number">[\s\S]{0,300}horizonText\(v\.years\)/.test(top), 'the reform page headline names its years');
  const explore = readFileSync(join(SRC, 'pages', 'Explore.tsx'), 'utf8');
  assert.ok(explore.includes('More homes permitted over {y[0]} to {y[y.length - 1]}'), 'the state page chart names its years');
  const num = readFileSync(join(SRC, 'components', 'Num.tsx'), 'utf8');
  assert.ok(num.includes('horizonText(years)'), 'Num renders the years through horizonText');
});

test('the state page carries no tag, badge or control from the detail tier', () => {
  const explore = readFileSync(join(SRC, 'pages', 'Explore.tsx'), 'utf8');
  for (const name of ['StatusBadge', 'ReviewBadge', 'FeatureList', 'ExactBadge', 'PlainTag', 'Checkbox']) {
    assert.ok(!new RegExp(`\\b${name}\\b`).test(explore), `Explore.tsx mentions ${name}`);
  }
});

test('every feature id in the register has a label, the core marks match the engine, and every status has words', () => {
  const { features } = JSON.parse(readFileSync(join(SRC, 'content', 'features.json'), 'utf8'));
  const labels = new Map(features.map((f) => [f.id, f]));
  const registers = JSON.parse(readFileSync(join(REPO, 'web', 'public', 'results', 'registers.json'), 'utf8'));
  const missing = new Set();
  for (const law of Object.values(registers.current_law)) {
    for (const sc of Object.values(law.scenarios)) for (const f of sc.features ?? []) if (!labels.has(f.id)) missing.add(f.id);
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

test('the state picker sits in the banner of the state page and of Assumptions & Data, in a bar under the header elsewhere', () => {
  const app = readFileSync(join(SRC, 'app', 'App.tsx'), 'utf8');
  const header = app.slice(app.indexOf('<header'), app.indexOf('</header>'));
  assert.ok(header.includes('site-nav') && !header.includes('<StatePicker'), 'the header holds no state picker');
  assert.match(app, /<\/header>\s*\{[^}]*\(\s*<div className="picker-bar no-print">\s*<div className="picker-bar-inner">\s*<StatePicker \/>/, 'the other pages have it in a bar under the header');
  const explore = readFileSync(join(SRC, 'pages', 'Explore.tsx'), 'utf8');
  const banner = explore.slice(explore.indexOf('function Banner'), explore.indexOf('function Bar('));
  assert.ok(banner.includes('<StatePicker />'), "the state page's banner holds the picker");
  const data = readFileSync(join(SRC, 'pages', 'Data.tsx'), 'utf8');
  const hero = data.slice(data.indexOf('function DataBody'), data.indexOf('export function DataPage'));
  assert.ok(/band--sand[\s\S]*<StatePicker \/>[\s\S]*<h1/.test(hero), "the Assumptions page's sand banner holds the picker above its title");
  for (const [f, text] of [['Explore.tsx', explore], ['Data.tsx', data]]) {
    assert.match(text, /import \{[^}]*\bStatePicker\b[^}]*\} from '\.\.\/app\/App\.tsx'/, `${f} reuses the one StatePicker`);
  }
});

test('on the home page, Explore points at the state picker instead of doing nothing', () => {
  const app = readFileSync(join(SRC, 'app', 'App.tsx'), 'utf8');
  const nav = app.slice(app.indexOf('<nav'), app.indexOf('</nav>'));
  assert.ok(/onClick=\{[^}]*onLanding/.test(nav), 'the Explore link has its own click on the home page');
  assert.ok(app.includes('window.dispatchEvent(new Event(CHOOSE_STATE))'), 'the click asks the home page to point at its picker');
  const explore = readFileSync(join(SRC, 'pages', 'Explore.tsx'), 'utf8');
  const landing = explore.slice(explore.indexOf('function Landing'), explore.indexOf('function Banner'));
  assert.ok(landing.includes('addEventListener(CHOOSE_STATE'), 'the home page listens for it');
  assert.ok(landing.includes('id="choose-state"') && landing.includes("'#choose-state select'"), 'it finds its own picker');
  assert.ok(landing.includes('.focus('), 'it moves the focus to the picker');
  assert.match(landing, /<p className="pick-note" role="status">\{asked \? 'Choose a state to explore' : ''\}<\/p>/, 'a status note says what to do');
});

test('the tour reads the state page from top to bottom (banner, bars, one reading line), then the reform page, then Validation', () => {
  const { stops } = JSON.parse(readFileSync(join(SRC, 'content', 'tour.json'), 'utf8'));
  const explore = readFileSync(join(SRC, 'pages', 'Explore.tsx'), 'utf8');
  const state = explore.slice(explore.indexOf('function ExploreState'));
  assert.ok(state.indexOf('<Banner') < state.indexOf('<Chart'), 'Explore composes the banner, then the chart');
  const row = explore.slice(explore.indexOf('function Row'), explore.indexOf('function Chart'));
  assert.ok(/data-tour=\{[^}]*'reading'/.test(row), 'the ADU row carries the reading stop');
  const chart = explore.slice(explore.indexOf('function Chart'), explore.indexOf('function Columns'));
  assert.ok(chart.includes('data-tour="compare"') && chart.includes('<Row '), 'the rows sit inside the chart');
  assert.deepEqual(
    stops.map((s) => [s.page, s.target]),
    [['explore', 'baseline'], ['explore', 'compare'], ['explore', 'reading'], ['scenario', 'law'], ['validation', 'ledger']],
  );
});

test('the landing takes its three limits from the constant the state page uses and its reading lines from readings.json', () => {
  const explore = readFileSync(join(SRC, 'pages', 'Explore.tsx'), 'utf8');
  assert.match(explore, /import \{ THREE_LIMITS \} from '\.\.\/content\/site\.ts'/);
  const landing = explore.slice(explore.indexOf('function Landing'), explore.indexOf('function Banner'));
  const columns = explore.slice(explore.indexOf('function Columns'), explore.indexOf('function Actions'));
  assert.ok(landing.includes('THREE_LIMITS') && columns.includes('THREE_LIMITS'), 'both tiers render THREE_LIMITS');
  assert.ok(landing.includes('readingText('), 'the landing renders the reading lines through readingText');
  const { readings } = JSON.parse(readFileSync(join(SRC, 'content', 'readings.json'), 'utf8'));
  for (const f of sourceFiles(SRC)) {
    const text = readFileSync(f, 'utf8');
    for (const r of readings) assert.ok(!text.includes(r.text), `${f.slice(SRC.length + 1)} retypes the reading line "${r.text}"`);
    if (!f.endsWith('site.ts')) assert.ok(!text.includes('Which towns will build'), `${f.slice(SRC.length + 1)} retypes the three limits`);
  }
});

test('every reform whose tornado has a top bar, in every state file, has a phrase in movers.md', () => {
  const { movers } = JSON.parse(readFileSync(join(SRC, 'content', 'movers.json'), 'utf8'));
  const ids = new Set(movers.map((m) => m.id));
  const dir = join(REPO, 'web', 'public', 'results');
  const missing = new Set();
  const files = readdirSync(dir).filter((f) => /^[A-Z]{2}\.json$/.test(f));
  assert.equal(files.length, 51);
  for (const f of files) {
    const r = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    for (const n of SCENARIOS) {
      const top = r.scenarios[n].tornado[0];
      if (top && !ids.has(top.id)) missing.add(top.id);
    }
  }
  assert.deepEqual([...missing].sort(), [], 'assumption ids with no phrase in web/src/content/movers.md');
  // The engine's "depends most on" sentence reads the register's phrase field: it must match movers.md word for word.
  const text = new Map(movers.map((m) => [m.id, m.text]));
  const { assumptions } = JSON.parse(readFileSync(join(dir, 'registers.json'), 'utf8'));
  for (const a of assumptions.filter((x) => x.phrase)) assert.equal(a.phrase, text.get(a.id), `${a.id}: register phrase differs from movers.md`);
});

test('every reform has a reading line and a main part (the gate feature, in plain words), with no internal wording', () => {
  const { readings } = JSON.parse(readFileSync(join(SRC, 'content', 'readings.json'), 'utf8'));
  const { movers } = JSON.parse(readFileSync(join(SRC, 'content', 'movers.json'), 'utf8'));
  assert.deepEqual(readings.map((r) => r.id).sort(), [...SCENARIOS].sort());
  for (const r of readings) {
    assert.ok(r.main, `${r.id} has no main part`);
    assert.equal(internal.exec(`${r.text} ${r.main}`), null, `the reading line for ${r.id} uses internal wording`);
  }
  for (const m of movers) assert.equal(internal.exec(m.text), null, `the phrase for ${m.id} uses internal wording`);
});
