import type { Puzzle } from '../types/game';
import { normalizeToInputLetters as letters } from './gameEngine';

const small = new Set('A AL DE DEL E EL EN LA LAS LE LO LOS O QUE SE SU TU Y'.split(' '));

type Asked = Pick<Puzzle, 'answer' | 'lang'> & { reading?: string };

const wordsOf = (answer: string) => answer.trim().split(/\s+/).map(letters).filter(Boolean);

/**
 * Letters that are already written: the articles and links of the answer, so the
 * player looks for the words in the drawing. Positions count letters only.
 * Where the drawing plays with one of them, the reading of the puzzle joins it to its
 * neighbour and it stays hidden: ALA UNA, MEDIA DESEDA (half a D), NO HAY TUTÍA.
 */
export function givenLetters(puzzle: Asked): number[] {
  const words = wordsOf(puzzle.answer);
  if (puzzle.lang !== 'es' || words.length < 2 || !puzzle.reading) return [];
  const read = new Set(puzzle.reading.split(/\s+/).map(letters));
  const given: number[] = [];
  let start = 0;
  for (const word of words) {
    if (small.has(word) && read.has(word)) for (let i = 0; i < word.length; i++) given.push(start + i);
    start += word.length;
  }
  return given;
}

/**
 * Some players type the whole answer, with the words that are already there. Those
 * are taken out: at the space that ends one, or when the letters no longer fit.
 */
export function withoutGiven(puzzle: Asked, typed: string, revealed: readonly number[] = []): string {
  const given = givenLetters(puzzle);
  if (!given.length) return typed;
  const words = wordsOf(puzzle.answer), target = words.join('');
  const free = Array.from(target, (_, i) => i).filter(i => !given.includes(i) && !revealed.includes(i));
  const last = /(\S+)\s$/.exec(typed);
  if (last) {
    const word = letters(last[1]), before = typed.slice(0, last.index), at = free[letters(before).length];
    let start = 0, near: string[] = [];
    for (const one of words) {
      // The box of its first letter opens a word, and that word comes right after the given ones.
      if (start === at) return near.includes(word) && one.length !== word.length ? before : typed;
      near = given.includes(start) ? [...near, one] : [];
      start += one.length;
    }
  }
  const got = letters(typed);
  if (got.length <= free.length) return typed;
  // Up to some letter they may be out already. From there on, every one of them has to match.
  const starts = new Set(words.map((_, n) => words.slice(0, n).join('').length));
  let best = typed, most = 0;
  for (const skip of [[], revealed]) for (let done = 0; done < got.length; done++) {
    for (let from = done ? free[done - 1] + 1 : 0; from < free[done]; from++) {
      const boxes = [...free.slice(0, done), ...Array.from(target, (_, i) => i).filter(i => i >= from && !skip.includes(i))].slice(0, got.length);
      const there = boxes.filter(i => given.includes(i));
      if (boxes.length < got.length || there.length <= most || there.some(i => got[boxes.indexOf(i)] !== target[i])) continue;
      most = there.length;
      // The last word can be half typed. Its letters wait for the rest.
      let half = got.length;
      do half--; while (half > 0 && !starts.has(boxes[half]));
      const end = boxes[got.length - 1] + 1;
      if (!given.includes(end) || starts.has(end)) half = got.length;
      best = boxes.flatMap((box, n) => n < half && (given.includes(box) || revealed.includes(box)) ? [] : got[n]).join('').toLowerCase();
    }
  }
  return best;
}
