import { expect, it } from 'vitest';
import { pauseGap } from './pauses';

it('entre dos pausas hay de 8 a 20 retos, y 12 de media', () => {
  const seen = new Set<number>(), steps = 400;
  let total = 0;
  for (let i = 0; i < steps; i++) for (let j = 0; j < steps; j++) {
    const draws = [(i + .5) / steps, (j + .5) / steps], gap = pauseGap(() => draws.pop()!);
    seen.add(gap);
    total += gap;
  }
  expect([...seen].sort((a, b) => a - b)).toEqual(Array.from({ length: 13 }, (_, i) => i + 8));
  expect(total / steps ** 2).toBeCloseTo(12, 1);
});
