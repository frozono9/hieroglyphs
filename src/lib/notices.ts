import { getLocalDateKey } from './gameEngine';

export interface Notice { id: number; channelId: 'reto' | 'racha'; title: string; body: string; at: Date }

/** Hours the player can choose for the morning notice. None is earlier than the puzzle. */
export const NOTICE_TIMES = ['8:34', '9:00', '9:30', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'];
/** After this many days without opening the game, it stops calling. */
export const NOTICE_DAYS = 5;
const FIRST = 8340, STREAK = 8350;
/** Everything this game may have left scheduled. 834 repeated every day in version 1.0. */
export const NOTICE_IDS = [834, STREAK, ...Array.from({ length: NOTICE_DAYS + 1 }, (_, i) => FIRST + i)];

/**
 * The phone does not run the game in the background, so every notice is planned while
 * it is open. Each visit throws the old plan away and writes a new one.
 */
export function planNotices({ now, edition, status, streak, played, morning, evening, clueOn }: {
  now: Date;
  /** The day of the puzzle in play, which starts at 8:34. */
  edition: Date;
  status: 'playing' | 'won' | 'lost';
  streak: number;
  /** Whether a puzzle has been solved today, so the streak is safe until tomorrow. */
  played: boolean;
  /** 'H:MM', or empty when the player does not want it. */
  morning: string;
  evening: boolean;
  clueOn: (day: Date) => string;
}): Notice[] {
  const on = (days: number, time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return new Date(edition.getFullYear(), edition.getMonth(), edition.getDate() + days, hours, minutes);
  };
  const notices: Notice[] = [];
  const add = (notice: Notice) => { if (notice.at.getTime() > now.getTime() + 5000) notices.push(notice); };
  if (morning) for (let i = status === 'playing' ? 0 : 1; i <= NOTICE_DAYS; i++) {
    const at = on(i, morning);
    add({ id: FIRST + i, channelId: 'reto', title: 'El jeroglífico de hoy', body: clueOn(at) + ' Resuélvelo y gana un comodín.', at });
  }
  // Any puzzle keeps it. Once there is one, it is at stake again tomorrow.
  if (evening && streak >= 2) {
    add({
      id: STREAK, channelId: 'racha', at: on(played ? 1 : 0, '20:30'),
      title: `Tu racha de ${streak} días acaba hoy`, body: 'Resuelve un jeroglífico para no perderla.',
    });
  }
  return notices;
}

/** Today or tomorrow, as the calendar says it: after midnight the next puzzle is «hoy». */
export function nextIsToday(edition: Date, now: Date) {
  const next = new Date(edition.getFullYear(), edition.getMonth(), edition.getDate() + 1);
  return getLocalDateKey(next) === getLocalDateKey(now);
}
