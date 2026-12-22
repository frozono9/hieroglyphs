import { historical, getPuzzlesByLang } from './historical';
import { journeyFromCatalogue } from '../lib/story';
import type { ProgressMap } from '../lib/storage';

const catalogue = getPuzzlesByLang('es').map((p, index) => ({
  ...p, id: 'level-v1-' + p.id, number: index + 1,
  story: { level: Math.floor(index / 10) + 1, slot: index % 10 + 1 },
}));
const levels = Array.from({ length: 50 }, (_, index) => ({
  title: 'Nivel ' + (index + 1), intro: '', size: 10, goal: 8, threshold: index * 8,
}));
export const numberedJourney = (progress: ProgressMap) => journeyFromCatalogue(catalogue, levels, progress);

function volume(title: string, shelf: number, entries: typeof historical) {
  const native = new Map(entries.map((entry, i) => [i + 1, entry]));
  const numbers = [...native.keys()];
  return { title, shelf, native, numbers, all: numbers, size: entries.length, lang: 'es' };
}

export const library = {
  revista: volume('Blanco y Negro', 1, historical.filter(p => p.number <= 497)),
  libro: volume('Demófilo · 1880', 2, historical.filter(p => p.number > 497)),
};
