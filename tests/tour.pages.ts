import { expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';

const root = resolve('dist-pages');
const shots = process.env.SHOTS;

test.beforeEach(async ({ baseURL, context, page }) => {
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

const say = (page: Page) => page.locator('.tourSay.on');
const light = (page: Page) => page.locator('.tourLight').boundingBox();
const next = (page: Page) => page.locator('.tourSay.on .tourNext').click();
const drag = (page: Page, by: number) => page.evaluate(by => {
  const target = document.querySelector('.deck .front')!;
  const send = (type: string, y: number) => {
    const touch = { identifier: 1, target, clientX: 190, clientY: y };
    target.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: type === 'touchend' ? [] : [touch], changedTouches: [touch] }));
  };
  send('touchstart', 300);
  for (let i = 1; i <= 8; i++) send('touchmove', 300 + by * i / 8);
  send('touchend', 300 + by);
}, by);
// The words are on screen, and they never cover what is lit.
async function clear(page: Page, text: string, name: string, lit = true) {
  await expect(say(page)).toContainText(text);
  await page.waitForTimeout(shots ? 450 : 60);
  if (shots) await page.screenshot({ path: `${shots}/${name}.png` });
  const words = (await say(page).boundingBox())!, box = (await light(page))!;
  expect(words.y).toBeGreaterThanOrEqual(0);
  expect(words.y + words.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  if (lit) expect(words.y >= box.y + box.height - 1 || words.y + words.height <= box.y + 1).toBe(true);
}

const sizes: [string, number, number, number][] = [['iPhone', 390, 844, 336], ['iPhoneSE', 375, 667, 260], ['iPad', 834, 1194, 400]];
for (const [name, width, height, keyboard] of sizes) test('Quien llega por primera vez recibe cuatro avisos, cada uno a su hora: ' + name, async ({ page }) => {
  if (shots) await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width, height });
  // The keyboard of the phone, which here has to be told.
  await page.addInitScript(height => addEventListener('focusin', e => {
    if ((e.target as Element).matches('.answerInput')) dispatchEvent(Object.assign(new Event('nativeKeyboard'), { height, duration: 0 }));
  }), keyboard);
  await page.goto('./');
  await clear(page, 'primer jeroglífico', name + '-1');
  // Nothing else answers.
  await page.locator('.cineSheet').click({ position: { x: 60, y: 20 }, force: true });
  await expect(page.locator('.inbox')).toBeVisible();
  await page.locator('.front .goOn').click();
  await clear(page, 'junta las ideas', name + '-2');
  // It never gives the answer away.
  await expect(say(page)).not.toContainText(/bal[oó]n|cesto/i);
  await expect(page.locator('.answerInput')).not.toBeFocused();
  await next(page);
  await expect(page.locator('.tour')).toHaveCount(0);
  await expect(page.locator('.answerInput')).toBeFocused();
  // A miss brings the helps, with the keyboard still there. Only once.
  await page.locator('.answerInput').fill('canastones');
  await page.locator('.send').click();
  await clear(page, '¿Te atascas?', name + '-3');
  await next(page);
  await expect(page.locator('.tour')).toHaveCount(0);
  await expect(page.locator('.answerInput')).toBeFocused();
  await page.locator('.answerInput').fill('canastillo');
  await page.locator('.send').click();
  await page.waitForTimeout(1000);
  await expect(page.locator('.tour')).toHaveCount(0);
  await page.locator('.answerInput').fill('baloncesto');
  await page.locator('.send').click();
  await page.evaluate(() => dispatchEvent(Object.assign(new Event('nativeKeyboard'), { height: 0, duration: 0 })));
  // The next puzzle is one tap away, with nothing in between.
  await page.locator('.nextSheet').click();
  await expect(page.locator('.game:not(.ghost)')).toContainText('Reto 2');
  await expect(page.locator('.tour')).toHaveCount(0);
  await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
  await page.evaluate(() => dispatchEvent(Object.assign(new Event('nativeKeyboard'), { height: 0, duration: 0 })));
  await page.locator('.page:not(.ghost) .bar [data-do="back"]').click();
  await page.waitForTimeout(500);
  if (await page.locator('.inbox').count() === 0) await page.locator('.page:not(.ghost) .bar [data-do="back"]').click();
  await clear(page, 'Detrás están todos los niveles, los retos de tiempo limitado y el reto de Hoy', name + '-4');
  await drag(page, 260);
  await expect(page.locator('.tour')).toHaveCount(0);
  await expect(page.locator('.allSheet .goOn')).toBeVisible();
  await page.reload();
  await page.waitForTimeout(1700);
  await expect(page.locator('.tour')).toHaveCount(0);
});

