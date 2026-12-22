import { compile } from './anthology/notation';
import blancoYNegro, { opening } from './anthology/blanco-y-negro';
import diluvio from './anthology/diluvio';
import revista, { marzal } from './anthology/revista';
import type { Language } from '../types/game';

// Retired issues 498–854 must never resolve to a different puzzle.
export const suplemento = compile('es', diluvio, 894);
export const magazine = [...compile('es', blancoYNegro, 366), ...compile('es', revista, 854), ...suplemento, ...compile('es', marzal, 914)];
export const historical = [...compile('es', opening, 354), ...magazine];
export const getPuzzlesByLang = (lang: Language) => lang === 'es' ? historical : [];
export const puzzleByNumber = (lang: Language, number: number) =>
  getPuzzlesByLang(lang).find(p => p.number === number);
