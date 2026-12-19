// The state page, the simple tier: a navy banner with the baseline, one ranked
// chart of the five reforms in permits with a plain reading line under each bar and a chip to the
// reform page, one line for all five together, two columns (what moves the numbers, what the tool
// can't say), four buttons and a footer line. A second state picked above the chart puts that state's
// chart beside the first (`vs=`). No tags, no model vocabulary, no unit but permits;
// everything that defends a number is on the reform page. Without a state, the
// landing: the hero with the state picker, the five reforms on Navy, every state's baseline, the close.
import { useEffect, useMemo, useState } from 'react';
import { useShared, useView } from '../app/context.tsx';
import { CHOOSE_STATE, StatePicker } from '../app/App.tsx';
import { StateResults } from '../components/StateResults.tsx';
import { loadState, useAsync } from '../data/load.ts';
import { Button } from '../components/ds/Button.tsx';
import { Select } from '../components/ds/Select.tsx';
import { tourStart } from '../components/Tour.tsx';
import closeCall from '../content/close_call.json';
import { moverPhrase } from '../content/movers.ts';
import { mainPart, readingText } from '../content/readings.ts';
import { THREE_LIMITS } from '../content/site.ts';
import { fmtCount, fmtShare, midText } from '../lib/format.ts';
import { SHORT, stateName } from '../lib/names.ts';
import { chartMax, contributionText, feeLine, lawClause, overlapShows, rangeText, rankViews, readingNote, registerLookup, scenarioView, shownMid, type ScenarioView } from '../lib/viewmodel.ts';
import { countyTable, saveFile, toCSV, viewTable } from '../lib/downloads.ts';
import { SCENARIOS, type Results, type ScenarioName } from '../types/results.ts';