test('Las ayudas también se presentan tras un rato sin escribir nada', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-16T18:35:00Z') });
  await page.goto('./');
  await page.clock.runFor(2500);
  await page.locator('.front .goOn').click();
  await page.clock.runFor(1500);
  await next(page);
  await page.clock.runFor(15000);
  await expect(page.locator('.tour')).toHaveCount(0);
  await page.clock.runFor(7000);
  await expect(say(page)).toContainText('¿Te atascas?');
});

test('Saltarla la quita del todo', async ({ page }) => {
  await page.goto('./');
  await page.locator('.tour.on .tourSkip').click();
  await expect(page.locator('.tour')).toHaveCount(0);
  await page.locator('.front .goOn').click();
  await page.locator('.answerInput').fill('canastones');
  await page.locator('.send').click();
  await page.waitForTimeout(1000);
  await page.locator('.answerInput').fill('baloncesto');
  await page.locator('.send').click();
  await page.locator('.page:not(.ghost) [data-do="back"]').click();
  await page.waitForTimeout(1500);
  await expect(page.locator('.tour')).toHaveCount(0);
});

test('Repetir una respuesta fallada no gasta otro intento', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('jeroglifics-sms-v1:tour', '{"seen":2}'));
  await page.goto('./#daily');
  for (const word of ['Marinos', 'marinos']) {
    await page.locator('.answerInput').fill(word);
    await page.locator('.send').click();
  }
  await expect(page.locator('#toast')).toHaveText('Eso ya lo has probado.');
  // And the boxes are empty again, ready to type.
  await expect(page.locator('.answerInput')).toHaveValue('');
  await expect(page.locator('.draftPreview .got')).toHaveCount(0);
  await expect(page.locator('.attempts')).toContainText('Intento 2 de 6');
});

test('Quien ya jugaba no la ve, y se puede repetir desde «Cómo se juega» sin gastar nada', async ({ page }) => {
  await page.addInitScript(() => localStorage.getItem('jeroglifics-sms-v1:games:es') ?? localStorage.setItem('jeroglifics-sms-v1:games:es', JSON.stringify({
    x: { puzzleId: 'x', guesses: [{ guess: 'a', isWin: false }], status: 'playing', revealedIndices: [], extraHintUsed: false, draft: '', events: [] },
  })));
  await page.goto('./');
  await page.waitForTimeout(1700);
  await expect(page.locator('.tour')).toHaveCount(0);
  await page.goto('./#help');
  await page.reload();
  await page.locator('[data-do="tour"]').click();
  await expect(say(page)).toContainText('tu nivel');
  await page.locator('.front .goOn').click();
  for (const text of ['Esto es el jeroglífico', 'Pista', 'Letra', 'Resolver', 'Solo vale entera', 'Desliza hacia arriba']) {
    await expect(say(page)).toContainText(text);
    await next(page);
  }
  await expect(page.locator('.hintNote')).toHaveCount(0);
  await expect(say(page)).toContainText('vuelves a la portada');
  await page.locator('.bar [data-do="back"]').click();
  await expect(say(page)).toContainText('Todos los niveles');
  await expect(page.locator('.tourSkip')).toContainText('9 de 12');
  await page.keyboard.press('Escape');
  await expect(page.locator('.tour')).toHaveCount(0);
});
