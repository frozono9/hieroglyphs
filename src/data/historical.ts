import { compile } from './anthology/notation';
import blancoYNegro, { opening } from './anthology/blanco-y-negro';
import demofilo from './anthology/demofilo';
import type { Language } from '../types/game';

// The original collection restarts numbering by letter in its Spanish appendix.
// Keep that reference separate from the issue number assigned by the game.
export const riddles = compile('es', demofilo.trim().split('\n').map(line => {
  const [key, answer, ...rest] = line.split('|');
  const [ref, leaf, kind] = key.split(' ');
  return [kind + 'd' + leaf + '-' + ref, answer, answer.toUpperCase(), ...rest].join('|');
}).join('\n'), 497);

export const magazine = compile('es', blancoYNegro, 366);
export const historical = [
  ...compile('es', opening, 354),
  ...magazine,
  ...riddles,
];

// Interleave the two sources. Issue numbers in shared links stay unchanged.
const mixed = historical.map((_, i) => historical[(i * 137) % historical.length]);
export const getPuzzlesByLang = (lang: Language) => lang === 'es' ? mixed : [];
export const puzzleByNumber = (lang: Language, number: number) =>
  getPuzzlesByLang(lang).find(p => p.number === number);
