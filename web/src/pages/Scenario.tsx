// One reform for one state, the detail tier: a breadcrumb back to the state page, an "On this page"
// list, the plain top (PlainTop.tsx), then one fold ("See the law, calculations and assumptions"), closed until opened or linked into:
// the years, the engine's sentences, how it's built (formula and the three layers), what's already law
// (the checklist, the statute and every quote), what matters most (the tornado), the reader's own
// assumptions (editors, cases, joint cases, the adjusted result), the reform's limits and any diagnostics.
import { useMemo, type ReactElement } from 'react';
import { useShared, useView } from '../app/context.tsx';
import { NeedState, StateResults } from '../components/StateResults.tsx';
import { Num, RangeText } from '../components/Num.tsx';
import { Term } from '../components/Term.tsx';
import { PlainTag, ReviewBadge, StatusBadge } from '../components/Badge.tsx';
import { Button } from '../components/ds/Button.tsx';
import { Card } from '../components/ds/Card.tsx';
import { Tabs, tabId } from '../components/ds/Tabs.tsx';
import { AdjustedResult } from '../components/AdjustedResult.tsx';
import { PlainTop } from '../components/PlainTop.tsx';
import { FeatureList, FeatureStatusTag } from '../components/LawCheck.tsx';
import { LevelControl } from '../components/Controls.tsx';
import { ChartTable } from '../components/Figure.tsx';
import { TornadoChart, YearChart } from '../components/charts.tsx';
import { GradeLine, SourceList } from '../components/Sources.tsx';
import { acceptsValue, isMultiplicative, relevantIds } from '../engine/rescale.ts';
import { fmtCount, fmtNumber, fmtShare, horizonText, outcomeLabel } from '../lib/format.ts';
import { ESTIMATE, SCENARIO_TERM, SHORT, stateName } from '../lib/names.ts';
import { DELAYS, SHARES, caseKey, type CaseSel } from '../lib/route.ts';
import { cardLimitations, equalWeightsText, feeRevenueText, humanReviewText, lawCheckLead, lawHeadline, registerLookup, scenarioView, yearsNote, type ScenarioView } from '../lib/viewmodel.ts';
import { SCENARIOS, type Results, type Scenario, type ScenarioName } from '../types/results.ts';

const ON_PAGE: Array<{ id: string; label: string }> = [
  { id: 'number', label: 'the number' },
  { id: 'words', label: 'in words' },
  { id: 'built', label: "how it's built" },
  { id: 'law', label: "what's already law" },
  { id: 'matters', label: 'what matters most' },
  { id: 'assumptions', label: 'your assumptions' },
  { id: 'limits', label: 'limits' },
];

function ReformTabs() {
  const { view, update } = useView();
  return (
    <Tabs
      aria-label="Reforms"
      className="reform-pills"
      idPrefix="reform"
      tabs={SCENARIOS.map((n) => ({ value: n, label: SHORT[n] }))}
      value={view.scenario}
      onChange={(v) => update({ scenario: v as ScenarioName })}
    />
  );
}

function OnThisPage() {
  const { href } = useView();
  return (
    <nav className="on-page" aria-label="On this page">
      On this page:{' '}
      {ON_PAGE.map((s, i) => (
        <span key={s.id}>
          {i > 0 && ' · '}
          <a href={href({ at: s.id })}>{s.label}</a>
        </span>
      ))}
    </nav>
  );
}

