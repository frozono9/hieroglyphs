import revista1893 from './anthology/revista-1893';
import { compile } from './anthology/notation';
import blancoYNegro, { opening } from './anthology/blanco-y-negro';
import diluvio from './anthology/diluvio';
import revista, { marzal } from './anthology/revista';
import prensa from './anthology/prensa';
import prensa1872 from './anthology/prensa-1872';
import museo from './anthology/museo';
import sigloXIX from './anthology/siglo-xix';
import comprimidos from './anthology/comprimidos';
import { dropped, retired } from './retired';
import type { Language } from '../types/game';

// Retired issues 498–854 must never resolve to a different puzzle.
export const magazine = [...compile('es', blancoYNegro, 366), ...compile('es', revista, 854),
  ...compile('es', diluvio, 894), ...compile('es', marzal, 914), ...compile('es', prensa, 926),
  ...compile('es', sigloXIX, 938), ...compile('es', museo, 950), ...compile('es', prensa1872, 998), ...compile('es', revista1893, 1022)];
const printed = [...compile('es', opening, 354), ...magazine].filter(p => !retired.has(p.number));
export const historical = printed.filter(p => !dropped.has(p.number));
// «Comprimidos» that also come out in Hoy, once the ones above have had their day. The calendar
// counts positions, so only ever add at the end: moving one would change published days.
const longerYear = [
  3029, 3632, 3257, 3266, 3261, 3654, 3317, 3643, 3199, 3203, 3173, 3089,
  3220, 3689, 3362, 3318, 3121, 3290, 3380, 3065, 3214, 3192, 3576, 3614,
  3141, 3589, 3162, 3517, 3418, 3093, 3113, 3414, 3134, 3572, 3554, 3083,
  3005, 3336, 3260, 3660, 3462, 3009, 3019, 3210, 3521, 3369, 3055, 3164,
  3623, 3590, 3252, 3615, 3567, 3143, 3191, 3219, 3222, 3390, 3503, 3200,
  3241, 3500, 3679, 3665, 3236, 3381, 3165, 3728, 3176, 3221, 3178, 3124,
  3656, 3507, 3001, 3281, 3603, 3008, 3314, 3227, 3480, 3185, 3431, 3061,
  3144, 3125, 3657, 3451, 3688, 3456, 3053, 3088, 3059, 3300, 3298, 3335,
  3042,
];
const comprimido = new Map(compile('es', comprimidos, 3000).map(p => [p.number, p]));
// The films of Cine share these numbers, so in Hoy the comprimidos carry an ID of their own.
const inHoy = (number: number) => ({ ...comprimido.get(number)!, id: 'hoy-es-v2-' + number });
/** Who takes the day of each one taken out, so that no other day moves. */
const standIns: Record<number, number> = { 434: 3197, 482: 3686, 879: 3625, 917: 3448, 929: 3562, 987: 3633, 998: 3648 };
/** Hoy, in calendar order: more than a year without repeating. */
export const calendar = [...printed.map(p => p.number in standIns ? inHoy(standIns[p.number]) : p), ...longerYear.map(inHoy)];
export const getPuzzlesByLang = (lang: Language) => lang === 'es' ? calendar : [];
export const puzzleByNumber = (lang: Language, number: number) =>
  getPuzzlesByLang(lang).find(p => p.number === number);
