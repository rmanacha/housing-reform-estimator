import type { BundleIndex, ScenarioName } from '../types/results.ts';

/** Short names for chart rows and table headers (the full label comes from the results file). */
export const SHORT: Record<ScenarioName, string> = {
  adu: 'ADUs by right',
  missing_middle: 'Missing middle',
  tod: 'Transit-oriented density',
  parking: 'No parking minimums',
  fees: 'Fees cut in half',
};

/** Each reform as a summary sentence names it ("Under the proposed statewide rules for ..."). */
export const RULES: Record<ScenarioName, string> = {
  adu: 'the proposed statewide rules for accessory dwelling units (ADUs)',
  missing_middle: 'the proposed statewide rules for two to six homes on lots zoned for one',
  tod: 'the proposed statewide rules for taller buildings near train and ferry stops',
  parking: 'the proposed statewide end to parking minimums',
  fees: 'the proposed statewide cut in builder fees',
};

/** Each reform as a heading names its estimate ("Why the ADU estimate changes"). */
export const ESTIMATE: Record<ScenarioName, string> = {
  adu: 'ADU',
  missing_middle: 'missing middle',
  tod: 'transit',
  parking: 'parking',
  fees: 'fee',
};

/** The state's display name from index.json, or its code when the index has no row for it. */
export function stateName(index: BundleIndex, st: string): string {
  return index.states.find((s) => s.state === st)?.name ?? st;
}

export const SCENARIO_TERM: Record<ScenarioName, string> = {
  adu: 'adu',
  missing_middle: 'missing-middle',
  tod: 'tod',
  parking: 'parking-minimum',
  fees: 'fees',
};
