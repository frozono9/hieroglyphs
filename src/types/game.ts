export type Language = 'es' | 'ca';

export type PuzzleCategory =
  | 'movie'
  | 'person'
  | 'phrase'
  | 'word'
  | 'place'
  | 'culture';

export type RebusLayout = 'row' | 'stack' | 'split' | 'over-under' | 'inside';

export interface RebusToken {
  /** Emoji, letter, number, symbol, or operator (+, -, →, =) */
  content: string;
  /** Short text printed inside a letter group within a row. */
  inset?: string;
  /** Visual kind of token ('drawing' is one of our own: a marked note of the scale, the eye of Ra, claw marks, a face in water, a split π) ('element' renders a classic La Vanguardia periodic table box!) */
  kind?: 'emoji' | 'drawing' | 'text' | 'operator' | 'badge' | 'element';
  /** Optional size scale */
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
  /** Part of the drawing that is left, from 0 to 100 across: letters are cut like the picture. */
  crop?: [number, number];
  /** The missing part still shows faintly. Not when the other half is also in the scene. */
  ghost?: boolean;
  /** Rotation in degrees (e.g. 180 for upside-down, -90, 90) */
  rotate?: number;
  /** Horizontal flip (classic La Vanguardia reversed clue!) */
  flipX?: boolean;
  /** Strike through (e.g. minus a sound or letter) */
  strike?: boolean;
  /** Optional small caption underneath or atomic number for 'element' */
  sub?: string;
  /** Optional atomic number for periodic table 'element' kind */
  atomicNumber?: number;
  /** Repeat count or emphasis */
  accent?: boolean;
  /** Specific colour clues must not change when the player switches themes. */
  tint?: 'violet';
}

export interface RebusScene {
  layout?: RebusLayout;
  /** Primary tokens (or top row when layout is 'stack'/'over-under', or outer frame when 'inside') */
  tokens: RebusToken[];
  /** Optional secondary row (for stacked/over-under, or inner tokens when layout is 'inside') */
  bottomTokens?: RebusToken[];
  /** Position of the enclosing symbol in an inside scene. Defaults to the first. */
  containerIndex?: number;
  /** Optional separator line between top and bottom (like a fraction / "sobre" / "bajo") */
  divider?: boolean;
}

export interface Puzzle {
  id: string;
  number: number;
  lang: Language;
  /** Campaign puzzles have their own permanent IDs and never join the daily rotation. */
  story?: { level: number; slot: number };
  /** Permanent slot used in numbered level bookmarks, before display reordering. */
  linkSlot?: number;
  generated?: boolean;
  category: PuzzleCategory;
  /** The newspaper-style prompt sentence (La Vanguardia style) */
  clue: string;
  /** Canonical answer displayed on completion (can include accents, spaces, punctuation) */
  answer: string;
  /** Optional accepted alternate phrasings (normalized automatically) */
  acceptedAnswers?: string[];
  /** Visual emoji/rebus composition */
  scene: RebusScene;
  /** Literal description of the artwork, without the answer or the decoding. */
  sceneDescription?: string;
  /** Published puzzle adapted for this edition. Only shown after the game. */
  source?: {
    title: string; url: string; archive?: boolean; publication?: 'La Vanguardia';
    collection?: 'montesdeoca' | 'ocon' | 'esteban' | 'xerrem' | 'municipis' | 'cine' | 'tocat';
    issue?: number;
  };
  /** Step-by-step explanation shown after solving or losing */
  explanation: string;
  /** Extra editorial hint unlocked on request */
  extraHint: string;
  /** Difficulty 1..3 */
  difficulty: 1 | 2 | 3;
  /** Optional author credit (used for custom shared puzzles) */
  author?: string;
  /** True if created by a user via Creator Mode */
  isCustom?: boolean;
}

export type LetterStatus = 'correct' | 'present' | 'absent' | 'empty';

export interface EvaluatedChar {
  char: string;
  status: LetterStatus;
}

export interface GuessRecord {
  /** Raw typed letters (only alphanumeric characters matching answer slots) */
  letters: string;
  /** Per-slot Wordle evaluation */
  evaluation: EvaluatedChar[];
  /** True if this guess won the puzzle */
  isWin: boolean;
}

export interface PuzzleProgress {
  puzzleId: string;
  guesses: GuessRecord[];
  status: 'playing' | 'won' | 'lost';
  /** Indices of letter slots revealed via Hint 1 */
  revealedIndices: number[];
  /** Whether the text extraHint was unlocked */
  extraHintUsed: boolean;
  /** Attempts before the six most recent rows in an unlimited campaign game. */
  previousAttempts?: number;
  earlierKeys?: Record<string, LetterStatus>;
  /** Local calendar day of the last guess or clue, including archive visits. */
  playedOn?: string;
  completedAt?: string;
  /** Solved by spending a wildcard, not by the player. */
  wildcard?: boolean;
  /** Wildcards won with this daily puzzle, and the streak that added one, if any. */
  gained?: number;
  streakGift?: number;
}

export interface PlayerStats {
  played: number;
  won: number;
  currentStreak: number;
  maxStreak: number;
  /** 1..6 attempts distribution */
  distribution: [number, number, number, number, number, number];
  lastCompletedDailyKey?: string;
  dailyWins?: string[];
}
