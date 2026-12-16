import type { Language, Puzzle } from '../types/game';
import { getDailyPuzzle, getLocalDateKey } from './gameEngine';
import type { ProgressMap } from './storage';

export interface ArchiveFilter {
  category: 'all' | 'press' | Puzzle['category'];
  difficulty: 0 | Puzzle['difficulty'];
  onlyPending: boolean;
}

export const fullArchive: ArchiveFilter = { category: 'all', difficulty: 0, onlyPending: false };

export function inCollection(puzzle: Puzzle, { category, difficulty }: ArchiveFilter) {
  if (difficulty && puzzle.difficulty !== difficulty) return false;
  if (category === 'press') return puzzle.source?.publication === 'La Vanguardia';
  return category === 'all' || puzzle.category === category;
}

// Start with an editorial mix of word breaks, spatial tricks, sounds and titles.
// Issue numbers are permanent, including when a new set of puzzles is appended.
const sampler: Record<Language, number[]> = {
  es: [14, 131, 25, 11, 3, 5, 64, 106, 20, 71, 9, 238, 155, 221, 12, 191, 149, 29],
  ca: [3, 31, 11, 102, 43, 180, 24, 2, 5, 229, 103, 73, 12, 123, 45, 15, 224, 55],
};

/** Leave tomorrow's puzzle for tomorrow whenever there's something else to play. */
export function nextChallenge(
  puzzles: Puzzle[],
  active: Puzzle,
  progress: ProgressMap,
  today = new Date(),
  filter = fullArchive,
): Puzzle | undefined {
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const daily = getDailyPuzzle(puzzles, today);
  const upcoming = getDailyPuzzle(puzzles, tomorrow);
  const available = puzzles.filter(p =>
    p.id !== active.id && inCollection(p, filter) && (!progress[p.id] || progress[p.id].status === 'playing')
  );
  const choices = available.filter(p => p.id !== upcoming?.id && p.id !== daily?.id).reverse();
  for (const number of sampler[active.lang]) {
    const choice = choices.find(p => p.number === number);
    if (choice) return choice;
  }
  return choices.find(p => p.category !== active.category && p.difficulty !== active.difficulty)
    ?? choices.find(p => p.category !== active.category)
    ?? choices[0]
    ?? available.find(p => p.id === daily?.id)
    ?? available[0];
}

/**
 * An archive visit (or an earlier rotation) must not show the answer at
 * the start of a new daily. Keep the saved game for every other issue.
 */
export function progressForDay(
  saved: ProgressMap,
  daily: Puzzle,
  today = new Date(),
): ProgressMap {
  const entry = saved[daily.id];
  if (!entry || entry.playedOn === getLocalDateKey(today)) return saved;
  const visible = { ...saved };
  delete visible[daily.id];
  return visible;
}
