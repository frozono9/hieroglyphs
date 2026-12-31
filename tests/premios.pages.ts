import { expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { numberedJourney } from '../src/data/historicalEdition';
import { getPuzzlesByLang } from '../src/data/historical';
import { normalizeToInputLetters } from '../src/lib/gameEngine';
import { givenLetters } from '../src/lib/givenWords';

// The calendar of days in a row, the golden puzzle, the first wildcards and how many get each puzzle.
const root = resolve('dist-pages');
const [first, second] = numberedJourney({}).levels[0].puzzles;
const daily = getPuzzlesByLang('es')[0];
const action = (page: Page, name: string) => page.locator('#phone [data-do="' + name + '"]:visible').last();
const saved = (page: Page, name: string) => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}'), 'jeroglifics-sms-v1:' + name);
const days = (...list: number[]) => Object.fromEntries(list.map(d => ['2026-12-' + String(d).padStart(2, '0'), 1]));
const start = (page: Page, values: Record<string, unknown>) => page.addInitScript(all => {
  if (sessionStorage.getItem('started')) return;
  sessionStorage.setItem('started', '1');
  for (const [key, value] of Object.entries(all)) localStorage.setItem(key.includes('-') ? key : 'jeroglifics-sms-v1:' + key, JSON.stringify(value));
}, { tour: { seen: 2 }, dorada: { shown: 1, since: -999 }, ...values });
const type = async (page: Page, puzzle: typeof first, text = puzzle.answer) => {
  const given = givenLetters(puzzle);
  await page.locator('.answerInput').focus();
  await page.keyboard.type(Array.from(normalizeToInputLetters(text)).filter((_, i) => !given.includes(i)).join(''));
  await page.keyboard.press('Enter');
};
const playing = (puzzle: typeof first, more = {}) => ({ [puzzle.id]: { puzzleId: puzzle.id, guesses: [], status: 'playing', revealedIndices: [], extraHintUsed: false, events: [], draft: '', ...more } });
const level1 = './?modo=historia&l=es&nivel=1&j=1';

