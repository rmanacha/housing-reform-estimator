// The law-check checklist on the reform page: one line per benchmark feature with its status in
// words and a tag (color is never the only cue). The statuses and their words are in viewmodel.ts.
import { featureLabel, isCore } from '../content/features.ts';
import { FEATURE_STATUS, featureStatusText } from '../lib/viewmodel.ts';
import type { LawFeature } from '../types/results.ts';
import { Tag } from './ds/Tag.tsx';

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
