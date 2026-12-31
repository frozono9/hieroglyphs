import type { Puzzle } from '../types/game';
import { content } from './content';

// What is said once a puzzle is solved. Levels and Hoy share the texts, so both are kept by the
// number of the puzzle: 'level-v1-es-v2-388' and 'hoy-es-v2-388' are 388. The films use the same
// numbers for other puzzles, and have no texts.
const numberOf = (p: Pick<Puzzle, 'id' | 'story'>) => p.story?.level === 0 ? '' : /^(?:level-v1-|hoy-)?es-v2-(\d+)$/.exec(p.id)?.[1] ?? '';

/** Why that answer fits the question: the joke, or what the saying means. How the drawing is
 *  read is another thing, and that is `explanation`. */
export const whyOf = (p: Pick<Puzzle, 'id' | 'story'>): string => content.why[numberOf(p)] ?? '';

/** The word each drawing stands for, in order, when every drawing has one of its own. In
 *  'GA(TA) VIO (GA)TA' the brackets hold what the drawing says and the answer leaves out, and
 *  '_' joins the words of one drawing. The small words that nobody drew are not there. */
export function piecesOf(p: Pick<Puzzle, 'id' | 'story' | 'scene'>): string[] | null {
  const words = content.pieces[numberOf(p)]?.split(' ');
  const { tokens, bottomTokens, layout = 'row' } = p.scene;
  return words && layout === 'row' && !bottomTokens?.length && words.length === tokens.length ? words.map(w => w.replaceAll('_', ' ')) : null;
}
