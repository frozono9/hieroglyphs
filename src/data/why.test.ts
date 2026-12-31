import { describe, expect, it } from 'vitest';
import { normalizeToInputLetters as letters } from '../lib/gameEngine';
import { films } from './cine';
import { content } from './content';
import { historical } from './historical';
import { numberedJourney } from './historicalEdition';
import { piecesOf, whyOf } from './why';

const levels = numberedJourney({}).levels, played = levels.flatMap(l => l.puzzles);

// The small words between the drawings are often left to whoever reads them.
const SMALL = 'el la los las un una de del a al en con por y su se tener'.split(' ').map(letters);
const small = (answer: string) => answer.split(' ').map(letters).filter(w => SMALL.includes(w)).join('').length;
/** Is it the answer, without anything more than its small words missing? */
function reads(read: string, answer: string) {
  let at = 0;
  for (const c of answer) if (c === read[at]) at++;
  return at === read.length;
}

describe('lo que se explica al acertar', () => {
  it('los diez primeros niveles dicen por qué la respuesta contesta a la pregunta', () => {
    for (const p of levels.slice(0, 10).flatMap(l => l.puzzles)) expect(whyOf(p), p.answer).not.toBe('');
  });

  it('cada porqué es una sola frase corta, distinta de las demás', () => {
    for (const p of played.filter(p => whyOf(p))) {
      const why = whyOf(p);
      expect(why.length, why).toBeLessThanOrEqual(80);
      expect(why, p.answer).toMatch(/[.!?…]$/);
    }
    expect(new Set(Object.values(content.why)).size).toBe(Object.keys(content.why).length);
  });

  it('las palabras de los dibujos, seguidas, son la respuesta', () => {
    let count = 0;
    for (const p of [...played, ...historical]) {
      const words = piecesOf(p);
      if (!words) continue;
      count++;
      const read = letters(words.join('').replace(/\(.*?\)/g, '')), whole = letters(p.answer);
      expect(reads(read, whole), p.answer).toBe(true);
      expect(whole.length - read.length, p.answer).toBeLessThanOrEqual(small(p.answer));
    }
    expect(count).toBeGreaterThan(340);
  });

  it('Hoy y los niveles comparten los textos, y las películas no los toman prestados', () => {
    for (const p of films) expect([whyOf(p), piecesOf(p)], p.answer).toEqual(['', null]);
    const twin = historical.find(p => p.id.startsWith('hoy-') && content.why[p.id.split('-').at(-1)!]);
    if (twin) expect(whyOf(twin)).not.toBe('');
  });
});
