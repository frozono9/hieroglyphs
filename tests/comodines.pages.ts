import { expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { numberedJourney } from '../src/data/historicalEdition';
import { films, rooms } from '../src/data/cine';
import { getPuzzlesByLang } from '../src/data/historical';
import { getLocalDateKey, normalizeToInputLetters } from '../src/lib/gameEngine';
import { givenLetters } from '../src/lib/givenWords';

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
const action = (page: Page, name: string) => page.locator('#phone [data-do="' + name + '"]:visible').last();
const press = (page: Page, name: string) => action(page, name).click();
const calls = (page: Page, name: string) => page.evaluate(n => (window as any).calls.filter((c: string) => c === n).length, name);
const closeAd = (page: Page) => page.evaluate(() => (window as any).closeAd());
const solve = async (page: Page, puzzle: (typeof levels)[number]['puzzles'][number]) => {
  await expect(page.locator('.puzzle')).toContainText(puzzle.clue);
  const given = givenLetters(puzzle);
  await page.locator('.answerInput').focus();
  await page.keyboard.type(Array.from(normalizeToInputLetters(puzzle.answer)).filter((_, i) => !given.includes(i)).join(''));
  await page.keyboard.press('Enter');
  await expect(page.locator('.result.won')).toBeVisible();
};

test.beforeEach(async ({ baseURL, context, page }) => {
  // The guide of the first visit has its own tests.
  await page.addInitScript(() => { for (const v of ['jeroglifics-sms-v1:', 'jeroglifics-1880-v1:']) localStorage.setItem(v + 'tour', '{"seen":2}'); });
  // The golden puzzle comes by chance, and the calendar over the home screen: both have their own tests.
  await page.addInitScript(() => {
    localStorage['jeroglifics-sms-v1:dorada'] ??= '{"shown":1,"since":-999}';
    localStorage['jeroglifics-sms-v1:racha'] ??= '{"seen":"2026-12-16"}';
    localStorage['jeroglifics-sms-v1:comodines'] ??= '{"left":10}';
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

const purse = (page: Page, saved: object) => page.addInitScript(value => {
  if (sessionStorage.getItem('purse')) return;
  sessionStorage.setItem('purse', '1');
  localStorage.setItem('jeroglifics-sms-v1:comodines', JSON.stringify(value));
}, saved);
const streakOf = (page: Page, days: number) => page.addInitScript(log => {
  if (!localStorage.getItem('jeroglifics-sms-v1:daily')) localStorage.setItem('jeroglifics-sms-v1:daily', JSON.stringify(log));
}, Object.fromEntries(Array.from({ length: days }, (_, i) => [getLocalDateKey(new Date(2026, 11, 15 - i)) + ':es', 1])));
const daily = getPuzzlesByLang('es')[0];
const left = (page: Page) => page.locator('.page:not(.ghost) [data-do="go:wildcard"] .toolIcon i');
const tools = (page: Page) => page.locator('.shortcuts .tool small');
const planned = (page: Page) => page.evaluate(() => ((window as any).planned ?? []).map((n: any) => [n.channelId, new Date(n.schedule.at).toISOString(), n.title, n.body]));

test('Cinco comodines resuelven el reto, lo explica, cuenta para el nivel y queda marcado', async ({ page }) => {
  const [first, second] = levels[0].puzzles;
  await page.goto('./?modo=historia&l=es&nivel=1&j=1');
  // At hand from the first moment, with the count on the button.
  await expect(tools(page)).toHaveText(['Pista', 'Letra', 'Resolver']);
  await expect(left(page)).toHaveText('10');
  await expect(action(page, 'go:wildcard')).toHaveAccessibleName(/Tienes 10/);
  await press(page, 'go:wildcard');
  await expect(page.getByRole('dialog')).toContainText('Cuenta para abrir niveles');
  await expect(page.locator('.result')).toHaveCount(0);
  await press(page, 'useWildcard');
  await expect(page.locator('.result .verdict')).toHaveText('Resuelto con comodín');
  await expect(page.locator('.result .answer')).toHaveText(first.answer);
  await expect(page.locator('.result .because')).not.toBeEmpty();
  // A wildcard is no clean win.
  await expect(page.locator('.result')).not.toContainText('Has ganado');
  await press(page, 'nextSlot');
  await expect(left(page)).toHaveText('5');
  await expect(page.locator('.puzzle')).toContainText(second.clue);
  await press(page, 'back');
  await page.goto('./?modo=historia&l=es&nivel=1');
  await page.reload();
  await expect(action(page, 'slot:0')).toHaveAccessibleName('Reto 1 · Baloncesto · Resuelto con comodín');
  await expect(page.locator('.levelPage')).toContainText('1 de 10 resueltos');
  await page.goto('./#settings');
  await expect(action(page, 'go:wildcards')).toContainText('Tienes 5');
});

test('Los comodines que quedan se ven en Resolver y en Ajustes, también a 320 píxeles', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await purse(page, { left: 128 });
  const fits = async () => {
    await expect(left(page)).toHaveText('128');
    const box = (await left(page).boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    expect(await page.locator('.shortcuts').evaluate(n => n.scrollWidth <= n.clientWidth + 1)).toBe(true);
  };
  await page.goto('./?modo=historia&l=es&nivel=1&j=1');
  await fits();
  // The iPhone SE with its keyboard up.
  await page.setViewportSize({ width: 320, height: 320 });
  await page.locator('.answerInput').tap();
  await fits();
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./#settings');
  await press(page, 'go:wildcards');
  await expect(page.getByRole('dialog')).toContainText('Tus comodines');
});

test('El siguiente reto siempre asoma, resuelto o no, y se llega sin perder el teclado', async ({ page }) => {
  const [first, second, third] = levels[0].puzzles;
  await page.goto('./?modo=historia&l=es&nivel=1&j=1');
  const sheet = page.locator('.page:not(.ghost) .nextSheet'), previous = page.getByRole('button', { name: 'Reto anterior' });
  await expect(page.locator('.turn')).toHaveCount(0);
  await expect(previous).toHaveCount(0);
  await expect(sheet).toBeInViewport();
  await solve(page, first);
  await sheet.click();
  await expect(page.locator('.puzzle')).toContainText(second.clue);
  await page.locator('.answerInput').tap();
  await sheet.tap();
  await expect(page.locator('.puzzle')).toContainText(third.clue);
  await expect(page.locator('.answerInput')).toBeFocused();
  // Whoever cannot swipe still has the way back, and so does a keyboard.
  await previous.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.puzzle')).toContainText(second.clue);
  // One step back is the level, however many puzzles have gone by.
  await press(page, 'back');
  await expect(page.locator('.levelPage')).toBeVisible();
  // The last of a level has nothing under it until the next one opens.
  await press(page, 'slot:' + (levels[0].puzzles.length - 1));
  await expect(page.locator('.puzzle')).toContainText(levels[0].puzzles.at(-1)!.clue);
  await page.goto('./#cine');
  await press(page, 'room:0');
  await press(page, 'film:0');
  await expect(page.getByRole('button', { name: 'Película anterior' })).toHaveCount(0);
  await sheet.click();
  await expect(page.locator('.gameBar h1')).toContainText('Película 2');
  // The one of the day has no neighbours.
  await page.goto('./#daily');
  await expect(page.locator('.puzzle')).toContainText(daily.clue);
  await expect(page.locator('.nextSheet')).toHaveCount(0);
});

test('En los niveles, a la primera y sin pistas se gana un comodín; con ayuda o con fallos, no', async ({ page }) => {
  const [first, second, third] = levels[0].puzzles;
  await page.goto('./?modo=historia&l=es&nivel=1&j=1');
  await solve(page, first);
  await expect(action(page, 'go:wildcards')).toContainText('Has ganado un comodín');
  await expect(action(page, 'go:wildcards')).toContainText('A la primera y sin pistas · Tienes 11');
  // Only once for each puzzle.
  await page.reload();
  await expect(page.locator('.result')).toContainText('Tienes 11');
  await page.locator('.page:not(.ghost) .nextSheet').click();
  await expect(left(page)).toHaveText('11');
  await press(page, 'hint:author');
  await solve(page, second);
  await expect(page.locator('.result')).not.toContainText('Has ganado');
  await press(page, 'nextSlot');
  await page.locator('.answerInput').fill('z'.repeat(normalizeToInputLetters(third.answer).length));
  await page.locator('.answerInput').press('Enter');
  await solve(page, third);
  await expect(page.locator('.result')).not.toContainText('Has ganado');
  await press(page, 'nextSlot');
  await expect(left(page)).toHaveText('11');
});

test('El reto de Hoy da dos comodines a la primera y sin pistas', async ({ page }) => {
  await page.goto('./#daily');
  await solve(page, daily);
  await expect(action(page, 'go:wildcards')).toContainText('Has ganado 2 comodines');
  await expect(action(page, 'go:wildcards')).toContainText('A la primera y sin pistas · Tienes 12');
});

test('El reto de Hoy no admite comodines, pero da uno al resolverlo, y solo una vez', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.today')).toContainText('Resuélvelo y gana un comodín');
  await press(page, 'go:daily');
  await press(page, 'hint:author');
  await expect(tools(page)).toHaveText(['Pista', 'Letra']);
  await solve(page, daily);
  await expect(action(page, 'go:wildcards')).toContainText('Has ganado un comodín');
  await expect(action(page, 'go:wildcards')).toContainText('Tienes 11');
  await page.reload();
  await press(page, 'back');
  await expect(page.locator('.today')).toHaveCount(0);
  await press(page, 'suggest');
  await expect(page.locator('.puzzle')).toContainText(levels[0].puzzles[0].clue);
  await page.goto('./#settings');
  await expect(action(page, 'go:wildcards')).toContainText('Tienes 11');
  // The web has no notices to offer.
  await expect(action(page, 'alarm')).toHaveCount(0);
});

test('A los siete días seguidos hay dos más, quien quitó los anuncios gana dos y a la primera, otro', async ({ page }) => {
  await install(page, { owned: true });
  await streakOf(page, 6);
  await page.goto('./');
  await expect(page.locator('.today')).toContainText('gana 2 comodines');
  await press(page, 'go:daily');
  await solve(page, daily);
  await expect(action(page, 'go:wildcards')).toContainText('Has ganado 5 comodines');
  await expect(action(page, 'go:wildcards')).toContainText('A la primera: 1 · 7 días seguidos: 2 · Tienes 15');
});

test('Si se falla el de Hoy, su hoja también se va y no hay comodín', async ({ page }) => {
  await page.goto('./#daily');
  const size = normalizeToInputLetters(daily.answer).length;
  for (const letter of 'uvwxyz') {
    await page.locator('.answerInput').fill(letter.repeat(size));
    await page.locator('.answerInput').press('Enter');
  }
  await expect(page.locator('.result.lost')).toBeVisible();
  await expect(page.locator('.result')).not.toContainText('comodín');
  await press(page, 'back');
  await expect(page.locator('.front')).toBeVisible();
  await expect(page.locator('.today')).toHaveCount(0);
  // After midnight the next puzzle comes out the same day.
  await page.clock.setFixedTime(new Date('2026-12-16T23:10:00Z'));
  await page.goto('./#settings');
  await page.reload();
  await press(page, 'go:daily');
  await expect(page.locator('.result.lost')).toContainText('El siguiente, hoy a las 8:34');
});

test('Sin comodines, en la web se ofrece el reto de Hoy', async ({ page }) => {
  await purse(page, { left: 0 });
  await page.goto('./?modo=historia&l=es&nivel=1&j=1');
  await expect(left(page)).toHaveText('0');
  await press(page, 'go:wildcard');
  await expect(page.getByRole('dialog')).toContainText('Resuelve el reto de Hoy y gana un comodín.');
  await expect(action(page, 'wildcardVideo')).toHaveCount(0);
  await press(page, 'go:daily');
  await expect(page.locator('.puzzle')).toContainText(daily.clue);
});

test('Sin comodines, un vídeo resuelve el reto, con tres al día', async ({ page }) => {
  await install(page);
  await purse(page, { left: 0, day: '2026-12-16', videos: 2 });
  await page.goto('./?modo=historia&l=es&nivel=1&j=1');
  await press(page, 'go:wildcard');
  await expect(page.getByRole('dialog')).toContainText('Es el último vídeo de hoy.');
  await press(page, 'wildcardVideo');
  await expect.poll(() => calls(page, 'showRewardVideoAd')).toBe(1);
  await expect(page.locator('.result')).toHaveCount(0);
  await closeAd(page);
  await expect(page.locator('.result .answer')).toHaveText(levels[0].puzzles[0].answer);
  await press(page, 'nextSlot');
  await press(page, 'go:wildcard');
  await expect(action(page, 'wildcardVideo')).toHaveCount(0);
  await expect(page.getByRole('dialog')).toContainText('Resolver cuesta 5 comodines y no te quedan.');
  // Tomorrow there are three again.
  await page.clock.setFixedTime(new Date('2026-12-17T18:35:00Z'));
  await page.reload();
  await press(page, 'go:wildcard');
  await expect(page.getByRole('dialog')).toContainText('Quedan 3 vídeos hoy.');
});

test('Sin comodines, quien quitó los anuncios resuelve tres al día sin vídeo', async ({ page }) => {
  await install(page, { owned: true });
  await purse(page, { left: 0, day: '2026-12-16', videos: 2 });
  await page.goto('./?modo=historia&l=es&nivel=1&j=1');
  await press(page, 'go:wildcard');
  await expect(page.getByRole('dialog')).toContainText('Es el último de hoy.');
  await press(page, 'solveFree');
  await expect(page.locator('.result .answer')).toHaveText(levels[0].puzzles[0].answer);
  expect(await calls(page, 'showRewardVideoAd')).toBe(0);
  await press(page, 'nextSlot');
  await press(page, 'go:wildcard');
  await expect(action(page, 'solveFree')).toHaveCount(0);
  await expect(action(page, 'go:daily')).toBeVisible();
  await page.clock.setFixedTime(new Date('2026-12-17T18:35:00Z'));
  await page.reload();
  await press(page, 'go:wildcard');
  await expect(page.getByRole('dialog')).toContainText('Quedan 3 hoy.');
});

test('Cerrar el vídeo antes de tiempo no resuelve nada ni gasta uno', async ({ page }) => {
  await install(page, { reward: false });
  await purse(page, { left: 0 });
  await page.goto('./?modo=historia&l=es&nivel=1&j=1');
  await press(page, 'go:wildcard');
  await press(page, 'wildcardVideo');
  await expect.poll(() => calls(page, 'showRewardVideoAd')).toBe(1);
  await closeAd(page);
  await expect(action(page, 'wildcardVideo')).toBeEnabled();
  await expect(page.getByRole('dialog')).toContainText('Quedan 3 vídeos hoy.');
  await expect(page.locator('.result')).toHaveCount(0);
});

test('Sin vídeos disponibles no se regala la solución', async ({ page }) => {
  await install(page, { load: false });
  await purse(page, { left: 0 });
  await page.goto('./?modo=historia&l=es&nivel=1&j=1');
  await expect.poll(() => calls(page, 'prepareRewardVideoAd')).toBe(1);
  await press(page, 'go:wildcard');
  await expect(action(page, 'wildcardVideo')).toHaveCount(0);
  await expect(action(page, 'go:daily')).toBeVisible();
});

test('En una frase larga, fallar no borra lo escrito y se puede corregir', async ({ page }) => {
  const film = rooms[0].films.findIndex(p => normalizeToInputLetters(p.answer).length > 15), answer = rooms[0].films[film].answer;
  const given = givenLetters(rooms[0].films[film]);
  const right = Array.from(normalizeToInputLetters(answer)).filter((_, i) => !given.includes(i)).join(''), slip = right.slice(0, -1) + (right.endsWith('Z') ? 'X' : 'Z');
  await page.goto('./#cine');
  await press(page, 'room:0');
  await press(page, 'film:' + film);
  const input = page.locator('.answerInput');
  await input.fill(slip);
  await input.press('Enter');
  await expect(page.locator('.draftPreview .got')).toHaveCount(right.length);
  await expect(input).toHaveValue(slip);
  // Trying the same again says so, and keeps it too.
  await input.press('Enter');
  await expect(page.locator('#toast')).toHaveText('Eso ya lo has probado.');
  await expect(input).toHaveValue(slip);
  await press(page, 'back');
  await press(page, 'film:' + film);
  await expect(input).toHaveValue(slip);
  await input.focus();
  await input.press('End');
  await input.press('Backspace');
  await page.keyboard.insertText(right.at(-1)!);
  await input.press('Enter');
  await expect(page.locator('.result .answer')).toHaveText(answer);
});

test('En Cine también se puede usar', async ({ page }) => {
  await page.goto('./#cine');
  await press(page, 'room:0');
  await press(page, 'film:0');
  await press(page, 'go:wildcard');
  await expect(page.getByRole('dialog')).not.toContainText('abrir niveles');
  await press(page, 'useWildcard');
  await expect(page.locator('.result .answer')).toHaveText(films[0].answer);
});

test('Los avisos se ofrecen al ganar el de Hoy, y el permiso del teléfono viene después', async ({ page }) => {
  await install(page);
  await streakOf(page, 3);
  await page.goto('./#daily');
  await solve(page, daily);
  await expect(page.getByRole('dialog')).toContainText('¿Te aviso mañana?');
  expect(await calls(page, 'notices:requestPermissions')).toBe(0);
  await press(page, 'acceptNotices');
  await expect.poll(() => planned(page)).toHaveLength(6);
  const list = await planned(page);
  const tomorrow = getPuzzlesByLang('es')[1];
  expect(list[0]).toEqual(['reto', '2026-12-17T07:34:00.000Z', 'El jeroglífico de hoy', tomorrow.clue + ' Resuélvelo y gana un comodín.']);
  expect(list.at(-1)).toEqual(['racha', '2026-12-17T19:30:00.000Z', 'Tu racha de 4 días acaba hoy', 'Resuelve un jeroglífico para no perderla.']);
  // Each one has its own switch, and the hour can change.
  await page.goto('./#settings');
  await press(page, 'alarmStreak');
  await expect.poll(() => planned(page)).toHaveLength(5);
  await page.locator('select[data-set="alarmTime"]').selectOption('10:00');
  await expect.poll(async () => (await planned(page))[0][1]).toBe('2026-12-17T09:00:00.000Z');
  await press(page, 'alarm');
  await expect.poll(() => planned(page)).toEqual([]);
  await expect(page.locator('select[data-set="alarmTime"]')).toHaveCount(0);
});

test('Quien dice que no, no vuelve a verlo; y sin permiso el interruptor se apaga', async ({ page }) => {
  await install(page, { notices: 'denied' });
  await page.goto('./#daily');
  await solve(page, daily);
  await expect(page.getByRole('dialog')).toContainText('¿Te aviso mañana?');
  await page.getByRole('dialog').getByText('Ahora no').click();
  await page.clock.setFixedTime(new Date('2026-12-17T18:35:00Z'));
  await page.reload();
  await solve(page, getPuzzlesByLang('es')[1]);
  await page.waitForTimeout(700);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('./#settings');
  await press(page, 'alarm');
  await expect(page.locator('#toast')).toContainText('Activa las notificaciones en Ajustes del iPhone.');
  await expect(action(page, 'alarm')).toHaveAttribute('aria-checked', 'false');
  expect(await planned(page)).toEqual([]);
});
