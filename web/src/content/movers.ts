import data from './movers.json';

const BY_ID = new Map(data.movers.map((m) => [m.id, m.text]));

/** The plain phrase for the assumption that moves a reform most, by register id; null when the file has none. */
export function moverPhrase(id: string): string | null {
  return BY_ID.get(id) ?? null;
}
