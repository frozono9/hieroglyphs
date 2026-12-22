import revista1893 from './anthology/revista-1893';
import { compile } from './anthology/notation';
import blancoYNegro, { opening } from './anthology/blanco-y-negro';
import diluvio from './anthology/diluvio';
import revista, { marzal } from './anthology/revista';
import prensa from './anthology/prensa';
import prensa1872 from './anthology/prensa-1872';
import museo from './anthology/museo';
import sigloXIX from './anthology/siglo-xix';
import { retired } from './retired';
import type { Language } from '../types/game';

// Retired issues 498–854 must never resolve to a different puzzle.
export const magazine = [...compile('es', blancoYNegro, 366), ...compile('es', revista, 854),
  ...compile('es', diluvio, 894), ...compile('es', marzal, 914), ...compile('es', prensa, 926),
  ...compile('es', sigloXIX, 938), ...compile('es', museo, 950), ...compile('es', prensa1872, 998), ...compile('es', revista1893, 1022)];
export const historical = [...compile('es', opening, 354), ...magazine].filter(p => !retired.has(p.number));
export const getPuzzlesByLang = (lang: Language) => lang === 'es' ? historical : [];
export const puzzleByNumber = (lang: Language, number: number) =>
  getPuzzlesByLang(lang).find(p => p.number === number);
