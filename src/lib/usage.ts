// Anonymous usage counts, through TelemetryDeck. Nothing here can tell two players apart
// or recognise the same one another day: the visit number is made up on every launch and
// is never stored. Without an app ID (design/sms/telemetry.json) nothing is ever sent.
export type UsageEvent =
  | 'app_open' | 'puzzle_solved' | 'puzzle_skipped' | 'help_used'
  | 'ad_shown' | 'adfree_bought' | 'share_tapped' | 'golden' | 'streak_saved';
export interface UsageConfig { appID: string; namespace: string }
export type UsageDetail = Record<string, string | number>;

// Its v3 turns away, whole, any event without appID, clientUser or receivedAt.
const TARGET = 'https://nom.telemetrydeck.com/v3/';

// Days since the first launch, to know whether people come back. Counted in the device;
// from a month on they are all the same.
export function daysPlaying(since: string, today: string): string {
  const days = Math.round((Date.parse(today + 'T12:00:00Z') - Date.parse(since + 'T12:00:00Z')) / 864e5);
  return !(days > 0) ? '0' : days < 30 ? String(days) : '30+';
}

const visitNumber = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');

export function usageMeter(config: UsageConfig, { testing = false, send = (url: string, init: RequestInit): Promise<unknown> => fetch(url, init) } = {}) {
  const on = Boolean(config.appID && config.namespace);
  const visit = on ? visitNumber() : '';
  return {
    on,
    count(type: UsageEvent, detail: UsageDetail = {}): void {
      if (!on) return;
      const body = JSON.stringify([{ ...detail, appID: config.appID, clientUser: visit, sessionID: visit, receivedAt: new Date().toISOString(), type, isTestMode: String(testing) }]);
      try {
        // A count that does not arrive is simply lost. It never waits for a connection.
        send(TARGET + config.namespace + '/', {
          method: 'POST', body, keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        }).catch(() => {});
      } catch { /* The game goes on. */ }
    },
  };
}
