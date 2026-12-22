import type { Puzzle } from '../types/game';
import { normalizeToInputLetters as letters } from './gameEngine';

const LONG = 5;
const small = new Set('A AL DE DEL E EL EN LA LAS LE LO LOS O QUE SE SU TU Y'.split(' '));

/**
 * Letters of a long sentence that are already written: its articles and links, so
 * the player looks for the words in the drawing. Positions count letters only.
 * «A la una» keeps them hidden, because its drawing plays with them (ALA UNA).
 */
export function givenLetters(puzzle: Pick<Puzzle, 'answer' | 'lang'> & { reading?: string }): number[] {
  const words = puzzle.answer.trim().split(/\s+/).map(letters).filter(Boolean);
  if (puzzle.lang !== 'es' || words.length < LONG || !puzzle.reading) return [];
  const read = new Set(puzzle.reading.split(/\s+/).map(letters));
  const given: number[] = [];
  let start = 0;
  for (const word of words) {
    if (small.has(word) && read.has(word)) for (let i = 0; i < word.length; i++) given.push(start + i);
    start += word.length;
  }
  return given;
}
