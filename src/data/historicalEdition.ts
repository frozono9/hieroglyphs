import { historical, getPuzzlesByLang } from './historical';
import { journeyFromCatalogue } from '../lib/story';
import type { ProgressMap } from '../lib/storage';

const entries = getPuzzlesByLang('es');
const count = Math.floor(entries.length / 10);
const levels = Array.from({ length: count }, (_, index) => ({
  title: 'Nivel ' + (index + 1), intro: '', goal: 8, threshold: index * 8,
  size: 10 + Number(index >= count - entries.length % 10),
}));
const places = levels.flatMap(({ size }, i) =>
  Array.from({ length: size }, (_, j) => ({ level: i + 1, slot: j + 1 })));
const catalogue = entries.map((p, index) => ({
  ...p, id: 'level-v1-' + p.id, number: index + 1, story: places[index],
}));
export const numberedJourney = (progress: ProgressMap) => journeyFromCatalogue(catalogue, levels, progress);

function volume(title: string, shelf: number, entries: typeof historical) {
  const native = new Map(entries.map((entry, i) => [i + 1, entry]));
  const numbers = [...native.keys()];
  return { title, shelf, native, numbers, all: numbers, size: entries.length, lang: 'es' };
}

export const library = {
  revista: volume('Blanco y Negro', 1, historical),
};
