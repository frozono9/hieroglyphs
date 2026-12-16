import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { entries } from '../data/classics';
import { COLLECTION_SIZE, LAST_DRAWING, type Book } from '../data/classics/collection';
export { COLLECTION_SIZE, LAST_DRAWING };

export const ORIGINAL_PDF = 'https://amontes.webs.ull.es/latexps/jeropag.pdf';
export const CLASSICS_SCORES = 'jeroglific_classics_v1';

// Answer validation is local. No transcription of the questions or answer sheet is needed.
export function checkClassic(number: number, guess: string) {
  const cleaned = guess.toUpperCase().normalize('NFD').replace(/[^A-Z0-9]/g, '');
  if (!cleaned || !entries[number - 1]) return false;
  const bytes = new TextEncoder().encode('am:' + number + ':' + cleaned);
  const digest = bytesToHex(sha256(bytes)).slice(0, 20);
  return entries[number - 1].split(' ').slice(1).includes(digest);
}

export function classicInfo(number: number) {
  const slot = (number - 1) % 9;
  const page = Math.ceil(number / 9);
  return {
    slot, page, letters: Number(entries[number - 1].split(' ')[0]),
    original: number <= LAST_DRAWING ? ORIGINAL_PDF + '#page=' + page : undefined,
    solution: 'https://amontes.webs.ull.es/otrashtm/jerosol.htm#s' + number,
  };
}

export const scoreKey = (book: Book) => book === 'montesdeoca' ? CLASSICS_SCORES : CLASSICS_SCORES + '_' + book;
export function readSolved(book: Book, size: number): Set<number> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(scoreKey(book)) ?? '[]');
    return new Set(Array.isArray(saved) ? saved.filter(n => Number.isInteger(n) && n > 0 && n <= size) : []);
  } catch { return new Set(); }
}

export function nextUnsolved(current: number, solved: Set<number>, random = false, numbers?: number[]): number | undefined {
  const choices = numbers ?? Array.from({ length: COLLECTION_SIZE }, (_, i) => i + 1);
  const rest = choices.filter(n => n !== current && !solved.has(n));
  const pending = [...rest.filter(n => n > current), ...rest.filter(n => n < current)];
  return pending[random ? Math.floor(Math.random() * pending.length) : 0];
}

export function neighbouring(numbers: number[], number: number, step: 1 | -1) {
  if (step === 1) return numbers.find(n => n > number) ?? numbers[0];
  return [...numbers].reverse().find(n => n < number) ?? numbers[numbers.length - 1];
}
