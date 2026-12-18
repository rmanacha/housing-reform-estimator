import data from './features.json';

// `core` marks the reform's gate: when that feature is not in law, none of the reform counts as in law.
const BY_ID = new Map(data.features.map((f) => [f.id, f]));

/** The short label for a benchmark feature id; the id itself when the content file lacks it (a test fails first). */
export function featureLabel(id: string): string {
  return BY_ID.get(id)?.label ?? id;
}

export function isCore(id: string): boolean {
  return BY_ID.get(id)?.core ?? false;
}
