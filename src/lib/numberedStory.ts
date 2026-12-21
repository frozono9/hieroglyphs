import { playableClassics } from '../data/classics/library';
import { storyPuzzles } from '../data/story';
import { LEVEL_SIZE, SOLVES_PER_PAGE } from '../data/story/collection';
import type { Language } from '../types/game';
import { journeyFromCatalogue } from './story';
import type { ProgressMap } from './storage';

function makeCatalogue(lang: Language) {
  const legacy = storyPuzzles(lang);
  const added = playableClassics(lang).filter(puzzle => !puzzle.story);
  return [
    ...legacy,
    ...added.map((puzzle, index) => {
      const position = legacy.length + index;
      return {
        ...puzzle,
        // A win in the levels does not resolve the daily edition or archive.
        id: 'level-v1-' + puzzle.id,
        number: position + 1,
        story: { level: Math.floor(position / LEVEL_SIZE) + 1, slot: position % LEVEL_SIZE + 1 },
      };
    }),
  ];
}

const catalogues = { ca: makeCatalogue('ca'), es: makeCatalogue('es') };

export function numberedJourney(lang: Language, progress: ProgressMap) {
  const catalogue = catalogues[lang];
  const count = Math.ceil(catalogue.length / LEVEL_SIZE);
  const definitions = Array.from({ length: count }, (_, i) => ({
    title: (lang === 'ca' ? 'Nivell ' : 'Nivel ') + (i + 1),
    intro: '',
    threshold: i * SOLVES_PER_PAGE,
  }));
  return journeyFromCatalogue(catalogue, definitions, progress);
}
