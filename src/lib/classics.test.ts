import { describe, expect, it } from 'vitest';
import { getPuzzlesByLang } from '../data/puzzles';
import { storyPuzzles } from '../data/story';
import { entries } from '../data/classics';
import { library } from '../data/classics/library';
import { books } from '../data/classics/collection';
import { normalizeToInputLetters } from './gameEngine';
import { checkClassic, classicInfo, COLLECTION_SIZE, LAST_DRAWING, nextUnsolved } from './classics';

describe('the complete numbered collection', () => {
  it('covers every numbered drawing and the two entries with no printed page', () => {
    expect(COLLECTION_SIZE).toBe(1163);
    expect(entries).toHaveLength(COLLECTION_SIZE);
    expect(new Set(entries).size).toBe(COLLECTION_SIZE);
    for (let n=1; n<=COLLECTION_SIZE; n++) {
      const info = classicInfo(n);
      expect(entries[n - 1]).toMatch(/^\d+ ([a-f0-9]{20} ?)+$/);
      expect(info.letters).toBeGreaterThan(2);
      expect(info.solution.endsWith('#s' + n)).toBe(true);
      if (n <= LAST_DRAWING) {
        expect((info.page - 1) * 9 + info.slot + 1).toBe(n);
        expect(info.original).toContain('#page=' + info.page);
        expect(info.page).toBeLessThanOrEqual(129);
      } else expect(info.original).toBeUndefined();
      expect(checkClassic(n, '…')).toBe(false);
    }
  });

  it('accepts credited adaptations, harmless spelling variations and the final two readings', () => {
    const matches = [...getPuzzlesByLang('es'), ...storyPuzzles('es')].filter(p => p.source?.title.includes('Montesdeoca'));
    expect(matches.length).toBeGreaterThanOrEqual(40);
    for (const p of matches) {
      const n = Number(p.source!.title.match(/(\d+)$/)![1]);
      expect(checkClassic(n, '¡' + p.answer.toUpperCase() + '!'), p.id).toBe(true);
      expect(checkClassic(n, p.answer + 'xx')).toBe(false);
    }
    expect(checkClassic(1162, 'una TAJADA')).toBe(true);
    expect(checkClassic(1163, 'sobreseido')).toBe(true);
    expect(checkClassic(0, 'hola')).toBe(false);
  });

  it('wraps and skips solved numbers without counting the active card twice', () => {
    const solved = new Set(Array.from({ length: COLLECTION_SIZE }, (_, i) => i + 1));
    expect(nextUnsolved(1, solved)).toBeUndefined();
    solved.delete(42);
    expect(nextUnsolved(1163, solved)).toBe(42);
    expect(nextUnsolved(42, solved)).toBeUndefined();
  });
});

describe('practice editions', () => {
  it('counts shared cards only once and keeps reader exclusives distinct', () => {
    const all = books.flatMap(book => [...library[book].native.values()]);
    for (const lang of ['es', 'ca'] as const) {
      const local = [...getPuzzlesByLang(lang), ...storyPuzzles(lang), ...all.filter(p => p.lang === lang)];
      const distinct = new Map(local.map(p => [p.id, p]));
      expect(distinct.size).toBe(lang === 'es' ? 416 : 410);
      expect(new Set([...distinct.values()].map(p => normalizeToInputLetters(p.answer))).size).toBe(distinct.size);
    }
    expect(library.montesdeoca.native.size).toBe(57);
    expect(library['lv-ca'].size + library['lv-es'].size).toBe(42);
  });

  it('covers the matchboxes, exercise sheets, Xerrem cards, towns and press selections', () => {
    for (const [id, size] of [['ocon', 20], ['esteban', 60], ['xerrem', 36], ['municipis', 64], ['cine', 6], ['tocat', 16]] as const) {
      expect(library[id].size).toBe(size);
      expect(library[id].numbers).toEqual(library[id].all);
    }
    expect(library['lv-es'].size).toBeGreaterThanOrEqual(29);
    expect(library['lv-ca'].size).toBeGreaterThanOrEqual(13);
  });

  it('aligns the adaptation with the correct source, language, answer and issue', () => {
    for (const book of books) {
      const edition = library[book];
      for (const [n, p] of edition.native) {
        expect(p.lang).toBe(edition.lang);
        expect(p.source?.url).toMatch(/^https:\/\//);
        expect(normalizeToInputLetters(p.answer), p.id).toBe(normalizeToInputLetters((p as {reading?: string}).reading ?? ''));
        if (book === 'montesdeoca') expect(checkClassic(n, p.answer), 'Montesdeoca ' + n).toBe(true);
      }
    }
  });
});
