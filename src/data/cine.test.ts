import { describe, expect, it } from 'vitest';
import { normalizeToInputLetters as letters } from '../lib/gameEngine';
import { cineDaysLeft, films, rooms } from './cine';
import { numberedJourney } from './historicalEdition';

const words = (text: string) => text.split(/[^\p{L}\p{N}]+/u).map(letters).filter(w => w.length > 3);

describe('pack de cine', () => {
  it('tiene seis salas de treinta, sin títulos, dibujos ni pistas repetidos', () => {
    expect(films).toHaveLength(180);
    expect(rooms.map(r => r.films.length)).toEqual(Array(6).fill(30));
    for (const pick of [
      (p: (typeof films)[number]) => letters(p.answer),
      (p: (typeof films)[number]) => JSON.stringify(p.scene),
      (p: (typeof films)[number]) => p.extraHint,
    ]) {
      const seen = films.map(pick);
      expect(seen.filter((v, i) => seen.indexOf(v) !== i)).toEqual([]);
    }
    const levels = new Set(numberedJourney({}).levels.flatMap(l => l.puzzles).map(p => letters(p.answer)));
    expect(films.filter(p => levels.has(letters(p.answer))).map(p => p.answer)).toEqual([]);
  });

  it('la dificultad nunca baja', () => {
    const levels = films.map(p => p.difficulty);
    expect(levels).toEqual([...levels].sort());
  });

  it('no hay pregunta, la lectura coincide con el título y la pista no lo dice', () => {
    for (const p of films) {
      expect(letters((p as unknown as { reading: string }).reading), p.answer).toBe(letters(p.answer));
      const title = new Set(words(p.answer));
      expect(p.clue, p.answer).toBe('');
      expect(words(p.extraHint).filter(w => title.has(w)), p.answer + ' · pista').toEqual([]);
      expect(p.extraHint, p.answer).toMatch(/^¿.+\?$/);
    }
  });

  it('cuenta los días hasta el cierre, el último incluido', () => {
    expect(cineDaysLeft(new Date(2027, 1, 28, 8, 34))).toBe(1);
    expect(cineDaysLeft(new Date(2027, 1, 27, 23, 59))).toBe(2);
    expect(cineDaysLeft(new Date(2027, 2, 1, 8, 34))).toBe(0);
    // The clocks change in between.
    expect(cineDaysLeft(new Date(2027, 2, 27, 8, 34), '2027-03-29')).toBe(3);
  });
});
