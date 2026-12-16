import type { Language, Puzzle } from '../types/game';
import { PUZZLES_CA as firstCA } from './editions/ca';
import { PUZZLES_ES as firstES } from './editions/es';
import { compile, type Issue } from './anthology/notation';
import ca from './anthology/ca';
import es from './anthology/es';

// Preserve legacy numbers and IDs, including bookmarks and partially played games.
export const PUZZLES_CA: Issue[] = [...firstCA, ...compile('ca', ca, firstCA.length)];
export const PUZZLES_ES: Issue[] = [...firstES, ...compile('es', es, firstES.length)];

export function getPuzzlesByLang(lang: Language): Puzzle[] {
  return lang === 'ca' ? PUZZLES_CA : PUZZLES_ES;
}
