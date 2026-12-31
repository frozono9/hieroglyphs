import { describe, expect, it } from 'vitest';
import { nextIsToday, NOTICE_IDS, NOTICE_TIMES, planNotices } from './notices';

const day = (d: number, h = 8, m = 34) => new Date(2026, 11, d, h, m);
const base = { now: day(16, 19, 0), edition: day(16), status: 'playing' as const, streak: 0, played: false, morning: '8:34', evening: true, clueOn: (d: Date) => `¿Día ${d.getDate()}?` };
const when = (list: ReturnType<typeof planNotices>) => list.map(n => [n.channelId, n.at.getDate(), n.at.getHours() + ':' + n.at.getMinutes()]);

describe('avisos', () => {
  it('avisa cinco mañanas con la pregunta de cada día y después calla', () => {
    const plan = planNotices(base);
    expect(when(plan)).toEqual([17, 18, 19, 20, 21].map(d => ['reto', d, '8:34']));
    expect(plan[0].body).toBe('¿Día 17? Resuélvelo y gana un comodín.');
  });
  it('a la hora elegida, y solo si el reto sigue sin decidir', () => {
    expect(when(planNotices({ ...base, now: day(16, 9), morning: '11:00' }))[0]).toEqual(['reto', 16, '11:0']);
    expect(when(planNotices({ ...base, now: day(16, 9), morning: '11:00', status: 'won' }))[0]).toEqual(['reto', 17, '11:0']);
  });
  it('por la tarde solo avisa si hay una racha de dos días en juego', () => {
    const evening = (over: object) => when(planNotices({ ...base, morning: '', ...over }));
    expect(evening({ streak: 1 })).toEqual([]);
    expect(evening({ streak: 2 })).toEqual([['racha', 16, '20:30']]);
    expect(evening({ streak: 2, played: true })).toEqual([['racha', 17, '20:30']]);
    expect(evening({ streak: 2, status: 'lost' })).toEqual([['racha', 16, '20:30']]);
    expect(evening({ streak: 2, now: day(16, 21) })).toEqual([]);
    expect(evening({ streak: 2, evening: false })).toEqual([]);
  });
  it('cancela todo lo que programa y nunca avisa antes de que salga el reto', () => {
    for (const { id } of planNotices({ ...base, now: day(16, 8, 0), streak: 9 })) expect(NOTICE_IDS).toContain(id);
    expect(NOTICE_IDS).toContain(834);
    expect(NOTICE_TIMES.every(t => { const [h, m] = t.split(':').map(Number); return h * 60 + m >= 514 && h * 60 + m < 1230; })).toBe(true);
  });
  it('de madrugada el siguiente reto sale hoy', () => {
    expect(nextIsToday(day(16), day(16, 23, 59))).toBe(false);
    expect(nextIsToday(day(16), day(17, 0, 5))).toBe(true);
  });
});
