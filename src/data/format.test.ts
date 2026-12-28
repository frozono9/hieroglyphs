import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { FORMAT } from './content';

// The apps already installed read the published puzzles with the notation they were built with, so a
// new sign would be drawn wrong there. If this fails: say it with a drawing of our own (drawings.ts),
// which travels with the puzzles, or raise FORMAT and write down the new one here.
const published: Record<number, string> = { 1: '1ba554db57ae45f6059f10d7187f0e4258b9e133' };

it('la notación es la que saben leer las apps que descargan estos retos', () => {
  expect(createHash('sha1').update(readFileSync('src/data/anthology/notation.ts')).digest('hex')).toBe(published[FORMAT]);
});
