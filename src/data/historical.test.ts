import { describe, expect, it } from 'vitest';
import { normalizeToInputLetters } from '../lib/gameEngine';
import { getPuzzlesByLang, historical, puzzleByNumber } from './historical';
import { library, numberedJourney } from './historicalEdition';

describe('edición histórica', () => {
  it('solo incluye jeroglíficos de prensa y no repite soluciones', () => {
    expect(historical).toHaveLength(227);
    expect(library.revista.size).toBe(200);
    expect(library.diluvio.size).toBe(26);
    expect(library.cuba.size).toBe(1);
    expect(Object.values(library).flatMap(book => [...book.native.values()]).sort((a, b) => a.number - b.number)).toEqual(historical);
    expect(new Set(historical.map(p => normalizeToInputLetters(p.answer))).size).toBe(227);
    expect(new Set(historical.map(p => JSON.stringify(p.scene))).size).toBe(227);
    for (let n = 498; n <= 854; n++) expect(puzzleByNumber('es', n)).toBeUndefined();
    for (const p of historical) {
      if (p.number === 927) {
        expect(p.source?.url).toContain('bncjm_Cuba-y-America_1908-02-05.pdf#page=12');
      } else if (p.source?.title.startsWith('El Diluvio')) {
        expect(p.source?.url).toMatch(/^https:\/\/ddd\.uab\.cat\/pub\/dilsupilu\/dilsupilu_a19(?:0[567]|11)m\d+n\d+\.pdf#page=\d+$/);
      } else expect(p.source?.url).toMatch(/^https:\/\/archive\.org\/details\/blancoynegro\d+unse\/page\/n\d+$/);
    }
  });
  it('conserva la escala, el giro y las páginas de El Diluvio', () => {
    expect(puzzleByNumber('es', 900)?.scene.tokens[1]).toMatchObject({ content: 'UN', size: 'sm' });
    expect(puzzleByNumber('es', 906)?.scene.tokens[0]).toMatchObject({ content: 'RE', rotate: 180 });
    expect(puzzleByNumber('es', 895)?.source?.url).toBe(
      'https://ddd.uab.cat/pub/dilsupilu/dilsupilu_a1905m1n19.pdf#page=14',
    );
  });

  it('distribuye los 227 retos entre 21 niveles, sin mezclar partidas diarias', () => {
    const levels = numberedJourney({}).levels;
    expect(levels).toHaveLength(21);
    expect(levels.every(l => [10, 11, 12].includes(l.puzzles.length))).toBe(true);
    expect(levels[16].puzzles.at(-1)?.id).toBe('level-v1-es-v2-890');
    expect(levels.slice(17).map(l => l.puzzles.length)).toEqual([12, 12, 12, 12]);
    const daily = getPuzzlesByLang('es');
    expect(new Set(daily.map(p => p.id)).size).toBe(227);
    expect(levels.flatMap(l => l.puzzles.map(p => p.id))).toEqual(daily.map(p => 'level-v1-' + p.id));
  });
});
