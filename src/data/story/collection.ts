import type { Language, Puzzle, RebusScene, RebusToken } from '../../types/game';
import { compile } from '../anthology/notation';
import { type as text } from '../editions/edition';

export const LEVEL_SIZE = 6;
export const SOLVES_PER_PAGE = 4;
// Every stop requires at least one win in its predecessor, even after a perfect run.
export const LEVEL_THRESHOLDS = [0, 4, 9, 14, 19, 25] as const;
export const PAGES_NEEDED = LEVEL_THRESHOLDS.length;
export const TOTAL_CHALLENGES = PAGES_NEEDED * LEVEL_SIZE;

export interface StoryEntry extends Omit<Puzzle, 'id' | 'lang' | 'number' | 'story'> {
  reading: string;
  sceneDescription: string;
  /** Raised when another puzzle takes this place, so an old win does not count for it. */
  revision?: number;
}

export type StoryPuzzle = Omit<StoryEntry, 'revision'> & Pick<Puzzle, 'id' | 'number' | 'lang'> & {
  story: NonNullable<Puzzle['story']>;
};

// Issue numbers and answer keys are independent of the newspaper archive.
export function campaign(lang: Language, entries: StoryEntry[]): StoryPuzzle[] {
  return entries.map(({ revision = 1, ...entry }, index) => {
    const level = Math.floor(index / LEVEL_SIZE) + 1;
    const slot = index % LEVEL_SIZE + 1;
    return {
      ...entry, number: index + 1, lang, story: { level, slot },
      id: `story-v${revision}-${lang}-${level}-${slot}`,
    };
  });
}
/** Entries in the one-line notation that take the place of withdrawn ones. */
export const replacements = (lang: Language, lines: string): StoryEntry[] =>
  compile(lang, lines, 0).map(puzzle => ({ ...puzzle, revision: 2 }));
export const small = (word: string) => text(word, { size: 'md' });
export const cross = (word: string) => text(word, { size: 'md', strike: true });
export const hot = (word: string) => text(word, { accent: true });
export const note = (word: string) => text(word, { sub: '♫' });
export const ace: RebusToken = { content: 'A♠', kind: 'badge' };
export const inside = (container: RebusToken, token: RebusToken, ...prefix: RebusToken[]): RebusScene =>
  ({ layout: 'inside', containerIndex: prefix.length, tokens: [...prefix, container], bottomTokens: [token] });
