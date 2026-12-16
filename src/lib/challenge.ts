import { getPuzzlesByLang } from '../data/puzzles';
import type { Language, Puzzle } from '../types/game';
import { decodeCustomPuzzle, encodeCustomPuzzle } from './gameEngine';
import { fullArchive, type ArchiveFilter } from './rotation';

/** Reopen a bookmarked selection only if the current drawing actually belongs to it. */
export function archiveFromSearch(search: string, puzzle: Puzzle | null): ArchiveFilter {
  if (!puzzle || puzzle.isCustom) return fullArchive;
  const params = new URLSearchParams(search);
  const series = params.get('serie');
  const press = series === 'lv' && puzzle.source?.publication === 'La Vanguardia';
  return {
    category: press ? 'press' : series === puzzle.category ? puzzle.category : 'all',
    difficulty: params.get('nivel') === String(puzzle.difficulty) ? puzzle.difficulty : 0,
    onlyPending: params.get('pendientes') === '1',
  };
}

/** The address bar keeps navigation choices. The share button sends just the challenge. */
export function archiveAddress(link: string, filter: ArchiveFilter) {
  const url = new URL(link);
  if (filter.category !== 'all') url.searchParams.set('serie', filter.category === 'press' ? 'lv' : filter.category);
  if (filter.difficulty) url.searchParams.set('nivel', String(filter.difficulty));
  if (filter.onlyPending) url.searchParams.set('pendientes', '1');
  return url.href;
}

/** Link to an issue by number even when the recipient plays on a different day or in a different language. */
export function challengeUrl(puzzle: Puzzle, base: string): string {
  const url = new URL(base);
  const original = url.searchParams.get('custom');
  url.search = '';
  url.hash = '';
  if (puzzle.story) {
    url.searchParams.set('modo', 'historia');
    url.searchParams.set('l', puzzle.lang);
    url.searchParams.set('nivel', String(puzzle.story.level));
    url.searchParams.set('j', String(puzzle.story.slot));
  } else if (puzzle.isCustom) {
    // Keep the author's exact payload on a reshare. Adding default hints,
    // for example, would change the URL and fork a player's saved progress.
    const sameChallenge = original && decodeCustomPuzzle(original)?.id === puzzle.id;
    const payload = sameChallenge ? original : encodeCustomPuzzle({
      l: puzzle.lang,
      c: puzzle.category,
      q: puzzle.clue,
      a: puzzle.answer,
      e: puzzle.explanation,
      au: puzzle.author,
      s: puzzle.scene,
      h: puzzle.extraHint,
    });
    url.searchParams.set('custom', payload);
  } else {
    url.searchParams.set('reto', `${puzzle.lang}-${puzzle.number}`);
  }
  return url.href;
}

export function readChallenge(search: string): Puzzle | null {
  const params = new URLSearchParams(search);
  const custom = params.get('custom');
  if (custom) return decodeCustomPuzzle(custom);

  const match = /^(ca|es)-([1-9]\d*)$/.exec(params.get('reto') ?? '');
  if (!match) return null;
  const puzzles = getPuzzlesByLang(match[1] as Language);
  return puzzles.find(p => p.number === Number(match[2])) ?? null;
}

/** Accept the short language/number links used by the first browser prototype too. */
export function initialGame(search: string, preferred: Language) {
  const challenge = readChallenge(search);
  if (challenge) return { lang: challenge.lang, challenge };
  const params = new URLSearchParams(search);
  const requested = params.get('l');
  const lang: Language = requested === 'ca' || requested === 'es' ? requested : preferred;
  const number = params.get('n');
  return {
    lang,
    challenge: number ? readChallenge(`?reto=${lang}-${encodeURIComponent(number)}`) : null,
  };
}
