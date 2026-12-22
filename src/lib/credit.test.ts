import { describe, expect, it } from 'vitest';
import { getPuzzlesByLang } from '../data/historical';
import { creditOf } from './credit';

describe('creditOf', () => {
  it('explains the source of every historical puzzle', () => {
    for (const puzzle of getPuzzlesByLang('es')) {
      const credit = creditOf(puzzle.source);
      expect(credit, puzzle.source?.title).not.toBeNull();
      expect(Number(credit!.year)).toBeGreaterThanOrEqual(1845);
      expect(Number(credit!.year)).toBeLessThanOrEqual(1911);
    }
  });
  it('tells a signature from an issue number', () => {
    expect(creditOf({ title: 'Blanco y Negro · 1908 · A. Novejarque' })).toEqual({
      name: 'Blanco y Negro', what: 'una revista ilustrada de Madrid', year: '1908', author: 'A. Novejarque' });
    expect(creditOf({ title: 'El Diluvio · 1905 · n.º 27 · El Mero' })?.author).toBe('El Mero');
    expect(creditOf({ title: 'El Diluvio · 1905 · n.º 21' })?.author).toBeUndefined();
    expect(creditOf({ title: 'Cuba y América · 05/02/1908 · Sección amena (Udelcé)' })).toMatchObject({ year: '1908', author: 'Udelcé' });
  });
  it('leaves other sources alone', () => {
    expect(creditOf(undefined)).toBeNull();
    expect(creditOf({ title: 'Pedro Ocón de Oro · 1972, n.º 3' })).toBeNull();
  });
});
