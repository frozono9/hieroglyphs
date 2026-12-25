import { expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { numberedJourney } from '../src/data/historicalEdition';

const root = resolve('dist-pages');
const levels = numberedJourney({}).levels;
type Won = { id: string; answer: string };
const pick = (list: Won[]) => list.map(({ id, answer }) => ({ id, answer }));

const start = (page: Page, won: Won[], native = false) => page.addInitScript(({ won, native }) => {
  localStorage.setItem('jeroglifics-sms-v1:tour', '{"seen":2}');
  if (!localStorage.getItem('jeroglifics-sms-v1:games:es')) localStorage.setItem('jeroglifics-sms-v1:games:es', JSON.stringify(Object.fromEntries(won.map(p => [p.id, {
    puzzleId: p.id, guesses: [{ guess: p.answer, isWin: true }], status: 'won', revealedIndices: [], extraHintUsed: false, draft: '', events: [],
  }]))));
  if (!native) return;
  const w = window as unknown as Record<string, unknown>, calls: string[] = [];
  w.calls = calls;
  Object.defineProperty(window, 'webkit', { configurable: true, value: { messageHandlers: { bridge: { postMessage() {} } } } });
  w.Capacitor = {
    PluginHeaders: [
      { name: 'GameStore', methods: ['load', 'save', 'daily'].map(name => ({ name, rtype: 'promise' })) },
      { name: 'Review', methods: [{ name: 'ask', rtype: 'promise' }] },
    ],
    nativePromise: async (plugin: string, method: string) => { calls.push(plugin + ':' + method); return method === 'load' ? { saves: {} } : {}; },
    nativeCallback: () => '1',
  };
}, { won, native });

test.beforeEach(async ({ baseURL, context, page }) => {
  if (!process.env.PAGES_URL) {
    await context.route(baseURL + '**', async route => {
      const file = decodeURIComponent(new URL(route.request().url()).pathname.slice(new URL(baseURL!).pathname.length));
      const path = resolve(root, file === '' ? 'index.html' : file);
      if (!path.startsWith(root + sep) || !existsSync(path)) return route.abort();
      await route.fulfill({ path });
    });
  }
  await page.clock.setFixedTime(new Date('2026-12-16T18:35:00Z'));
});
const shot = async (page: Page, name: string) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };

test('En la lista, el nivel en juego nunca se confunde con sus vecinos y los cerrados son más pálidos', async ({ page }) => {
  test.setTimeout(90000);
  const all = levels.flatMap(l => l.puzzles);
  for (const wins of [0, 1, 2, 6, 7, 11, 17, 25, 38, 44]) {
    await page.goto('./#story');
    await page.evaluate(won => localStorage.setItem('jeroglifics-sms-v1:games:es', JSON.stringify(Object.fromEntries(won.map(p => [p.id, { puzzleId: p.id, guesses: [{ guess: p.answer, isWin: true }], status: 'won', revealedIndices: [], extraHintUsed: false, draft: '', events: [] }])))), pick(all.slice(0, wins)));
    await page.evaluate(() => localStorage.setItem('jeroglifics-sms-v1:tour', '{"seen":2}'));
    await page.reload();
    await expect(page.locator('.levelTile')).toHaveCount(levels.length);
    const near = await page.locator('.levelTile').evaluateAll(tiles => {
      const at = tiles.findIndex(n => n.matches('.current'));
      return tiles.slice(Math.max(0, at - 1), at + 2).map(n => (n as HTMLElement).style.getPropertyValue('--tone'));
    });
    const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    for (let i = 1; i < near.length; i++) {
      const [a, b] = [rgb(near[i - 1]), rgb(near[i])];
      expect(Math.hypot(...a.map((v, k) => v - b[k])), `${wins}: ${near}`).toBeGreaterThan(60);
    }
    if (wins === 1) await shot(page, 'niveles');
  }
  const paint = (name: string) => page.locator(name).first().evaluate(n => getComputedStyle(n).backgroundColor);
  expect(await paint('.levelTile.locked')).toContain('color(srgb');
  expect(await paint('.levelTile:not(.locked)')).not.toContain('color(srgb');
});

