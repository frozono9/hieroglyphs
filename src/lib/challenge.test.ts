import { describe, expect, it } from 'vitest';
import { PUZZLES_ES } from '../data/puzzles';
import type { Puzzle, PuzzleProgress } from '../types/game';
import { archiveAddress, archiveFromSearch, challengeUrl, initialGame, readChallenge } from './challenge';
import { fullArchive } from './rotation';
import { buildShareText, decodeCustomPuzzle, encodeCustomPuzzle } from './gameEngine';

const address = 'https://ejemplo.test/juego/?custom=old&irrelevant=xyz#foo';
const sample: Puzzle = { ...PUZZLES_ES[0], isCustom: true, number: 0, author: 'Paco' };
const progress: PuzzleProgress = {
  status: 'playing', puzzleId: 'test', guesses: [], extraHintUsed: false, revealedIndices: [],
};

describe('challenge links', () => {
  it('keeps archive filters on a bookmark, without sending local preferences to other players', () => {
    const puzzle = PUZZLES_ES[8];
    const filter = { category: 'press', difficulty: 3, onlyPending: true } as const;
    const link = challengeUrl(puzzle, address);
    const bookmark = archiveAddress(link, filter);
    const { search } = new URL(bookmark);
    expect(search).toBe('?reto=es-9&serie=lv&nivel=3&pendientes=1');
    expect(archiveFromSearch(search, readChallenge(search))).toEqual(filter);
    expect(challengeUrl(puzzle, bookmark)).toBe(link);
    expect(archiveFromSearch('?serie=lv&nivel=3', PUZZLES_ES[0])).toEqual(fullArchive);
    expect(archiveFromSearch('?serie=lv&nivel=3', sample)).toEqual(fullArchive);
  });

  it('supports old bookmarks and leads the Catalan ones to the Spanish game', () => {
    expect(initialGame('?n=3').challenge).toEqual(PUZZLES_ES[2]);
    expect(initialGame('?reto=es-1&n=4').challenge).toEqual(PUZZLES_ES[0]);
    expect(initialGame('?reto=ca-1')).toEqual({ lang: 'es', challenge: null });
    expect(initialGame('?l=ca')).toEqual({ lang: 'es', challenge: null });
    expect(initialGame('?l=fr&n=-1')).toEqual({ lang: 'es', challenge: null });
    // A friend's own puzzle still opens, whatever its language.
    const custom = new URL(challengeUrl({ ...sample, lang: 'ca' }, address)).search;
    expect(initialGame(custom)).toMatchObject({ lang: 'es', challenge: { lang: 'ca', answer: sample.answer } });
  });

  it('resolves every shared issue by language and number without embedding its answer', () => {
    for (const p of PUZZLES_ES) {
      const url = new URL(challengeUrl(p, address));
      expect(url.href).toBe(`https://ejemplo.test/juego/?reto=${p.lang}-${p.number}`);
      expect(readChallenge(url.search)).toEqual(p);
    }
  });

  it('does not silently drop letters, positions, or crossed out marks in the text sent to friends', () => {
    const row = PUZZLES_ES[0];
    const stack = PUZZLES_ES[1];
    const link = challengeUrl(row, address);
    const message = buildShareText(row, progress, 'Palabra', 0, link);
    expect(message).toContain('T 🪺 E');
    expect(message).toContain(link);
    expect(message).not.toContain(row.answer);
    expect(buildShareText(stack, progress, 'Frase', 0)).not.toContain('📖');
    expect(buildShareText(PUZZLES_ES[3], progress, 'Frase', 0)).not.toContain('❤️');
  });

  it('gives two custom challenges in the same language distinct and stable saves', () => {
    const parse = (p: Puzzle) => readChallenge(new URL(challengeUrl(p, address)).search);
    const a = parse(sample);
    const b = parse({ ...sample, clue: 'Aquesta pregunta és diferent.' });
    expect(a).toMatchObject({ answer: sample.answer, author: 'Paco', extraHint: sample.extraHint });
    expect(a?.id).not.toEqual(b?.id);
    expect(parse(sample)?.id).toBe(a?.id);
    expect(a?.source).toBeUndefined();
  });

  it('reshares the original custom link even when the creator omitted an optional hint or explanation', () => {
    const original = encodeCustomPuzzle({
      q: sample.clue, a: sample.answer, l: sample.lang, c: sample.category, s: sample.scene, e: '',
    });
    const url = new URL(`https://ejemplo.test/?custom=${original}`);
    const opened = readChallenge(url.search)!;
    expect(opened.extraHint).toBeTruthy();
    expect(challengeUrl(opened, url.href + '&ignored=true#top')).toBe(url.href);
    expect(readChallenge(new URL(challengeUrl(opened, url.href)).search)?.id).toBe(opened.id);
  });

  it('falls back to the daily puzzle on broken links and unplayable scenes', () => {
    for (const search of ['?reto=ca-0', '?reto=es-9999', '?reto=en-2', '?custom=bad', '?reto=es-1x']) {
      expect(readChallenge(search)).toBeNull();
    }
    const p = { l: 'es', c: 'word', q: '¿Qué es?', a: 'Sol', e: '', s: { tokens: [{ content: '☀️' }] } } as const;
    for (const override of [
      { a: '---' }, { s: { tokens: [null] } }, { c: 'other' }, { q: [] }, { e: {} }, { l: 'en' },
      { s: { ...p.s, layout: 'inside' } }, { s: { ...p.s, layout: 'unknown' } },
      { s: { tokens: [{ content: 'X', size: 'bad' }] } }, { s: { tokens: [{ content: 'X', strike: {} }] } },
    ]) {
      const badLink = encodeCustomPuzzle({ ...p, ...override } as unknown as Parameters<typeof encodeCustomPuzzle>[0]);
      expect(decodeCustomPuzzle(badLink)).toBeNull();
    }
  });
});
