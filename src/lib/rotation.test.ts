import { afterEach, describe, expect, it, vi } from 'vitest';
import { PUZZLES_CA, PUZZLES_ES } from '../data/puzzles';
import type { Puzzle, PuzzleProgress } from '../types/game';
import { getDailyPuzzle, getLocalDateKey } from './gameEngine';
import { fullArchive, inCollection, nextChallenge, progressForDay, type ArchiveFilter } from './rotation';
import { loadProgressMap, saveProgress, type ProgressMap } from './storage';

const start = new Date(2026, 11, 16, 23, 58);
const solved = (p: Puzzle): PuzzleProgress => ({
  puzzleId: p.id, guesses: [], status: 'won', revealedIndices: [], extraHintUsed: false,
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('daily and archive', () => {
  for (const puzzles of [PUZZLES_ES, PUZZLES_CA]) {
    it(`keeps an unfiltered ${puzzles[0].lang} archive run apart from today's game and suggests a mix of categories`, () => {
      const progress: ProgressMap = {};
      let active: Puzzle = puzzles[300];
      const categories = new Set<string>();
      for (let i = 0; i < 16; i++) {
        progress[active.id] = solved(active);
        const next = nextChallenge(puzzles, active, progress, start)!;
        expect(next.number).toBeGreaterThan(2);
        expect(progress[next.id]).toBeUndefined();
        categories.add(next.category);
        active = next;
      }
      expect(categories.size).toBe(6);
    });

    it(`continues the ${puzzles[0].lang} newspaper selection at the chosen difficulty, then stops`, () => {
      const filter: ArchiveFilter = { ...fullArchive, category: 'press', difficulty: 3 };
      const press = puzzles.filter(p => inCollection(p, { ...filter, difficulty: 0 }));
      expect(press.length).toBeGreaterThanOrEqual(7);
      const remaining = new Set<Puzzle>(press.filter(p => p.difficulty === 3));
      expect(remaining.size).toBeGreaterThanOrEqual(3);
      const progress: ProgressMap = {};
      let active = getDailyPuzzle(puzzles, start);
      while (remaining.size) {
        const next = nextChallenge(puzzles, active, progress, start, filter);
        expect(next?.source?.publication).toBe('La Vanguardia');
        expect(remaining.delete(next!)).toBe(true);
        active = next!;
        progress[active.id] = solved(active);
      }
      expect(nextChallenge(puzzles, active, progress, start, filter)).toBeUndefined();
    });

    it(`offers a full ${puzzles[0].lang} playthrough without repeating an issue or immediately spoiling tomorrow`, () => {
      const progress: ProgressMap = {};
      let active = getDailyPuzzle(puzzles, start);
      for (let i = 0; i < puzzles.length; i++) {
        expect(progress[active.id]).toBeUndefined();
        progress[active.id] = solved(active);
        const next = nextChallenge(puzzles, active, progress, start);
        if (i === puzzles.length - 1) {
          expect(next).toBeUndefined();
        } else {
          expect(next?.lang).toBe(active.lang);
          if (i < puzzles.length - 2) expect(next).not.toBe(puzzles[1]);
          active = next!;
        }
      }
      expect(Object.keys(progress)).toHaveLength(puzzles.length);
    });
  }

  it('only hides the old solution for a new daily and keeps the archive intact', () => {
    const saved = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      setItem: (key: string, value: string) => saved.set(key, value),
      getItem: (key: string) => saved.get(key),
    });
    vi.useFakeTimers();
    vi.setSystemTime(start);
    const [today, tomorrow] = PUZZLES_ES;
    saveProgress(solved(today));
    saveProgress(solved(tomorrow));
    const map = loadProgressMap();
    expect(progressForDay(map, today)[today.id].status).toBe('won');
    vi.setSystemTime(new Date(2026, 11, 17, 0, 1));
    const visible = progressForDay(map, getDailyPuzzle(PUZZLES_ES));
    expect(visible[tomorrow.id]).toBeUndefined();
    expect(visible[today.id].status).toBe('won');
    expect(map[tomorrow.id].status).toBe('won');
    const replay = saveProgress({ ...solved(tomorrow), status: 'playing', extraHintUsed: true });
    expect(progressForDay(replay, tomorrow)[tomorrow.id]).toMatchObject({
      playedOn: getLocalDateKey(), extraHintUsed: true, status: 'playing',
    });
  });

  it('does not open a solved screen when the calendar wraps around', () => {
    const old = PUZZLES_CA[0];
    const past = { [old.id]: { ...solved(old), playedOn: getLocalDateKey(start) } };
    const nextRotation = new Date(2026, 11, 16 + PUZZLES_CA.length);
    expect(getDailyPuzzle(PUZZLES_CA, nextRotation)).toBe(old);
    expect(progressForDay(past, old, nextRotation)[old.id]).toBeUndefined();
  });
});
