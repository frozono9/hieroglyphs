import { describe, expect, it } from 'vitest';
import { LEVEL_SIZE, SOLVES_PER_PAGE } from '../data/story/collection';
import { playableClassics } from '../data/classics/library';
import { storyPuzzles } from '../data/story';
import { getPuzzlesByLang } from '../data/puzzles';
import { historical } from '../data/historical';
import { challengeUrl } from './challenge';
import { buildGuessRecord, normalizeToInputLetters } from './gameEngine';
import { numberedJourney } from './numberedStory';
import type { ProgressMap } from './storage';

describe('numbered levels', () => {
  for (const [lang, count, size] of [['es', 36, 483]] as const) {
    it(`uses the entire ${lang} catalogue once and preserves the original puzzle IDs`, () => {
      const journey = numberedJourney({});
      const puzzles = journey.levels.flatMap(level => level.puzzles);
      expect(journey.levels).toHaveLength(count);
      expect(journey.totalPuzzles).toBe(size);
      expect(new Set(puzzles.map(p => p.id)).size).toBe(size);
      const originals = journey.levels.flatMap(level => level.puzzles.filter(p => !p.generated)
        .sort((a, b) => a.linkSlot! - b.linkSlot!));
      const extra = playableClassics(lang).filter(p => !p.story);
      const oldOrder = [...storyPuzzles(lang).map(p => p.id),
        ...[...extra.filter(p => p.number <= 413), ...extra.filter(p => p.number > 413)].map(p => 'level-v1-' + p.id)];
      expect(originals.map(p => p.id)).toEqual(oldOrder);
      expect(journey.levels.slice(11, 14).map(level => level.puzzles.length)).toEqual([14, 14, 14]);
      expect(journey.levels[13].puzzles.at(-1)?.id).toBe('level-v1-reader-es-14');
      expect(journey.levels[14].puzzles[0].id).toBe('level-v1-es-v2-414');
      expect(journey.levels[20].puzzles.at(-1)?.id).toBe('level-v1-es-v2-497');
      expect(journey.levels[21].puzzles[0].id).toBe('level-v1-es-v2-855');
      expect(journey.levels.filter(level => level.available)).toHaveLength(1);
      for (const level of journey.levels) {
        expect(level.puzzles.length).toBeGreaterThanOrEqual(13);
        expect(level.puzzles.length).toBeLessThanOrEqual(15);
        const links = level.puzzles.map(p => Number(new URL(challengeUrl(p, 'https://example.org')).searchParams.get('j')));
        expect(links.sort((a,b) => a-b)).toEqual(level.puzzles.map((_, i) => i+1));
        level.puzzles.forEach((p, i) => expect(p.story).toEqual({ level: level.number, slot: i + 1 }));
      }
    });
  }

  it('teaches the first six levels and keeps AI extras separate from both daily catalogues', () => {
    const { levels } = numberedJourney({});
    const all = levels.flatMap(level => level.puzzles);
    const normalize = normalizeToInputLetters;
    expect(new Set(all.map(p => normalize(p.answer))).size).toBe(all.length);
    expect(new Set(all.map(p => JSON.stringify(p.scene))).size).toBe(all.length);
    expect([...getPuzzlesByLang('es'), ...historical].some(p => p.generated)).toBe(false);
    for (const level of levels) {
      const extras = level.puzzles.filter(p => p.generated);
      expect(extras).toHaveLength(level.number <= 6 ? 3 : 1);
      if (level.number <= 6) {
        expect(level.puzzles.slice(0, 8).every(p => p.difficulty === 1)).toBe(true);
        expect(level.puzzles.every(p => p.difficulty < 3)).toBe(true);
        for (const p of level.puzzles) expect(normalize(p.clue)).not.toContain(normalize(p.answer));
      }
      for (const p of extras) {
        expect(p.difficulty).toBe(level.number <= 6 ? 1 : level.number <= 24 ? 2 : 3);
        expect(p.source).toBeUndefined();
        expect('reading' in p && typeof p.reading === 'string' && buildGuessRecord(p.reading, p).isWin).toBe(true);
        expect(normalize(p.clue)).not.toContain(normalize(p.answer));
        expect(normalize(p.extraHint)).not.toContain(normalize(p.answer));
      }
    }
  });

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
      const puzzles = numberedJourney({}).levels.flatMap(level => level.puzzles.filter(p => !p.generated)
        .sort((a, b) => a.linkSlot! - b.linkSlot!));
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
