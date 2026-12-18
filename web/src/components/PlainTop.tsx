// The reform page's plain top, above the "For analysts" fold: what a reader with no training needs to
// repeat the number, each part from fields the page already has. The reform in one sentence (the state
// page's), the number with its range and years (the reader's own where they changed an assumption and the
// page can compute it), the law in the state page's words, and one sentence that is safe to repeat. The
// plain-words test keeps the model's words out of this file.
import { useShared } from '../app/context.tsx';
import { mainPart, readingText } from '../content/readings.ts';
import { fmtCount, horizonText, midText } from '../lib/format.ts';
import { lawClause, safeToSay, type ScenarioView } from '../lib/viewmodel.ts';
import type { Results } from '../types/results.ts';

export function PlainTop({ r, v, stateLabel }: { r: Results; v: ScenarioView; stateLabel: string }) {
  const { registers } = useShared();
  const law = v.lawSource === 'register' ? registers.current_law[r.meta.state]?.scenarios?.[v.name] : undefined;
  const a = v.adjusted;
  const computed = a.exactness !== 'unchanged' && a.value !== null;
  const mid = computed ? (a.value as number) : v.increment.mid;
  const yours = computed || v.caseKey !== 'register_default';
  return (
    <section id="number" aria-labelledby="number-h" className="sec number">
      <div className="number-block">
        <div className="number-head">
          <h2 id="number-h" className="ds-eyebrow">
            The number
          </h2>
          <div className="motif motif--sm" aria-hidden="true" />
        </div>
        <p className="headline-number">
          <span className="num-value">{midText(mid)}</span>
          <span className="number-words">
            more homes permitted {horizonText(v.years)}
            {yours && ` with your assumptions${a.exactness === 'interpolated' ? ' (interpolated)' : ''}`}
          </span>
        </p>
        <p className="small">
          Range {fmtCount(v.increment.low)} to {fmtCount(v.increment.high)}. Each home counted is one a town approved with a building permit.
        </p>
      </div>
      <div className="plain-top">
        <p className="ds-eyebrow">The reform</p>
        <p>{readingText(v.name)}</p>
        <p className="ds-eyebrow">Current law</p>
        <p>{lawClause(law, stateLabel, mainPart(v.name))}</p>
        <p className="ds-eyebrow">What you can safely say</p>
        <p>{safeToSay(stateLabel, v.years, mid, v.increment, yours, (law?.current_strength ?? 0) > 0)}</p>
        {a.exactness !== 'unchanged' && !computed && (
          <p className="small muted">This page can't compute your change, so the number leaves it out; For analysts gives the command that runs it.</p>
        )}
      </div>
    </section>
  );
}
