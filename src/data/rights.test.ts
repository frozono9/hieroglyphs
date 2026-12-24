import { describe, expect, it } from 'vitest';
import { creditOf } from '../lib/credit';
import { numberedJourney } from './historicalEdition';
import { historical } from './historical';

// Everybody credited in the game, with the year they died. In Spain the works of authors who
// died before 1946 are in the public domain. The pen names were never explained in print.
const DIED: Record<string, number> = {
  'A. Novejarque': 1922, 'Ángel Novejarque': 1922, 'T. Gascón': 1926, 'Teodoro Gascón': 1926,
  'Doctor Thebussem': 1918, 'Ubaldo García Garrido': 1925,
};
const PEN_NAMES = ['El Mero', 'Udelcé'];
const THIS_YEAR = 2026;

describe('derechos de los jeroglíficos históricos', () => {
  const sourced = [...new Map([...numberedJourney({}).levels.flatMap(l => l.puzzles), ...historical].map(p => [p.id, p])).values()].filter(p => p.source);

  it('todos los firmados son de autores en dominio público', () => {
    for (const p of sourced) {
      const author = creditOf(p.source)?.author;
      if (!author || PEN_NAMES.includes(author)) continue;
      expect(DIED[author], p.answer + ' · ' + author).toBeLessThan(1946);
    }
  });

  it('las piezas sin autor conocido se publicaron hace más de setenta años', () => {
    for (const p of sourced) expect(THIS_YEAR - Number(creditOf(p.source)!.year), p.answer).toBeGreaterThan(70);
  });
});
