import { archiveAddress, archiveFromSearch, challengeUrl, initialGame } from './challenge';
import { fullArchive, type ArchiveFilter } from './rotation';
import { journeyFor } from './story';
import { bookFrom, issueNumber, lastBook, lastIssue, type Book } from '../data/classics/collection';
import type { Language, Puzzle } from '../types/game';
import type { ProgressMap } from './storage';

export type Screen = 'cover' | 'journey' | 'level' | 'edition' | 'game' | 'classics';
export interface Route {
  screen: Screen;
  lang: Language;
  challenge: Puzzle | null;
  filter: ArchiveFilter;
  level?: number;
  locked?: number;
  issue?: number;
  book?: Book;
}

export const page = (lang: Language, screen: Screen, level?: number): Route =>
  ({ lang, screen, level, challenge: null, filter: fullArchive });

export function game(puzzle: Puzzle, filter = fullArchive): Route {
  return { ...page(puzzle.lang, 'game', puzzle.story?.level), challenge: puzzle, filter };
}

export function readRoute(search: string, preferred: Language, saved: ProgressMap): Route {
  const params = new URLSearchParams(search);
  const { lang, challenge } = initialGame(search, preferred);
  if (challenge) return game(challenge, archiveFromSearch(search, challenge));
  switch (params.get('modo')) {
    case 'historia': {
      const journey = journeyFor(lang, saved);
      const n = Number(params.get('nivel'));
      const level = journey.levels.find(l => l.number === n);
      if (!level) return page(lang, 'journey');
      if (!level.available) return { ...page(lang, 'journey'), locked: n };
      const target = level.puzzles.find(p => p.story?.slot === Number(params.get('j')));
      return target ? game(target) : page(lang, 'level', n);
    }
    case 'edicion': return page(lang, 'edition');
    case 'clasicos': {
      const book = params.has('coleccion') || params.has('ficha') ? bookFrom(params.get('coleccion')) : lastBook();
      return { ...page(lang, 'classics'), book,
        issue: params.has('ficha') ? issueNumber(Number(params.get('ficha'))) : lastIssue(book) };
    }
    case 'diario': return page(lang, 'game');
    default:
      // Honour bookmarks from before the cover existed.
      if (params.has('n') || params.has('custom') || params.has('reto') ||
          (params.has('l') && !params.has('modo'))) return page(lang, 'game');
      return page(lang, 'cover');
  }
}

export function addressFor(route: Route, base: string, preferred: Language) {
  const { challenge, filter, lang, screen, level } = route;
  if (challenge) return archiveAddress(challengeUrl(challenge, base), filter);
  const url = new URL(base);
  url.hash = '';
  url.search = '';
  if (screen === 'game') url.searchParams.set('modo', 'diario');
  if (screen === 'edition') url.searchParams.set('modo', 'edicion');
  if (screen === 'classics') {
    url.searchParams.set('modo', 'clasicos');
    if (route.book && route.book !== 'montesdeoca') url.searchParams.set('coleccion', route.book);
    url.searchParams.set('ficha', String(route.issue ?? 1));
  }
  if (screen === 'level' || screen === 'journey') url.searchParams.set('modo', 'historia');
  if (screen === 'cover' && lang !== preferred) url.searchParams.set('modo', 'inicio');
  if (screen === 'journey' || screen === 'level' || lang !== preferred) url.searchParams.set('l', lang);
  if (screen === 'level') url.searchParams.set('nivel', String(level));
  return url.href;
}

export function canOpen(route: Route, saved: ProgressMap) {
  if (!route.level) return true;
  const level = journeyFor(route.lang, saved).levels[route.level - 1];
  return level?.available && (!route.challenge || level.puzzles.some(p => p.id === route.challenge?.id));
}
