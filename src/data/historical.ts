import { compile } from './anthology/notation';
import { content } from './content';
import type { Language } from '../types/game';

const { blancoYNegro, opening, revista, marzal, diluvio, prensa, prensa1872, museo, sigloXIX, revista1893, comprimidos } = content.lines;
const { longerYear, standIns } = content;
const dropped = new Set(content.dropped), retired = new Set(content.retired);
// Retired issues 498–854 must never resolve to a different puzzle.
export const magazine = [...compile('es', blancoYNegro, 366), ...compile('es', revista, 854),
  ...compile('es', diluvio, 894), ...compile('es', marzal, 914), ...compile('es', prensa, 926),
  ...compile('es', sigloXIX, 938), ...compile('es', museo, 950), ...compile('es', prensa1872, 998), ...compile('es', revista1893, 1022)];
const printed = [...compile('es', opening, 354), ...magazine].filter(p => !retired.has(p.number));
export const historical = printed.filter(p => !dropped.has(p.number));
const comprimido = new Map(compile('es', comprimidos, 3000).map(p => [p.number, p]));
// The films of Cine share these numbers, so in Hoy the comprimidos carry an ID of their own.
const inHoy = (number: number) => ({ ...comprimido.get(number)!, id: 'hoy-es-v2-' + number });
/** Hoy, in calendar order: more than a year without repeating. */
export const calendar = [...printed.map(p => p.number in standIns ? inHoy(standIns[p.number]) : p), ...longerYear.map(inHoy)];
export const getPuzzlesByLang = (lang: Language) => lang === 'es' ? calendar : [];
export const puzzleByNumber = (lang: Language, number: number) =>
  getPuzzlesByLang(lang).find(p => p.number === number);
