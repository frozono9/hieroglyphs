import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type Ref, type RefObject } from 'react';
import { parseAnswerSlots, type AnswerWordGroup } from '../lib/gameEngine';
import type { GuessRecord, LetterStatus } from '../types/game';
import type { Translations } from '../data/i18n';
import { cx } from './cx';

interface GuessBoardProps {
  answer: string;
  guesses: GuessRecord[];
  previousAttempts?: number;
  currentInput: string;
  status: 'playing' | 'won' | 'lost';
  revealedIndices: number[];
  shake: boolean;
  /** Index of the guess row that was just submitted (animates once). */
  flipRow: number | null;
  /** Ready to submit: every slot is filled. */
  complete: boolean;
  t: Translations;
  activeRowRef?: Ref<HTMLDivElement>;
}

/** Width of a punctuation slot (apostrophe, hyphen, middle dot) relative to a tile. */
const PUNCT_UNITS = 0.34;

const gapFor = (s: number) => Math.max(3, Math.round(s * 0.1));
const wordGapFor = (s: number) => Math.max(10, Math.round(s * 0.42));

interface WordShape {
  units: number;
  slots: number;
}

function linesAt(words: WordShape[], width: number, s: number): number {
  const gap = gapFor(s);
  const wordGap = wordGapFor(s);
  let lines = 1;
  let current = 0;
  for (const word of words) {
    const w = word.units * s + (word.slots - 1) * gap;
    if (w > width) return Infinity;
    if (current === 0) current = w;
    else if (current + wordGap + w <= width) current += wordGap + w;
    else {
      lines += 1;
      current = w;
    }
  }
  return lines;
}

/**
 * Picks the tile size for an answer: as big as the board's width and a modest
 * height budget allow, never breaking a word. One line wins whenever its tiles
 * are at least ~80% the size a multi-line layout would get.
 */
function pickTileSize(words: WordShape[], width: number, { max, min }: { max: number; min: number }): number {
  const budget = Math.max(100, Math.min(150, width * 0.3));
  const bestByLines = new Map<number, number>();
  let fallback = min;
  for (let s = max; s >= min; s--) {
    const lines = linesAt(words, width, s);
    if (!Number.isFinite(lines)) continue;
    fallback = Math.max(fallback, s);
    const height = lines * s * 1.12 + (lines - 1) * (gapFor(s) + 3);
    if (height <= budget && !bestByLines.has(lines)) bestByLines.set(lines, s);
  }
  if (bestByLines.size === 0) return fallback;
  const options = [...bestByLines.entries()].sort((a, b) => a[0] - b[0]);
  const biggest = Math.max(...options.map(([, s]) => s));
  const fewest = options.find(([, s]) => s >= biggest * 0.8);
  return fewest ? fewest[1] : biggest;
}

function shapeOf(words: AnswerWordGroup[]): WordShape[] {
  return words.map((word) => ({
    slots: word.slots.length,
    units: word.slots.reduce((sum, slot) => sum + (slot.inputIndex === -1 ? PUNCT_UNITS : 1), 0),
  }));
}

function useWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Floor (and keep a pixel spare) so sub-pixel layouts never wrap a word.
    const measure = (w: number) => setWidth(Math.max(0, Math.floor(w) - 1));
    measure(el.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) => measure(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

function sizeVars(s: number): CSSProperties {
  return {
    '--ts': `${s}px`,
    '--gap': `${gapFor(s)}px`,
    '--wgap': `${wordGapFor(s)}px`,
  } as CSSProperties;
}

export function GuessBoard({
  answer,
  guesses,
  previousAttempts = 0,
  currentInput,
  status,
  revealedIndices,
  shake,
  flipRow,
  complete,
  t,
  activeRowRef,
}: GuessBoardProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const width = useWidth(boardRef) || 320;
  const parsed = useMemo(() => parseAnswerSlots(answer), [answer]);
  const shapes = useMemo(() => shapeOf(parsed.words), [parsed]);
  const revealed = useMemo(() => new Set(revealedIndices), [revealedIndices]);

  const big = width >= 520;
  const activeSize = pickTileSize(shapes, width, { max: big ? 58 : 52, min: 18 });
  const historySize = Math.max(17, Math.min(big ? 36 : 32, Math.round(activeSize * (status === 'playing' ? 0.64 : 0.72))));

  const cursor = (() => {
    for (let i = currentInput.length; i < parsed.totalInputSlots; i++) {
      if (!revealed.has(i)) return i;
    }
    return -1;
  })();

  const statusLabel = (s: LetterStatus) => t.tileStatus[s];

  return (
    <div className="board" ref={boardRef}>
      {guesses.length > 0 && (
        <ol className="history" aria-label={t.attemptsListLabel}>
          {guesses.map((guess, g) => {
            const detail = guess.evaluation
              .map((ev) => `${ev.char || '·'} ${statusLabel(ev.status)}`)
              .join(', ');
            const attempt = previousAttempts + g;
            const flipping = attempt === flipRow;
            const stagger = Math.min(90, Math.round(720 / Math.max(1, parsed.totalInputSlots)));
            return (
              <li
                key={attempt}
                className={cx('tiles', flipping && 'tiles--flipping', flipping && guess.isWin && 'tiles--win')}
                style={sizeVars(historySize)}
                aria-label={t.attemptAria(attempt + 1, detail)}
              >
                {parsed.words.map((word, w) => (
                  <span key={w} className="tiles__word" aria-hidden="true">
                    {word.slots.map((slot, i) => {
                      if (slot.inputIndex === -1) {
                        return (
                          <span key={i} className="tile-punct">
                            {slot.displayChar}
                          </span>
                        );
                      }
                      const ev = guess.evaluation[slot.inputIndex];
                      const st: LetterStatus = ev?.status ?? 'absent';
                      return (
                        <span
                          key={i}
                          className={cx('tile', `tile--${st}`)}
                          style={flipping ? ({ '--d': `${slot.inputIndex * stagger}ms` } as CSSProperties) : undefined}
                        >
                          {ev?.char ?? ''}
                        </span>
                      );
                    })}
                  </span>
                ))}
              </li>
            );
          })}
        </ol>
      )}

      {status === 'playing' && (
        <div
          ref={activeRowRef}
          className={cx('tiles', 'tiles--active', shake && 'is-shaking', complete && 'is-complete')}
          style={sizeVars(activeSize)}
          role="group"
          aria-label={t.answerAria(Math.min(currentInput.length, parsed.totalInputSlots), parsed.totalInputSlots)}
        >
          {parsed.words.map((word, w) => (
            <span key={w} className="tiles__word" aria-hidden="true">
              {word.slots.map((slot, i) => {
                if (slot.inputIndex === -1) {
                  return (
                    <span key={i} className="tile-punct">
                      {slot.displayChar}
                    </span>
                  );
                }
                const idx = slot.inputIndex;
                const isRevealed = revealed.has(idx);
                const typed = currentInput[idx] ?? '';
                const char = typed || (isRevealed ? slot.targetChar ?? '' : '');
                return (
                  <span
                    key={i}
                    className={cx(
                      'tile',
                      isRevealed ? 'tile--revealed' : typed ? 'tile--typed' : 'tile--empty',
                      idx === cursor && 'tile--cursor'
                    )}
                  >
                    {char}
                  </span>
                );
              })}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
