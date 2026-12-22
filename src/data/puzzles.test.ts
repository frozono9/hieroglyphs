import { describe, expect, it } from 'vitest';
import { buildGuessRecord, normalizeToInputLetters, parseAnswerSlots } from '../lib/gameEngine';
import { getPuzzlesByLang, PUZZLES_ES, puzzleByNumber } from './puzzles';

const catalogue = PUZZLES_ES;

describe('published puzzles', () => {
  it('publishes no Catalan puzzles', () => {
    expect(getPuzzlesByLang('ca')).toEqual([]);
    expect(puzzleByNumber('ca', 1)).toBeUndefined();
  });

  it('keeps archive numbers unique and old saved games out of the new edition', () => {
    expect(new Set(catalogue.map(p => p.id)).size).toBe(catalogue.length);
    for (const edition of [PUZZLES_ES]) {
      expect(edition).toHaveLength(265);
      expect(new Set(edition.map(p => normalizeToInputLetters(p.answer))).size).toBe(edition.length);
      expect(new Set(edition.map(p => JSON.stringify(p.scene))).size).toBe(edition.length);
      expect(new Set(edition.map(p => p.category)).size).toBe(6);
      expect(new Set(edition.map(p => p.difficulty))).toEqual(new Set([1, 2, 3]));
      edition.forEach((p, index) => {
        // Withdrawn puzzles leave gaps. The others keep their number.
        if (index) expect(p.number).toBeGreaterThan(edition[index - 1].number);
        if (index < 31) expect(p.number).toBe(index + 1);
        expect(p.id).toBe(`${p.lang}-v2-${p.number}`);
        expect(puzzleByNumber(p.lang, p.number)).toBe(p);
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
    // Every puzzle is the work of a named author or publication.
    expect(p.source!.title.trim()).toBeTruthy();
    expect(new URL(p.source!.url).protocol).toBe('https:');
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
