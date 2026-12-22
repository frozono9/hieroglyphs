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
    expect(readRoute('', {})).toMatchObject({ lang: 'es', screen: 'cover' });
    expect(readRoute('?l=es', {})).toMatchObject({ lang: 'es', screen: 'game', challenge: null });
    expect(readRoute('?modo=diario', {})).toMatchObject({ lang: 'es', screen: 'game' });
    expect(addressFor(page('es', 'cover'), base)).toBe('https://test.invalid/joc/');
    expect(addressFor(page('es', 'game'), base)).toBe('https://test.invalid/joc/?modo=diario');
  });

  it('distinguishes the archive difficulty filter from a story level', () => {
    const puzzle = getPuzzlesByLang('es')[7];
    const query = '?reto=es-8&nivel=' + puzzle.difficulty;
    const route = readRoute(query, {});
    expect(route.challenge).toBe(puzzle);
    expect(route.level).toBeUndefined();
    expect(route.filter.difficulty).toBe(puzzle.difficulty);
    expect(new URL(addressFor(route, base)).search).toBe(query);
    expect(readRoute('?modo=historia&nivel=2&j=4&reto=es-8', {}).challenge).toBe(puzzle);
  });

  it('a guessed, out of range or locked URL never exposes the challenge', () => {
    for (const n of ['-2', 'x', '1.3', '7', '0', '']) {
      expect(readRoute('?modo=historia&nivel=' + n + '&j=1', {})).toEqual(page('es', 'journey'));
    }
    expect(readRoute('?modo=historia&nivel=1&j=7', {})).toEqual(page('es', 'level', 1));
    expect(readRoute('?modo=historia&nivel=2&j=1', {})).toEqual({ ...page('es', 'journey'), locked: 2 });
    expect(canOpen(game(storyPuzzles('es')[7]), {})).toBe(false);
  });

  for (const lang of ['es'] as const) {
    it('can refresh or share any unlocked ' + lang + ' story challenge', () => {
      const progress: ProgressMap = {};
      for (const p of storyPuzzles(lang)) {
        const route = game(p);
        expect(canOpen(route, progress)).toBe(true);
        const url = new URL(addressFor(route, base));
        expect(url.hash).toBe('');
        expect(url.href).toBe(challengeUrl(p, base));
        expect(readRoute(url.search, progress)).toEqual(route);
        expect(url.search).toBe(`?modo=historia&l=${lang}&nivel=${p.story.level}&j=${p.story.slot}`);
        progress[p.id] = applyGuess(p, {
          puzzleId: p.id, guesses: [], status: 'playing', revealedIndices: [], extraHintUsed: false,
        }, p.answer);
      }
      for (const screen of ['journey', 'edition', 'level'] as const) {
        const route = page(lang, screen, screen === 'level' ? 6 : undefined);
        const url = new URL(addressFor(route, base));
        expect(readRoute(url.search, progress)).toEqual(route);
      }
    });
  }
});
