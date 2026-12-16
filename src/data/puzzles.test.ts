import { describe, expect, it } from 'vitest';
import { buildGuessRecord, normalizeToInputLetters, parseAnswerSlots } from '../lib/gameEngine';
import { PUZZLES_ES, PUZZLES_CA } from './puzzles';

const catalogue = [...PUZZLES_ES, ...PUZZLES_CA];

describe('published puzzles', () => {
  it('keeps archive numbers unique and old saved games out of the new edition', () => {
    expect(new Set(catalogue.map(p => p.id)).size).toBe(catalogue.length);
    for (const edition of [PUZZLES_ES, PUZZLES_CA]) {
      expect(edition).toHaveLength(366);
      expect(new Set(edition.map(p => normalizeToInputLetters(p.answer))).size).toBe(edition.length);
      expect(new Set(edition.map(p => JSON.stringify(p.scene))).size).toBe(edition.length);
      expect(new Set(edition.map(p => p.category)).size).toBe(6);
      expect(new Set(edition.map(p => p.difficulty))).toEqual(new Set([1, 2, 3]));
      edition.forEach((p, index) => {
        expect(p.number).toBe(index + 1);
        expect(p.id).not.toMatch(/^(ca|es)-\d+$/);
      });
    }
  });

  it.each(catalogue)('$id has an exact, playable reading and credits its source when adapted', (p) => {
    const { targetLetters, totalInputSlots } = parseAnswerSlots(p.answer);
    expect(normalizeToInputLetters(p.reading)).toBe(targetLetters);
    expect(totalInputSlots).toBeGreaterThan(3);
    expect(targetLetters).toMatch(/^[A-ZÑÇ]+$/);
    expect(p.scene.tokens.length).toBeGreaterThan(0);
    if (p.scene.layout !== 'row') expect(p.scene.bottomTokens?.length).toBeGreaterThan(0);
    const tokens = [...p.scene.tokens, ...(p.scene.bottomTokens ?? [])];
    // At least one real deduction is required, even when the answer is a short name.
    expect(normalizeToInputLetters(tokens.map(t => t.content).join(''))).not.toContain(targetLetters);
    for (const token of tokens) {
      expect(token.content.trim()).toBeTruthy();
    }
    if (p.number <= 31) expect(p.source).toBeDefined();
    if (p.source) {
      expect(p.source.title.trim()).toBeTruthy();
      expect(new URL(p.source.url).protocol).toBe('https:');
    }
    expect(p.sceneDescription.trim().length).toBeGreaterThan(10);
    expect(p.sceneDescription).not.toMatch(/(?:dentro|dins) de el |la (?:letra|lletra) [0-9]/i);
    expect(p.explanation.trim().length).toBeGreaterThan(20);
    for (const copy of [p.clue, p.extraHint]) {
      expect(copy.trim().length).toBeGreaterThan(8);
      expect(normalizeToInputLetters(copy)).not.toContain(targetLetters);
    }
    const result = buildGuessRecord(p.reading, p);
    expect(result.isWin).toBe(true);
    expect(result.evaluation).toHaveLength(totalInputSlots);
    expect(result.evaluation.every(letter => letter.status === 'correct')).toBe(true);
  });
});