test('Tocar una casilla escrita cambia solo esa letra', async ({ page }) => {
  await start(page, []);
  await page.goto('./#story');
  await page.locator('.levelTile').first().click();
  await page.locator('[data-do="slot:0"]').click();
  const input = page.locator('.answerInput'), box = page.locator('.draftPreview .slotWord>span');
  const tap = async (i: number) => { const b = (await box.nth(i).boundingBox())!; await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
  await input.focus();
  await page.keyboard.type('balancesto');
  await tap(3);
  await expect(page.locator('.selectedCell')).toHaveText('A');
  await expect(page.locator('.selectedCell')).toHaveCount(1);
  await shot(page, 'casilla');
  await page.keyboard.type('o');
  await expect(input).toHaveValue('baloncesto');
  await expect(page.locator('.selectedCell')).toHaveCount(0);
  // Deleting empties that one, and writing fills it again.
  await tap(0);
  await page.keyboard.press('Backspace');
  await expect(input).toHaveValue('aloncesto');
  await page.keyboard.type('b');
  await expect(input).toHaveValue('baloncesto');
  // A half-written word goes on at its end after the change.
  await input.fill('bolon');
  await tap(1);
  await page.keyboard.type('acesto');
  await expect(input).toHaveValue('baloncesto');
  await page.keyboard.press('Enter');
  await expect(page.locator('.result .answer')).toHaveText('Baloncesto');
});

test('La última hoja sigue por debajo al tirar de la lista', async ({ page }) => {
  await start(page, pick(levels[0].puzzles.slice(0, 2)));
  await page.goto('./');
  const phone = page.viewportSize()!;
  if (phone.width < phone.height) await expect(page.locator('.front[data-laid]')).toHaveCSS('box-shadow', /rgb/);
  for (const [hash, last] of [['#story', '.levelTile'], ['#cine', '.roomSheet']] as const) {
    await page.goto('./' + hash);
    await page.reload();
    const scroll = page.locator('.scroll');
    await scroll.evaluate(n => { n.scrollTop = n.scrollHeight; n.dispatchEvent(new Event('scroll')); });
    const tone = await page.locator(last).last().evaluate(n => getComputedStyle(n).backgroundColor);
    expect(await scroll.evaluate(n => n.style.background && getComputedStyle(n).backgroundImage)).toContain(tone);
    // It does not add anything to scroll.
    expect(await scroll.evaluate((n, last) => Math.abs([...n.querySelectorAll(last)].at(-1)!.getBoundingClientRect().bottom - n.getBoundingClientRect().bottom), last)).toBeLessThan(2);
  }
});

test('Al tirar de la portada más allá del final no se abre ningún hueco entre las hojas', async ({ page }) => {
  await start(page, pick(levels[0].puzzles.slice(0, 2)));
  await page.goto('./');
  await expect(page.locator('.deck')).toHaveCount(1);
  const gaps = (by: number, settled: boolean) => page.evaluate(async ({ by, settled }) => {
    const target = document.querySelector('.deck .front')!;
    const send = (type: string, y: number) => {
      const touch = { identifier: 1, target, clientX: 190, clientY: y };
      target.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: type === 'touchend' ? [] : [touch], changedTouches: [touch] }));
    };
    const found: number[] = [];
    send('touchstart', 300);
    for (let i = 1; i <= 40; i++) {
      send('touchmove', 300 + by * i / 40);
      const sheets = [...document.querySelectorAll('.deck>*')].map(n => n.getBoundingClientRect());
      // Each one has to reach under the round corners of the next.
      for (let k = 1; k < sheets.length; k++) found.push(sheets[k].top - sheets[k - 1].bottom);
    }
    if (settled) send('touchend', 300 + by);
    return Math.max(...found);
  }, { by, settled });
  expect(await gaps(2600, false)).toBeLessThan(-20);
  await shot(page, 'tirar');
  await page.reload();
  expect(await gaps(-500, true)).toBeLessThan(-20);
});

test('La portada deja sitio a las barras del iPhone aunque lleguen después de abrir', async ({ page }) => {
  await start(page, pick(levels[0].puzzles.slice(0, 2)));
  await page.goto('./');
  await expect(page.locator('.deck')).toHaveCount(1);
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--safe-top', '47px');
    document.documentElement.style.setProperty('--safe-bottom', '34px');
  });
  const gap = () => page.evaluate(() => innerHeight - document.querySelector('.front .goOn')!.getBoundingClientRect().bottom);
  await expect.poll(gap).toBeGreaterThan(50);
  expect(await gap()).toBeLessThan(62);
  await shot(page, 'boton');
});

const solve = async (page: Page, slot: number) => {
  await page.goto('./#story');
  await page.locator('.levelTile').first().click();
  await page.locator(`[data-do="slot:${slot}"]`).click();
  await page.locator('.answerInput').fill(levels[0].puzzles[slot].answer);
  await page.locator('.answerInput').press('Enter');
  await expect(page.locator('.result .answer')).toBeVisible();
  await page.waitForTimeout(700);
};
const asked = (page: Page) => page.evaluate(() => (window as unknown as { calls: string[] }).calls.filter(c => c === 'Review:ask').length);

test('La reseña se pide una vez, tras el octavo acierto y nunca antes', async ({ page }) => {
  await start(page, pick(levels[0].puzzles.slice(0, 6)), true);
  await solve(page, 6);
  expect(await asked(page)).toBe(0);
  await solve(page, 7);
  expect(await asked(page)).toBe(1);
  await page.reload();
  await solve(page, 8);
  expect(await asked(page)).toBe(0);
});
