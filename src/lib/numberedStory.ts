import { playableClassics } from '../data/classics/library';
import { storyPuzzles } from '../data/story';
import { levelExtras } from '../data/anthology/level-extras';
import { guidedClues, openingSlots } from '../data/anthology/intro-clues';
import type { Language, Puzzle } from '../types/game';
import { journeyFromCatalogue } from './story';
import type { ProgressMap } from './storage';

export const NUMBERED_LEVEL_SIZE = 12;
/** Keep the original unlock thresholds when adding optional challenges. */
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
  // Keep old wins in their original level. The URL slot stays fixed even when
  // a puzzle moves on screen, so bookmarks from previous releases still work.
  let start = 0;
  let nextExtra = 0;
  const catalogue: Puzzle[] = [];
  const definitions = sizes.map((size, i) => {
    const original = puzzles.slice(start, start + size);
    start += size;
    const opening = openingSlots[i];
    const additions = levelExtras.slice(nextExtra, nextExtra + (opening ? 3 : 1));
    nextExtra += additions.length;
    const entries = [...original, ...additions];
    const rest = original.map((_, index) => index + 1).filter(slot => !opening?.includes(slot));
    let order: number[];
    if (opening) {
      const [a, b, c, d, e] = opening;
      order = [a, size + 1, b, c, size + 2, d, e, size + 3, ...rest];
    } else {
      order = rest;
      if (additions.length) order.splice(5, 0, size + 1);
    }
    order.forEach((linkSlot, index) => {
      const puzzle = entries[linkSlot - 1];
      const clue = opening && guidedClues[puzzle.answer];
      const difficulty = opening && index < NUMBERED_GOAL ? 1 : clue ? 2 : puzzle.difficulty;
      catalogue.push({
        ...puzzle, clue: clue || puzzle.clue, difficulty, linkSlot,
        number: catalogue.length + 1, story: { level: i + 1, slot: index + 1 },
      });
    });
    return {
      title: (lang === 'ca' ? 'Nivell ' : 'Nivel ') + (i + 1),
      intro: '', size: order.length, goal: NUMBERED_GOAL, threshold: i * NUMBERED_GOAL,
    };
  });
  return { catalogue, definitions };
}

const levels = makeLevels('es');

export function numberedJourney(progress: ProgressMap) {
  return journeyFromCatalogue(levels.catalogue, levels.definitions, progress);
}
