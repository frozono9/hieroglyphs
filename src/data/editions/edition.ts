import type { Language, Puzzle, RebusScene, RebusToken } from '../../types/game';

export interface Entry extends Omit<Puzzle, 'id' | 'lang' | 'number'> {
  /** The decoded pieces, in order. Only spaces, punctuation and accents may change. */
  reading: string;
  source: NonNullable<Puzzle['source']>;
  sceneDescription: string;
}

// Keep published numbers stable. The previous edition used es-1, ca-1, etc.
// Reusing those keys would carry guesses into completely different puzzles.
export function publish(lang: Language, entries: Entry[]) {
  return entries.map((entry, index) => ({
    ...entry,
    lang,
    number: index + 1,
    id: `${lang}-v2-${index + 1}`,
  }));
}

export const emoji = (content: string, options?: Partial<RebusToken>): RebusToken =>
  ({ kind: 'emoji', content, ...options });
export const type = (content: string, options?: Partial<RebusToken>): RebusToken =>
  ({ kind: 'text', content, ...options });
export const sign = (content: string): RebusToken => ({ kind: 'operator', content });
export const element = (content: string, atomicNumber: number): RebusToken =>
  ({ kind: 'element', content, atomicNumber });
export const row = (...tokens: RebusToken[]): RebusScene => ({ layout: 'row', tokens });
export const stack = (tokens: RebusToken[], bottomTokens: RebusToken[], divider = false): RebusScene =>
  ({ layout: divider ? 'over-under' : 'stack', tokens, bottomTokens, divider });

export const cinema = (n: number) => ({
  collection: 'cine' as const, issue: n,
  title: `Retos Matemáticos · Cine, n.º ${n}`,
  url: 'https://retomania.blogspot.com/2020/03/jeroglificos-peliculas-de-cine.html',
});

// Some archive pages print the solution to the previous puzzle. Give the
// date of the page we can actually cite, not an inferred publication date.
export const newspaper = (credit: string, url: string) => ({
  publication: 'La Vanguardia' as const,
  title: `La Vanguardia · ${credit}`,
  url,
  archive: new URL(url).hostname.startsWith('hemeroteca'),
});
