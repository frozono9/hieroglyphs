import { magazine, riddles } from './historical';
import type { Language, Puzzle } from '../types/game';
import { PUZZLES_ES as firstES } from './editions/es';
import { compile, type Issue } from './anthology/notation';
import es from './anthology/es';

// Preserve legacy numbers and IDs, including bookmarks and partially played games.
export const PUZZLES_ES: Issue[] = [...firstES, ...compile('es', es, firstES.length),
  ...magazine, ...riddles];

/** Shared links use the published number. Withdrawn puzzles leave gaps, so it isn't an index. */
export const puzzleByNumber = (lang: Language, number: number) =>
  getPuzzlesByLang(lang).find(puzzle => puzzle.number === number);

export function getPuzzlesByLang(lang: Language): Puzzle[] {
  // The Catalan catalogue lives in the «catala» branch.
  return lang === 'es' ? PUZZLES_ES : [];
}
