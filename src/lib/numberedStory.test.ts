import { describe, expect, it } from 'vitest';
import { playableClassics } from '../data/classics/library';
import { storyPuzzles } from '../data/story';
import { buildGuessRecord } from './gameEngine';
import { numberedJourney } from './numberedStory';
import type { ProgressMap } from './storage';

describe('numbered levels', () => {
  for (const [lang, count, size] of [['es', 70, 416], ['ca', 69, 410]] as const) {
    it(`uses the entire ${lang} catalogue once and preserves the six original level IDs`, () => {
      const journey = numberedJourney(lang, {});
      const puzzles = journey.levels.flatMap(level => level.puzzles);
      expect(journey.levels).toHaveLength(count);
      expect(journey.totalPuzzles).toBe(size);
      expect(new Set(puzzles.map(p => p.id)).size).toBe(size);
      expect(puzzles.slice(0, 36)).toEqual(storyPuzzles(lang));
      const extra = playableClassics(lang).filter(p => !p.story);
      expect(puzzles.slice(36).map(p => p.id)).toEqual(extra.map(p => 'level-v1-' + p.id));
      expect(journey.levels.filter(level => level.available)).toHaveLength(1);
      expect(journey.levels.at(-1)?.puzzles.length).toBe(2);
    });
  }

  it('allows the last level to be completed with its two remaining puzzles', () => {
    const initial = numberedJourney('ca', {});
    const won = initial.levels.flatMap(level => level.puzzles.slice(0, 4));
    const progress: ProgressMap = Object.fromEntries(won.map(puzzle => [
      puzzle.id,
      { puzzleId: puzzle.id, guesses: [buildGuessRecord(puzzle.answer, puzzle)],
        status: 'won', revealedIndices: [], extraHintUsed: false },
    ]));
    expect(numberedJourney('ca', progress).levels.at(-1)).toMatchObject({
      available: true, complete: true, solved: 2,
    });
  });

  it('unlocks levels from saved earlier victories and ignores wins in locked levels', () => {
    const initial = numberedJourney('es', {});
    const won = initial.levels.slice(0, 6).flatMap(level => level.puzzles.slice(0, 4));
    const lockedPuzzle = initial.levels.at(-1)!.puzzles[0];
    const progress: ProgressMap = Object.fromEntries([...won, lockedPuzzle].map(puzzle => [
      puzzle.id,
      { puzzleId: puzzle.id, guesses: [buildGuessRecord(puzzle.answer, puzzle)],
        status: 'won', revealedIndices: [], extraHintUsed: false },
    ]));
    const journey = numberedJourney('es', progress);
    expect(journey.totalSolved).toBe(24);
    expect(journey.levels[6].available).toBe(true);
    expect(journey.levels.at(-1)?.solved).toBe(0);
  });
});