test.beforeEach(async ({ baseURL, context, page }) => {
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

test('Quien empieza tiene dos comodines; quien ya jugaba conserva los diez', async ({ page }) => {
  await start(page, {});
  await page.goto('./#settings');
  await expect(action(page, 'go:wildcards')).toContainText('Tienes 2');
  // Playing without touching them does not turn two into ten.
  await page.goto(level1);
  await type(page, first, 'z'.repeat(20));
  await page.goto('./#settings');
  await page.reload();
  await expect(action(page, 'go:wildcards')).toContainText('Tienes 2');
  await page.evaluate(() => { localStorage.removeItem('jeroglifics-sms-v1:comodines'); });
  await page.reload();
  await expect(action(page, 'go:wildcards')).toContainText('Tienes 10');
});

test('El calendario sale una vez al día, desde el segundo, y hoy se cierra al acertar', async ({ page }) => {
  await start(page, { racha: { won: days(14, 15) }, comodines: { left: 2 } });
  await page.goto('./');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('2días seguidos');
  await expect(dialog.locator('.calendar li')).toHaveCount(30);
  await expect(dialog.locator('.calendar .done')).toHaveCount(2);
  await expect(dialog).toContainText('Acierta un reto hoy y ganas un comodín.');
  await page.keyboard.press('Escape');
  await page.reload();
  await page.waitForTimeout(1200);
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.flame:not(.purseChip)')).toHaveText('2');
  await expect(page.locator('.flame:not(.purseChip)')).not.toHaveClass(/lit/);
  // Any puzzle counts, not only the one of the day.
  await page.goto(level1);
  await type(page, first);
  await expect(action(page, 'go:wildcards')).toContainText('Has ganado 2 comodines');
  await expect(action(page, 'go:wildcards')).toContainText('A la primera: 1 · 3 días seguidos: 1 · Tienes 4');
  await expect(action(page, 'go:racha')).toContainText('En 4 días ganas 2 comodines');
  // A day with a prize opens the calendar by itself.
  await expect(dialog).toContainText('Has ganado un comodín. El próximo premio, el día 7.');
  await expect(dialog.locator('.calendar .done.now')).toHaveText('+1');
  await dialog.getByRole('button', { name: 'Seguir jugando' }).click();
  // Only the first one of the day.
  await action(page, 'nextSlot').click();
  await type(page, second);
  await expect(page.locator('.result.won')).toBeVisible();
  await expect(action(page, 'go:racha')).toHaveCount(0);
  await page.goto('./#inbox');
  await expect(page.locator('.flame.lit:not(.purseChip)')).toHaveText('3');
});

test('Una racha rota se salva con un comodín por día, y pasados dos ya no', async ({ page }) => {
  await start(page, { racha: { won: days(10, 11, 12, 13, 14) }, comodines: { left: 2 } });
  await page.goto('./');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('5días, y ayer no jugasteSalva la racha y sigue hacia los 2 comodines del día 7.');
  await action(page, 'saveStreak').click();
  await expect(action(page, 'saveStreak')).toHaveCount(0);
  await expect(dialog).toContainText('Acierta un reto hoy. El próximo premio, el día 7.');
  await action(page, 'go:daily').click();
  await type(page, daily);
  await expect(action(page, 'go:racha')).toContainText('6 días seguidos');
  expect((await saved(page, 'comodines')).left).toBe(3);
  await page.clock.setFixedTime(new Date('2026-12-20T18:35:00Z'));
  await page.goto('./#inbox');
  await page.reload();
  await expect(dialog).toContainText('0');
  await expect(action(page, 'saveStreak')).toHaveCount(0);
});

test('Sin comodines se puede ganar uno hoy y salvar la racha después', async ({ page }) => {
  await start(page, { racha: { won: days(13, 14) }, comodines: { left: 0 } });
  await page.goto('./');
  await expect(page.getByRole('dialog')).toContainText('Salvarla cuesta un comodín. Gana uno hoy y aún estarás a tiempo.');
  await action(page, 'go:daily').click();
  await type(page, daily);
  await expect(page.locator('.result.won')).toBeVisible();
  await action(page, 'go:racha').click();
  // Today makes three, which has a prize.
  await action(page, 'saveStreak').click();
  await expect(page.locator('#toast')).toHaveText('Racha salvada. Y ganas un comodín.');
  expect((await saved(page, 'comodines')).left).toBe(2);
});

test('Las partidas de antes del calendario ya cuentan para la racha', async ({ page }) => {
  await start(page, { daily: { '2026-12-14:es': 2, '2026-12-13:es': 0 }, 'games:es': playing(first, { status: 'won', completedAt: '2026-12-15T10:00:00Z' }) });
  await page.goto('./');
  await expect(page.getByRole('dialog').locator('.calendar .done')).toHaveCount(2);
});

test('El siguiente reto sale dorado: un solo intento, sin ayudas, y su premio se suma', async ({ page }) => {
  await start(page, { dorada: { first: 1, since: 0 }, comodines: { left: 2 }, racha: { won: days(16), seen: '2026-12-16' } });
  await page.addInitScript(() => { Math.random = () => .6; });
  await page.goto(level1);
  await expect(page.locator('.gold')).toHaveCount(0);
  await type(page, first);
  const sheet = page.locator('.page:not(.ghost) .nextSheet');
  await expect(sheet).toHaveClass(/gold/);
  await expect(sheet).toContainText('Reto dorado');
  await sheet.click();
  await expect(page.locator('.game.gold .puzzle')).toContainText(second.clue);
  await expect(page.locator('.gameBar h1')).toContainText('Reto dorado');
  await expect(page.locator('.goldRule')).toContainText('Un solo intento');
  await expect(page.locator('.shortcuts .tool')).toHaveCount(0);
  // Leaving does not change what is inside. At home it shines too.
  await page.goto('./#inbox');
  await page.reload();
  await expect(page.locator('.front.gold')).toBeVisible();
  await action(page, 'suggest').click();
  await expect(page.locator('.game.gold')).toBeVisible();
  await type(page, second);
  await expect(action(page, 'go:wildcards')).toContainText('Has ganado 3 comodines');
  await expect(action(page, 'go:wildcards')).toContainText('A la primera: 1 · Reto dorado: 2 · Tienes 6');
  expect((await saved(page, 'games:es'))[second.id]).toMatchObject({ goldenWon: 2 });
  // The next one is an ordinary puzzle again.
  await expect(sheet).not.toHaveClass(/gold/);
});

test('Desde el reto de Hoy, el dorado es el siguiente de los niveles', async ({ page }) => {
  await start(page, { dorada: { first: 1, since: 0 }, racha: { seen: '2026-12-16' } });
  await page.goto('./#daily');
  await type(page, daily);
  await expect(page.locator('.nextSheet.gold')).toBeVisible();
  await page.locator('.nextSheet.gold').click();
  await expect(page.locator('.game.gold .puzzle')).toContainText(first.clue);
});

test('Un fallo pierde el premio dorado, no el reto', async ({ page }) => {
  await start(page, { 'games:es': playing(first, { golden: 5 }), racha: { seen: '2026-12-16' }, comodines: { left: 2 } });
  await page.goto(level1);
  await type(page, first, 'z'.repeat(20));
  await expect(page.locator('#toast')).toHaveText('Se escapó el premio. El reto sigue.');
  await expect(page.locator('.shortcuts .tool')).toHaveCount(3);
  await expect(page.locator('.game.gold')).toHaveCount(0);
  await type(page, first);
  await expect(page.locator('.result.won')).toBeVisible();
  await expect(page.locator('.result')).not.toContainText('dorado');
});

test('La fiebre dorada da un comodín más en los tres aciertos siguientes', async ({ page }) => {
  await start(page, { 'games:es': playing(first, { golden: 'fever' }), racha: { won: days(16), seen: '2026-12-16' }, comodines: { left: 0 } });
  await page.goto(level1);
  await type(page, first);
  await expect(page.locator('.result')).toContainText('Fiebre dorada');
  for (const [i, puzzle] of numberedJourney({}).levels[0].puzzles.slice(1, 5).entries()) {
    await action(page, 'nextSlot').click();
    await expect(page.locator('.puzzle')).toContainText(puzzle.clue);
    await type(page, puzzle);
    await expect(action(page, 'go:wildcards')).toContainText(i < 3 ? 'Has ganado 2 comodines' : 'Has ganado un comodín');
  }
  // One of its own, two for each of three, and one more.
  expect((await saved(page, 'comodines')).left).toBe(8);
});

test('Cuántos lo sacan a la primera solo se dice con un dato de verdad', async ({ page }) => {
  const key = first.id.split('-').at(-1)!;
  await start(page, { racha: { seen: '2026-12-16' }, 'jeroglificos-porcentajes': { [key]: 12 } });
  await page.goto(level1);
  await expect(page.locator('.game')).not.toContainText('%');
  await type(page, first);
  await expect(page.locator('.result .rare')).toHaveText('Solo el 12 % lo ha sacado a la primera');
  await action(page, 'nextSlot').click();
  await type(page, second);
  await expect(page.locator('.result.won')).toBeVisible();
  await expect(page.locator('.rare')).toHaveCount(0);
});

test('La portada dice cuántos comodines hay, junto a la racha, y caben en un iPhone pequeño', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await start(page, { racha: { won: Object.fromEntries(Array.from({ length: 120 }, (_, i) => [new Date(Date.UTC(2026, 11, 16 - i)).toISOString().slice(0, 10), 1])), seen: '2026-12-16' }, comodines: { left: 128 } });
  await page.goto('./');
  const chip = page.locator('.purseChip');
  await expect(chip).toHaveText('128');
  await expect(page.locator('.flame:not(.purseChip)')).toHaveText('120');
  const [title, streak, gear] = await Promise.all(['.brandBar h1', '.flame:not(.purseChip)', '[data-do="go:settings"]'].map(at => page.locator(at).first().boundingBox()));
  expect(title!.x + title!.width).toBeLessThanOrEqual(streak!.x + 1);
  expect(gear!.x + gear!.width).toBeLessThanOrEqual(320);
  // And the name of the game is whole.
  expect(await page.locator('.brandBar h1').first().evaluate(n => n.scrollWidth <= n.clientWidth)).toBe(true);
  await chip.click();
  await expect(page.getByRole('dialog')).toContainText('Tus comodines');
});
