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
  // The original 14 levels end with the 14 reader exclusives, after issue 413.
  // Keep their slots and shared links stable as new daily issues are appended.
  const extra = playableClassics(lang).filter(puzzle => !puzzle.story);
  const ordered = [...extra.filter(p => p.number <= 413), ...extra.filter(p => p.number > 413)];
  const puzzles = [
    ...legacy,
    // A win in the levels does not resolve the daily edition or archive.
    ...ordered.map(puzzle => ({ ...puzzle, id: 'level-v1-' + puzzle.id })),
  ];
  const sizes = [...Array<number>(11).fill(NUMBERED_LEVEL_SIZE), 13, 13, 13];
  const added = puzzles.length - sizes.reduce((sum, size) => sum + size, 0);
  const count = Math.max(1, Math.floor(added / NUMBERED_LEVEL_SIZE));
  const perLevel = Math.floor(added / count);
  const longer = added % count;
  for (let i = 0; i < count; i++) sizes.push(perLevel + (i >= count - longer ? 1 : 0));
  const places = sizes.flatMap((size, i) => Array.from({ length: size }, (_, k) => ({ level: i + 1, slot: k + 1 })));
  return {
    catalogue: puzzles.map((puzzle, i) => ({ ...puzzle, number: i + 1, story: places[i] })),
    definitions: sizes.map((size, i) => ({
      title: (lang === 'ca' ? 'Nivell ' : 'Nivel ') + (i + 1),
      intro: '', size, goal: NUMBERED_GOAL, threshold: i * NUMBERED_GOAL,
    })),
  };
}

const levels = makeLevels('es');

export function numberedJourney(progress: ProgressMap) {
  return journeyFromCatalogue(levels.catalogue, levels.definitions, progress);
}
