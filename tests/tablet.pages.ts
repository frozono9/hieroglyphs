import { expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { numberedJourney } from '../src/data/historicalEdition';
import { buildGuessRecord, normalizeToInputLetters } from '../src/lib/gameEngine';

const root = resolve('dist-pages');
const levels = numberedJourney({}).levels;
type Setup = { consent?: 'ask' | 'ready' | 'error'; load?: boolean; reward?: boolean; owned?: boolean; notices?: string };

// A stand-in for the iPhone and for Google: it records each call, and an ad stays
// "on screen" until the test closes it.
const install = (page: Page, setup: Setup = {}) => page.addInitScript(({ consent = 'ready', load = true, reward = true, owned = false, notices = 'granted' }) => {
  const w = window as unknown as Record<string, any>;
  const listeners: Record<string, ((data: unknown) => void)[]> = {};
  const calls: string[] = w.calls = [];
  const emit = (event: string) => [...listeners[event] ?? []].forEach(tell => tell({}));
  w.tellShop = (now: boolean) => [...listeners.change ?? []].forEach(tell => tell({ owned: now }));
  const allowed = { status: 'OBTAINED', canRequestAds: true, isConsentFormAvailable: true, privacyOptionsRequirementStatus: 'REQUIRED' };
  Object.defineProperty(window, 'webkit', { configurable: true, value: { messageHandlers: { bridge: { postMessage() {} } } } });
  const promises = (names: string[]) => names.map(name => ({ name, rtype: 'promise' }));
  const events = [{ name: 'addListener', rtype: 'callback' }, { name: 'removeListener', rtype: 'callback' }];
  w.Capacitor = {
    PluginHeaders: [
      { name: 'GameStore', methods: [...promises(['load', 'save', 'daily']), ...events] },
      { name: 'AdFree', methods: [...promises(['status', 'price', 'buy', 'restore']), ...events] },
      { name: 'LocalNotifications', methods: [...promises(['cancel', 'checkPermissions', 'requestPermissions', 'schedule']), ...events] },
      { name: 'AdMob', methods: [...promises(['requestConsentInfo', 'showConsentForm', 'showPrivacyOptionsForm', 'initialize', 'prepareRewardVideoAd', 'showRewardVideoAd', 'prepareInterstitial', 'showInterstitial']), ...events] },
    ],
    nativePromise: async (plugin: string, method: string, data: { adId?: string; npa?: boolean }) => {
      if (plugin === 'AdFree') {
        calls.push('shop:' + method);
        return { owned };
      }
      if (plugin === 'LocalNotifications') {
        calls.push('notices:' + method);
        if (method === 'schedule') w.planned = (data as any).notifications;
        if (method === 'cancel') w.planned = [];
        if (method === 'requestPermissions') w.allowed = notices;
        return method.endsWith('Permissions') ? { display: w.allowed ?? 'prompt' } : {};
      }
      if (plugin !== 'AdMob') return method === 'load' ? { saves: {} } : {};
      calls.push(method);
      if (method === 'requestConsentInfo') {
        if (consent === 'error') throw new Error('no account');
        return consent === 'ready' ? allowed : { ...allowed, status: 'REQUIRED', canRequestAds: false };
      }
      if (method === 'showConsentForm') return { status: 'OBTAINED', canRequestAds: true, privacyOptionsRequirementStatus: 'REQUIRED' };
      if (method.startsWith('prepare')) {
        const expectedId = method === 'prepareRewardVideoAd'
          ? 'ca-app-pub-3940256099942544/1712485313'
          : 'ca-app-pub-3940256099942544/4411468910';
        if (!data.npa || data.adId !== expectedId) throw new Error('unexpected ad unit or personalised ad');
        if (!load) throw new Error('no fill');
      }
      if (method === 'showInterstitial') w.closeAd = () => emit('interstitialAdDismissed');
      if (method === 'showRewardVideoAd') return new Promise((earn, fail) => {
        if (reward) earn({ type: 'coins', amount: 1 });
        w.closeAd = () => {
          if (!reward) fail(Object.assign(new Error('closed'), { code: 'REWARDED_AD_CANCELLED' }));
          emit('onRewardedVideoAdDismissed');
        };
      });
      return {};
    },
    nativeCallback: (_: string, method: string, data: { eventName: string }, callback: (data: unknown) => void) => {
      if (method === 'addListener') (listeners[data.eventName] ??= []).push(callback);
      return '1';
    },
  };
}, setup);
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

const wins = (page: Page, count: number) => page.addInitScript(saved => {
  if (!localStorage.getItem('jeroglifics-sms-v1:games:es')) localStorage.setItem('jeroglifics-sms-v1:games:es', JSON.stringify(saved));
}, Object.fromEntries(levels.flatMap(l => l.puzzles).slice(0, count).map(p => [p.id, {
  puzzleId: p.id, guesses: [buildGuessRecord(p.answer, p)], status: 'won', revealedIndices: [], extraHintUsed: false, draft: '', events: [],
}])));
const box = async (page: Page, selector: string) => (await page.locator('.page:not(.ghost) ' + selector).first().boundingBox())!;
// The app announces the keyboard with this event (GameViewController.swift).
const keyboard = (page: Page, height: number) => page.evaluate(h => window.dispatchEvent(Object.assign(new Event('nativeKeyboard'), { height: h, duration: 0 })), height);
const portrait = { width: 834, height: 1194 }, landscape = { width: 1194, height: 834 };
const sizes = { 'iPad de pie': portrait, 'iPad tumbado': landscape, 'iPad de 13 de pie': { width: 1032, height: 1376 }, 'iPad de 13 tumbado': { width: 1376, height: 1032 }, 'iPad mini tumbado': { width: 1133, height: 744 }, 'media pantalla': { width: 590, height: 834 }, 'un tercio': { width: 320, height: 1194 } };

for (const [name, size] of Object.entries(sizes)) test('Nada se corta ni se sale: ' + name, async ({ page }) => {
  await page.setViewportSize(size);
  await install(page);
  await wins(page, 64);
  for (const place of ['./', './#story', './?modo=historia&l=es&nivel=7', './#cine', './#daily', './#settings', './#stats', './#help']) {
    await page.goto('about:blank');
    await page.goto(place);
    await expect(page.locator('.page')).toBeVisible();
    expect(await page.evaluate(() => [...document.querySelectorAll('.page, .scroll')].every(el => el.scrollWidth <= el.clientWidth + 1)), place).toBe(true);
    expect(await page.evaluate(() => [...document.querySelectorAll('#phone button, #phone h1, #phone h2')].every(el => {
      const r = el.getBoundingClientRect();
      return !r.width || r.left >= -1 && r.right <= innerWidth + 1;
    })), place).toBe(true);
  }
});

test('Tumbado, el dibujo va a un lado y la pregunta y las casillas al otro, también con el teclado', async ({ page }) => {
  await page.setViewportSize(landscape);
  await install(page);
  await page.goto('./#daily');
  const apart = async (bottom: number) => {
    const art = await box(page, '.rebusButton'), clue = await box(page, '.clue'), slots = await box(page, '.slots'), tools = await box(page, '.shortcuts');
    expect(art.x + art.width).toBeLessThanOrEqual(clue.x + 1);
    expect(clue.y + clue.height).toBeLessThanOrEqual(slots.y + 1);
    expect(slots.y + slots.height).toBeLessThanOrEqual(tools.y + 1);
    expect(tools.y + tools.height).toBeLessThanOrEqual(bottom + 1);
  };
  await apart(landscape.height);
  await page.locator('.answerInput').focus();
  await keyboard(page, 390);
  await apart(landscape.height - 390);
  // A floating keyboard covers nothing.
  await keyboard(page, 0);
  await apart(landscape.height);
});

test('El teclado no cambia la disposición de pie', async ({ page }) => {
  await page.setViewportSize(sizes['iPad de 13 de pie']);
  await install(page);
  await page.goto('./#daily');
  await page.locator('.answerInput').focus();
  await keyboard(page, 450);
  const clue = await box(page, '.clue'), art = await box(page, '.rebusButton');
  expect(clue.y + clue.height).toBeLessThanOrEqual(art.y + 1);
});

test('Girar el iPad conserva lo escrito', async ({ page }) => {
  await page.setViewportSize(portrait);
  await install(page);
  await page.goto('./#daily');
  await page.locator('.answerInput').focus();
  await page.keyboard.type('ro');
  await page.setViewportSize(landscape);
  await expect(page.locator('.slotWord .got')).toHaveText(['R', 'O']);
  await expect(page.locator('.answerInput')).toBeFocused();
});

test('Con teclado físico se juega sin tocar la pantalla', async ({ page }) => {
  await page.setViewportSize(landscape);
  await install(page);
  await page.goto('./?modo=historia&l=es&nivel=1');
  await page.locator('[data-do="slot:0"]').click();
  const [first, second, third] = levels[0].puzzles;
  await expect(page.locator('.puzzle')).toContainText(first.clue);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.puzzle')).toContainText(second.clue);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.puzzle')).toContainText(first.clue);
  // With something written, the arrows move the cursor.
  await page.keyboard.type(normalizeToInputLetters(first.answer).slice(0, 2));
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.puzzle')).toContainText(first.clue);
  await page.keyboard.press('Backspace');
  await page.keyboard.type(normalizeToInputLetters(first.answer).slice(1));
  await page.keyboard.press('Enter');
  await expect(page.locator('.result .answer')).toHaveText(first.answer);
  await page.keyboard.press('Enter');
  await expect(page.locator('.puzzle')).toContainText(second.clue);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.puzzle')).toContainText(third.clue);
});
