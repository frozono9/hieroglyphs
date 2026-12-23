import type { Puzzle } from '../types/game';
import cine from './anthology/cine';
import { compile } from './anthology/notation';

/** Last day of the film pack, as a local date. The only thing to change to extend it. */
export const CINE_LAST_DAY = '2027-02-28';

const ROOM_SIZE = 30;
const names = ['Taquillazos', 'Muy conocidas', 'Clásicos', 'Para aficionados', 'Para cinéfilos', 'De filmoteca'];

/** Free retries, like the levels: a puzzle with a story slot never runs out of attempts. */
export const films: Puzzle[] = compile('es', cine, 3000).map((puzzle, i) => ({
  ...puzzle, generated: true, number: i + 1, story: { level: 0, slot: i + 1 },
}));

/** All open from the start: with a last day, nobody should lose time unlocking. */
export const rooms = names.map((title, i) => ({
  title, films: films.slice(i * ROOM_SIZE, (i + 1) * ROOM_SIZE),
}));

/** Days to play counting today: 1 on the last day, 0 or less once it is over. */
export function cineDaysLeft(today: Date, lastDay = CINE_LAST_DAY) {
  const [y, m, d] = lastDay.split('-').map(Number);
  // Noon keeps the count right across changes to daylight saving.
  const noon = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  return Math.round((new Date(y, m - 1, d, 12).getTime() - noon.getTime()) / 864e5) + 1;
}
