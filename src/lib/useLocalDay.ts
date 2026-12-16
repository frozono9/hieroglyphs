import { useEffect, useState } from 'react';
import { getLocalDateKey, getMillisecondsUntilMidnight } from './gameEngine';

/** Recheck on tab focus too, since a sleeping phone can miss the midnight timer. */
export function useLocalDay() {
  const [day, setDay] = useState(() => new Date());
  useEffect(() => {
    let timer: number;
    const refresh = () => {
      window.clearTimeout(timer);
      const now = new Date();
      setDay(previous => getLocalDateKey(previous) === getLocalDateKey(now) ? previous : now);
      timer = window.setTimeout(refresh, getMillisecondsUntilMidnight(now) + 10);
    };
    refresh();
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return day;
}
