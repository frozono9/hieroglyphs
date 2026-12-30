import { describe, expect, it } from 'vitest';
import { films } from '../data/cine';
import { historical } from '../data/historical';
import { givenLetters, withoutGiven } from './givenWords';
import { normalizeToInputLetters as letters } from './gameEngine';

type Asked = Parameters<typeof givenLetters>[0];
const puzzle = (answer: string, reading = answer): Asked => ({ answer, reading, lang: 'es' });
// Key by key, as in the game: what does not fit is not written.
const type = (p: Asked, text: string, revealed: number[] = []) => {
  const room = letters(p.answer).length - new Set([...givenLetters(p), ...revealed]).size;
  let draft = '';
  for (const key of text) {
    const next = withoutGiven(p, draft + key, revealed);
    if (letters(next).length <= room) draft = next;
  }
  return letters(draft);
};

describe('withoutGiven', () => {
  const silence = puzzle('El silencio de los corderos');
  it('takes out the words that were already there, typed with spaces or without', () => {
    for (const text of ['silencio corderos', 'silenciocorderos', 'el silencio de los corderos', 'elsilenciodeloscorderos', 'El silencio corderos'])
      expect(type(silence, text), text).toBe('SILENCIOCORDEROS');
    expect(withoutGiven(silence, 'el ')).toBe('');
    expect(withoutGiven(silence, 'silencio de ')).toBe('silencio ');
  });
  it('leaves alone a word that only starts like them', () => {
    const elephant = puzzle('El hombre elefante');
    expect(type(elephant, 'hombre elefante')).toBe('HOMBREELEFANTE');
    expect(type(puzzle('La lata'), 'lata')).toBe('LATA');
    expect(type(puzzle('La lata'), 'lalata')).toBe('LATA');
    expect(type(puzzle('El sol'), 'mar')).toBe('MAR');
    expect(type(puzzle('El sol'), 'marte')).toBe('MAR');
  });
  it('does nothing when no word is given', () => {
    expect(withoutGiven(puzzle('Media de seda', 'MEDIA DESEDA'), 'media de ')).toBe('media de ');
  });
  it('lets anyone type any answer either way', () => {
    for (const p of [...historical, ...films] as Asked[]) {
      const given = givenLetters(p);
      const missing = Array.from(letters(p.answer)).filter((_, i) => !given.includes(i)).join('');
      expect(type(p, missing.toLowerCase()), p.answer).toBe(missing);
      expect(type(p, p.answer), p.answer).toBe(missing);
      expect(type(p, letters(p.answer).toLowerCase()), p.answer).toBe(missing);
    }
  });
});
