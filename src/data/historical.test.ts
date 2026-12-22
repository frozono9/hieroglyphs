import { describe, expect, it } from 'vitest';
import { normalizeToInputLetters } from '../lib/gameEngine';
import { getPuzzlesByLang, historical, riddles } from './historical';
import { library, numberedJourney } from './historicalEdition';

describe('edición histórica', () => {
  it('solo incluye las dos colecciones históricas y no repite soluciones', () => {
    expect(historical).toHaveLength(500);
    expect(library.revista.size).toBe(143);
    expect(library.libro.size).toBe(357);
    expect(new Set(historical.map(p => normalizeToInputLetters(p.answer))).size).toBe(500);
    expect(new Set(historical.map(p => JSON.stringify(p.scene))).size).toBe(500);
    expect(new Set(riddles.map(p => p.source?.title)).size).toBe(357);
    for (const p of historical) {
      expect(p.source?.url).toMatch(/^https:\/\/archive\.org\/details\/(AGuichot04341|blancoynegro\d+unse)\/page\/n\d+$/);
    }
  });
  it('distribuye los 500 retos entre 50 niveles, sin mezclar partidas diarias', () => {
    const levels = numberedJourney({}).levels;
    expect(levels).toHaveLength(50);
    expect(levels.every(l => l.puzzles.length === 10)).toBe(true);
    const daily = getPuzzlesByLang('es');
    expect(new Set(daily.map(p => p.id)).size).toBe(500);
    expect(levels.flatMap(l => l.puzzles.map(p => p.id))).toEqual(daily.map(p => 'level-v1-' + p.id));
  });
});
