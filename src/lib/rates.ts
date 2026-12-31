// «Solo el 12 % lo ha sacado a la primera». The numbers are real or there are none: they come
// from servidor/porcentajes, which gives a puzzle only once enough people have answered it.
export type Rates = Record<string, number>;
const HOUR = 36e5;

export function readRates(value: unknown): Rates {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([key, n]) => /^C?\d{1,4}$/.test(key) && Number.isInteger(n) && n >= 0 && n <= 100)) as Rates;
}

/** Without an address nothing is sent or asked for. */
export function rateMeter(url: string, { sends = true, ask = (to: string, init: RequestInit): Promise<Response> => fetch(to, init) } = {}) {
  const calm = { credentials: 'omit', referrerPolicy: 'no-referrer' } as const;
  let asked = -Infinity;
  return {
    /** The first answer given to a puzzle. One that does not arrive is simply lost. */
    tell(key: string, right: boolean) {
      if (!url || !sends) return;
      try { ask(url, { ...calm, method: 'POST', keepalive: true, body: JSON.stringify({ k: key, ok: right ? 1 : 0 }) }).catch(() => {}); } catch { /* The game goes on. */ }
    },
    async look(now = Date.now()): Promise<Rates | null> {
      if (!url || now - asked < HOUR) return null;
      asked = now;
      try {
        const answer = await ask(url, calm);
        if (answer.ok) return readRates(await answer.json());
      } catch { /* Next time. */ }
      asked = -Infinity;
      return null;
    },
  };
}

/** One line for the result. Something nearly everybody gets is not worth saying. */
export const rateLine = (percent: number | undefined) =>
  percent === undefined || percent > 75 ? '' : `${percent > 40 ? 'El' : 'Solo el'} ${Math.max(1, percent)} % lo ha sacado a la primera`;
