import { playableClassics } from '../data/classics/library';
import { storyPuzzles } from '../data/story';
import type { Language } from '../types/game';
import { journeyFromCatalogue } from './story';
import type { ProgressMap } from './storage';

export const NUMBERED_LEVEL_SIZE = 12;
/** Wins that open the next level. Two thirds, as in the original levels of six, so nobody loses one. */
export const NUMBERED_GOAL = 8;

function makeLevels(lang: Language) {
  const legacy = storyPuzzles(lang);
  const puzzles = [
    ...legacy,
    // A win in the levels does not resolve the daily edition or archive.
    ...playableClassics(lang).filter(puzzle => !puzzle.story)
      .map(puzzle => ({ ...puzzle, id: 'level-v1-' + puzzle.id })),
  ];
  // The last levels take one more challenge each instead of leaving a short one at the end.
  const count = Math.floor(puzzles.length / NUMBERED_LEVEL_SIZE);
  const longer = puzzles.length % NUMBERED_LEVEL_SIZE;
  const sizes = Array.from({ length: count }, (_, i) => NUMBERED_LEVEL_SIZE + (i >= count - longer ? 1 : 0));
  const places = sizes.flatMap((size, i) => Array.from({ length: size }, (_, k) => ({ level: i + 1, slot: k + 1 })));
  return {
    catalogue: puzzles.map((puzzle, i) => ({ ...puzzle, number: i + 1, story: places[i] })),
    definitions: sizes.map((size, i) => ({
      title: (lang === 'ca' ? 'Nivell ' : 'Nivel ') + (i + 1),
      intro: '', size, goal: NUMBERED_GOAL, threshold: i * NUMBERED_GOAL,
    })),
  };
}

const levels = { ca: makeLevels('ca'), es: makeLevels('es') };

export function numberedJourney(lang: Language, progress: ProgressMap) {
  return journeyFromCatalogue(levels[lang].catalogue, levels[lang].definitions, progress);
}
