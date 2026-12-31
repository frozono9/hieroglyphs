import { historical, puzzleByNumber } from './historical';
import { compile } from './anthology/notation';
import { content } from './content';
import { journeyFromCatalogue } from '../lib/story';
import type { ProgressMap } from '../lib/storage';

const { comprimidos, primeros, propios } = content.lines;
const { firstPress, ladder: historicalLadder, openingMix, ours, replaced, starters: openingLevels, waves } = content;
const dropped = content.dropped, retired = content.retired;

declare const __SEPARATE_ARCHIVE__: boolean | undefined;
// The standalone historical edition (historicos/) keeps only what the press printed.
const starters = typeof __SEPARATE_ARCHIVE__ !== 'undefined' && __SEPARATE_ARCHIVE__ ? [] : openingLevels;
const GOAL = 8;
const levelOnly = new Map([
  ...compile('es', primeros, 2000).map(p => ({ ...p, generated: true })),
  ...compile('es', comprimidos, 3000),
  ...compile('es', propios, 4000),
].map(p => [p.number, p] as const));
// The label follows the ladder, so it never contradicts the level it is in.
const ladderAfter = (published: number) => [
  ...starters.map(numbers => ({ numbers, difficulty: 1 as const })),
  ...historicalLadder.flatMap((historicalLevel, i) => {
    const added = waves.slice(0, published).flatMap(wave => wave.filter(([after]) => after === i + 1));
    return [historicalLevel, ...added.map(([, numbers]) => numbers)]
      .map(numbers => ({ numbers, difficulty: i < 8 ? 1 as const : i < 17 ? 2 as const : 3 as const }));
  }),
];
const grown = ladderAfter(waves.length);
/** The levels a player sees, opening ones included. The same puzzles in the same order, dealt evenly. */
const LEVELS = 100;
const openers = starters.length ? openingMix : [];
const gone = new Set([...dropped, ...openers.flat()]);
const pressed = grown.slice(starters.length).flatMap(({ numbers, difficulty }) => numbers.map(number => ({ number, difficulty })))
  .filter(({ number }) => !gone.has(number));
const dealt = [...firstPress.map(number => ({ number, difficulty: 1 as const })), ...pressed.filter(({ number }) => !firstPress.includes(number))]
  .flatMap(entry => [entry, ...(starters.length ? ours : []).filter(([after]) => after === entry.number)
    .map(([, number]) => ({ ...entry, number }))]);
const share = (k: number) => Math.round(k * dealt.length / (LEVELS - openingLevels.length));
const ladder = [
  ...openers.map(numbers => numbers.map(number => ({ number, difficulty: 1 as const }))),
  ...Array.from({ length: LEVELS - openingLevels.length }, (_, k) => dealt.slice(share(k), share(k + 1))),
];
const levels = ladder.map((entries, index) => ({
  title: 'Nivel ' + (index + 1), intro: '', goal: GOAL, threshold: index * GOAL, size: entries.length,
}));
const catalogue = ladder.flatMap((entries, i) => entries.map(({ number, difficulty }, j) => {
  const puzzle = levelOnly.get(number) ?? puzzleByNumber('es', number);
  if (!puzzle) throw new Error('No existe el jeroglífico ' + number);
  return { ...puzzle, difficulty, story: { level: i + 1, slot: j + 1 } } as const;
})).map((p, index) => ({ ...p, id: 'level-v1-' + p.id, number: index + 1 }));
const idOf = (number: number) => 'level-v1-es-v2-' + number;
const withdrawn = [...retired].map(idOf);
// The author's own count as opening ones: a win is a win, but it does not make a veteran.
const openingIds = [...starters.flat(), ...(starters.length ? ours.map(([, number]) => number) : [])].map(idOf);
const openersFromPress = openers.flat().filter(number => number < 2000).map(idOf);
const openersFromWaves = openers.flat().filter(number => number >= 3000 && number < 4000).length;
const historicalIds = historicalLadder.flat().map(idOf).concat(withdrawn);
/** For each wave, its puzzles and where it moved every level that was already there. */
const growth = waves.map((wave, i) => {
  const next = ladderAfter(i + 1);
  return {
    ids: wave.flatMap(([, numbers]) => numbers).concat(i === 0 ? replaced : []).map(idOf),
    positions: ladderAfter(i).map(({ numbers }) => next.findIndex(l => l.numbers === numbers)),
  };
});

// How far each level reached before the deal, so that no puzzle that was open closes.
/** The 95 levels there were before that, as puzzle IDs. */
export const levelsBefore = grown.map(({ numbers }) => numbers.map(idOf));
const reaches = grown.map(({ numbers }, i) => Math.max(i, ladder.findIndex(entries => entries.some(e => e.number === numbers.filter(n => !gone.has(n) && !firstPress.includes(n)).at(-1)))));

export function numberedJourney(progress: ProgressMap) {
  const won = (ids: string[]) => ids.filter(id => progress[id]?.status === 'won').length;
  // Some now sit in the opening levels: on their own, they do not make a veteran.
  const press = won(historicalIds.filter(id => !openersFromPress.includes(id))), lent = won(openersFromPress);
  const veteran = press && press + lent, opening = won(openingIds) + (press ? 0 : lent);
  // Whoever has solved a historical level puzzle was already past the opening levels.
  // Without this, adding five levels in front would close the ones they had open.
  // The press in those levels counts on top only for who went past them before it was there:
  // today nobody gets out of them without some of the others.
  const skipped = opening < starters.length * GOAL - openersFromPress.length - openersFromWaves;
  let earned = Math.max(opening + veteran, veteran && starters.length * GOAL + press + (skipped ? lent : 0));
  // The levels added later are open to whoever reaches them, but they are never a toll: the
  // wins that opened a level before a wave still open it, wherever that wave moved it.
  let wins = opening + veteran;
  for (const { ids, positions } of growth) {
    wins += won(ids);
    const reached = Math.min(Math.floor(earned / GOAL), positions.length - 1);
    earned = Math.max(wins, positions[reached] * GOAL + earned % GOAL);
  }
  earned = reaches[Math.min(Math.floor(earned / GOAL), reaches.length - 1)] * GOAL + earned % GOAL;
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