function Landing() {
  const { index } = useShared();
  const { update, href } = useView();
  // the header's Explore link, clicked here: bring the picker into view, focus it and say what to do
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    const ask = () => {
      const field = document.querySelector<HTMLSelectElement>('#choose-state select');
      field?.scrollIntoView({ block: 'nearest' });
      field?.focus({ preventScroll: true });
      setAsked(true);
    };
    window.addEventListener(CHOOSE_STATE, ask);
    return () => window.removeEventListener(CHOOSE_STATE, ask);
  }, []);
  return (
    <>
      <section className="band band--sand hero" aria-labelledby="hero-h">
        <div className="band-inner">
          <h1 id="hero-h" className="hero-title">
            How many more homes could get building permits in your state?
          </h1>
          <p className="hero-lead">
            Choose a state to compare five proposed changes to housing rules for 2026–2030.
          </p>
          <div className="hero-actions">
            <div id="choose-state" className="choose-state">
              <Select
                className="state-picker"
                label="State"
                placeholder="Choose a state…"
                value=""
                options={index.states.map((s) => ({ value: s.state, label: s.name }))}
                onChange={(e) => e.target.value && update({ state: e.target.value }, { push: true })}
              />
              <p className="pick-note" role="status">{asked ? 'Choose a state to explore' : ''}</p>
            </div>
            <Button variant="outline" href={tourStart(null)}>
              Show me around
            </Button>
          </div>
        </div>
      </section>
      <section className="band band--navy" aria-labelledby="five-h">
        <div className="band-inner">
          <div className="sec-head">
            <div className="motif" aria-hidden="true" />
            <div>
              <p className="ds-eyebrow">The five reforms</p>
              <h2 id="five-h">What each reform allows</h2>
            </div>
          </div>
          <div className="five">
            {SCENARIOS.map((n) => (
              <div key={n}>
                <p className="ds-eyebrow">{SHORT[n]}</p>
                <p>{readingText(n)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="band glance" aria-labelledby="glance-h">
        <div className="band-inner">
          <p className="ds-eyebrow">Every state</p>
          <h2 id="glance-h">If nothing changes</h2>
          <p>
            New homes each state would permit over 2026 to 2030 if its rules stay as they are: the last three years, averaged and
            carried forward. Pick a row to see what each reform would add.
          </p>
          <div className="table-wrap">
            <table className="data-table" aria-labelledby="glance-h">
              <thead>
                <tr>
                  <th scope="col">State</th>
                  <th scope="col" className="num-col">Permits over 2026 to 2030, if nothing changes</th>
                </tr>
              </thead>
              <tbody>
                {index.states.map((s) => (
                  <tr key={s.state}>
                    <th scope="row">
                      <a href={href({ page: 'explore', state: s.state })}>{s.name}</a>
                    </th>
                    <td className="num-col">{fmtCount(s.baseline.mid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <section className="band band--sand-50 close" aria-label="Where the numbers come from, and what it can't tell you">
        <div className="band-inner">
          <div>
            <p className="ds-eyebrow">How it's built</p>
            <h2>Where the numbers come from</h2>
            <p>
              We use California data to estimate how often homeowners would add a second home. For two to six homes on a lot, we
              start with what happened in Portland, Oregon. For homes near transit, we start with Los Angeles. For parking and fees, we
              estimate how builders might respond to lower costs. We adjust each estimate for what state law already allows.
            </p>
            <Button variant="outline" href={href({ page: 'methods' })}>
              Methods & Limits
            </Button>
          </div>
          <div>
            <p className="ds-eyebrow">Its limits</p>
            <h2>What it can't tell you</h2>
            <ul className="limits-list">
              {THREE_LIMITS.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <p className="small muted">
              Open source under Apache-2.0. The sources and arithmetic behind each number are on its reform page. The site sets no
              cookies and tracks nothing.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

function Banner({ r, name }: { r: Results; name: string }) {
  const { href } = useView();
  const b = r.baseline;
  const y = b.forecast_years;
  return (
    <section className="band band--navy banner" aria-labelledby="banner-h" data-tour="baseline">
      <div className="band-inner">
        <div className="band-top">
          <p className="ds-eyebrow">
            {name}, {y[0]} to {y[y.length - 1]}
          </p>
          <StatePicker />
        </div>
        <h1 id="banner-h">
          If current rules stay in place, we estimate {name} will permit {fmtCount(b.state.mid)} new homes from {y[0]} through {y[y.length - 1]}
        </h1>
        <p>
          Range {fmtCount(b.state.low)} to {fmtCount(b.state.high)}, drawn so 80% of <a href={href({ page: 'validation' })}>past five-year totals</a> fall
          inside it; redrawn each year with only what was known then, it caught {fmtShare(b.band_rule.coverage_realtime.share_inside)}. Each home counted is one a town
          approved with a building permit.
          {b.unassigned.mid > 0 && ` That includes ${fmtCount(b.unassigned.mid)} permits Census reports for ${name} without a county.`} Each bar below
          shows how many more a reform would add.
        </p>
      </div>
    </section>
  );
}

/** One bar on a shared scale: the middle as the bar, the low-to-high range as a paler band behind it. */
function Bar({ low, mid, high, max }: { low: number; mid: number; high: number; max: number }) {
  const pct = (x: number) => (max > 0 ? (Math.max(0, x) / max) * 100 : 0);
  const w = mid > 0 ? Math.max(pct(mid), 0.3) : 0;
  const span = high > low ? Math.max(pct(high) - pct(low), 0.3) : 0;
  return (
    <svg className="bar-track" viewBox="0 0 100 14" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect className="bar-bg" x="0" y="0" width="100" height="14" />
      <rect className="bar-high" x={pct(low)} y="0" width={span} height="14" />
      <rect className="bar-mid" x="0" y="0" width={w} height="14" />
    </svg>
  );
}

function Row({ r, v, name, max }: { r: Results; v: ScenarioView; name: string; max: number }) {
  const { registers } = useShared();
  const { view, href } = useView();
  const law = v.lawSource === 'register' ? registers.current_law[r.meta.state]?.scenarios?.[v.name] : undefined;
  const note = readingNote(r, v.name, name);
  const fees = feeLine(v, registerLookup(registers.assumptions), view.settings);
  // the fees row drops the law clause where nothing of the reform is in law
  const clause = fees && !law?.current_strength ? '' : ` ${lawClause(law, name, mainPart(v.name))}`;
  const second = r.meta.state !== view.state; // the row sits in the second state's chart
  const a = v.adjusted;
  const computed = a.exactness !== 'unchanged' && a.value !== null;
  const mid = shownMid(v);
  const words =
    a.exactness === 'unchanged' ? null : computed ? `with your assumptions${a.exactness === 'interpolated' ? ', interpolated' : ''}` : 'your change is not computed here; see the reform page';
  return (
    <li className="bar-row" data-tour={v.name === 'adu' ? 'reading' : undefined}>
      <div className="bar-name">{SHORT[v.name]}</div>
      <Bar low={v.increment.low} mid={mid} high={v.increment.high} max={max} />
      <div className="bar-num">
        <div className="bar-mid-n">{midText(mid)}</div>
        <div className="bar-range-n">{rangeText(v)}</div>
        {words && <div className="bar-range-n">{words}</div>}
        <a className="chip" href={href({ page: 'scenario', scenario: v.name, ...(second && { state: r.meta.state, compare: null }) })}>
          How we got this number
        </a>
      </div>
      <p className="bar-reading">
        {fees ?? readingText(v.name)}
        {clause}
        {note && ` ${note}`}
      </p>
    </li>
  );
}

function Chart({ r, views, name, order, lead, max }: { r: Results; views: ScenarioView[]; name: string; order: ScenarioName[]; lead: string; max: number }) {
  const { view, update, href } = useView();
  const byName = new Map(views.map((v) => [v.name, v]));
  const y = r.baseline.forecast_years;
  const nChanged = Object.keys(view.settings).length;
  const caseOn = views[0].caseKey !== 'register_default';
  const combined = r.combined;
  const second = r.meta.state !== view.state;
  const paired = second || (view.compare !== null && view.compare !== view.state);
  return (
    <section aria-labelledby={`chart-h-${r.meta.state}`} data-tour="compare" className="sec">
      <h2 id={`chart-h-${r.meta.state}`}>Which reform adds the most{paired && ` in ${name}`}?</h2>
      <p className="small muted">
        More homes permitted over {y[0]} to {y[y.length - 1]} than under current rules. The dark bar shows the middle estimate of
        additional homes permitted. The pale extension reaches the high estimate. The numbers show the full range.
      </p>
      {paired && (
        <p className="small">
          If nothing changes, {fmtCount(r.baseline.state.mid)} permits ({fmtCount(r.baseline.state.low)} to {fmtCount(r.baseline.state.high)}).
          {!second && ' Both charts use one scale.'}
        </p>
      )}
      {!second && (nChanged > 0 || caseOn) && (
        <p className="note">
          {nChanged > 0 && `You changed ${nChanged} assumption${nChanged > 1 ? 's' : ''}; the bars show the result where this page can compute it. `}
          {caseOn && `You chose the case "${views[0].caseLabel}" on a reform page; the bars show it. `}
          <Button variant="ghost" size="sm" onClick={() => update({ settings: {}, caseSel: { kind: 'register_default' } })}>
            Reset to default assumptions
          </Button>
        </p>
      )}
      <ol className="bars">
        {order.map((n) => (
          <Row key={n} r={r} v={byName.get(n)!} name={name} max={max} />
        ))}
      </ol>
      {lead && <p className="small muted">{lead}</p>}
      {combined && (
        <div className="package-line">
          <span className="package-n">
            All five together: about {fmtCount(combined.increment.estimate.mid)} (default assumptions), including some ADU conversions the Census
            permit count leaves out.
          </span>
          <span className="small muted">
            {overlapShows(combined)
              ? 'Some lots qualify under more than one reform. For example, a lot near a station counts once, under transit-oriented density or missing middle, whichever gives more there.'
              : 'The same as the sum, because the reforms barely overlap here.'}{' '}
            {contributionText(combined, order)} <a href={href({ page: 'methods', at: 'package' })}>Why</a>
          </span>
        </div>
      )}
    </section>
  );
}

function Columns({ r, order }: { r: Results; order: ScenarioView['name'][] }) {
  const { href } = useView();
  return (
    <div className="columns">
      <section aria-labelledby="movers-h" className="sec">
        <h2 id="movers-h">What moves these numbers most</h2>
        {order.map((n) => {
          const top = r.scenarios[n].tornado[0];
          // a phrase from movers.md, else the assumption's own label; "no assumption" only where the tornado is empty
          const phrase = top ? (moverPhrase(top.id) ?? top.label) : null;
          return (
            <p key={n}>
              <strong>{SHORT[n]}:</strong> {phrase ?? 'no assumption moves it here.'}
            </p>
          );
        })}
      </section>
      <section aria-labelledby="cant-h" className="sec">
        <h2 id="cant-h">What this can't tell you</h2>
        <ul className="limits-list">
          {THREE_LIMITS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p>
          <a href={href({ page: 'methods', at: 'limits' })}>The full list of limits</a>
        </p>
      </section>
    </div>
  );
}

function Actions({ r, views }: { r: Results; views: ScenarioView[] }) {
  const { view, href } = useView();
  const [open, setOpen] = useState(false);
  const st = r.meta.state;
  return (
    <div className="page-actions no-print">
      <ul className="button-list">
        <li>
          <Button variant="primary" href={href({ page: 'data' })}>
            Try your own assumptions
          </Button>
        </li>
        <li>
          <Button variant="outline" href={href({ page: 'brief' })}>
            Print the brief
          </Button>
        </li>
        <li>
          <Button variant="outline" aria-pressed={open} onClick={() => setOpen((o) => !o)}>
            Download the numbers
          </Button>
        </li>
        <li>
          <Button variant="outline" href={tourStart(st)}>
            Show me around
          </Button>
        </li>
      </ul>
      {open && (
        <>
          <ul className="button-list">
            <li>
              <Button variant="outline" size="sm" onClick={() => {
                const t = viewTable(r, views, view.settings);
                saveFile(`housing-reform-estimator-${st}-view.csv`, toCSV(t.header, t.rows), 'text/csv');
              }}>
                This page's numbers (CSV)
              </Button>
            </li>
            <li>
              <Button variant="outline" size="sm" onClick={() => {
                const out = {
                  state: st, build_id: r.meta.build_id, link: window.location.href, case: views[0].caseKey,
                  your_assumptions: view.settings,
                  baseline: r.baseline.state,
                  scenarios: Object.fromEntries(views.map((v) => [v.name, {
                    benchmark: { ...v.benchmark }, increment: v.increment, total: v.total, outcome: 'permits', status: v.status,
                    with_your_assumptions: v.adjusted.exactness === 'unchanged' ? null : { mid: v.adjusted.value, how: v.adjusted.exactness },
                  }])),
                  combined: r.combined?.increment.estimate ?? null,
                  no_llm: r.no_llm,
                };
                saveFile(`housing-reform-estimator-${st}-view.json`, `${JSON.stringify(out, null, 1)}\n`, 'application/json');
              }}>
                This page's numbers (JSON)
              </Button>
            </li>
            <li>
              <Button variant="outline" size="sm" onClick={() => {
                const t = countyTable(r);
                saveFile(`housing-reform-estimator-${st}-counties.csv`, toCSV(t.header, t.rows), 'text/csv');
              }}>
                County table (CSV, with outcome and caveats columns)
              </Button>
            </li>
          </ul>
          <p className="small muted">
            Built in your browser; nothing is sent anywhere. The address bar holds this view (state, case and your assumptions), so
            copying the link shares it.
          </p>
        </>
      )}
    </div>
  );
}

/** One state's five reforms under the reader's view (none while its file loads). */
function useViews(r: Results | null): ScenarioView[] {
  const { registers } = useShared();
  const { view } = useView();
  const reg = useMemo(() => registerLookup(registers.assumptions), [registers]);
  return r ? SCENARIOS.map((n) => scenarioView(r, n, reg, view.settings, view.caseSel)) : [];
}

/** The five reforms ranked: the state page's chart, and the second state's beside it. */
function useRanked(r: Results) {
  const { index } = useShared();
  const views = useViews(r);
  return { name: stateName(index, r.meta.state), views, ...rankViews(views, closeCall.share) };
}

function SecondChart({ r, max }: { r: Results; max: number }) {
  const { name, views, order, lead } = useRanked(r);
  return <Chart r={r} views={views} name={name} order={order} lead={lead} max={max} />;
}

/** The second state picker: its chart goes beside the first, and the choice is kept in the link. */
function ComparePicker({ state }: { state: string }) {
  const { index } = useShared();
  const { view, update } = useView();
  return (
    <Select
      className="state-picker compare-picker no-print"
      label="Compare with"
      placeholder="Another state…"
      value={view.compare ?? ''}
      options={index.states.filter((s) => s.state !== state).map((s) => ({ value: s.state, label: s.name }))}
      onChange={(e) => update({ compare: e.target.value || null })}
    />
  );
}

function ExploreState({ r }: { r: Results }) {
  const { view } = useView();
  const { name, views, order, lead } = useRanked(r);
  const vs = view.compare !== r.meta.state ? view.compare : null;
  const second = useAsync(vs, () => loadState(vs as string)); // the cached file the second chart reads, for one shared scale
  const max = chartMax(views, useViews(second.data?.meta.state === vs ? second.data : null));
  return (
    <>
      <Banner r={r} name={name} />
      <div className="page sections">
        <ComparePicker state={r.meta.state} />
        <div className={vs ? 'compare' : undefined}>
          <Chart r={r} views={views} name={name} order={order} lead={lead} max={max} />
          {vs && <StateResults state={vs}>{(r2) => <SecondChart r={r2} max={max} />}</StateResults>}
        </div>
        <Columns r={r} order={order} />
        <Actions r={r} views={views} />
        <p className="small muted page-foot">
          The sources, arithmetic and law check behind each number are on its reform page. Our team checked the quotations against
          the statutes. A lawyer has not reviewed our interpretation.
        </p>
      </div>
    </>
  );
}

export function ExplorePage() {
  const { view } = useView();
  if (!view.state) return <Landing />;
  return <StateResults state={view.state}>{(r) => <ExploreState r={r} />}</StateResults>;
}
