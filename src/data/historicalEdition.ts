import { historical, getPuzzlesByLang } from './historical';
import { journeyFromCatalogue } from '../lib/story';
import type { ProgressMap } from '../lib/storage';

const entries = getPuzzlesByLang('es');
// Keep the first 17 levels intact when appending new issues.
const added = entries.length - 179;
const extraLevels = Math.floor(added / 12);
const count = 17 + extraLevels;
const levels = Array.from({ length: count }, (_, index) => ({
  title: 'Nivel ' + (index + 1), intro: '', goal: 8, threshold: index * 8,
  size: index < 17 ? 10 + Number(index >= 8)
    : Math.floor(added / extraLevels) + Number(index >= count - added % extraLevels),
}));
const places = levels.flatMap(({ size }, i) =>
  Array.from({ length: size }, (_, j) => ({ level: i + 1, slot: j + 1 })));
const catalogue = entries.map((p, index) => ({
  ...p, id: 'level-v1-' + p.id, number: index + 1, story: places[index],
  // Give beginners a head start without revealing letters in their saved input.
  clue: places[index].level <= 6 && p.difficulty > 1
    ? p.clue + ' Empieza por «' + p.answer.match(/\p{L}/u)![0].toUpperCase() + '».'
    : p.clue,
}));
export const numberedJourney = (progress: ProgressMap) => journeyFromCatalogue(catalogue, levels, progress);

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
