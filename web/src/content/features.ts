import data from './features.json';

export interface Feature {
  id: string;
  label: string;
  /** The reform's gate: when this feature is not in law, none of the reform counts as in law. */
  core: boolean;
}

export const FEATURES: Feature[] = data.features;
const BY_ID = new Map(FEATURES.map((f) => [f.id, f]));

/** The short label for a benchmark feature id; the id itself when the content file lacks it (a test fails first). */
export function featureLabel(id: string): string {
  return BY_ID.get(id)?.label ?? id;
}

export function isCore(id: string): boolean {
  return BY_ID.get(id)?.core ?? false;
}
