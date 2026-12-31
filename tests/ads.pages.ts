import { expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { numberedJourney } from '../src/data/historicalEdition';
import { films } from '../src/data/cine';
import { getPuzzlesByLang } from '../src/data/historical';
import { buildGuessRecord, normalizeToInputLetters } from '../src/lib/gameEngine';
import { givenLetters } from '../src/lib/givenWords';

const root = resolve('dist-pages');
const levels = numberedJourney({}).levels;
type Setup = { consent?: 'ask' | 'ready' | 'error'; load?: boolean; reward?: boolean; wins?: number; owned?: boolean; price?: boolean; shop?: string };

// A stand-in for the iPhone and for Google: it records each call, and an ad stays
// "on screen" until the test closes it.
const install = (page: Page, setup: Setup = {}) => page.addInitScript(({ consent = 'ready', load = true, wins = 0, reward = true, owned = false, price = true, shop = 'owned' }) => {
  const w = window as unknown as Record<string, any>;
  const listeners: Record<string, ((data: unknown) => void)[]> = {};
  const calls: string[] = w.calls = [];
  const emit = (event: string) => [...listeners[event] ?? []].forEach(tell => tell({}));
  w.tellShop = (now: boolean) => [...listeners.change ?? []].forEach(tell => tell({ owned: now }));
  const allowed = { status: 'OBTAINED', canRequestAds: true, isConsentFormAvailable: true, privacyOptionsRequirementStatus: 'REQUIRED' };
  if (wins && !localStorage.getItem('jeroglifics-ads-v1:wins')) localStorage.setItem('jeroglifics-ads-v1:wins', String(wins));
  Object.defineProperty(window, 'webkit', { configurable: true, value: { messageHandlers: { bridge: { postMessage() {} } } } });
  const promises = (names: string[]) => names.map(name => ({ name, rtype: 'promise' }));
  const events = [{ name: 'addListener', rtype: 'callback' }, { name: 'removeListener', rtype: 'callback' }];
  w.Capacitor = {
    PluginHeaders: [
      { name: 'GameStore', methods: [...promises(['load', 'save', 'daily']), ...events] },
      { name: 'Invite', methods: promises(['send']) },
      { name: 'AdFree', methods: [...promises(['status', 'price', 'buy', 'restore']), ...events] },
      { name: 'AdMob', methods: [...promises(['requestConsentInfo', 'showConsentForm', 'showPrivacyOptionsForm', 'initialize', 'prepareRewardVideoAd', 'showRewardVideoAd', 'prepareInterstitial', 'showInterstitial']), ...events] },
    ],
    nativePromise: async (plugin: string, method: string, data: { adId?: string; npa?: boolean }) => {
      if (plugin === 'AdFree') {
        calls.push('shop:' + method);
        if (method === 'price') { if (!price) throw new Error('offline'); return { price: '1,99 €' }; }
        if (method === 'buy') { if (shop === 'failed') throw new Error('failed'); return { result: shop }; }
        return { owned: method === 'restore' ? shop === 'owned' : owned };
      }
      if (plugin === 'Invite') { w.invited = data; calls.push('invite'); return { sent: true }; }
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
const letters = (page: Page) => page.locator('.slotWord .known:not(.given)');
const winLevels = (page: Page, count: number, puzzles = Infinity) => page.addInitScript(saved => {
  if (!localStorage.getItem('jeroglifics-sms-v1:games:es')) localStorage.setItem('jeroglifics-sms-v1:games:es', JSON.stringify(saved));
}, Object.fromEntries(levels.slice(0, count).flatMap(l => l.puzzles).slice(0, puzzles).map(p => [p.id, {
  puzzleId: p.id, guesses: [buildGuessRecord(p.answer, p)], status: 'won', revealedIndices: [], extraHintUsed: false, draft: '', events: [],
}])));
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

test('Un anuncio visto hasta el final da una letra, y el teclado vuelve', async ({ page }) => {
  await install(page);
  await page.goto('./#daily');
  await expect(action(page, 'hint:letter')).toHaveAccessibleName(/Con un anuncio/);
  await press(page, 'hint:letter');
  await expect(page.getByRole('dialog')).toContainText('anuncio en vídeo hasta el final');
  expect(await calls(page, 'showRewardVideoAd')).toBe(0);
  await press(page, 'video');
  await expect.poll(() => calls(page, 'showRewardVideoAd')).toBe(1);
  await expect(letters(page)).toHaveCount(0);
  await closeAd(page);
  await expect(letters(page)).toHaveCount(1);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.answerInput')).toBeFocused();
  // The next one is already loading.
  await expect.poll(() => calls(page, 'prepareRewardVideoAd')).toBe(2);
});

test('Cerrar el anuncio antes de tiempo no da la letra; la pista escrita sigue gratis', async ({ page }) => {
  await install(page, { reward: false });
  await page.goto('./#daily');
  await expect(action(page, 'hint:letter')).toHaveAccessibleName(/Con un anuncio/);
  await press(page, 'hint:letter');
  await press(page, 'video');
  await expect.poll(() => calls(page, 'showRewardVideoAd')).toBe(1);
  await closeAd(page);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(letters(page)).toHaveCount(0);
  await press(page, 'hint:author');
  await expect(page.locator('.hintNote')).toHaveCount(1);
  expect(await calls(page, 'showRewardVideoAd')).toBe(1);
});

test('La primera pista es gratis; la segunda y la tercera, con un anuncio', async ({ page }) => {
  await install(page);
  await page.goto('./#daily');
  const clue = action(page, 'hint:author');
  await expect(clue).not.toHaveAccessibleName(/anuncio/);
  await press(page, 'hint:author');
  await expect(page.locator('.hintNote')).toHaveCount(1);
  for (const total of [2, 3]) {
    await expect(clue).toHaveAccessibleName(/Con un anuncio/);
    await press(page, 'hint:author');
    await expect(page.getByRole('dialog')).toContainText('una pista más clara');
    await press(page, 'video');
    await expect.poll(() => calls(page, 'showRewardVideoAd')).toBe(total - 1);
    await closeAd(page);
    await expect(page.locator('.hintNote')).toHaveCount(total);
    await expect(page.locator('.answerInput')).toBeFocused();
  }
  await expect(clue).toBeDisabled();
  // The letters are asked for on their own.
  await press(page, 'hint:letter');
  await expect(page.getByRole('dialog')).toContainText('te damos una letra');
});

test('Las ayudas se pagan con un vídeo o con comodines: uno, dos y tres por las letras', async ({ page }) => {
  await install(page);
  await page.addInitScript(() => localStorage.getItem('jeroglifics-sms-v1:comodines')
    ?? localStorage.setItem('jeroglifics-sms-v1:comodines', '{"left":5}'));
  await page.goto('./?modo=historia&l=es&nivel=1&j=2');
  const purse = page.locator('.page:not(.ghost) [data-do="go:wildcard"]');
  await expect(action(page, 'hint:letter')).toHaveAccessibleName(/Con un anuncio/);
  for (const [i, price] of ['un comodín', '2 comodines'].entries()) {
    await press(page, 'hint:letter');
    await expect(action(page, 'payHelp')).toHaveText('Usar ' + price);
    await expect(action(page, 'video')).toBeVisible();
    await press(page, 'payHelp');
    await expect(letters(page)).toHaveCount(i + 1);
    await expect(page.locator('.answerInput')).toBeFocused();
  }
  // Two left, and the third letter costs three: the video is still there.
  await expect(purse).toHaveAccessibleName(/Tienes 2/);
  await press(page, 'hint:letter');
  await expect(page.getByRole('dialog')).toContainText('Con comodines cuesta 3 y tienes 2.');
  await expect(action(page, 'payHelp')).toHaveCount(0);
  await expect(action(page, 'video')).toBeVisible();
  await press(page, 'close');
  // The first written hint is free, the second one costs one.
  await press(page, 'hint:author');
  await expect(page.locator('.hintNote')).toHaveCount(1);
  await press(page, 'hint:author');
  await expect(action(page, 'payHelp')).toHaveText('Usar un comodín');
  await press(page, 'payHelp');
  await expect(page.locator('.hintNote')).toHaveCount(2);
  await expect(purse).toHaveAccessibleName(/Tienes 1/);
  expect(await calls(page, 'showRewardVideoAd')).toBe(0);
});

test('Seis vídeos de ayuda al día: después, comodines o esperar a mañana', async ({ page }) => {
  await install(page);
  await page.addInitScript(() => localStorage.getItem('jeroglifics-sms-v1:comodines')
    ?? localStorage.setItem('jeroglifics-sms-v1:comodines', JSON.stringify({ left: 2, helpDay: '2026-12-16', helps: 5 })));
  await page.goto('./?modo=historia&l=es&nivel=1&j=2');
  await expect(action(page, 'hint:letter')).toHaveAccessibleName(/Con un anuncio/);
  await press(page, 'hint:letter');
  await expect(page.getByRole('dialog')).toContainText('Es el último vídeo de hoy.');
  await press(page, 'video');
  await expect.poll(() => calls(page, 'showRewardVideoAd')).toBe(1);
  await closeAd(page);
  await expect(letters(page)).toHaveCount(1);
  // That was the sixth. The first written hint is still free.
  await press(page, 'hint:author');
  await expect(page.locator('.hintNote')).toHaveCount(1);
  await press(page, 'hint:letter');
  await expect(page.getByRole('dialog')).toContainText('Ya has visto los 6 vídeos de hoy.');
  await expect(action(page, 'video')).toHaveCount(0);
  await press(page, 'payHelp');
  await expect(letters(page)).toHaveCount(2);
  await press(page, 'hint:letter');
  await expect(page.getByRole('dialog')).toContainText('Con comodines cuesta 3 y no te quedan.');
  await expect(action(page, 'payHelp')).toHaveCount(0);
  // Tomorrow there are six again.
  await page.clock.setFixedTime(new Date('2026-12-17T18:35:00Z'));
  await page.reload();
  await expect(action(page, 'hint:letter')).toHaveAccessibleName(/Con un anuncio/);
  await press(page, 'hint:letter');
  await expect(action(page, 'video')).toBeVisible();
});

test('El permiso se pide justo antes del primer anuncio y se puede cambiar en Ajustes', async ({ page }) => {
  await install(page, { consent: 'ask' });
  await page.goto('./#daily');
  await expect(action(page, 'hint:letter')).toHaveAccessibleName(/Con un anuncio/);
  expect(await calls(page, 'showConsentForm')).toBe(0);
  expect(await calls(page, 'initialize')).toBe(0);
  await press(page, 'hint:letter');
  await press(page, 'video');
  await expect.poll(() => calls(page, 'showRewardVideoAd')).toBe(1);
  expect(await page.evaluate(() => (window as any).calls.slice(0, 5))).toEqual(['shop:status', 'requestConsentInfo', 'showConsentForm', 'initialize', 'prepareRewardVideoAd']);
  await closeAd(page);
  await expect(letters(page)).toHaveCount(1);
  await press(page, 'back');
  await press(page, 'go:settings');
  await press(page, 'adChoices');
  expect(await calls(page, 'showPrivacyOptionsForm')).toBe(1);
});

test('Sin anuncios disponibles la letra es gratis', async ({ page }) => {
  await install(page, { load: false });
  await page.goto('./#daily');
  await expect.poll(() => calls(page, 'prepareRewardVideoAd')).toBe(1);
  await press(page, 'hint:letter');
  await expect(letters(page)).toHaveCount(1);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('Sin conexión la letra es gratis', async ({ page, context }) => {
  await install(page);
  await page.goto('./#daily');
  await expect.poll(() => calls(page, 'prepareRewardVideoAd')).toBe(1);
  await context.setOffline(true);
  await press(page, 'hint:letter');
  await expect(letters(page)).toHaveCount(1);
  expect(await calls(page, 'showRewardVideoAd')).toBe(0);
});

test('Entre dos pausas hay de 8 a 20 retos, y salen al pasar de uno a otro desde el nivel 2', async ({ page }) => {
  await install(page, { wins: 10 });
  await page.addInitScript(() => { localStorage['jeroglifics-ads-v1:gap'] ??= '12'; });
  await winLevels(page, 1);
  const [first, second, third, fourth] = levels[1].puzzles;
  await page.goto('./?modo=historia&l=es&nivel=2&j=1');
  await solve(page, first);
  await press(page, 'nextSlot');
  await expect(page.locator('.puzzle')).toContainText(second.clue);
  expect(await calls(page, 'showInterstitial')).toBe(0);
  await solve(page, second);
  await press(page, 'nextSlot');
  await expect.poll(() => calls(page, 'showInterstitial')).toBe(1);
  await expect(page.locator('.result .answer')).toHaveText(second.answer);
  await closeAd(page);
  await expect(page.locator('.puzzle')).toContainText(third.clue);
  await expect(page.locator('.answerInput')).toBeFocused();
  // The count starts again, and how long the next wait is has been drawn already.
  const kept = await page.evaluate(() => ['wins', 'gap'].map(key => Number(localStorage.getItem('jeroglifics-ads-v1:' + key))));
  expect(kept[0]).toBe(0);
  expect(kept[1]).toBeGreaterThanOrEqual(8);
  expect(kept[1]).toBeLessThanOrEqual(20);
  await solve(page, third);
  await press(page, 'nextSlot');
  await expect(page.locator('.puzzle')).toContainText(fourth.clue);
  expect(await calls(page, 'showInterstitial')).toBe(1);
});

test('Los diez primeros aciertos no llevan pausa, toque o no', async ({ page }) => {
  await install(page, { wins: 8 });
  await page.addInitScript(() => { localStorage['jeroglifics-ads-v1:gap'] ??= '8'; });
  await winLevels(page, 1, 8);
  await page.goto('./#cine');
  await press(page, 'room:0');
  await press(page, 'film:0');
  for (let i = 0; i < 3; i++) {
    const given = givenLetters(films[i]);
    await page.locator('.answerInput').focus();
    await page.keyboard.type(Array.from(normalizeToInputLetters(films[i].answer)).filter((_, at) => !given.includes(at)).join(''));
    await page.keyboard.press('Enter');
    await expect(page.locator('.result.won')).toBeVisible();
    await press(page, 'nextFilm');
    // Puzzles 9 and 10 are free of ads.
    if (i === 2) {
      await expect.poll(() => calls(page, 'showInterstitial')).toBe(1);
      return;
    }
    await expect(page.locator('.result')).toHaveCount(0);
    expect(await calls(page, 'showInterstitial')).toBe(0);
  }
});

test('En Cine también hay pausas, pero nunca justo después de un vídeo', async ({ page }) => {
  await install(page, { wins: 12 });
  await page.addInitScript(() => { localStorage['jeroglifics-ads-v1:gap'] ??= '12'; });
  await winLevels(page, 2);
  await page.goto('./#cine');
  await press(page, 'room:0');
  await press(page, 'film:0');
  await expect(action(page, 'hint:letter')).toHaveAccessibleName(/Con un anuncio/);
  await press(page, 'hint:letter');
  await press(page, 'video');
  await expect.poll(() => calls(page, 'showRewardVideoAd')).toBe(1);
  await closeAd(page);
  await expect(letters(page)).toHaveCount(1);
  const type = async (title: string) => {
    await page.locator('.answerInput').focus();
    await page.keyboard.type(normalizeToInputLetters(title));
    await page.keyboard.press('Enter');
    await expect(page.locator('.result.won')).toBeVisible();
  };
  await type(films[0].answer);
  await press(page, 'nextFilm');
  await expect(page.locator('.result')).toHaveCount(0);
  expect(await calls(page, 'showInterstitial')).toBe(0);
  await page.clock.setFixedTime(new Date('2026-12-16T18:37:00Z'));
  await type(films[1].answer);
  await press(page, 'nextFilm');
  await expect.poll(() => calls(page, 'showInterstitial')).toBe(1);
  await closeAd(page);
  await expect(page.locator('.answerInput')).toBeFocused();
});

test('El primer nivel y el reto del día nunca llevan pausa', async ({ page }) => {
  await install(page, { wins: 20 });
  await page.goto('./?modo=historia&l=es&nivel=1&j=1');
  await expect.poll(() => calls(page, 'prepareInterstitial')).toBe(1);
  await solve(page, levels[0].puzzles[0]);
  await press(page, 'nextSlot');
  await expect(page.locator('.puzzle')).toContainText(levels[0].puzzles[1].clue);
  await page.goto('./#daily');
  await page.reload();
  await solve(page, getPuzzlesByLang('es')[0] as (typeof levels)[number]['puzzles'][number]);
  await press(page, 'suggest');
  await expect(page.locator('.puzzle')).toContainText(levels[0].puzzles[1].clue);
  expect(await calls(page, 'showInterstitial')).toBe(0);
});

test('La web no tiene anuncios', async ({ page }) => {
  await page.goto('./#daily');
  await expect(action(page, 'hint:letter')).not.toHaveAccessibleName(/anuncio/);
  await press(page, 'hint:letter');
  await expect(letters(page)).toHaveCount(1);
  await page.goto('./#settings');
  await expect(action(page, 'go:noAds')).toHaveCount(0);
});

test('Quitar los anuncios: se compra una vez y la letra ya no pide vídeo', async ({ page }) => {
  await install(page);
  await page.goto('./#daily');
  await expect(action(page, 'hint:letter')).toHaveAccessibleName(/Con un anuncio/);
  await press(page, 'hint:letter');
  await press(page, 'go:noAds');
  await expect(action(page, 'buyAdFree')).toHaveText('Comprar por 1,99 €');
  await press(page, 'buyAdFree');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('#toast')).toHaveText('Listo. No verás más anuncios.');
  await press(page, 'hint:letter');
  await expect(letters(page)).toHaveCount(1);
  expect(await calls(page, 'showRewardVideoAd')).toBe(0);
  await press(page, 'back');
  await press(page, 'go:settings');
  await expect(page.locator('.settings')).toContainText('Sin anuncios');
  await expect(action(page, 'go:noAds')).toHaveCount(0);
  await expect(action(page, 'adChoices')).toHaveCount(0);
});

test('Quien ya ha pagado no contacta con Google ni tiene pausas', async ({ page }) => {
  await install(page, { owned: true, wins: 5 });
  await winLevels(page, 5);
  await page.goto('./?modo=historia&l=es&nivel=6&j=1');
  await solve(page, levels[5].puzzles[0]);
  await press(page, 'nextSlot');
  await expect(page.locator('.puzzle')).toContainText(levels[5].puzzles[1].clue);
  expect(await page.evaluate(() => (window as any).calls.filter((c: string) => !c.startsWith('shop:')))).toEqual([]);
  // A refund brings the ads back.
  await page.evaluate(() => (window as any).tellShop(false));
  await expect.poll(() => calls(page, 'requestConsentInfo')).toBe(1);
});

for (const [shop, message] of [
  ['cancelled', ''],
  ['pending', 'Cuando aprueben la compra, los anuncios desaparecerán solos.'],
  ['failed', 'No se ha podido completar. Prueba otra vez.'],
]) test('Una compra sin terminar no quita los anuncios: ' + shop, async ({ page }) => {
  await install(page, { shop });
  await page.goto('./#settings');
  await press(page, 'go:noAds');
  await press(page, 'buyAdFree');
  await expect.poll(() => calls(page, 'shop:buy')).toBe(1);
  if (message) await expect(page.locator('#toast')).toHaveText(message);
  await expect(action(page, 'buyAdFree')).toBeEnabled();
  if (shop !== 'pending') return;
  await page.evaluate(() => (window as any).tellShop(true));
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.settings')).toContainText('Para siempre. ¡Gracias!');
});

test('La compra se recupera en otro iPhone', async ({ page }) => {
  await install(page);
  await page.goto('./#settings');
  await press(page, 'go:noAds');
  await press(page, 'restoreAdFree');
  await expect(page.locator('.settings')).toContainText('Sin anuncios');
});

test('Sin compra que recuperar o sin App Store, la app lo dice', async ({ page }) => {
  await install(page, { shop: 'none', price: false });
  await page.goto('./#settings');
  await press(page, 'go:noAds');
  await expect(page.getByRole('dialog')).toContainText('no se puede conectar con la App Store');
  await expect(action(page, 'noAdsPrice')).toHaveText('Volver a intentarlo');
  await press(page, 'restoreAdFree');
  await expect(page.locator('#toast')).toHaveText('No hay ninguna compra en esta cuenta de Apple.');
});

const invited = (page: Page) => page.evaluate(() => (window as any).invited);
test('Un reto se puede mandar a alguien: va el dibujo sin la respuesta y el enlace a la App Store', async ({ page }) => {
  await install(page, { owned: true });
  await page.goto('./#daily');
  const puzzle = getPuzzlesByLang('es')[0], word = normalizeToInputLetters(puzzle.answer);
  // What this player already knows stays at home.
  await press(page, 'hint:letter');
  await page.keyboard.type(word.slice(0, 2));
  const draft = await page.locator('.answerInput').inputValue();
  await press(page, 'go:invite');
  const card = page.locator('.inviteCard');
  await expect(card).toContainText(puzzle.clue);
  await expect(card).toContainText('Gratis en la App Store');
  await expect(card.locator('.slotWord > span')).toHaveCount(word.length);
  await expect(card.locator('.blank')).toHaveCount(word.length - givenLetters(puzzle).length);
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/tarjeta-hoy.png' });
  const box = (await card.boundingBox())!;
  expect(box.y + box.height).toBeLessThan(page.viewportSize()!.height);
  await press(page, 'sendInvite');
  await expect.poll(() => calls(page, 'invite')).toBe(1);
  const sent = await invited(page);
  expect(sent.text).toBe('¿Lo sacas? https://apps.apple.com/app/id6850913475');
  expect(sent.x).toBeCloseTo(box.x, 0);
  expect(sent.width).toBeCloseTo(box.width, 0);
  expect(sent.height).toBeCloseTo(box.height, 0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // Nothing written is lost, and it can be sent once solved too.
  await expect(page.locator('.answerInput')).toHaveValue(draft);
  await page.locator('.answerInput').fill(puzzle.answer);
  await page.keyboard.press('Enter');
  await expect(page.locator('.result.won')).toBeVisible();
  // After the first win the app offers its morning notice.
  await expect(page.getByRole('dialog')).toBeVisible();
  await press(page, 'close');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  if (process.env.SHOTS) { await page.waitForTimeout(2000); await page.screenshot({ path: process.env.SHOTS + '/acierto.png' }); }
  await expect(page.locator('.inviteBtn')).toHaveText('Retar a alguien');
  await press(page, 'go:invite');
  await expect(card).not.toContainText(puzzle.answer, { ignoreCase: true });
});

test('La tarjeta de cualquier reto cabe en un iPhone pequeño, y la web no la ofrece', async ({ page, context }) => {
  await install(page, { owned: true });
  await winLevels(page, 24, 24 * 12 + 1);
  await page.setViewportSize({ width: 320, height: 568 });
  for (const [level, slot] of [[2, 1], [9, 4], [17, 2], [25, 6]]) {
    await page.goto('./?modo=historia&l=es&nivel=' + level + '&j=' + slot);
    await expect(page.locator('.barTitle')).toBeVisible();
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/cab-${level}.png` });
    await press(page, 'go:invite');
    const card = page.locator('.inviteCard'), fits = await card.evaluate(el => {
      const r = el.getBoundingClientRect(), inside = [...el.querySelectorAll('.g, .slotWord > span')].every(x => { const b = x.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1; });
      return inside && r.bottom < innerHeight && r.top > 0;
    });
    expect(fits, level + '.' + slot).toBe(true);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/tarjeta-${level}.png` });
  }
  const web = await context.newPage();
  await web.addInitScript(() => localStorage.setItem('jeroglifics-sms-v1:tour', '{"seen":2}'));
  await web.goto('./#daily');
  await expect(web.locator('.answerInput')).toBeVisible();
  await expect(web.locator('[data-do="go:invite"]')).toHaveCount(0);
});
