import { historical, puzzleByNumber } from './historical';
import { additions, ladder as historicalLadder, starters as openingLevels } from './ladder';
import comprimidos from './anthology/comprimidos';
import primeros from './anthology/primeros';
import { compile } from './anthology/notation';
import { retired } from './retired';
import { journeyFromCatalogue } from '../lib/story';
import type { ProgressMap } from '../lib/storage';

declare const __SEPARATE_ARCHIVE__: boolean | undefined;
// The standalone historical edition (historicos/) keeps only what the press printed.
const starters = typeof __SEPARATE_ARCHIVE__ !== 'undefined' && __SEPARATE_ARCHIVE__ ? [] : openingLevels;
const GOAL = 8;
const levelOnly = new Map([
  ...compile('es', primeros, 2000).map(p => ({ ...p, generated: true })),
  ...compile('es', comprimidos, 3000),
].map(p => [p.number, p] as const));
const later = new Map(additions);
const ladder = [
  ...starters.map(numbers => ({ numbers, difficulty: 1 as const })),
  ...historicalLadder.flatMap((numbers, i) => {
    // The label follows the ladder, so it never contradicts the level it is in.
    const difficulty = i < 8 ? 1 as const : i < 17 ? 2 as const : 3 as const;
    const added = later.get(i + 1);
    return [{ numbers, difficulty }, ...(added ? [{ numbers: added, difficulty }] : [])];
  }),
];
const levels = ladder.map(({ numbers }, index) => ({
  title: 'Nivel ' + (index + 1), intro: '', goal: GOAL, threshold: index * GOAL, size: numbers.length,
}));
const catalogue = ladder.flatMap(({ numbers, difficulty }, i) => numbers.map((number, j) => {
  const puzzle = levelOnly.get(number) ?? puzzleByNumber('es', number);
  if (!puzzle) throw new Error('No existe el jeroglífico ' + number);
  return { ...puzzle, difficulty, story: { level: i + 1, slot: j + 1 } } as const;
})).map((p, index) => ({ ...p, id: 'level-v1-' + p.id, number: index + 1 }));
const idOf = (number: number) => 'level-v1-es-v2-' + number;
const withdrawn = [...retired].map(idOf);
const openingIds = starters.flat().map(idOf);
const historicalIds = historicalLadder.flat().map(idOf).concat(withdrawn);
const addedIds = additions.flatMap(([, numbers]) => numbers).map(idOf);
/** Where each level of the first ladder, before the additions, sits now. */
const positions = [...starters, ...historicalLadder].map(numbers => ladder.findIndex(l => l.numbers === numbers));

export function numberedJourney(progress: ProgressMap) {
  const won = (ids: string[]) => ids.filter(id => progress[id]?.status === 'won').length;
  const veteran = won(historicalIds), opening = won(openingIds);
  // Whoever has solved a historical level puzzle was already past the opening levels.
  // Without this, adding five levels in front would close the ones they had open.
  const before = Math.max(opening + veteran, veteran && starters.length * GOAL + veteran);
  // The levels added later are open to whoever reaches them, but they are never a toll: the
  // wins that opened a level of the first ladder still open it, wherever it sits now.
  const reached = Math.min(Math.floor(before / GOAL), positions.length - 1);
  const earned = Math.max(opening + veteran + won(addedIds), positions[reached] * GOAL + before % GOAL);
  return journeyFromCatalogue(catalogue, levels, progress, null, earned);
}

function volume(title: string, shelf: number) {
  const entries = historical.filter(p => p.source?.title.startsWith(title + ' ·'));
  const native = new Map(entries.map((entry, i) => [i + 1, entry]));
  const numbers = [...native.keys()];
  return { title, shelf, native, numbers, all: numbers, size: entries.length, lang: 'es' };
}

export const library = {
  revista: volume('Blanco y Negro', 1),
  // Shelf 2 belonged to a withdrawn collection.
  diluvio: volume('El Diluvio', 3),
  cuba: volume('Cuba y América', 4),
  gato: volume('El Gato Negro', 5),
  barcelonesa: volume('La Ilustración Barcelonesa', 6),
  siglo: volume('El Siglo Pintoresco', 7),
  museo: volume('El Museo Universal', 8),
  garbanzo: volume('El Garbanzo', 9),
};
