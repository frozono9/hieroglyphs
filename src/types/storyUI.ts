import type { Language, Puzzle, PuzzleProgress } from './game';
import type { ProgressMap } from '../lib/storage';

export interface StoryLevel {
  number: number;
  title: string;
  intro: string;
  threshold: number;
  available: boolean;
  complete: boolean;
  solved: number;
  puzzles: Puzzle[];
}

export interface StoryOverview {
  lang: Language;
  levels: StoryLevel[];
  progress: ProgressMap;
  totalSolved: number;
  pagesFound: number;
  nextGoal: number;
  currentLevel: number;
  storyStarted: boolean;
  onLevel: (n: number) => void;
  onContinue: () => void;
  onEdition: () => void;
}

export interface CoverProps extends StoryOverview {
  dateKey: string;
  streak: number;
  daily: Puzzle;
  dailyProgress?: PuzzleProgress;
  onDaily: () => void;
  onJourney: () => void;
  onLanguage: (language: Language) => void;
  onMenu: () => void;
  onStats: () => void;
  onHelp: () => void;
  onCreate: () => void;
  onArchive: () => void;
  onClassics: () => void;
  archiveSize: number;
}

export interface JourneyProps extends StoryOverview {
  onHome: () => void;
  initialLocked?: number;
}

export interface LevelPickerProps extends StoryOverview {
  level: StoryLevel;
  onJourney: () => void;
  onPuzzle: (puzzle: Puzzle) => void;
}
