import type {
  EvaluatedChar,
  GuessRecord,
  Language,
  LetterStatus,
  Puzzle,
  PuzzleProgress,
  RebusScene,
} from '../types/game';

export const MAX_ATTEMPTS = 6;

export interface AnswerSlot {
  /** Original character from the answer */
  displayChar: string;
  /** Normalized uppercase letter/digit if inputtable, null if separator/punctuation */
  targetChar: string | null;
  /** Index among inputtable slots (0..N-1), or -1 if separator */
  inputIndex: number;
}

export interface AnswerWordGroup {
  slots: AnswerSlot[];
}

/**
 * Normalizes a character for comparison:
 * Strips diacritics (áàäâ -> A, éèëê -> E, íìïî -> I, óòöô -> O, úùüû -> U)
 * while preserving Ñ and Ç as distinct Spanish/Catalan letters.
 */
export function normalizeChar(ch: string): string {
  const upper = ch.toUpperCase();
  if (upper === 'Ñ') return 'Ñ';
  if (upper === 'Ç') return 'Ç';
  return upper.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Checks whether a normalized single char is an inputtable letter or digit. */
export function isInputtableChar(ch: string): boolean {
  const norm = normalizeChar(ch);
  return /^[A-Z0-9ÑÇ]$/.test(norm);
}

/** Extracts only the normalized inputtable characters from a string. */
export function normalizeToInputLetters(text: string): string {
  let out = '';
  for (const ch of text.normalize('NFC')) {
    if (isInputtableChar(ch)) {
      out += normalizeChar(ch);
    }
  }
  return out;
}

/**
 * Parses an answer into word groups separated by spaces, preserving punctuation
 * (like apostrophes or hyphens) as fixed non-inputtable slots inside words.
 */
export function parseAnswerSlots(answer: string): {
  words: AnswerWordGroup[];
  totalInputSlots: number;
  targetLetters: string;
} {
  const rawWords = answer.normalize('NFC').trim().split(/\s+/);
  const words: AnswerWordGroup[] = [];
  let inputIndex = 0;
  let targetLetters = '';

  for (const rawWord of rawWords) {
    const slots: AnswerSlot[] = [];
    for (const ch of rawWord) {
      if (isInputtableChar(ch)) {
        const norm = normalizeChar(ch);
        slots.push({
          displayChar: ch.toUpperCase(),
          targetChar: norm,
          inputIndex,
        });
        targetLetters += norm;
        inputIndex += 1;
      } else {
        slots.push({
          displayChar: ch,
          targetChar: null,
          inputIndex: -1,
        });
      }
    }
    if (slots.length > 0) {
      words.push({ slots });
    }
  }

  return { words, totalInputSlots: inputIndex, targetLetters };
}

/**
 * Standard Wordle two-pass evaluation (handles duplicate letters accurately).
 * Exact position -> 'correct'
 * Present elsewhere in remaining target letters -> 'present'
 * Otherwise -> 'absent'
 */
export function evaluateGuess(guessLetters: string, targetLetters: string): EvaluatedChar[] {
  const guess = normalizeToInputLetters(guessLetters);
  const target = normalizeToInputLetters(targetLetters);
  const len = target.length;

  const result: EvaluatedChar[] = Array.from({ length: len }, (_, i) => ({
    char: guess[i] ?? '',
    status: 'absent' as LetterStatus,
  }));

  const remainingCounts: Record<string, number> = {};

  // First pass: exact matches
  for (let i = 0; i < len; i++) {
    const g = guess[i] ?? '';
    const t = target[i];
    if (g === t) {
      result[i] = { char: g, status: 'correct' };
    } else {
      remainingCounts[t] = (remainingCounts[t] ?? 0) + 1;
    }
  }

  // Second pass: present in wrong position
  for (let i = 0; i < len; i++) {
    if (result[i].status === 'correct') continue;
    const g = guess[i] ?? '';
    if (g && (remainingCounts[g] ?? 0) > 0) {
      result[i] = { char: g, status: 'present' };
      remainingCounts[g] -= 1;
    }
  }

  return result;
}

/**
 * Checks if a guess matches the canonical answer or any accepted alternate answer.
 */
export function isWinningGuess(guessLetters: string, puzzle: Puzzle): boolean {
  const normGuess = normalizeToInputLetters(guessLetters);
  const normAnswer = normalizeToInputLetters(puzzle.answer);
  if (normGuess === normAnswer) return true;

  // Also allow relaxed Ñ->N and Ç->C match so non-ES/CA keyboards never get stuck
  const relax = (s: string) => s.replace(/Ñ/g, 'N').replace(/Ç/g, 'C');
  if (relax(normGuess) === relax(normAnswer)) return true;

  if (puzzle.acceptedAnswers) {
    for (const alt of puzzle.acceptedAnswers) {
      const normAlt = normalizeToInputLetters(alt);
      if (normGuess === normAlt || relax(normGuess) === relax(normAlt)) {
        return true;
      }
    }
  }

  return false;
}

/** Builds a GuessRecord for a submitted guess. */
export function buildGuessRecord(guessLetters: string, puzzle: Puzzle): GuessRecord {
  const { targetLetters } = parseAnswerSlots(puzzle.answer);
  const isWin = isWinningGuess(guessLetters, puzzle);
  const evaluation = isWin
    ? targetLetters.split('').map((ch) => ({ char: ch, status: 'correct' as LetterStatus }))
    : evaluateGuess(guessLetters, targetLetters);

  return {
    letters: normalizeToInputLetters(guessLetters),
    evaluation,
    isWin,
  };
}

/** Computes best-known status for each keyboard key across all submitted guesses. */
export function getKeyboardStatuses(guesses: GuessRecord[], earlier?: Record<string, LetterStatus>): Record<string, LetterStatus> {
  const priority: Record<LetterStatus, number> = {
    empty: 0,
    absent: 1,
    present: 2,
    correct: 3,
  };
  const map: Record<string, LetterStatus> = { ...earlier };

  for (const guess of guesses) {
    for (const item of guess.evaluation) {
      if (!item.char) continue;
      const prev = map[item.char] ?? 'empty';
      if (priority[item.status] > priority[prev]) {
        map[item.char] = item.status;
      }
    }
  }

  return map;
}

/** Deterministic daily index from local calendar date. */
const EPOCH_YEAR = 2026;
const EPOCH_MONTH_INDEX = 11; // December (0-indexed)
const EPOCH_DAY = 16;

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyDayNumber(date: Date = new Date()): number {
  const utcNow = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const utcEpoch = Date.UTC(EPOCH_YEAR, EPOCH_MONTH_INDEX, EPOCH_DAY);
  const diffDays = Math.floor((utcNow - utcEpoch) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

export function getDailyPuzzle(puzzles: Puzzle[], date: Date = new Date()): Puzzle {
  const dayNum = getDailyDayNumber(date);
  return puzzles[dayNum % puzzles.length];
}

export function getMillisecondsUntilMidnight(now: Date = new Date()): number {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.max(0, tomorrow.getTime() - now.getTime());
}

/** Formats countdown HH:MM:SS */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

/**
 * Generates a spoiler-free Wordle-style share text ready for WhatsApp.
 * Compresses very long phrases to max 10 squares per row so WhatsApp wraps cleanly.
 */
export function buildShareText(
  puzzle: Puzzle,
  progress: PuzzleProgress,
  categoryLabel: string,
  streak: number,
  puzzleLink?: string
): string {
  const title = puzzle.lang === 'ca' ? 'JEROGLÍFIC' : 'JEROGLÍFICO';
  const attempts = (progress.previousAttempts ?? 0) + progress.guesses.length;
  const score = puzzle.story
    ? `${attempts} ${puzzle.lang === 'ca' ? 'intent' : 'intento'}${attempts === 1 ? '' : 's'}`
    : progress.status === 'won' ? `${attempts}/${MAX_ATTEMPTS}` : `X/${MAX_ATTEMPTS}`;
  const hintCount = progress.revealedIndices.length + (progress.extraHintUsed ? 1 : 0);
  const hintTag = hintCount > 0 ? ` · 💡${hintCount}` : '';

  // Flattening a scene can turn a rebus into a different clue. Only send
  // plain rows that work as text. Everything else travels in the link.
  const { layout, tokens } = puzzle.scene;
  const portable = (!layout || layout === 'row') && tokens.every(t =>
    !t.sub && !t.strike && !t.flipX && !t.rotate && !t.accent && !t.tint &&
    t.kind !== 'element' && t.kind !== 'badge'
  );
  const scene = portable ? tokens.map(t => t.content).join(' ') : '';

  const rows = progress.guesses.map((g) => {
    const squares = g.evaluation.map((e) =>
      e.status === 'correct' ? '🟩' : e.status === 'present' ? '🟨' : '⬜'
    );
    // If very long (>10 tiles), bucket into 8 representative squares so WhatsApp stays crisp
    if (squares.length <= 10) {
      return squares.join('');
    }
    const buckets = 8;
    const out: string[] = [];
    for (let b = 0; b < buckets; b++) {
      const start = Math.floor((b * squares.length) / buckets);
      const end = Math.floor(((b + 1) * squares.length) / buckets);
      const slice = squares.slice(start, Math.max(start + 1, end));
      if (slice.every((s) => s === '🟩')) out.push('🟩');
      else if (slice.some((s) => s === '🟩' || s === '🟨')) out.push('🟨');
      else out.push('⬜');
    }
    return out.join('');
  });

  const labelLine = puzzle.story
    ? `${title} · ${puzzle.lang === 'ca' ? 'Nivell' : 'Nivel'} ${puzzle.story.level} · #${puzzle.story.slot}`
    : puzzle.isCustom
    ? `${title} (${puzzle.lang === 'ca' ? 'Repte personal' : 'Reto personal'}) 🗞️`
    : `${title} #${puzzle.number} 🗞️`;

  const streakLine =
    streak > 1
      ? puzzle.lang === 'ca'
        ? `🔥 Ratxa: ${streak}`
        : `🔥 Racha: ${streak}`
      : '';

  const lines = [
    `${labelLine} ${score}${hintTag}`,
    `${categoryLabel} · ${puzzle.clue}`,
    ...(scene ? [scene] : []),
    '',
    ...rows,
  ];
  if (streakLine) {
    lines.push('', streakLine);
  }
  if (puzzleLink) lines.push('', puzzleLink);

  return lines.join('\n');
}

/**
 * Encodes a custom user-created puzzle into a compact URL-safe base64 payload.
 */
export interface CustomPuzzlePayload {
  l: Language;
  c: Puzzle['category'];
  q: string; // clue
  a: string; // answer
  e: string; // explanation
  h?: string; // extraHint
  au?: string; // author
  s: RebusScene;
}

export function encodeCustomPuzzle(payload: CustomPuzzlePayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Encoded challenges all start with the same language/category fields.
// The old first-12-character ID made separate challenges share one board.
function customPuzzleId(encoded: string) {
  let hash = 2166136261;
  for (const ch of encoded) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return `custom-${encoded.length}-${(hash >>> 0).toString(36)}`;
}

function isValidScene(scene: RebusScene | undefined): scene is RebusScene {
  if (!scene || !Array.isArray(scene.tokens) || !scene.tokens.length) return false;
  const layout = scene.layout ?? 'row';
  if (!['row', 'inside', 'over-under', 'stack', 'split'].includes(layout)) return false;
  if (scene.divider !== undefined && typeof scene.divider !== 'boolean') return false;
  if (scene.bottomTokens !== undefined && !Array.isArray(scene.bottomTokens)) return false;
  if (scene.containerIndex !== undefined && (layout !== 'inside' || !Number.isInteger(scene.containerIndex) ||
      scene.containerIndex < 0 || scene.containerIndex >= scene.tokens.length)) return false;
  if (layout !== 'row' && !scene.bottomTokens?.length) return false;
  return [...scene.tokens, ...(scene.bottomTokens ?? [])].every(token =>
    typeof token?.content === 'string' && token.content.trim().length > 0 &&
    (token.kind === undefined || ['emoji', 'operator', 'badge', 'text', 'element'].includes(token.kind)) &&
    (token.size === undefined || ['sm', 'md', 'lg', 'xl'].includes(token.size)) &&
    (token.tint === undefined || token.tint === 'violet') &&
    [token.strike, token.flipX, token.accent].every(x => x === undefined || typeof x === 'boolean') &&
    (token.sub === undefined || typeof token.sub === 'string') &&
    (token.atomicNumber === undefined || Number.isFinite(token.atomicNumber)) &&
    (token.rotate === undefined || Number.isFinite(token.rotate))
  );
}

export function decodeCustomPuzzle(encoded: string): Puzzle | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json) as Partial<CustomPuzzlePayload>;
    if ((data.l !== undefined && data.l !== 'es' && data.l !== 'ca') ||
        typeof data.q !== 'string' || !data.q.trim() ||
        typeof data.a !== 'string' || !normalizeToInputLetters(data.a) ||
        !isValidScene(data.s) ||
        [data.e, data.h, data.au].some(x => x !== undefined && typeof x !== 'string') ||
        (data.c !== undefined && !['word', 'phrase', 'culture', 'person', 'place', 'movie'].includes(data.c))) {
      return null;
    }
    return {
      id: customPuzzleId(encoded),
      number: 0,
      lang: data.l === 'ca' ? 'ca' : 'es',
      category: data.c ?? 'word',
      clue: data.q,
      answer: data.a,
      explanation: data.e || (data.l === 'ca' ? 'Jeroglífic creat per un jugador.' : 'Jeroglífico creado por un jugador.'),
      extraHint: data.h || (data.l === 'ca' ? 'Mira bé cada emoji i prova de dir-lo en veu alta.' : 'Fíjate en cada emoji y dilo en voz alta.'),
      scene: data.s,
      difficulty: 2,
      author: data.au,
      isCustom: true,
    };
  } catch {
    return null;
  }
}
