import { describe, expect, it, vi } from 'vitest';
// @ts-expect-error Plain JavaScript, as Cloudflare runs it.
import worker from '../../servidor/porcentajes/worker.js';
import { rateLine, rateMeter, readRates } from './rates';

describe('porcentajes de acierto a la primera', () => {
  it('sin dirección no se envía ni se pide nada', async () => {
    const ask = vi.fn();
    const meter = rateMeter('', { ask });
    meter.tell('388', true);
    expect(await meter.look()).toBeNull();
    expect(ask).not.toHaveBeenCalled();
  });
  it('envía solo el reto y si se acertó', () => {
    const ask = vi.fn(async (_to: string, _init: RequestInit) => new Response());
    rateMeter('https://x.test/', { ask }).tell('C12', false);
    expect(ask.mock.calls[0][1]).toEqual({ method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', body: '{"k":"C12","ok":0}' });
    rateMeter('https://x.test/', { ask, sends: false }).tell('C12', false);
    expect(ask).toHaveBeenCalledTimes(1);
  });
  it('pregunta como mucho una vez por hora, y un fallo no cuenta', async () => {
    const ask = vi.fn(async () => new Response('{"388":12,"x":3,"9":120}'));
    const meter = rateMeter('https://x.test/', { ask });
    expect(await meter.look(0)).toEqual({ 388: 12 });
    expect(await meter.look(1000)).toBeNull();
    ask.mockRejectedValueOnce(new Error('sin conexión'));
    expect(await meter.look(4e6)).toBeNull();
    expect(await meter.look(4e6 + 1)).toEqual({ 388: 12 });
    expect(readRates([1])).toEqual({});
  });
  it('lo dice con sus palabras, y calla si no hay dato o es muy fácil', () => {
    expect(rateLine(12)).toBe('Solo el 12 % lo ha sacado a la primera');
    expect(rateLine(0)).toBe('Solo el 1 % lo ha sacado a la primera');
    expect(rateLine(55)).toBe('El 55 % lo ha sacado a la primera');
    expect(rateLine(90)).toBe('');
    expect(rateLine(undefined)).toBe('');
  });
});

describe('contador', () => {
  const rows = new Map<string, { k: string; ok: number; n: number }>();
  const DB = { prepare: (sql: string) => ({ bind: (a: string | number, b: number) => ({
    run: async () => { const r = rows.get(String(a)) ?? { k: String(a), ok: 0, n: 0 }; rows.set(r.k, { ...r, ok: r.ok + b, n: r.n + 1 }); },
    all: async () => ({ results: [...rows.values()].filter(r => r.n >= Number(a)) }) }), sql }) };
  vi.stubGlobal('caches', { default: { match: async () => undefined, put: async () => {} } });
  const call = (init?: RequestInit) => worker.fetch(new Request('https://x.test/', init), { DB }, { waitUntil() {} });

  it('suma respuestas y solo enseña los retos con cien o más', async () => {
    for (let i = 0; i < 100; i++) await call({ method: 'POST', body: JSON.stringify({ k: '388', ok: i < 12 ? 1 : 0 }) });
    await call({ method: 'POST', body: '{"k":"9","ok":1}' });
    expect(await (await call()).json()).toEqual({ 388: 12 });
  });
  it('no acepta nada más', async () => {
    for (const body of ['', 'null', '{"k":"a","ok":1}', '{"k":"0","ok":1}', '{"k":"12345","ok":1}', '{"k":"9","ok":7}', '{"k":9,"ok":1}'])
      expect((await call({ method: 'POST', body })).status).toBe(400);
    expect((await call({ method: 'DELETE' })).status).toBe(405);
  });
});
