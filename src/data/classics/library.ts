import { getPuzzlesByLang } from '../puzzles';
import { storyPuzzles } from '../story';
import { compile } from '../anthology/notation';
import es from '../anthology/bonus-es';
import { COLLECTION_SIZE, type Book } from './collection';
import type { Language, Puzzle } from '../../types/game';

// The campaign, newspaper and classics reader refer to the same adaptations.
// The reader is free practice. Its results cannot unlock chapters or affect streaks.
const adaptations = (lang: Language, extra: string) => [
  ...getPuzzlesByLang(lang), ...storyPuzzles(lang),
  ...compile(lang, extra, 0).map(p => ({ ...p, id: 'reader-' + lang + '-' + p.number })),
];
const spanish = adaptations('es', es);

export const playableClassics = (lang: Language): typeof spanish => lang === 'es' ? spanish : [];

// The shelf number appears in links and saved practice. The gaps belong to the Catalan volumes.
function volume(shelf: number, title: string, book: Book) {
  const newspaper = book.startsWith('lv-');
  const native = new Map<number, Puzzle>();
  for (const puzzle of spanish) {
    const source = puzzle.source;
    if (newspaper && source?.publication === 'La Vanguardia') native.set(native.size + 1, puzzle);
    else if (!newspaper && source?.collection === book && source.issue) native.set(source.issue, puzzle);
  }
  const numbers = [...native.keys()].sort((a, b) => a - b);
  const size = book === 'montesdeoca' ? COLLECTION_SIZE : numbers.length;
  return { shelf, title, lang: 'es' as Language, size, native, numbers, all: Array.from({ length: size }, (_, i) => i + 1) };
}

export const library = {
  montesdeoca: volume(0, 'Ángel Montesdeoca', 'montesdeoca'),
  ocon: volume(1, 'Pedro Ocón de Oro', 'ocon'),
  'lv-es': volume(4, 'La Vanguardia', 'lv-es'),
  cine: volume(7, 'Cine · Retos Matemáticos', 'cine'),
} satisfies Record<Book, ReturnType<typeof volume>>;
