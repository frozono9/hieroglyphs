import type { Puzzle } from '../types/game';
import { compile } from './anthology/notation';
import { content } from './content';

/** The limited-time pack on offer: its name, puzzles and last day are in pack.ts. */
export const pack = content.pack;

/** Free retries, like the levels: a puzzle with a story slot never runs out of attempts. */
export const films: Puzzle[] = compile('es', pack.lines, pack.first).map((puzzle, i) => ({
  ...puzzle, generated: true, number: i + 1, story: { level: 0, slot: i + 1 },
}));

/** All open from the start: with a last day, nobody should lose time unlocking. */
export const rooms = pack.rooms.map((title, i) => ({
  title, films: films.slice(i * pack.roomSize, (i + 1) * pack.roomSize),
}));

/** Days to play counting today: 1 on the last day, 0 or less once it is over. */
export function cineDaysLeft(today: Date, lastDay = pack.lastDay) {
  const [y, m, d] = lastDay.split('-').map(Number);
  // Noon keeps the count right across changes to daylight saving.
  const noon = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  return Math.round((new Date(y, m - 1, d, 12).getTime() - noon.getTime()) / 864e5) + 1;
}
