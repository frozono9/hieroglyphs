import { describe, expect, it } from 'vitest';
import { bestStreak, calendarPrize, firstGolden, goldenComes, goldenPrize, nextCalendarPrize, streakOf, toSave } from './rewards';

const on = (...days: number[]) => Object.fromEntries(days.map(d => ['2026-12-' + String(d).padStart(2, '0'), 1]));
const today = '2026-12-16';

describe('días seguidos', () => {
  it('cuenta hasta hoy, y hoy tiene todo el día para sumarse', () => {
    expect(streakOf({ won: on(14, 15), saved: {} }, today)).toBe(2);
    expect(streakOf({ won: on(14, 15, 16), saved: {} }, today)).toBe(3);
    expect(streakOf({ won: on(13, 14), saved: {} }, today)).toBe(0);
    expect(streakOf({ won: {}, saved: {} }, today)).toBe(0);
    expect(streakOf({ won: { '2026-12-31': 1, '2027-01-01': 1 }, saved: {} }, '2027-01-01')).toBe(2);
  });
  it('un día salvado mantiene la racha sin sumar', () => {
    expect(streakOf({ won: on(12, 13, 14), saved: on(15) }, today)).toBe(3);
    expect(streakOf({ won: on(12, 13, 14, 16), saved: on(15) }, today)).toBe(4);
    expect(bestStreak({ won: on(1, 2, 3, 4, 10, 11, 13), saved: on(12) })).toBe(4);
    expect(bestStreak({ won: {}, saved: {} })).toBe(0);
  });
  it('se puede salvar si faltan uno o dos días, también cuando hoy ya cuenta', () => {
    expect(toSave({ won: on(13, 14), saved: {} }, today)).toEqual({ streak: 2, missed: ['2026-12-15'] });
    expect(toSave({ won: on(13, 14, 16), saved: {} }, today)).toEqual({ streak: 2, missed: ['2026-12-15'] });
    expect(toSave({ won: on(11, 12, 13), saved: {} }, today)).toEqual({ streak: 3, missed: ['2026-12-15', '2026-12-14'] });
    // Too long ago, nothing worth saving, or nothing broken.
    expect(toSave({ won: on(10, 11, 12), saved: {} }, today)).toBeNull();
    expect(toSave({ won: on(14), saved: {} }, today)).toBeNull();
    expect(toSave({ won: on(14, 15), saved: {} }, today)).toBeNull();
    expect(toSave({ won: {}, saved: {} }, today)).toBeNull();
  });
  it('premia los días 3, 7, 15 y 30, y vuelve a empezar', () => {
    const prizes = Array.from({ length: 60 }, (_, i) => [i + 1, calendarPrize(i + 1)]).filter(([, n]) => n);
    expect(prizes).toEqual([[3, 1], [7, 2], [15, 3], [30, 5], [33, 1], [37, 2], [45, 3], [60, 5]]);
    expect(calendarPrize(0)).toBe(0);
    expect(nextCalendarPrize(0)).toEqual({ day: 3, left: 3, wildcards: 1 });
    expect(nextCalendarPrize(3)).toEqual({ day: 7, left: 4, wildcards: 2 });
    expect(nextCalendarPrize(30)).toEqual({ day: 33, left: 3, wildcards: 1 });
  });
});

describe('hoja dorada', () => {
  it('la primera sale entre los aciertos 5 y 8', () => {
    expect([0, .25, .5, .99].map(firstGolden)).toEqual([5, 6, 7, 8]);
    expect(goldenComes(5, 6, 0)).toBe(false);
    expect(goldenComes(6, 6, .99)).toBe(true);
  });
  it('después, una cada 15 aciertos de media', () => {
    let mean = 0, still = 1;
    for (let n = 1; n < 200; n++) {
      const chance = Math.min(1, [...Array(1000).keys()].filter(i => goldenComes(n, 0, i / 1000)).length / 1000);
      mean += n * still * chance;
      still *= 1 - chance;
    }
    expect(mean).toBeGreaterThan(14);
    expect(mean).toBeLessThan(16);
  });
  it('reparte los premios como se decidió', () => {
    const count: Record<string, number> = {};
    for (let i = 0; i < 1000; i++) { const p = goldenPrize(i / 1000); count[p] = (count[p] ?? 0) + 1; }
    expect(count).toEqual({ 1: 550, 2: 250, fever: 120, 5: 60, 10: 20 });
  });
});
