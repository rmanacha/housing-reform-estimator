import data from './readings.json';

const BY_ID = new Map(data.readings.map((r) => [r.id, r.text]));

/** The plain description of a reform under its bar on the state page (a test fails first when a reform has no line). */
export function readingText(name: string): string {
  return BY_ID.get(name) ?? '';
}
