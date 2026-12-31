import { expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';

const root = resolve('dist-pages');

// A stand-in for an Android phone. It records what the game asks for.
const install = (page: Page, { load = true, price = true, denied = false } = {}) => page.addInitScript(({ load, price, denied }) => {
  const w = window as unknown as Record<string, any>;
  const listeners: Record<string, ((data: unknown) => void)[]> = {};
  const calls: [string, any][] = w.calls = [];
  w.emit = (event: string) => [...listeners[event] ?? []].forEach(tell => tell({}));
  w.androidBridge = { postMessage() {} };
  const plugin = (name: string, promises: string[]) => ({ name, methods: [
    ...promises.map(m => ({ name: m, rtype: 'promise' })),
    { name: 'addListener', rtype: 'callback' }, { name: 'removeListener', rtype: 'callback' },
  ] });
  w.Capacitor = {
    PluginHeaders: [
      plugin('GameStore', ['load', 'save', 'daily']),
      plugin('AdFree', ['status', 'price', 'buy', 'restore']),
      plugin('Phone', ['catchBack', 'openKeyboard']),
      plugin('Haptics', ['impact', 'notification', 'selectionStart', 'selectionChanged']),
      plugin('LocalNotifications', ['cancel', 'checkPermissions', 'requestPermissions', 'createChannel', 'schedule']),
      plugin('AdMob', ['requestConsentInfo', 'initialize', 'prepareRewardVideoAd', 'prepareInterstitial']),
    ],
    nativePromise: async (name: string, method: string, data: unknown) => {
      calls.push([name + '.' + method, data]);
      if (method === 'load') return { saves: {} };
      if (method === 'status' || method === 'restore') return { owned: false };
      if (method === 'price') { if (!price) throw new Error('offline'); return { price: '1,99 €' }; }
      if (method === 'requestConsentInfo') return { status: 'OBTAINED', canRequestAds: true, isConsentFormAvailable: true, privacyOptionsRequirementStatus: 'NOT_REQUIRED' };
      if (method.startsWith('prepare') && !load) throw new Error('no fill');
      if (method.endsWith('Permissions')) return { display: denied ? 'denied' : 'granted' };
      return {};
    },
    nativeCallback: (_: string, method: string, data: { eventName: string }, callback: (data: unknown) => void) => {
      if (method === 'addListener') (listeners[data.eventName] ??= []).push(callback);
      return '1';
    },
  };
}, { load, price, denied });
const press = (page: Page, name: string) => page.locator('#phone [data-do="' + name + '"]:visible').last().click();
const sent = (page: Page, name: string) => page.evaluate(n => (window as any).calls.filter((c: [string]) => c[0] === n).map((c: [string, any]) => c[1]), name);
const goBack = (page: Page) => page.evaluate(() => (window as any).emit('back'));
const inside = async (page: Page) => (await sent(page, 'Phone.catchBack')).at(-1)?.inside ?? false;

test.beforeEach(async ({ baseURL, context, page }) => {
  // The guide of the first visit has its own tests.
  await page.addInitScript(() => { for (const v of ['jeroglifics-sms-v1:', 'jeroglifics-1880-v1:']) localStorage.setItem(v + 'tour', '{"seen":2}'); });
  // The golden puzzle comes by chance, and the calendar over the home screen: both have their own tests.
  await page.addInitScript(() => {
    localStorage['jeroglifics-sms-v1:dorada'] ??= '{"shown":1,"since":-999}';
    localStorage['jeroglifics-sms-v1:racha'] ??= '{"seen":"2026-12-16"}';
  });
  if (!process.env.PAGES_URL) {
    await context.route(baseURL + '**', async route => {
      const file = new URL(route.request().url()).pathname.slice(new URL(baseURL!).pathname.length);
      const path = resolve(root, file.endsWith('/') || file === '' ? file + 'index.html' : file);
      if (!path.startsWith(root + sep) || !existsSync(path)) return route.abort();
      await route.fulfill({ path });
    });
  }
  await page.clock.setFixedTime(new Date('2026-12-16T18:35:00Z'));
});

test('El botón atrás de Android cierra paneles, retrocede y al final suelta la app', async ({ page }) => {
  await install(page);
  await page.goto('./');
  await expect(page.locator('#phone')).toHaveAttribute('data-view', 'inbox');
  expect(await inside(page)).toBe(false);
  await press(page, 'go:settings');
  expect(await inside(page)).toBe(true);
  await press(page, 'go:noAds');
  await expect(page.getByRole('dialog')).toBeVisible();
  await goBack(page);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#phone')).toHaveAttribute('data-view', 'settings');
  expect(await inside(page)).toBe(true);
  await goBack(page);
  await expect(page.locator('#phone')).toHaveAttribute('data-view', 'inbox');
  expect(await inside(page)).toBe(false);
});

test('Al cerrar un panel con atrás dentro de un reto, el teclado vuelve', async ({ page }) => {
  await install(page);
  await page.goto('./#daily');
  await expect.poll(() => sent(page, 'AdMob.prepareRewardVideoAd')).toHaveLength(1);
  await press(page, 'hint:letter');
  await expect(page.getByRole('dialog')).toContainText('anuncio');
  await goBack(page);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.answerInput')).toBeFocused();
  expect((await sent(page, 'Phone.openKeyboard')).length).toBeGreaterThan(0);
});

test('Android pide sus propios bloques de anuncios, sin personalizar', async ({ page }) => {
  await install(page);
  await page.goto('./#daily');
  await expect.poll(() => sent(page, 'AdMob.prepareRewardVideoAd')).toEqual([{ adId: 'ca-app-pub-3940256099942544/5224354917', npa: true }]);
});

test('Los textos hablan de Google y no de Apple', async ({ page }) => {
  await install(page, { price: false, denied: true });
  await page.goto('./#settings');
  await press(page, 'go:noAds');
  await expect(page.getByRole('dialog')).toContainText('Ahora no se puede conectar con Google Play.');
  await press(page, 'restoreAdFree');
  await expect(page.locator('#toast')).toContainText('No hay ninguna compra en esta cuenta de Google.');
  await goBack(page);
  await press(page, 'alarm');
  await expect(page.locator('#toast')).toContainText('Ajustes del teléfono');
});

test('Escribir no vibra, porque ya vibra el teclado; los botones sí', async ({ page }) => {
  await install(page);
  await page.goto('./#daily');
  await page.locator('.answerInput').focus();
  await page.keyboard.type('a');
  expect(await sent(page, 'Haptics.selectionChanged')).toHaveLength(0);
  await press(page, 'back');
  await press(page, 'go:settings');
  await press(page, 'contrast');
  expect(await sent(page, 'Haptics.selectionStart')).toHaveLength(1);
  expect(await sent(page, 'Haptics.selectionChanged')).toHaveLength(1);
});

test('El aviso diario no pide alarmas exactas, que abrirían los ajustes de Android', async ({ page }) => {
  await install(page);
  await page.goto('./#settings');
  await press(page, 'alarm');
  await expect.poll(() => sent(page, 'LocalNotifications.schedule')).not.toHaveLength(0);
  const [{ notifications }] = await sent(page, 'LocalNotifications.schedule');
  expect(notifications).toHaveLength(5);
  expect(notifications[0]).toMatchObject({ isExactNotification: false, channelId: 'reto', schedule: { allowWhileIdle: true } });
  expect(notifications[0].schedule.at).toEqual(new Date('2026-12-17T07:34:00Z'));
});

test('Lo ya probado se lee igual aunque el teclado escriba en mayúsculas', async ({ page }) => {
  await install(page);
  await page.goto('./?reto=es-363');
  await page.locator('.answerInput').fill('CamaCAON');
  await page.locator('.composer .send').click();
  await expect(page.locator('.board .sr')).toContainText('Camacaon');
});
