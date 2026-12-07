// The law check behind a card's increment: a lead sentence from the register's feature statuses,
// coverage share and strength, one line per benchmark feature with its status in words, the limits
// on the features not in law, and the review status. The Scenario page shows the same table with
// every source and quote.
import { useShared, useView } from '../app/context.tsx';
import { featureLabel, isCore } from '../content/features.ts';
import { cardLimitations, FEATURE_STATUS, featureStatusText, lawCheckLead, type ScenarioView } from '../lib/viewmodel.ts';
import type { LawFeature } from '../types/results.ts';
import { PlainTag, ReviewBadge } from './Badge.tsx';
import { Tag } from './ds/Tag.tsx';
import { Term } from './Term.tsx';

export function FeatureStatusTag({ f }: { f: LawFeature }) {
  const tone = FEATURE_STATUS[f.status]?.tone ?? 'outline';
  return (
    <Tag tone={tone} size="sm">
      {featureStatusText(f)}
    </Tag>
  );
}

export function FeatureList({ features }: { features: LawFeature[] }) {
  return (
    <ul className="feature-list">
      {features.map((f) => (
        <li key={f.id}>
          <span>
            {featureLabel(f.id)}
            {isCore(f.id) && <span className="muted"> (core)</span>}
          </span>
          <FeatureStatusTag f={f} />
        </li>
      ))}
    </ul>
  );
}

export function LawCheck({ v, state, stateName }: { v: ScenarioView; state: string; stateName: string }) {
  const { registers } = useShared();
  const { href } = useView();
  const law = v.lawSource === 'register' ? registers.current_law[state]?.scenarios?.[v.name] : undefined;
  const link = <a href={href({ page: 'scenario', scenario: v.name })}>Law check</a>;
  if (!law) {
    return (
      <div className="law-check" data-tour="law-note">
        <p>
          <PlainTag tone="sunshine">No law check on file</PlainTag> for this state: the estimate assumes none of the reform is in law. {link}
        </p>
      </div>
    );
  }
  const limits = cardLimitations(law.features);
  return (
    <div className="law-check" data-tour="law-note">
      <p>
        <strong>
          <Term term="current-law">Current law</Term>:
        </strong>{' '}
        {lawCheckLead(law, stateName, v.years)} {link}
      </p>
      <FeatureList features={law.features} />
      {limits.length > 0 && <p className="small muted">{limits.join(' ')}</p>}
      {v.humanReview && (
        <p className="small">
          <ReviewBadge review={v.humanReview} />
        </p>
      )}
    </div>
  );
}
