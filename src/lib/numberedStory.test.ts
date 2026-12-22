import { describe, expect, it } from 'vitest';
import { LEVEL_SIZE, SOLVES_PER_PAGE } from '../data/story/collection';
import { playableClassics } from '../data/classics/library';
import { storyPuzzles } from '../data/story';
import { buildGuessRecord } from './gameEngine';
import { numberedJourney } from './numberedStory';
import type { ProgressMap } from './storage';

describe('numbered levels', () => {
  for (const [lang, count, size] of [['es', 26, 315]] as const) {
    it(`uses the entire ${lang} catalogue once and preserves the original puzzle IDs`, () => {
      const journey = numberedJourney({});
      const puzzles = journey.levels.flatMap(level => level.puzzles);
      expect(journey.levels).toHaveLength(count);
      expect(journey.totalPuzzles).toBe(size);
      expect(new Set(puzzles.map(p => p.id)).size).toBe(size);
      expect(puzzles.slice(0, 36).map(p => p.id)).toEqual(storyPuzzles(lang).map(p => p.id));
      const extra = playableClassics(lang).filter(p => !p.story);
      expect(puzzles.slice(36).map(p => p.id).sort()).toEqual(extra.map(p => 'level-v1-' + p.id).sort());
      expect(journey.levels.slice(11, 14).map(level => level.puzzles.length)).toEqual([13, 13, 13]);
      expect(journey.levels[13].puzzles.at(-1)?.id).toBe('level-v1-reader-es-14');
      expect(journey.levels[14].puzzles[0].id).toBe('level-v1-es-v2-414');
      expect(journey.levels[20].puzzles.at(-1)?.id).toBe('level-v1-es-v2-497');
      expect(journey.levels[21].puzzles[0].id).toBe('level-v1-es-v2-855');
      expect(journey.levels.filter(level => level.available)).toHaveLength(1);
      for (const level of journey.levels) {
        expect(level.puzzles.length).toBeGreaterThanOrEqual(12);
        expect(level.puzzles.length).toBeLessThanOrEqual(13);
        level.puzzles.forEach((p, i) => expect(p.story).toEqual({ level: level.number, slot: i + 1 }));
      }
    });
  }

  it('allows the last level to be completed once every earlier goal is met', () => {
    const initial = numberedJourney({});
    const won = initial.levels.flatMap(level => level.puzzles.slice(0, 8));
    const progress: ProgressMap = Object.fromEntries(won.map(puzzle => [
      puzzle.id,
      { puzzleId: puzzle.id, guesses: [buildGuessRecord(puzzle.answer, puzzle)],
        status: 'won', revealedIndices: [], extraHintUsed: false },
    ]));
    expect(numberedJourney(progress).levels.at(-1)).toMatchObject({
      available: true, complete: true, solved: 8,
    });
  });

  it('unlocks levels from saved earlier victories and ignores wins in locked levels', () => {
    const initial = numberedJourney({});
    const won = initial.levels.slice(0, 3).flatMap(level => level.puzzles.slice(0, 8));
    const lockedPuzzle = initial.levels.at(-1)!.puzzles[0];
    const progress: ProgressMap = Object.fromEntries([...won, lockedPuzzle].map(puzzle => [
      puzzle.id,
      { puzzleId: puzzle.id, guesses: [buildGuessRecord(puzzle.answer, puzzle)],
        status: 'won', revealedIndices: [], extraHintUsed: false },
    ]));
    const journey = numberedJourney(progress);
    expect(journey.totalSolved).toBe(24);
    expect(journey.levels[3].available).toBe(true);
    expect(journey.levels.at(-1)?.solved).toBe(0);
  });

  it('keeps every puzzle a player could open when levels had six challenges', () => {
    {
      const puzzles = numberedJourney({}).levels.flatMap(level => level.puzzles);
      const progress: ProgressMap = {};
      for (let old = 0; old < Math.ceil(puzzles.length / LEVEL_SIZE); old++) {
        // The least progress that opened this former level.
        const reachable = puzzles.slice(old * LEVEL_SIZE, (old + 1) * LEVEL_SIZE);
        const open = numberedJourney(progress).levels.filter(l => l.available).flatMap(l => l.puzzles);
        expect(reachable.every(p => open.includes(p))).toBe(true);
        for (const p of reachable.slice(0, SOLVES_PER_PAGE)) progress[p.id] = {
          puzzleId: p.id, guesses: [buildGuessRecord(p.answer, p)],
          status: 'won', revealedIndices: [], extraHintUsed: false,
        };
      }
    }
  });
});
