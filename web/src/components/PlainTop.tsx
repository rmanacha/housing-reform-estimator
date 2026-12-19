// The reform page's plain top, above the fold of details: what a reader with no training needs to repeat
// the number, each part from fields the page already has. The number with its years (the reader's own where
// they changed an assumption and the page can compute it) and one summary that names the reform with the
// published middle and range, the reader's own estimate labeled apart; the reform in one sentence (the state
// page's); the law in the state page's words. The plain-words test keeps the model's words out of this file.
import { useShared, useView } from '../app/context.tsx';
import { mainPart, readingText } from '../content/readings.ts';
import { fmtCount, horizonText, midText } from '../lib/format.ts';
import { RULES } from '../lib/names.ts';
import { lawClause, plainSummary, shownMid, surveyFee, yoursText, type ScenarioView } from '../lib/viewmodel.ts';
import type { Results } from '../types/results.ts';

export function PlainTop({ r, v, stateLabel }: { r: Results; v: ScenarioView; stateLabel: string }) {
  const { registers } = useShared();
  const { view, href } = useView();
  const law = v.lawSource === 'register' ? registers.current_law[r.meta.state]?.scenarios?.[v.name] : undefined;
  const a = v.adjusted;
  const computed = a.exactness !== 'unchanged' && a.value !== null;
  const mid = shownMid(v);
  const caseOn = v.caseKey !== 'register_default';
  const yours = computed || caseOn;
  const published = r.scenarios[v.name].increment.estimate;
  const survey = v.name === 'fees' ? surveyFee(registers.fee_survey, r.meta.state, stateLabel) : null;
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
        {a.exactness !== 'unchanged' && !computed && (
          <p className="small">This page can't compute your change, so the number leaves it out; the section below gives the command that runs it.</p>
        )}
        <p className="small">
          {plainSummary(stateLabel, RULES[v.name], v.years, published, (law?.current_strength ?? 0) > 0, yours)}
          {yours && ` ${yoursText(published, mid, caseOn ? v.caseLabel : null)}`} Each home counted is one a town approved with a building
          permit.
          {v.name === 'adu' &&
            ' For ADUs that includes some garage and basement conversions, which the Census permit count leaves out. If only new buildings count, this estimate would be about half as large.'}
        </p>
      </div>
      <div className="plain-top">
        <p className="ds-eyebrow">The reform</p>
        <p>{readingText(v.name)}</p>
        {survey && (
          <p>
            {survey.text}{' '}
            <a href={href({ settings: { ...view.settings, total_fee_per_unit: { value: survey.fee } } })}>
              See the estimate at ${fmtCount(survey.fee)}
            </a>
          </p>
        )}
        <p className="ds-eyebrow">Current law</p>
        <p>
          {lawClause(law, stateLabel, mainPart(v.name))} <a href={href({ at: 'law' })}>The law and our reading</a>
        </p>
      </div>
    </section>
  );
}
