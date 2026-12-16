import type { Language, PlayerStats, PuzzleProgress } from '../types/game';
import { getPuzzlesByLang } from '../data/puzzles';
import { getDailyPuzzle, getLocalDateKey } from './gameEngine';

export const PROGRESS_KEY = 'jeroglific_progress_v1';
export const STATS_KEY = 'jeroglific_stats_v1';
const LANG_KEY = 'jeroglific_lang_v1';
const THEME_KEY = 'jeroglific_theme_v1';

export type ProgressMap = Record<string, PuzzleProgress>;

export function loadProgressMap(): ProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    const stored = raw ? JSON.parse(raw) : null;
    return stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};
  } catch {
    return {};
  }
}

export function saveProgress(progress: PuzzleProgress, current?: ProgressMap): ProgressMap {
  const map = { ...current, ...loadProgressMap() };
  map[progress.puzzleId] = { ...progress, playedOn: getLocalDateKey() };
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
  return map;
}

export function getDefaultStats(): PlayerStats {
  return {
    played: 0,
    won: 0,
    currentStreak: 0,
    maxStreak: 0,
    distribution: [0, 0, 0, 0, 0, 0],
  };
}

/** Older versions saved the date of each game, but no daily streak. Ignore archived wins. */
export function inferDailyWins(progress: ProgressMap): string[] {
  const wins = new Set<string>();
  for (const [id, entry] of Object.entries(progress)) {
    if (entry?.status !== 'won' || !entry.playedOn || !/^\d{4}-\d{2}-\d{2}$/.test(entry.playedOn)) continue;
    const date = new Date(entry.playedOn + 'T12:00:00');
    if (getLocalDateKey(date) !== entry.playedOn) continue;
    if (['es', 'ca'].some(lang => getDailyPuzzle(getPuzzlesByLang(lang as Language), date).id === id)) {
      wins.add(entry.playedOn);
    }
  }
  return [...wins].sort();
}

export function loadStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return getDefaultStats();
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      played: parsed.played ?? 0,
      won: parsed.won ?? 0,
      currentStreak: parsed.currentStreak ?? 0,
      maxStreak: parsed.maxStreak ?? 0,
      distribution:
        Array.isArray(parsed.distribution) && parsed.distribution.length === 6
          ? (parsed.distribution as PlayerStats['distribution'])
          : [0, 0, 0, 0, 0, 0],
      lastCompletedDailyKey: parsed.lastCompletedDailyKey,
      dailyWins: Array.isArray(parsed.dailyWins) ? parsed.dailyWins.filter(d => typeof d === 'string')
        : inferDailyWins(loadProgressMap()),
    };
  } catch {
    return getDefaultStats();
  }
}

export function recordGameOutcome(
  won: boolean,
  attemptsCount: number,
  dailyKey?: string
): PlayerStats {
  const stats = loadStats();
  stats.played += 1;
  if (won) {
    stats.won += 1;
    stats.currentStreak += 1;
    if (stats.currentStreak > stats.maxStreak) {
      stats.maxStreak = stats.currentStreak;
    }
    const idx = Math.min(Math.max(attemptsCount - 1, 0), 5);
    stats.distribution[idx] += 1;
  } else {
    stats.currentStreak = 0;
  }
  if (dailyKey) {
    stats.lastCompletedDailyKey = dailyKey;
    if (won) stats.dailyWins = [...new Set([...(stats.dailyWins ?? []), dailyKey])].sort();
  }
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore
  }
  return stats;
}

/** Consecutive calendar days with a daily win, in either language, up to today or yesterday. */
export function dailyStreak(stats: PlayerStats, dateKey: string): number {
  const wins = new Set(stats.dailyWins);
  const day = new Date(`${dateKey}T12:00:00`);
  if (!wins.has(dateKey)) day.setDate(day.getDate() - 1);
  let count = 0;
  while (wins.has(getLocalDateKey(day))) {
    count++;
    day.setDate(day.getDate() - 1);
  }
  return count;
}

export function storyBookmark(lang: Language): string | null {
  try { return localStorage.getItem('jeroglific_bookmark_' + lang); } catch { return null; }
}

export function rememberStory(lang: Language, id: string) {
  try { localStorage.setItem('jeroglific_bookmark_' + lang, id); } catch { /* Optional on private browsers. */ }
}

export function loadLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'ca' || saved === 'es') return saved;
    const navLang = navigator.language?.toLowerCase() ?? '';
    if (navLang.startsWith('ca')) return 'ca';
  } catch {
    // ignore
  }
  return 'es';
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore
  }
}

export type ThemeMode = 'light' | 'dark';

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}
