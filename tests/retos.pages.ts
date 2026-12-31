import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { bundled, type Content } from '../src/data/content';

// The apps download the puzzles from the web (design/sms/src/updates.js).
const root = resolve('dist-pages');
test.beforeEach(async ({ baseURL, context, page }) => {
  // The guide of the first visit has its own tests.
  await page.addInitScript(() => { for (const v of ['jeroglifics-sms-v1:', 'jeroglifics-1880-v1:']) localStorage.setItem(v + 'tour', '{"seen":2}'); });
  // The golden puzzle comes by chance, and the calendar over the home screen: both have their own tests.
  await page.addInitScript(() => {
    localStorage['jeroglifics-sms-v1:dorada'] ??= '{"shown":1,"since":-999}';
    localStorage['jeroglifics-sms-v1:racha'] ??= '{"seen":"2026-12-16"}';
  });
  // When no deployment is supplied, use the same subpath against the build on disk.
  if (!process.env.PAGES_URL) {
    await context.route(baseURL + '**', async route => {
      const file = new URL(route.request().url()).pathname.slice(new URL(baseURL!).pathname.length);
      const path = resolve(root, file.endsWith('/') || file === '' ? file + 'index.html' : file);
      if (!path.startsWith(root + sep) || !existsSync(path)) return route.abort();
      await route.fulfill({ path, ...(path.endsWith('.mjs') ? { contentType: 'text/javascript' } : {}) });
    });
  }
  await page.clock.setFixedTime(new Date('2026-12-16T18:35:00Z'));
});

const key = 'jeroglificos-retos';
const next = (change: (content: Content) => void) => {
  const content = structuredClone(bundled) as Content;
  content.revision += 1000;
  change(content);
  return content;
};
const newClue = (content: Content) => { content.lines.primeros = content.lines.primeros.replace('¿A qué jugabas en el colegio?', '¿Qué ves en la tele?'); };

async function app(page: Page, content: () => { revision: number }, body = () => JSON.stringify(content())) {
  const asked: string[] = [];
  await page.route('https://frozono9.github.io/hieroglyphs/retos/1/*', route => {
    const name = route.request().url().split('/').at(-1)!;
    asked.push(name);
    return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json',
      body: name === 'version.json' ? JSON.stringify({ revision: content().revision }) : body() });
  });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'webkit', { configurable: true, value: { messageHandlers: { bridge: { postMessage() {} } } } });
    localStorage.setItem('jeroglifics-guia', 'vista');
    (window as unknown as Record<string, unknown>).Capacitor = {
      PluginHeaders: [{ name: 'GameStore', methods: ['load', 'save'].map(name => ({ name, rtype: 'promise' })) }],
      nativePromise: async (_: string, method: string) => method === 'load' ? { saves: {} } : {},
    };
  });
  return asked;
}
const kept = (page: Page) => page.evaluate(k => localStorage.getItem(k), key);
const firstClue = async (page: Page) => {
  await page.goto('./?modo=historia&l=es&nivel=1&j=1');
  return page.locator('h2.clue').innerText();
};

test('Una corrección llega a la app sin versión nueva, la siguiente vez que se abre', async ({ page }) => {
  const content = next(newClue), asked = await app(page, () => content);
  expect(await firstClue(page)).toBe('¿A qué jugabas en el colegio?');
  await expect.poll(() => kept(page)).toBeTruthy();
  expect(asked).toEqual(['version.json', 'retos.json']);
  // Without a connection it still has them, and it does not download the same ones again.
  expect(await firstClue(page)).toBe('¿Qué ves en la tele?');
  await expect.poll(() => asked.length).toBe(3);
  expect(await page.evaluate(k => localStorage.getItem(k + '-arranque'), key)).toBeNull();
});

test('Lo que ya lleva la app no se descarga, ni entra un archivo roto o con código', async ({ page }) => {
  let content = structuredClone(bundled) as Content, body = '';
  const asked = await app(page, () => content, () => body);
  await firstClue(page);
  await expect.poll(() => asked).toEqual(['version.json']);
  const unsafe = next(c => { c.drawings.OJO = { ...c.drawings.OJO, svg: '<svg viewBox="0 0 1 1"><g onclick="x()"></g></svg>' }; });
  const partial = next(c => { delete (c as Partial<Content>).ladder; });
  for (const bad of ['{"revision":', JSON.stringify(unsafe), JSON.stringify(partial), JSON.stringify({ ...next(newClue), format: 2 })]) {
    content = next(newClue); body = bad; asked.length = 0;
    await firstClue(page);
    await expect.poll(() => asked).toEqual(['version.json', 'retos.json']);
    await page.waitForTimeout(100);
    expect(await kept(page)).toBeNull();
  }
});

test('Unos retos que no arrancan se descartan solos y la app sigue con los suyos', async ({ page }) => {
  const content = next(c => { c.lines.primeros += 'w1|Faltan|campos\n'; });
  const asked = await app(page, () => content);
  await firstClue(page);
  await expect.poll(() => kept(page)).toBeTruthy();
  await page.goto('./?modo=historia&l=es&nivel=1&j=1');
  await expect(page.locator('h2.clue')).toHaveText('¿A qué jugabas en el colegio?');
  expect(await kept(page)).toBeNull();
  // It never comes back, however many times the app starts.
  asked.length = 0;
  await firstClue(page);
  await expect.poll(() => asked).toEqual(['version.json']);
});

test('La web no descarga nada: su página ya trae lo último', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', r => { if (r.url().includes('/retos/')) asked.push(r.url()); });
  await page.goto('./');
  await expect(page.locator('.inbox')).toBeVisible();
  await page.waitForTimeout(300);
  expect(asked).toEqual([]);
});
