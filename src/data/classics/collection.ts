// The published key has two more entries than the illustrated booklet.
export const LAST_DRAWING = 1161;
export const COLLECTION_SIZE = 1163;
export const CLASSICS_BOOKMARK = 'jeroglific_classic_page_v1';
export const books = ['montesdeoca', 'ocon', 'esteban', 'xerrem', 'lv-es', 'lv-ca', 'municipis', 'cine', 'tocat'] as const;
export type Book = typeof books[number];
export const bookFrom = (s: string | null): Book => books.find(book => s === book) ?? 'montesdeoca';
export const bookmarkKey = (book: Book) => book === 'montesdeoca' ? CLASSICS_BOOKMARK : CLASSICS_BOOKMARK + '_' + book;

export function issueNumber(n: number) {
  return Number.isInteger(n) && n >= 1 && n <= COLLECTION_SIZE ? n : 1;
}

export function lastIssue(book: Book) {
  try { return issueNumber(Number(localStorage.getItem(bookmarkKey(book)))); }
  catch { return 1; }
}

export function lastBook() {
  try { return bookFrom(localStorage.getItem(CLASSICS_BOOKMARK + '_book')); }
  catch { return 'montesdeoca'; }
}
