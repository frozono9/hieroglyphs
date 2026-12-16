import { describe, expect, it } from 'vitest';
import {
  buildGuessRecord,
  buildShareText,
  decodeCustomPuzzle,
  encodeCustomPuzzle,
  evaluateGuess,
  getDailyPuzzle,
  getDailyDayNumber,
  getLocalDateKey,
  getMillisecondsUntilMidnight,
  normalizeToInputLetters,
  parseAnswerSlots,
} from './gameEngine';
import { PUZZLES_CA, PUZZLES_ES } from '../data/puzzles';
import type { Puzzle, PuzzleProgress } from '../types/game';

describe('gameEngine', () => {
  it('normalizes Spanish and Catalan accents while preserving Ñ and Ç', () => {
    expect(normalizeToInputLetters('El Rey León')).toBe('ELREYLEON');
    expect(normalizeToInputLetters('Pa amb tomàquet')).toBe('PAAMBTOMAQUET');
    expect(normalizeToInputLetters('Gira-sol')).toBe('GIRASOL');
    expect(normalizeToInputLetters('España')).toBe('ESPAÑA');
    expect(normalizeToInputLetters('Barça')).toBe('BARÇA');
    expect(normalizeToInputLetters('Barc\u0327a i mun\u0303eca')).toBe('BARÇAIMUÑECA');
  });

  it('parses multi-word answers and preserves punctuation slots', () => {
    const parsed = parseAnswerSlots('Gira-sol');
    expect(parsed.words).toHaveLength(1);
    expect(parsed.totalInputSlots).toBe(7);
    expect(parsed.targetLetters).toBe('GIRASOL');
    expect(parsed.words[0].slots[4]).toMatchObject({
      displayChar: '-',
      targetChar: null,
      inputIndex: -1,
    });
  });

  it('evaluates duplicate letters with standard Wordle two-pass rules', () => {
    // Target: PATATA (P A T A T A)
    // Guess:  AAAXXX -> index 1 is exact A (correct), index 0 & 2 are present A's (2 remaining A's at indices 3 & 5)
    const evalRes = evaluateGuess('AAAXXX', 'PATATA');
    expect(evalRes.map((e) => e.status)).toEqual([
      'present',
      'correct',
      'present',
      'absent',
      'absent',
      'absent',
    ]);
  });

  it('accepts relaxed Ñ/N and Ç/C and alternate answers', () => {
    const puzzle: Puzzle = { ...PUZZLES_CA[0], answer: 'Barça', acceptedAnswers: ['Peña'] };
    expect(buildGuessRecord('BARCA', puzzle).isWin).toBe(true);
    expect(buildGuessRecord('PEÑA', puzzle).isWin).toBe(true);
    expect(buildGuessRecord('PENA', puzzle).isWin).toBe(true);
    expect(buildGuessRecord('BARCO', puzzle).isWin).toBe(false);
  });

  it('encodes and decodes custom shareable puzzles losslessly', () => {
    const encoded = encodeCustomPuzzle({
      l: 'ca',
      c: 'movie',
      q: 'Clàssic de dinosaures',
      a: 'Parc Juràssic',
      e: 'Parc + Dinosaure',
      au: 'Paco',
      s: {
        layout: 'row',
        tokens: [
          { content: '🌳', kind: 'emoji', size: 'xl' },
          { content: '🦖', kind: 'emoji', size: 'xl' },
        ],
      },
    });
    const decoded = decodeCustomPuzzle(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded?.answer).toBe('Parc Juràssic');
    expect(decoded?.author).toBe('Paco');
    expect(decoded?.scene.tokens).toHaveLength(2);
    expect(decoded?.isCustom).toBe(true);
  });

  it('generates WhatsApp-friendly share text', () => {
    const puzzle = PUZZLES_CA[0];
    const rec = buildGuessRecord(puzzle.answer, puzzle);
    const prog: PuzzleProgress = {
      puzzleId: puzzle.id,
      guesses: [rec],
      status: 'won',
      revealedIndices: [],
      extraHintUsed: false,
    };
    const text = buildShareText(puzzle, prog, 'Frase feta', 3);
    expect(text).toContain('JEROGLÍFIC #1');
    expect(text).toContain('1/6');
    expect(text).toContain('🟩'.repeat(8));
    expect(text).not.toContain(puzzle.answer);
    expect(text).not.toContain(puzzle.source!.url);
    expect(text).toContain('Ratxa: 3');
  });

  it('starts on the first issue and advances by local calendar date', () => {
    expect(getDailyPuzzle(PUZZLES_ES, new Date(2026, 11, 16))).toBe(PUZZLES_ES[0]);
    expect(getDailyPuzzle(PUZZLES_CA, new Date(2026, 11, 16))).toBe(PUZZLES_CA[0]);
    expect(getDailyPuzzle(PUZZLES_CA, new Date(2026, 11, 17))).toBe(PUZZLES_CA[1]);
  });

  it('changes at local midnight even across a daylight saving transition', () => {
    for (const [month, day] of [[2, 28], [9, 31]]) {
      const before = new Date(2027, month, day, 23, 59, 59, 999);
      const after = new Date(before.getTime() + 1);
      expect(getMillisecondsUntilMidnight(before)).toBe(1);
      expect(getLocalDateKey(after)).not.toBe(getLocalDateKey(before));
      expect(getDailyDayNumber(after)).toBe(getDailyDayNumber(before) + 1);
    }
  });
});
