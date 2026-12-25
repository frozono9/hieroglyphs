import { describe, expect, it, vi } from 'vitest';
import { daysPlaying, usageMeter } from './usage';

const config = { appID: 'APP', namespace: 'com.example' };

describe('datos de uso anónimos', () => {
  it('sin identificador de app no se envía nada', () => {
    const send = vi.fn(async () => {});
    const meter = usageMeter({ appID: '', namespace: '' }, { send });
    meter.count('app_open');
    expect(meter.on).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  it('envía el dato y un número de visita que cambia en cada arranque', () => {
    const send = vi.fn(async (_url: string, _init: RequestInit) => {});
    usageMeter(config, { send }).count('puzzle_solved', { mode: 'level', level: 2 });
    usageMeter(config, { send, testing: true }).count('app_open');
    const [[url, first], [, second]] = send.mock.calls;
    expect(url).toBe('https://nom.telemetrydeck.com/v3/com.example/');
    expect(first.credentials).toBe('omit');
    const [a] = JSON.parse(String(first.body)), [b] = JSON.parse(String(second.body));
    expect(a).toEqual({ appID: 'APP', type: 'puzzle_solved', mode: 'level', level: 2, isTestMode: 'false', clientUser: a.sessionID, sessionID: expect.stringMatching(/^[0-9a-f]{32}$/), receivedAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT[\d:.]+Z$/) });
    expect(b.isTestMode).toBe('true');
    expect(b.clientUser).not.toBe(a.clientUser);
  });

  it('un fallo de red no llega al juego', async () => {
    usageMeter(config, { send: () => Promise.reject(new Error('sin conexión')) }).count('app_open');
    usageMeter(config, { send: () => { throw new Error('bloqueado'); } }).count('app_open');
    await Promise.resolve();
  });

  it('cuenta los días desde el primero, y a partir de un mes ya no distingue', () => {
    expect(daysPlaying('2026-12-24', '2026-12-24')).toBe('0');
    expect(daysPlaying('2026-12-24', '2026-12-25')).toBe('1');
    expect(daysPlaying('2027-03-20', '2027-03-30')).toBe('10');
    expect(daysPlaying('2026-12-24', '2027-02-24')).toBe('30+');
    expect(daysPlaying('', '2027-02-24')).toBe('0');
  });
});
