import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test, vi } from 'vitest';

const source = readFileSync('design/sms/src/worker.txt', 'utf8');

test('una actualización descarga la interfaz nueva aunque la anterior siga en la caché HTTP', async () => {
  const scope = 'https://pages.example.test/hieroglyphs/';
  const assets = new Map<string,string>();
  const skipWaiting = vi.fn();
  let install!: (event: { waitUntil: (done: Promise<void>) => void }) => void;
  const self = {
    registration: { scope }, skipWaiting,
    addEventListener(name: string, handler: typeof install) {
      if (name === 'install') install = handler;
    },
  };
  // Pages serves both the HTML and the icons with a ten-minute cache lifetime.
  const cache = {
    async addAll(files: RequestInfo[]) {
      for (const file of files) {
        const request = new Request(file);
        const fresh = ['reload', 'no-cache', 'no-store'].includes(request.cache);
        assets.set(request.url, fresh ? 'nueva' : 'anterior');
      }
    },
  };
  runInNewContext(source, { self, URL, Request, caches: { open: async () => cache } });
  let complete!: Promise<void>;
  install({ waitUntil(done) { complete = done; } });
  await complete;
  expect(assets.get(scope + 'index.html')).toBe('nueva');
  expect(assets.get(scope + 'sms.webmanifest')).toBe('nueva');
  expect(assets.get(scope + 'p-512.png')).toBe('nueva');
  expect(skipWaiting).toHaveBeenCalledOnce();
});
