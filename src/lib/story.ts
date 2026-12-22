import { chapters, storyPuzzles } from '../data/story';
import { LEVEL_SIZE, LEVEL_THRESHOLDS, SOLVES_PER_PAGE } from '../data/story/collection';
import type { Language, Puzzle, PuzzleProgress } from '../types/game';
import type { StoryLevel } from '../types/storyUI';
import { buildGuessRecord, getKeyboardStatuses, MAX_ATTEMPTS } from './gameEngine';
import type { ProgressMap } from './storage';

export function journeyFor(lang: Language, progress: ProgressMap, bookmark?: string | null) {
  const definitions = LEVEL_THRESHOLDS.map((threshold, i) => ({ ...chapters[lang][i], threshold }));
  return journeyFromCatalogue(storyPuzzles(lang), definitions, progress, bookmark);
}

type LevelDefinition = Pick<StoryLevel, 'title' | 'intro' | 'threshold'> & {
  /** Challenges in the level, and wins needed to complete it. The campaign uses six and four. */
  size?: number;
  goal?: number;
};

export function journeyFromCatalogue(
  catalogue: Puzzle[],
  definitions: LevelDefinition[],
  progress: ProgressMap,
  bookmark?: string | null,
  /** Every win counts, wherever the puzzle now sits: reordering levels never closes one.
   *  Lists the wins of withdrawn puzzles too, which still keep their levels open. */
  withdrawn?: string[],
) {
  const isWon = (id: string) => progress[id]?.status === 'won';
  const wins = catalogue.filter(p => isWon(p.id)).length;
  const earned = withdrawn && wins + withdrawn.filter(isWon).length;
  let totalSolved = 0;
  let pagesFound = 0;
  let first = 0;
  const levels: StoryLevel[] = definitions.map(({ size = LEVEL_SIZE, goal = SOLVES_PER_PAGE, ...definition }, i) => {
    const available = (earned ?? totalSolved) >= definition.threshold;
    const puzzles = catalogue.slice(first, first + size);
    first += size;
    // Only earlier, playable chapters can open a chapter. Never trust a saved count or a link.
    const solved = available ? puzzles.filter(p => progress[p.id]?.status === 'won').length : 0;
    const complete = solved >= Math.min(goal, puzzles.length);
    if (complete) pagesFound++;
    totalSolved += solved;
    return { number: i + 1, ...definition, available, complete, solved, puzzles };
  });

  if (withdrawn) totalSolved = wins;
  const open = levels.filter(l => l.available);
  const entries = open.flatMap(l => l.puzzles);
  const unread = (p: Puzzle) => progress[p.id]?.status !== 'won';
  const recent = entries.find(p => p.id === bookmark && unread(p));
  const won = entries.filter(p => !unread(p)).map(p => progress[p.id]);
  const pending = open.slice().reverse().filter(l => l.solved < l.puzzles.length);
  // Start at the latest unlocked stop. When the route ends, collect any missing pages.
  const goal = pending.find(l => !l.complete) ?? pending[0];
  const suggested = recent ?? goal?.puzzles.find(unread);
  const currentLevel = suggested?.story?.level ?? open.length;
  const nextLevel = levels.find(l => !l.available);
  return {
    levels, totalSolved, earned: earned ?? totalSolved, totalPuzzles: catalogue.length, pagesFound, currentLevel, suggested, nextLevel,
    firstTry: won.filter(win => attemptCount(win) === 1).length,
    unassisted: won.filter(win => !win.extraHintUsed && !win.revealedIndices.length).length,
    nextGoal: nextLevel?.threshold ?? catalogue.length,
    bookComplete: pagesFound === levels.length,
    allSolved: totalSolved === catalogue.length,
  };
}

export type JourneyState = ReturnType<typeof journeyFor>;

export function nextInLevel(level: StoryLevel, current: Puzzle, progress: ProgressMap) {
  const index = level.puzzles.findIndex(p => p.id === current.id);
  if (!level.available || index === -1) return undefined;
  return [...level.puzzles.slice(index + 1), ...level.puzzles.slice(0, index)]
    .find(p => progress[p.id]?.status !== 'won');
}

/** Fixed-length history for free retries. Colours keep information from every attempt. */
export function applyGuess(puzzle: Puzzle, progress: PuzzleProgress, input: string): PuzzleProgress {
  if (progress.status !== 'playing') return progress;
  const record = buildGuessRecord(input, puzzle);
  const guesses = [...progress.guesses, record];
  const lost = !puzzle.story && guesses.length >= MAX_ATTEMPTS;
  const status = record.isWin ? 'won' : lost ? 'lost' : 'playing';
  const earlier = puzzle.story ? guesses.splice(0, Math.max(0, guesses.length - MAX_ATTEMPTS)) : [];
  return {
    ...progress, guesses, status,
    ...(earlier.length ? {
      previousAttempts: (progress.previousAttempts ?? 0) + earlier.length,
      earlierKeys: getKeyboardStatuses(earlier, progress.earlierKeys),
    } : {}),
    completedAt: status === 'playing' ? undefined : new Date().toISOString(),
  };
}

export function attemptCount(progress: PuzzleProgress) {
  return (progress.previousAttempts ?? 0) + progress.guesses.length;
}

/** All awards are derived from a transition, so revisiting a solved card cannot pay twice. */
export function storyAward(before: JourneyState, after: JourneyState, level: number) {
  const page = !before.levels[level - 1].complete && after.levels[level - 1].complete;
  const unlocked = after.levels.find((l, i) => l.available && !before.levels[i].available);
  const book = !before.bookComplete && after.bookComplete;
  const perfect = !before.allSolved && after.allSolved;
  return page || unlocked || book || perfect ? { page, unlocked, book, perfect, level } : null;
}

export type StoryAward = NonNullable<ReturnType<typeof storyAward>>;