function Years({ r, s, v }: { r: Results; s: Scenario; v: ScenarioView }) {
  const cs = s.cases[v.caseKey];
  const byYear = v.caseKey === 'register_default' ? s.increment.by_year : cs.by_year;
  const conv = s.increment.conversion.factor;
  const years = s.increment.years;
  const yearsPermits =
    v.caseKey === 'register_default'
      ? byYear
      : { low: byYear.low.map((x) => x * conv.low), mid: byYear.mid.map((x) => x * conv.mid), high: byYear.high.map((x) => x * conv.high) };
  return (
    <section className="sec number">
      <div>
        <p className="small">
          {cs.label}. The <Term term="increment">increment over current law</Term> in{' '}
          <Term term="outcome-permits">permits</Term>. Low and high are <Term term="assumption-set">assumption sets</Term>; they are not
          odds. The baseline is {fmtCount(r.baseline.state.mid)} permits {horizonText(r.baseline.forecast_years)}.
        </p>
      </div>
      <div className="number-chart">
      <ChartTable
        note={yearsNote(yearsPermits.mid)}
        title={`Year by year, permits (${cs.label})`}
        chart={<YearChart years={years} low={yearsPermits.low} mid={yearsPermits.mid} high={yearsPermits.high} ariaLabel={`Increment by year in permits: ${years.map((y, i) => `${y} ${fmtCount(yearsPermits.mid[i])}`).join(', ')}`} />}
        table={
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Year</th>
                <th scope="col" className="num-col">Low, permits</th>
                <th scope="col" className="num-col">Middle, permits</th>
                <th scope="col" className="num-col">High, permits</th>
              </tr>
            </thead>
            <tbody>
              {years.map((y, i) => (
                <tr key={y}>
                  <th scope="row">{y}</th>
                  <td className="num-col">{fmtCount(yearsPermits.low[i])}</td>
                  <td className="num-col">{fmtCount(yearsPermits.mid[i])}</td>
                  <td className="num-col">{fmtCount(yearsPermits.high[i])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        }
      />
      </div>
    </section>
  );
}

function Built({ r, s, v }: { r: Results; s: Scenario; v: ScenarioView }) {
  const exposure = s.factors.exposure;
  return (
    <section id="built" aria-labelledby="built-h" className="sec">
      <p className="ds-eyebrow">The arithmetic</p>
      <h2 id="built-h">How the number is built</h2>
      <p>
        <code className="formula">{s.formula}</code>
      </p>
      {Array.isArray(exposure) && (
        <p>
          <strong>Exposure:</strong> {fmtCount(exposure.reduce((a, b) => a + b, 0))} {s.factors.exposure_label} across{' '}
          {exposure.filter((x) => x > 0).length} of {exposure.length} counties.
        </p>
      )}
      <p>
        <strong>Years:</strong> {r.baseline.horizon_years} ({r.baseline.forecast_years[0]}-
        {r.baseline.forecast_years[r.baseline.forecast_years.length - 1]}).{' '}
        <strong>Newly affected share at the register default:</strong> {fmtShare(s.increment.newly_affected_share)}.
      </p>
      <h3>The three layers</h3>
      <p className="small muted">
        This is the one place on the site that shows a unit other than permits: the <Term term="benchmark">benchmark</Term> is what the source
        policy produced, in the source's own unit; the <Term term="increment">increment</Term> is the part that would be new here,
        in permits; the <Term term="total">total</Term> adds it to the baseline. Numbers with different units are never added.
      </p>
      <dl className="layers">
        <div className="layer layer-bench">
          <dt>
            <Term term="benchmark">Benchmark</Term> ({outcomeLabel(s.benchmark.outcome)})
          </dt>
          <dd>
            <Num value={s.benchmark.mid} outcome={s.benchmark.outcome} /> (<RangeText v={s.benchmark} outcome={s.benchmark.outcome} />).{' '}
            <span className="small">{s.benchmark.interpretation}</span>
          </dd>
        </div>
        <div className="layer layer-main">
          <dt>
            <Term term="increment">Increment over current law</Term> <StatusBadge status={v.status} />
          </dt>
          <dd>
            <span className="headline-number">
              <Num value={v.increment.mid} outcome="permits" years={v.years} />
            </span>{' '}
            (<RangeText v={v.increment} outcome="permits" />)
            {v.name === 'adu' && (
              <span className="small">
                {' '}
                About <Num value={v.homes.mid} outcome="completed_homes" linked={false} /> (
                <Term term="completed-homes-equivalent">completed-homes equivalent</Term>; range {fmtCount(v.homes.low)} to{' '}
                {fmtCount(v.homes.high)}). It is below the benchmark because uptake phases in: at the middle,{' '}
                {fmtShare(s.increment.ramp.years.mid[0])} of the full rate in the first year and{' '}
                {fmtShare(s.increment.ramp.years.mid[s.increment.ramp.years.mid.length - 1])} in the last.
              </span>
            )}
          </dd>
        </div>
        <div className="layer layer-total">
          <dt>
            <Term term="total">Total</Term>
          </dt>
          <dd>
            <Num value={v.total.mid} outcome="permits" years={v.years} /> (<RangeText v={v.total} outcome="permits" />). {s.total.pairing_rule}
          </dd>
        </div>
      </dl>
      <p className="small muted">The conversion to permits: {s.increment.conversion.text}</p>
    </section>
  );
}

function routeText(s: Scenario, id: string): string {
  if (isMultiplicative(s, id)) {
    const scoped = s.components.linear_counties?.[id];
    return scoped ? 'Multiplies the result in the counties it applies to: exact in the browser, any value.' : 'Multiplies the result: exact in the browser, any value.';
  }
  if (s.grid?.params.includes(id)) return 'Precomputed for every low, middle and high combination: exact at those levels, interpolated between them.';
  return 'Moves the result in a way that is not a simple multiple: low and high are exact (precomputed one at a time); other values need the command line.';
}

function Editors({ s }: { s: Scenario }) {
  const { registers } = useShared();
  const byId = useMemo(() => new Map(registers.assumptions.map((e) => [e.id, e])), [registers]);
  const order = [...s.tornado.map((b) => b.id), ...relevantIds(s).filter((id) => !s.tornado.some((b) => b.id === id))];
  return (
    <div className="editors">
      <p className="small muted">
        To see how much one assumption matters, change it and leave the others at their original values. The published low
        and high <Term term="assumption-set">assumption sets</Term> move only the ones marked "Used for the range". The result
        under "With your assumptions" says how it was computed; your choices apply on every page and are kept in the link.
      </p>
      <ol className="chain">
        {order.map((id) => {
          const e = byId.get(id);
          if (!e) return null;
          const band = s.band_ids.includes(id);
          return (
            <li key={id} className="chain-item">
              <h3 className="chain-title">
                {e.label} {band && <PlainTag tone="sky">Used for the range</PlainTag>}
              </h3>
              <p className="small">{e.description}</p>
              <LevelControl entry={e} accepts={acceptsValue(s, id)} />
              <p className="small muted">{routeText(s, id)}</p>
              <SourceList sources={e.sources} />
              <GradeLine e={e} />
              <details className="details">
                <summary>Arithmetic and rationale</summary>
                <p>{e.citation}</p>
                <p>{e.rationale}</p>
                {e.transferability && <p>Transferability: {e.transferability}</p>}
              </details>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Cases({ s }: { s: Scenario }) {
  const { view, update } = useView();
  const key = caseKey(view.caseSel);
  const sel = s.cases[key];
  const pick = (c: CaseSel) => update({ caseSel: c });
  const cell = (share: 25 | 50 | 100, delay: 0 | 1 | 2) => {
    const k = `eligible_${share}_delay_${delay}`;
    const on = key === k;
    return (
      <td key={k} className="num-col">
        <button type="button" className={on ? 'cell-button cell-on' : 'cell-button'} aria-pressed={on} onClick={() => pick({ kind: 'eligible', share, delay })}>
          {fmtCount(s.cases[k].estimate_permits.mid)}
        </button>
      </td>
    );
  };
  return (
    <section aria-labelledby="cases-h" className="cases-box">
      <h3 id="cases-h" className="ds-eyebrow">
        Or pick a case: how much is new, and when it starts
      </h3>
      <p className="small muted">
        Middle increments in permits. The <Term term="register-default">register default</Term> takes the{' '}
        <Term term="newly-affected-share">newly affected share</Term> from current law; the others are{' '}
        <Term term="user-case">user cases</Term>. Choosing one applies it on every page, the state page included.
      </p>
      <div className="table-wrap">
        <table className="data-table cases-table">
          <caption>Middle increment, permits over 2026-2030, by share newly affected and delay; each case starts at the full source rate, with no phase-in</caption>
          <thead>
            <tr>
              <th scope="col">Newly affected</th>
              {DELAYS.map((d) => (
                <th key={d} scope="col" className="num-col">
                  {d === 0 ? 'No delay' : `${d}-year delay`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SHARES.map((sh) => (
              <tr key={sh}>
                <th scope="row">{sh}%</th>
                {DELAYS.map((d) => cell(sh, d))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="button-list">
        <li>
          <Button variant="outline" size="sm" aria-pressed={key === 'register_default'} onClick={() => pick({ kind: 'register_default' })}>
            Register default: {fmtCount(s.cases.register_default.estimate_permits.mid)} permits
          </Button>
        </li>
        <li>
          <Button variant="outline" size="sm" aria-pressed={key === 'after_horizon'} onClick={() => pick({ kind: 'after_horizon' })}>
            Starts after the five years: 0 permits
          </Button>
        </li>
        <li>
          <Button variant="outline" size="sm" aria-pressed={key === 'no_change'} onClick={() => pick({ kind: 'no_change' })}>
            No change to current policy: 0 permits
          </Button>
        </li>
      </ul>
      <Card tone="sand" eyebrow="Selected case" title={sel.label} titleAs="h4">
        <p>
          <StatusBadge status={sel.status} />
        </p>
        <p>
          <Num value={sel.estimate_permits.mid} outcome="permits" years={s.increment.years} /> (<RangeText v={sel.estimate_permits} outcome="permits" />); in
          the source's unit <Num value={sel.estimate.mid} outcome={sel.outcome} linked={false} />.
        </p>
        <p className="small">What this case assumes:</p>
        <ul className="small">
          {sel.assumptions.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </Card>
    </section>
  );
}

function Joint({ s }: { s: Scenario }) {
  return (
    <section aria-labelledby="joint-h">
      <h3 id="joint-h">
        <Term term="joint-case">What if all assumptions change together?</Term>
      </h3>
      <p className="small muted">These set every assumption to one end at once, so they're more extreme than the published low and high.</p>
      <div className="two-col">
        {(['favorable', 'unfavorable'] as const).map((d) => {
          const j = s.joint[d];
          return (
            <Card key={d} title={d === 'favorable' ? 'Most additional homes' : 'Fewest additional homes'} titleAs="h4">
              <p className="headline-number">
                <Num value={j.value} outcome="permits" years={s.increment.years} />
              </p>
              <p className="small">{j.reading}</p>
              <details className="details">
                <summary>The settings</summary>
                <ul>
                  {j.settings.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </details>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

function Tornado({ s }: { s: Scenario }) {
  const note = (id: string) =>
    id === 'adu_permits_per_completion' ? 'unit conversion: more permits per ADU, not more homes' : undefined;
  return (
    <section id="matters" aria-labelledby="tornado-h" className="sec">
      <p className="ds-eyebrow">
        What matters most (<Term term="tornado">tornado</Term>)
      </p>
      <h2 id="tornado-h">Which assumption moves it most</h2>
      {!s.tornado.length ? (
        <p>No assumption moves this estimate here: it is the same under every assumption set.</p>
      ) : (
        <ChartTable
          title="Middle increment, permits over 2026-2030, with one assumption at a time at its low or high end"
          chart={
            <TornadoChart
              rows={s.tornado.map((b) => ({ key: b.id, label: b.label, atLow: b.at_low, atHigh: b.at_high, base: b.base, lowText: b.low_text, highText: b.high_text, note: note(b.id) }))}
              ariaLabel={`Tornado: ${s.tornado.map((b) => `${b.label} ${fmtCount(b.at_low)} to ${fmtCount(b.at_high)} permits`).join('; ')}`}
            />
          }
          table={
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Assumption</th>
                  <th scope="col">Low value</th>
                  <th scope="col" className="num-col">At low, permits</th>
                  <th scope="col">High value</th>
                  <th scope="col" className="num-col">At high, permits</th>
                  <th scope="col" className="num-col">Swing, permits</th>
                </tr>
              </thead>
              <tbody>
                {s.tornado.map((b) => (
                  <tr key={b.id}>
                    <th scope="row">
                      {b.label}
                      {note(b.id) && <span className="small muted"> ({note(b.id)})</span>}
                    </th>
                    <td>{b.low_text}</td>
                    <td className="num-col">{fmtCount(b.at_low)}</td>
                    <td>{b.high_text}</td>
                    <td className="num-col">{fmtCount(b.at_high)}</td>
                    <td className="num-col">{fmtCount(b.swing)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          }
        />
      )}
    </section>
  );
}

function CurrentLaw({ state, name, s, stateLabel }: { state: string; name: ScenarioName; s: Scenario; stateLabel: string }) {
  const { registers } = useShared();
  const law = s.increment.current_law.source === 'register' ? registers.current_law[state]?.scenarios?.[name] : undefined;
  const review = humanReviewText(s.increment.current_law.human_review);
  const features = law?.features;   // absent when the search found no statewide law
  const limitations = features ? cardLimitations(features) : [];
  return (
    <section id="law" aria-labelledby="law-h" data-tour="law" className="sec">
      <p className="ds-eyebrow">What's already law</p>
      <h2 id="law-h">{lawHeadline(law, stateLabel)}</h2>
      {!law ? (
        <p>
          <PlainTag tone="sunshine">No law check on file</PlainTag> {registers.current_law_default}
        </p>
      ) : !features ? (
        <p>
          <strong>
            <Term term="current-law">Current law</Term>:
          </strong>{' '}
          {law.record.law} {law.record.summary} (<a href={law.record.url} target="_blank" rel="noreferrer">official code</a>)
        </p>
      ) : (
        <>
          <p>
            <strong>
              <Term term="current-law">Current law</Term>:
            </strong>{' '}
            {lawCheckLead(law, stateLabel, s.increment.years)}
          </p>
          <div className="law-grid">
          <div className="law-check">
          <FeatureList features={features} />
          {limitations.length > 0 && <p className="small muted">{limitations.join(' ')}</p>}
          {review && (
            <p className="small">
              <ReviewBadge review={review} />
            </p>
          )}
          </div>
          <Card eyebrow="Statute on file" title={law.record.law} titleAs="h3" className="statute">
            <p>{law.record.summary}</p>
            <blockquote className="quote-block">
              “{law.record.quote}” (<a href={law.record.url} target="_blank" rel="noreferrer">statute</a>, accessed {law.record.accessed})
            </blockquote>
            <p className="small">In effect: {law.record.in_effect}</p>
          </Card>
          </div>
            <p>{equalWeightsText(features.length)}</p>
            <div className="table-wrap">
              <table className="data-table">
                <caption>Benchmark features compared with this state's law</caption>
                <thead>
                  <tr>
                    <th scope="col">Benchmark requirement</th>
                    <th scope="col">What the law says</th>
                    <th scope="col">Status</th>
                    <th scope="col">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {features.map((f) => (
                    <tr key={f.id}>
                      <td>{f.challenge_requirement}</td>
                      <td>
                        {f.observed_position}
                        {f.limitations?.length ? <span className="small muted"> Limits: {f.limitations.join(' ')}</span> : null}
                      </td>
                      <td>
                        <FeatureStatusTag f={f} />
                      </td>
                      <td>
                        <SourceList sources={f.sources} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
        </>
      )}
      {law && (
        <p>
          <Term term="current-strength">Current strength</Term> {fmtNumber(law.current_strength)}, so{' '}
          {fmtShare(1 - law.current_strength)} is newly affected. {law.strength_rationale}
        </p>
      )}
    </section>
  );
}

function num(x: unknown): number | null {
  return typeof x === 'number' ? x : null;
}

function Diagnostics({ r, s, name }: { r: Results; s: Scenario; name: ScenarioName }) {
  const d = s.diagnostics as Record<string, Record<string, unknown>>;
  const geo = s.factors.geography_check;
  const names = new Map(s.increment.by_county.map((c) => [c.fips, c.name]));
  const items: ReactElement[] = [];
  if ((name === 'parking' || name === 'fees') && geo) {
    const perCut = (num(s.factors.response) ?? 0) * (num(s.factors.kept_share) ?? 1);
    items.push(
      <div key="geo">
        <h3>
          <Term term="geography-check">Geography check</Term>: builder response by county
        </h3>
        <p>
          The headline uses the measured builder response, {fmtNumber(num(s.factors.response) ?? 0)}% more homes per 1% of
          price, on the {fmtShare(num(s.factors.kept_share))} of a cost cut builders keep once prices fall: {fmtNumber(perCut, 2)}% per
          1% cost cut, everywhere. Beside it is a composite built from how easily each metro's housing supply grows. The composite is a check
          and does not enter the headline: it applies elasticities measured on the whole housing stock over decades to five years
          of new building (stock versus flow), and it cannot reach the measured low end of zero.
        </p>
        <div className="table-wrap">
          <table className="data-table">
            <caption>Builder response by county: the composite check beside the measured value the headline uses</caption>
            <thead>
              <tr>
                <th scope="col">County</th>
                <th scope="col" className="num-col">Composite, % per 1%</th>
                <th scope="col" className="num-col">Measured (headline), % per 1%</th>
              </tr>
            </thead>
            <tbody>
              {geo.composite_per_county.map((v, i) => (
                <tr key={s.components.by_county[i]?.fips ?? i}>
                  <th scope="row">{names.get(s.components.by_county[i]?.fips) ?? s.components.by_county[i]?.fips}</th>
                  <td className="num-col">{fmtNumber(v, 2)}</td>
                  <td className="num-col">{fmtNumber(perCut, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>,
    );
  }
  if (name === 'missing_middle') {
    items.push(
      <ul key="mm">
        {Object.entries(d).map(([k, v]) => (
          <li key={k}>
            {k}:{' '}
            {num(v.five_year_units) !== null
              ? `rate ${fmtNumber(num(v.rate) ?? 0)} per lot a year gives ${fmtCount(num(v.five_year_units))} permitted units over five years`
              : `${fmtCount(num(v.exposure))} detached homes, ${fmtCount(num(v.five_year_benchmark))} net permits over five years`}
          </li>
        ))}
      </ul>,
    );
  }
  if (name === 'tod') {
    const b = d.boundary_rate_case;
    items.push(
      <ul key="tod">
        <li>{fmtCount(num(d.homes_within_half_mile))} homes within half a mile of a major stop; {fmtCount(num(d.homes_within_quarter_mile))} within a quarter mile.</li>
        {b && (
          <li>
            Local boundary rate {fmtNumber(num(b.rate) ?? 0)}: {fmtCount(num(b.five_year_stock_change))} homes added to the stock over five
            years. {String(b.note ?? '')}
          </li>
        )}
      </ul>,
    );
  }
  if (name === 'fees') {
    const a = d.actual_fee_variant as { fee_cut?: number; permits?: { low: number; mid: number; high: number }; reading?: string } | undefined;
    const st = d.stock_route as { homes?: number; flow_route_mid?: number; ratio_to_flow?: number; reading?: string } | undefined;
    const fr = d.fee_revenue as { dollars: number; per_extra_permit: number | null } | undefined;
    const lin = s.components.linear_in;
    items.push(
      <ul key="fees">
        {fr && <li>{feeRevenueText(fr, lin.total_fee_per_unit, lin.fee_cut_share, s.increment.years)}</li>}
        {a?.permits && (
          <li>
            Half of a typical actual fee (a ${fmtCount(a.fee_cut ?? 0)} cut): {fmtCount(a.permits.mid)} permits (range {fmtCount(a.permits.low)} to{' '}
            {fmtCount(a.permits.high)}). {a.reading}
          </li>
        )}
        {st && (
          <li>
            Stock route: {fmtCount(st.homes ?? 0)} homes, {fmtNumber(st.ratio_to_flow ?? 0, 2)} times the headline flow route. {st.reading}
          </li>
        )}
      </ul>,
    );
  }
  if (!items.length) return null;
  return (
    <section id="diagnostics" aria-labelledby="diag-h" className="sec">
      <p className="ds-eyebrow">Diagnostics</p>
      <h2 id="diag-h">Checks that do not enter the estimate</h2>
      <p className="small muted">None of these numbers enters the estimate for {r.meta.state}.</p>
      {items}
    </section>
  );
}

function ScenarioBody({ r, name }: { r: Results; name: ScenarioName }) {
  const { registers, index } = useShared();
  const { view } = useView();
  const reg = useMemo(() => registerLookup(registers.assumptions), [registers]);
  const s = r.scenarios[name];
  const v = scenarioView(r, name, reg, view.settings, view.caseSel);
  const stateLabel = stateName(index, r.meta.state);
  const y = r.baseline.forecast_years;
  return (
    <div className="sections">
      <div className="page-head">
        <p className="ds-eyebrow">
          {stateLabel} · {y[0]} to {y[y.length - 1]}
        </p>
        <h1>
          <Term term={SCENARIO_TERM[name]}>{s.label}</Term>
        </h1>
        <OnThisPage />
      </div>
      <PlainTop r={r} v={v} stateLabel={stateLabel} />
      <details className="analysts">
      <summary>See the law, calculations and assumptions</summary>
      <div className="sections">
      <Years r={r} s={s} v={v} />
      <section id="words" aria-labelledby="words-h" className="sec">
        <p className="ds-eyebrow">In words</p>
        <h2 id="words-h">Why the {ESTIMATE[name]} estimate changes</h2>
        {(v.adjusted.exactness !== 'unchanged' || v.caseKey !== 'register_default') && (
          <p className="small muted">These sentences describe the published estimate, before your changes.</p>
        )}
        <ul className="narrative">
          {s.narrative.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <Built r={r} s={s} v={v} />
      <CurrentLaw state={r.meta.state} name={name} s={s} stateLabel={stateLabel} />
      <Tornado s={s} />
      <section id="assumptions" aria-labelledby="assumptions-h" className="sec">
        <p className="ds-eyebrow">Your own numbers</p>
        <h2 id="assumptions-h">Try your own assumptions</h2>
        <div className="assume">
          <Editors s={s} />
          <div className="assume-side">
            <AdjustedResult a={v.adjusted} state={r.meta.state} settings={view.settings} />
            <Cases s={s} />
          </div>
        </div>
        <Joint s={s} />
      </section>
      <section id="limits" aria-labelledby="limits-h" className="sec">
        <p className="ds-eyebrow">Limits</p>
        <h2 id="limits-h">This reform's limits</h2>
        <ul>
          {s.limits.map((t) => (
            <li key={t}>{t}</li>
          ))}
          {s.notes.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="small">
          At the middle, this increment is {fmtShare(v.shareOfBaseline)} of the baseline's middle estimate; the share reads high in
          states that build slowly for their size, so compare reforms by permits first.
        </p>
      </section>
      <Diagnostics r={r} s={s} name={name} />
      </div>
      </details>
    </div>
  );
}

export function ScenarioPage() {
  const { view, href } = useView();
  const { index } = useShared();
  if (!view.state) {
    return (
      <div className="page">
        <NeedState title="Reform Detail" what="each reform in detail" />
      </div>
    );
  }
  return (
    <div className="page">
      <nav className="crumbs" aria-label="Breadcrumb">
        <a href={href({ page: 'explore' })}>{stateName(index, view.state)}</a> › {SHORT[view.scenario]}
      </nav>
      <ReformTabs />
      <div role="tabpanel" aria-labelledby={tabId('reform', view.scenario)}>
        <StateResults state={view.state}>{(r) => <ScenarioBody r={r} name={view.scenario} />}</StateResults>
      </div>
    </div>
  );
}
