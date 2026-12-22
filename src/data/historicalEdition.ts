import { historical, puzzleByNumber } from './historical';
import { ladder as historicalLadder, starters as openingLevels } from './ladder';
import primeros from './anthology/primeros';
import { compile } from './anthology/notation';
import { retired } from './retired';
import { journeyFromCatalogue } from '../lib/story';
import type { ProgressMap } from '../lib/storage';

declare const __SEPARATE_ARCHIVE__: boolean | undefined;
// The standalone historical edition (historicos/) keeps only what the press printed.
const starters = typeof __SEPARATE_ARCHIVE__ !== 'undefined' && __SEPARATE_ARCHIVE__ ? [] : openingLevels;
const easy = new Map(compile('es', primeros, 2000).map(p => [p.number, { ...p, generated: true }]));
const ladder = [...starters, ...historicalLadder];
const levels = ladder.map((numbers, index) => ({
  title: 'Nivel ' + (index + 1), intro: '', goal: 8, threshold: index * 8, size: numbers.length,
}));
// The label follows the ladder, so it never contradicts the level it is in.
const difficultyOf = (level: number) => level - starters.length <= 8 ? 1 : level - starters.length <= 17 ? 2 : 3;
const catalogue = ladder.flatMap((numbers, i) => numbers.map((number, j) => {
  const puzzle = easy.get(number) ?? puzzleByNumber('es', number);
  if (!puzzle) throw new Error('No existe el jeroglífico ' + number);
  return { ...puzzle, difficulty: difficultyOf(i + 1), story: { level: i + 1, slot: j + 1 } } as const;
})).map((p, index) => ({ ...p, id: 'level-v1-' + p.id, number: index + 1 }));
const withdrawn = [...retired].map(number => 'level-v1-es-v2-' + number);
const historicalIds = catalogue.filter(p => !('generated' in p)).map(p => p.id).concat(withdrawn);
const startersGoal = starters.length * 8;

export function numberedJourney(progress: ProgressMap) {
  const won = (ids: string[]) => ids.filter(id => progress[id]?.status === 'won').length;
  const veteran = won(historicalIds);
  const wins = won(catalogue.map(p => p.id)) + won(withdrawn);
  // Whoever has solved a historical level puzzle was already past the opening levels.
  // Without this, adding five levels in front would close the ones they had open.
  const earned = veteran ? Math.max(wins, startersGoal + veteran) : wins;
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
