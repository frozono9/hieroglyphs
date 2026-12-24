import { describe, expect, it } from 'vitest';
import { normalizeToInputLetters as letters } from '../lib/gameEngine';
import { films } from './cine';
import { hintsOf } from './hints';
import { historical } from './historical';
import { numberedJourney } from './historicalEdition';

const all = [...numberedJourney({}).levels.flatMap(l => l.puzzles), ...historical, ...films];

describe('las tres pistas', () => {
  it('cada reto tiene tres, distintas y cortas', () => {
    for (const p of all) {
      const hints = hintsOf(p);
      expect(new Set(hints).size, p.answer).toBe(3);
      for (const hint of hints) {
        expect(hint.trim().length, p.answer).toBeGreaterThan(5);
        expect(hint.length, hint).toBeLessThanOrEqual(135);
      }
    }
  });

  it('ninguna dice la solución ni regala letras', () => {
    for (const p of all) {
      for (const hint of hintsOf(p)) expect(letters(hint), p.answer).not.toContain(letters(p.answer));
      expect(hintsOf(p)[2], p.answer).not.toMatch(/[eE]mpieza por|·/);
    }
  });
});
