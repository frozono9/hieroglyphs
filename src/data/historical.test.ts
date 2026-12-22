import { describe, expect, it } from 'vitest';
import { normalizeToInputLetters } from '../lib/gameEngine';
import { getPuzzlesByLang, historical, puzzleByNumber } from './historical';
import { library, numberedJourney } from './historicalEdition';

describe('edición histórica', () => {
  it('solo incluye jeroglíficos de prensa y no repite soluciones', () => {
    expect(historical).toHaveLength(155);
    expect(library.revista.size).toBe(155);
    expect(Object.keys(library)).toEqual(['revista']);
    expect(new Set(historical.map(p => normalizeToInputLetters(p.answer))).size).toBe(155);
    expect(new Set(historical.map(p => JSON.stringify(p.scene))).size).toBe(155);
    for (let n = 498; n <= 854; n++) expect(puzzleByNumber('es', n)).toBeUndefined();
    for (const p of historical) {
      expect(p.source?.url).toMatch(/^https:\/\/archive\.org\/details\/blancoynegro\d+unse\/page\/n\d+$/);
    }
  });
  it('distribuye los 155 retos entre 15 niveles, sin mezclar partidas diarias', () => {
    const levels = numberedJourney({}).levels;
    expect(levels).toHaveLength(15);
    expect(levels.every(l => [10, 11].includes(l.puzzles.length))).toBe(true);
    const daily = getPuzzlesByLang('es');
    expect(new Set(daily.map(p => p.id)).size).toBe(155);
    expect(levels.flatMap(l => l.puzzles.map(p => p.id))).toEqual(daily.map(p => 'level-v1-' + p.id));
  });
});
