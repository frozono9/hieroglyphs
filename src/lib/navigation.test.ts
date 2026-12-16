import { describe, expect, it } from 'vitest';
import { getPuzzlesByLang } from '../data/puzzles';
import { storyPuzzles } from '../data/story';
import { addressFor, canOpen, game, page, readRoute } from './navigation';
import { applyGuess } from './story';
import { challengeUrl } from './challenge';
import type { ProgressMap } from './storage';

const base = 'https://test.invalid/joc/?serie=movie#today';

describe('routes shared between the newspaper and the story', () => {
  it('reserves the root for the cover and keeps daily bookmarks working', () => {
    expect(readRoute('', 'ca', {})).toMatchObject({ lang: 'ca', screen: 'cover' });
    expect(readRoute('?l=es', 'ca', {})).toMatchObject({ lang: 'es', screen: 'game', challenge: null });
    expect(readRoute('?modo=diario', 'ca', {})).toMatchObject({ lang: 'ca', screen: 'game' });
    expect(readRoute('?modo=inicio&l=es', 'ca', {})).toMatchObject({ lang: 'es', screen: 'cover' });
    expect(addressFor(page('ca', 'cover'), base, 'ca')).toBe('https://test.invalid/joc/');
    expect(addressFor(page('es', 'game'), base, 'es')).toBe('https://test.invalid/joc/?modo=diario');
  });

  it('distinguishes the archive difficulty filter from a story level', () => {
    const puzzle = getPuzzlesByLang('ca')[7];
    const query = '?reto=ca-8&nivel=' + puzzle.difficulty;
    const route = readRoute(query, 'es', {});
    expect(route.challenge).toBe(puzzle);
    expect(route.level).toBeUndefined();
    expect(route.filter.difficulty).toBe(puzzle.difficulty);
    expect(new URL(addressFor(route, base, 'es')).search).toBe(query);
    expect(readRoute('?modo=historia&nivel=2&j=4&reto=ca-8', 'es', {}).challenge).toBe(puzzle);
  });

  it('a guessed, out of range or locked URL never exposes the challenge', () => {
    for (const n of ['-2', 'x', '1.3', '7', '0', '']) {
      expect(readRoute('?modo=historia&nivel=' + n + '&j=1', 'es', {})).toEqual(page('es', 'journey'));
    }
    expect(readRoute('?modo=historia&nivel=1&j=7', 'es', {})).toEqual(page('es', 'level', 1));
    expect(readRoute('?modo=historia&nivel=2&j=1', 'es', {})).toEqual({ ...page('es', 'journey'), locked: 2 });
    expect(canOpen(game(storyPuzzles('es')[7]), {})).toBe(false);
    expect(canOpen({ ...game(storyPuzzles('ca')[0]), lang: 'es' }, {})).toBe(false);
  });

  for (const lang of ['es', 'ca'] as const) {
    it('can refresh or share any unlocked ' + lang + ' story challenge', () => {
      const other = lang === 'ca' ? 'es' : 'ca';
      const progress: ProgressMap = {};
      for (const p of storyPuzzles(lang)) {
        const route = game(p);
        expect(canOpen(route, progress)).toBe(true);
        const url = new URL(addressFor(route, base, other));
        expect(url.hash).toBe('');
        expect(url.href).toBe(challengeUrl(p, base));
        expect(readRoute(url.search, other, progress)).toEqual(route);
        expect(url.search).toBe(`?modo=historia&l=${lang}&nivel=${p.story.level}&j=${p.story.slot}`);
        progress[p.id] = applyGuess(p, {
          puzzleId: p.id, guesses: [], status: 'playing', revealedIndices: [], extraHintUsed: false,
        }, p.answer);
      }
      expect(canOpen(game(storyPuzzles(other)[7]), progress)).toBe(false);
      for (const screen of ['journey', 'edition', 'level'] as const) {
        const route = page(lang, screen, screen === 'level' ? 6 : undefined);
        const url = new URL(addressFor(route, base, other));
        expect(readRoute(url.search, other, progress)).toEqual(route);
      }
    });
  }
});
