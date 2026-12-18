import data from './readings.json';

const BY_ID = new Map(data.readings.map((r) => [r.id, r.text]));
const MAIN = new Map(data.readings.map((r) => [r.id, r.main]));

/** The plain description of a reform under its bar on the state page (a test fails first when a reform has no line). */
export function readingText(name: string): string {
  return BY_ID.get(name) ?? '';
}

/** The reform's main part (its gate feature), named where a state has other parts but not this one. */
export function mainPart(name: string): string {
  return MAIN.get(name) ?? '';
}
