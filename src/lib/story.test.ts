import { describe, expect, it } from 'vitest';
import { getPuzzlesByLang } from '../data/puzzles';
import { storyPuzzles } from '../data/story';
import { LEVEL_SIZE, LEVEL_THRESHOLDS } from '../data/story/collection';
import type { Puzzle, PuzzleProgress } from '../types/game';
import { applyGuess, attemptCount, journeyFor, nextInLevel, storyAward } from './story';
import { dailyStreak, getDefaultStats, inferDailyWins, type ProgressMap } from './storage';
import { getKeyboardStatuses, normalizeToInputLetters as normalize } from './gameEngine';

const empty = (p: Puzzle): PuzzleProgress => ({
  puzzleId: p.id, guesses: [], revealedIndices: [], status: 'playing', extraHintUsed: false,
});
const won = (p: Puzzle) => applyGuess(p, empty(p), p.answer);

for (const language of ['es', 'ca'] as const) {
  const story = storyPuzzles(language);
  const daily = getPuzzlesByLang(language);
  describe('campaign ' + language, () => {
    it('never spoils a daily, never reuses IDs and gets harder', () => {
      const both = [...story, ...daily];
      expect(story).toHaveLength(6 * LEVEL_SIZE);
      expect(new Set(both.map(p => p.id)).size).toBe(both.length);
      expect(new Set(both.map(p => normalize(p.answer))).size).toBe(both.length);
      const scores = journeyFor(language, {}).levels.map(l =>
        l.puzzles.reduce((sum, p) => sum + p.difficulty, 0)
      );
      expect(scores).toEqual([...scores].sort((a, b) => a - b));
      expect(scores.at(-1)).toBeGreaterThan(scores[0] * 2);
    });

    it.each(story)('$id can be solved from the exact reading of its pieces', p => {
      expect(normalize(p.answer)).toBe(normalize(p.reading));
      expect(normalize(p.answer).length).toBeGreaterThanOrEqual(4);
      expect(normalize(p.clue)).not.toContain(normalize(p.answer));
      expect(won(p).status).toBe('won');
      expect(p.sceneDescription.trim().length).toBeGreaterThan(10);
      expect(p.explanation.trim().length).toBeGreaterThan(20);
      expect(p.extraHint.trim().length).toBeGreaterThan(10);
      expect(p.story.level).toBe(Math.ceil(p.number / LEVEL_SIZE));
      expect(p.story.slot).toBe((p.number - 1) % LEVEL_SIZE + 1);
      if (p.source) expect(new URL(p.source.url).protocol).toBe('https:');
    });

    it('does not allow skipping a whole stop and leaves room to skip individual cards', () => {
      LEVEL_THRESHOLDS.slice(1).forEach((value, i) => {
        expect(value).toBeGreaterThan(i * LEVEL_SIZE);
        expect(value).toBeLessThan((i + 1) * LEVEL_SIZE);
      });
    });

    it('opens at the exact cumulative targets and only credits wins once', () => {
      const all: ProgressMap = Object.fromEntries(daily.map(p => [p.id, won(p)]));
      expect(journeyFor(language, all).totalSolved).toBe(0);
      for (const [index, puzzle] of story.entries()) {
        const before = journeyFor(language, all);
        const level = puzzle.story.level;
        expect(before.levels[level-1].available).toBe(true);
        all[puzzle.id] = won(puzzle);
        const after = journeyFor(language, all);
        const award = storyAward(before, after, level);
        expect(after.totalSolved).toBe(index + 1);
        expect(after.levels.filter(l => l.available).length).toBe(LEVEL_THRESHOLDS.filter(n => n <= index + 1).length);
        expect(!!award?.unlocked).toBe(LEVEL_THRESHOLDS.some(n => n === index + 1));
        expect(!!award?.page).toBe(puzzle.story.slot === 4);
        expect(!!award?.book).toBe(index === 33);
        expect(!!award?.perfect).toBe(index === 35);
        expect(storyAward(after, after, level)).toBeNull();
      }
      expect(journeyFor(language, all).suggested).toBeUndefined();
      expect(journeyFor(language === 'es' ? 'ca' : 'es', all).totalSolved).toBe(0);
    });

    it('lets a skipped earlier problem open a later stage and refuses locked bookmarks', () => {
      const state: ProgressMap = {};
      const put = (n: number) => { state[story[n-1].id] = won(story[n-1]); };
      put(36);
      expect(journeyFor(language, state, story[35].id).currentLevel).toBe(1);
      expect(journeyFor(language, state).totalSolved).toBe(0);
      for (const i of [1, 2, 4, 6, 8, 9, 10, 11]) put(i);
      const before = journeyFor(language, state, story[2].id);
      expect(before.suggested?.id).toBe(story[2].id);
      expect(before.nextGoal).toBe(9);
      expect(nextInLevel(before.levels[0], story[4], state)?.id).toBe(story[2].id);
      put(3);
      const after = journeyFor(language, state);
      expect(after.levels[2].available).toBe(true);
      expect(after.pagesFound).toBe(2);
      expect(after.currentLevel).toBe(3);
    });

    it('keeps mistakes in story playable, while a daily still ends after six guesses', () => {
      for (const p of [story[0], daily[0]]) {
        const target = normalize(p.answer);
        let progress = empty(p);
        for (let i=0; i<10; i++) {
          const input = (i === 0 ? target[0] : 'X') + 'Z'.repeat(target.length - 1);
          progress = applyGuess(p, progress, input);
        }
        expect(progress.status).toBe(p.story ? 'playing' : 'lost');
        expect(progress.guesses).toHaveLength(6);
        expect(attemptCount(progress)).toBe(p.story ? 10 : 6);
        expect(getKeyboardStatuses(progress.guesses, progress.earlierKeys)[target[0]]).toBe('correct');
        expect(applyGuess(p, progress, p.answer).status).toBe(p.story ? 'won' : 'lost');
      }
    });
  });
}

it('counts calendar days, including the night the clocks change, once per date', () => {
  const stats = { ...getDefaultStats(), dailyWins: ['2027-03-26', '2027-03-27', '2027-03-28', '2027-03-28'] };
  expect(dailyStreak(stats, '2027-03-28')).toBe(3);
  expect(dailyStreak(stats, '2027-03-29')).toBe(3);
  expect(dailyStreak(stats, '2027-03-30')).toBe(0);
});

it('retains existing daily wins without turning old archive and story wins into streaks', () => {
  const spanish = getPuzzlesByLang('es');
  const catalan = getPuzzlesByLang('ca');
  const saved: ProgressMap = {};
  const add = (p: Puzzle, playedOn: string) => { saved[p.id] = { ...won(p), playedOn }; };
  add(spanish[0], '2026-12-16');
  add(catalan[0], '2026-12-16');
  add(catalan[1], '2026-12-17');
  add(storyPuzzles('ca')[2], '2026-12-18');
  add(spanish[3], '2026-12-18');
  add(spanish[2], '2026-02-31');
  expect(inferDailyWins(saved)).toEqual(['2026-12-16', '2026-12-17']);
});
