import type { Language, Puzzle } from '../types/game';
import { PUZZLES_CA as firstCA } from './editions/ca';
import { PUZZLES_ES as firstES } from './editions/es';
import { compile, type Issue } from './anthology/notation';
import ca from './anthology/ca';
import es from './anthology/es';
import blancoYNegro from './anthology/blanco-y-negro';

// Preserve legacy numbers and IDs, including bookmarks and partially played games.
export const PUZZLES_CA: Issue[] = [...firstCA, ...compile('ca', ca, firstCA.length)];
export const PUZZLES_ES: Issue[] = [...firstES, ...compile('es', es, firstES.length),
  ...compile('es', blancoYNegro, 366)];

/** Shared links use the published number. Withdrawn puzzles leave gaps, so it isn't an index. */
export const puzzleByNumber = (lang: Language, number: number) =>
  getPuzzlesByLang(lang).find(puzzle => puzzle.number === number);

export function getPuzzlesByLang(lang: Language): Puzzle[] {
  return lang === 'ca' ? PUZZLES_CA : PUZZLES_ES;
}
