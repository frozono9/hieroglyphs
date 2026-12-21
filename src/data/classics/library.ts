import { getPuzzlesByLang } from '../puzzles';
import { storyPuzzles } from '../story';
import { compile } from '../anthology/notation';
import es from '../anthology/bonus-es';
import ca from '../anthology/bonus-ca';
import { COLLECTION_SIZE, type Book } from './collection';
import type { Language, Puzzle } from '../../types/game';

// The campaign, newspaper and classics reader refer to the same adaptations.
// The reader is free practice. Its results cannot unlock chapters or affect streaks.
const adaptations = (lang: Language, extra: string) => [
  ...getPuzzlesByLang(lang), ...storyPuzzles(lang),
  ...compile(lang, extra, 0).map(p => ({ ...p, id: 'reader-' + lang + '-' + p.number })),
];
const spanish = adaptations('es', es);
const catalan = adaptations('ca', ca);

export const playableClassics = (lang: Language) => lang === 'ca' ? catalan : spanish;

function volume(title: string, lang: Language, book: Book) {
  const local = lang === 'ca' ? catalan : spanish;
  const newspaper = book.startsWith('lv-');
  const native = new Map<number, Puzzle>();
  for (const puzzle of local) {
    const source = puzzle.source;
    if (newspaper && source?.publication === 'La Vanguardia') native.set(native.size + 1, puzzle);
    else if (!newspaper && source?.collection === book && source.issue) native.set(source.issue, puzzle);
  }
  if (book === 'municipis') {
    // Both lists include these towns. Reuse the Xerrem and Esteban adaptations.
    for (const [number, answer] of [[32, 'Cardedeu'], [50, 'Manresa']] as const) {
      const puzzle = local.find(p => p.answer === answer);
      if (puzzle) native.set(number, puzzle);
    }
  }
  const numbers = [...native.keys()].sort((a, b) => a - b);
  const size = book === 'montesdeoca' ? COLLECTION_SIZE : numbers.length;
  return { title, lang, size, native, numbers, all: Array.from({ length: size }, (_, i) => i + 1) };
}

export const library = {
  montesdeoca: volume('Ángel Montesdeoca', 'es', 'montesdeoca'),
  ocon: volume('Pedro Ocón de Oro', 'es', 'ocon'),
  esteban: volume('Jordi Esteban', 'ca', 'esteban'),
  xerrem: volume('Xerrem · CAL', 'ca', 'xerrem'),
  'lv-es': volume('La Vanguardia', 'es', 'lv-es'),
  'lv-ca': volume('La Vanguardia', 'ca', 'lv-ca'),
  municipis: volume('Municipis · Batut de Coco', 'ca', 'municipis'),
  cine: volume('Cine · Retos Matemáticos', 'es', 'cine'),
  tocat: volume('Tocat del Bolet', 'ca', 'tocat'),
} satisfies Record<Book, ReturnType<typeof volume>>;
