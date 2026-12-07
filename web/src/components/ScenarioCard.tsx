// One reform for one state on the scan page: the headline increment with its years and range, one
// line of context, the law check, and a disclosure holding the three layers, what moves the result
// and the result under the user's assumptions. Every number carries its outcome label.
import { useView } from '../app/context.tsx';
import { fmtCount, fmtShare } from '../lib/format.ts';
import { SCENARIO_TERM, SHORT } from '../lib/names.ts';
import { Card } from './ds/Card.tsx';
import type { ScenarioView } from '../lib/viewmodel.ts';
import { AdjustedResult } from './AdjustedResult.tsx';
import { StatusBadge } from './Badge.tsx';
import { LawCheck } from './LawCheck.tsx';
import { Num, RangeText } from './Num.tsx';
import { Term } from './Term.tsx';

export function ScenarioCard({ v, state, stateName }: { v: ScenarioView; state: string; stateName: string }) {
  const { view, href } = useView();
  const delayText = v.delay === 0 ? 'starting at once' : `after a ${v.delay}-year delay`;
  const isZero = Boolean(v.zeroNote) && v.increment.high === 0;
  const caseText =
    v.caseKey === 'after_horizon' ? (
      'Assumes the reform starts after the five years.'
    ) : v.caseKey === 'no_change' ? (
      'Assumes no change to current policy.'
    ) : v.caseKey === 'register_default' ? (
      <>
        <Term term="newly-affected-share">{fmtShare(v.share)} of the reform is new here</Term>, {delayText}.
      </>
    ) : (
      <>
        Assumes <Term term="newly-affected-share">{fmtShare(v.share)} newly affected</Term>, {delayText}.
      </>
    );
  const homesLine = v.name === 'adu' && !isZero && (
    <p className="small">
      About <Num value={v.homes.mid} outcome="completed_homes" linked={false} /> (
      <Term term="completed-homes-equivalent">completed-homes equivalent</Term>; range {fmtCount(v.homes.low)} to {fmtCount(v.homes.high)}).
    </p>
  );
  return (
    <Card
      className="scenario-card"
      labelId={`card-${v.name}`}
      eyebrow={SHORT[v.name]}
      title={<Term term={SCENARIO_TERM[v.name]}>{v.label}</Term>}
    >
      <div className="card-headline">
        <p className="small">
          <Term term="increment">Increment over current law</Term> <StatusBadge status={v.status} />
        </p>
        {isZero ? (
          <p className="zero-note">{v.zeroNote}</p>
        ) : (
          <>
            <p className="headline-number">
              <Num value={v.increment.mid} outcome="permits" years={v.years} />
            </p>
            <p className="small muted">
              (<RangeText v={v.increment} outcome="permits" />). {fmtShare(v.shareOfBaseline)} of the baseline; {caseText}
            </p>
          </>
        )}
      </div>
      <LawCheck v={v} state={state} stateName={stateName} />
      <details className="details card-details">
        <summary>The three layers, what moves it, and your assumptions</summary>
        <dl className="layers" data-tour="layers">
          <div className="layer">
            <dt>
              <Term term="benchmark">Benchmark</Term>: what the source policy produced, moved to {stateName}
            </dt>
            <dd>
              <Num value={v.benchmark.mid} outcome={v.benchmark.outcome} />{' '}
              <span className="muted">
                (<RangeText v={v.benchmark} outcome={v.benchmark.outcome} />)
              </span>
            </dd>
          </div>
          <div className="layer layer-main">
            <dt>
              <Term term="increment">Increment over current law</Term> <StatusBadge status={v.status} />
            </dt>
            <dd>
              {isZero ? (
                <p className="zero-note">{v.zeroNote}</p>
              ) : (
                <>
                  <Num value={v.increment.mid} outcome="permits" years={v.years} />{' '}
                  <span className="muted">
                    (<RangeText v={v.increment} outcome="permits" />)
                  </span>
                  {homesLine}
                </>
              )}
            </dd>
          </div>
          <div className="layer">
            <dt>
              <Term term="total">Total</Term> (baseline plus increment)
            </dt>
            <dd>
              <Num value={v.total.mid} outcome="permits" years={v.years} />{' '}
              <span className="muted">
                (<RangeText v={v.total} outcome="permits" />)
              </span>
            </dd>
          </div>
        </dl>
        {v.mover && !isZero && (
          <p className="mover">
            <strong>
              The assumption that moves this result most (<Term term="tornado">tornado</Term>):
            </strong>{' '}
            {v.mover.label}. From {v.mover.low_text} to {v.mover.high_text}, the increment runs {fmtCount(v.mover.at_low)} to{' '}
            {fmtCount(v.mover.at_high)} permits.
          </p>
        )}
        <AdjustedResult a={v.adjusted} state={state} settings={view.settings} compact />
      </details>
      <p className="card-link">
        <a href={href({ page: 'scenario', scenario: v.name })}>How it's built, by year, the law check and the tornado</a>
      </p>
    </Card>
  );
}
