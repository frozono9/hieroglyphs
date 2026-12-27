import type { Puzzle } from '../types/game';
import more from './hints.json' with { type: 'json' };

// The first hint is the puzzle's own. The second says what the answer is and the third,
// how to read the drawing, without ever giving the answer. Levels and Hoy share the texts.
const texts = more as Record<string, string[]>;
export const hintsOf = (p: Pick<Puzzle, 'id' | 'extraHint'>) =>
  [p.extraHint, ...(texts[p.id] ?? texts['level-v1-' + p.id.replace(/^hoy-/, '')] ?? [])];
