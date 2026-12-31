import { getLocalDateKey } from './gameEngine';

/* ---------- Days in a row ---------- */

/** Day of the calendar and wildcards it gives. After the last one it starts again. */
export const CALENDAR_PRIZES: [day: number, wildcards: number][] = [[3, 1], [7, 2], [15, 3], [30, 5]];
export const CALENDAR_DAYS = 30;
/** With more than these days missed there is no way back. Each one costs a wildcard. */
export const MOST_MISSED = 2;

/** Days with a puzzle solved, and days without one that were paid for. */
export interface Days { won: Record<string, unknown>; saved: Record<string, unknown> }

const before = (key: string) => {
  const day = new Date(key + 'T12:00:00');
  day.setDate(day.getDate() - 1);
  return getLocalDateKey(day);
};

/** Days solved in a row up to `today`, which still has all day to join. A day paid for holds the streak without adding to it. */
export function streakOf({ won, saved }: Days, today: string): number {
  let day = today in won ? today : before(today), count = 0;
  for (; day in won || day in saved; day = before(day)) if (day in won) count++;
  return count;
}

/** The streak that broke in the last few days, and the days to pay for. */
export function toSave(days: Days, today: string): { streak: number; missed: string[] } | null {
  const missed: string[] = [];
  let day = before(today);
  while (!(day in days.won || day in days.saved)) {
    if (missed.push(day) > MOST_MISSED) return null;
    day = before(day);
  }
  const streak = missed.length ? streakOf(days, day) : 0;
  return streak >= 2 ? { streak, missed } : null;
}

export function bestStreak(days: Days): number {
  return Math.max(0, ...Object.keys(days.won).map(key => streakOf(days, key)));
}

const place = (count: number) => (count - 1) % CALENDAR_DAYS + 1;
/** Wildcards for reaching that many days in a row. */
export const calendarPrize = (count: number) => CALENDAR_PRIZES.find(([day]) => count > 0 && day === place(count))?.[1] ?? 0;
export function nextCalendarPrize(count: number) {
  let day = count + 1;
  while (!calendarPrize(day)) day++;
  return { day, left: day - count, wildcards: calendarPrize(day) };
}

/* ---------- What wildcards pay for ---------- */

/** A whole puzzle, solved and explained. */
export const SOLVE_PRICE = 5;
/** What the next help of a puzzle costs, after `used` of that kind. The first hint is free. */
export const helpPrice = (kind: 'letter' | 'hint', used: number) => used + (kind === 'letter' ? 1 : 0);

/* ---------- The golden puzzle ---------- */

/** Each puzzle solved since the last one adds this much to the chance: one in 15 on average. */
export const GOLDEN_STEP = 0.007;
/** The first one always comes between these two puzzles, or many would never know about it. */
export const FIRST_GOLDEN: [number, number] = [5, 8];
/** Puzzles in a row that give one more wildcard during the fever. */
export const FEVER = 3;

export const firstGolden = (random = Math.random()) => FIRST_GOLDEN[0] + Math.floor(random * (FIRST_GOLDEN[1] - FIRST_GOLDEN[0] + 1));
export const goldenComes = (since: number, first: number, random = Math.random()) => first ? since >= first : random < since * GOLDEN_STEP;

/** What is inside, out of 100. It cannot be bought or got with an ad. */
const INSIDE: [upTo: number, prize: GoldenPrize][] = [[55, 1], [80, 2], [92, 'fever'], [98, 5], [100, 10]];
export type GoldenPrize = 1 | 2 | 5 | 10 | 'fever';
export const goldenPrize = (random = Math.random()): GoldenPrize => INSIDE.find(([upTo]) => random * 100 < upTo)![1];
