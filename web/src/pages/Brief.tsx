// The printable brief (a button on the state page): estimate, assumptions, sources, build id, date.
import { useMemo } from 'react';
import { useShared, useView } from '../app/context.tsx';
import { NeedState, StateResults } from '../components/StateResults.tsx';
import { cliCommand } from '../engine/rescale.ts';
import { fmtCount, horizonText, midText } from '../lib/format.ts';
import { SHORT, stateName } from '../lib/names.ts';
import { feeNote, overlapShows, registerLookup, scenarioView } from '../lib/viewmodel.ts';
import { moverPhrase } from '../content/movers.ts';
import { SITE_URL } from '../content/site.ts';
import { Button } from '../components/ds/Button.tsx';
import { SCENARIOS, type Results } from '../types/results.ts';

function BriefBody({ r }: { r: Results }) {
  const { registers, index, meta } = useShared();
  const { view, href } = useView();
  const reg = useMemo(() => registerLookup(registers.assumptions), [registers]);
  const name = stateName(index, r.meta.state);
  const views = SCENARIOS.map((n) => scenarioView(r, n, reg, view.settings, view.caseSel));
  const b = r.baseline;
  const changed = Object.keys(view.settings);
  const caseLabel = views[0]?.caseKey === 'register_default' ? "each reform less what the state's law already does" : (views[0]?.caseLabel ?? '');
  const years = horizonText(b.forecast_years);
  const span = `${b.forecast_years[0]}–${b.forecast_years[b.forecast_years.length - 1]}`;
  const reopen = `${SITE_URL}${href({})}`;
  return (
    <article className="brief">
      <p className="no-print">
        <Button variant="primary" onClick={() => window.print()}>
          Print or save as PDF
        </Button>{' '}
        <a href={href({ page: 'explore' })}>Back to Explore</a>
      </p>
      <header>
        <h1>
          {name} housing reforms, {span}
        </h1>
        <p>Estimates under current law and five proposed changes</p>
        <p className="small">
          Case: {caseLabel}.{changed.length > 0 && ` Changed assumptions: ${changed.map((id) => registers.assumptions.find((a) => a.id === id)?.label ?? id).join('; ')}.`}
        </p>
      </header>
      <h2>If nothing changes</h2>
      <p>
        <strong>{fmtCount(b.state.mid)} permits</strong> {years} (range {fmtCount(b.state.low)} to {fmtCount(b.state.high)} permits).{' '}
        {b.band_rule.reading}
      </p>
      <h2>What each reform adds over current law, permits {years}</h2>
      <p>
        Under current rules, {name}'s estimated total is {fmtCount(b.state.mid)} homes permitted in {span}. The table shows how many
        more homes could receive permits under each proposal.
      </p>
      <div className="table-wrap">
      <table className="data-table brief-table">
        <thead>
          <tr>
            <th scope="col" rowSpan={2}>
              Reform
            </th>
            <th scope="colgroup" colSpan={3} className="num-col">
              Additional homes permitted
            </th>
          </tr>
          <tr>
            <th scope="col" className="num-col">Low</th>
            <th scope="col" className="num-col">Middle</th>
            <th scope="col" className="num-col">High</th>
          </tr>
        </thead>
        <tbody>
          {views.map((v) => (
            <tr key={v.name}>
              <th scope="row">{v.name === 'adu' ? 'ADUs (accessory dwelling units) by right' : SHORT[v.name]}</th>
              <td className="num-col">{fmtCount(v.increment.low)}</td>
              <td className="num-col">
                {midText(v.increment.mid)}
                {v.adjusted.exactness !== 'unchanged' && v.adjusted.value !== null && (
                  <span className="small"> (your assumptions: {fmtCount(v.adjusted.value)}{v.adjusted.exactness === 'interpolated' ? ', interpolated' : ''})</span>
                )}
              </td>
              <td className="num-col">{fmtCount(v.increment.high)}</td>
            </tr>
          ))}
          {r.combined && (
            <tr className="illustration-row">
              <th scope="row">
                {r.combined.label}
                {(changed.length > 0 || views[0]?.caseKey !== 'register_default') && <span className="small"> (default assumptions only)</span>}
              </th>
              <td className="num-col">{fmtCount(r.combined.increment.estimate.low)}</td>
              <td className="num-col">{fmtCount(r.combined.increment.estimate.mid)}</td>
              <td className="num-col">{fmtCount(r.combined.increment.estimate.high)}</td>
            </tr>
          )}
        </tbody>
      </table>
      </div>
      <p className="small">
        Low, middle and high are assumption sets; they are not probabilities. All five together is shown at the register default with overlaps
        removed, so it is {r.combined && !overlapShows(r.combined) ? 'the same as' : 'less than'} the sum; it is not a forecast of a package.
        Each reform's law check, benchmark and case are on its page at {SITE_URL}.
      </p>
      <h2>Key assumptions</h2>
      <ul className="small">
        {views.map((v) => (
          <li key={v.name}>
            <strong>{SHORT[v.name]}:</strong> {v.lawNote}
            {v.name === 'fees' && ` ${feeNote(r)}`}
            {v.mover && ` The biggest uncertainty is ${moverPhrase(v.mover.id) ?? v.mover.label}.`}
          </li>
        ))}
        {changed.length > 0 && (
          <li>
            Exact run of your assumptions: <code>{cliCommand(r.meta.state, view.settings)}</code>
          </li>
        )}
      </ul>
      <h2>What this cannot tell you</h2>
      <p className="small">
        It does not say which places will build, what happens to prices, rents or affordability, or how likely each number is.{' '}
        {b.band_rule.reading_history}
      </p>
      <h2>Sources</h2>
      <p className="small">
        {/* the brief lists the data that went into its numbers; the address-count file (aclf) is excluded from
            the engine, so its vintage reads "excluded" and is left out here (the About page lists every vintage) */}
        {Object.entries(r.meta.vintages)
          .filter(([k]) => k !== 'aclf')
          .map(([k, v]) => `${registers.sources.find((s) => s.id === k.split('_')[0])?.title ?? k}: ${v}`)
          .join('. ')}
        . Every assumption, source and locator: {SITE_URL} (Assumptions & Data). {r.no_llm}
      </p>
      <footer className="small">
        <p>
          Housing Reform Estimator brief. Build <code>{r.meta.build_id}</code>, results run {r.meta.run_date}, bundle exported {meta.export_date}.
        </p>
        <p>
          Reopen this brief at <a href={reopen}>{reopen}</a>
        </p>
      </footer>
    </article>
  );
}

export function BriefPage() {
  const { view } = useView();
  return (
    <div className="page">
      {!view.state ? <NeedState title="Printable brief" what="a printable brief" /> : <StateResults state={view.state}>{(r) => <BriefBody r={r} />}</StateResults>}
    </div>
  );
}
