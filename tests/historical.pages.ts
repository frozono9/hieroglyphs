import { expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { getPuzzlesByLang } from '../src/data/historical';
import { normalizeToInputLetters } from '../src/lib/gameEngine';

const root = resolve('dist-pages');
const answer = async (page: Page, value: string) => {
  await page.keyboard.type(normalizeToInputLetters(value));
  await page.keyboard.press('Enter');
};

test.beforeEach(async ({ baseURL, context, page }) => {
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

test('La edición histórica solo ofrece las fuentes antiguas y usa su propio progreso', async ({ page }) => {
  await page.goto('./historicos/');
  await expect(page.locator('.inbox')).toContainText('0 de 323');
  await page.locator('[data-do="go:story"]').first().click();
  await expect(page.locator('.levelGrid .levelTile')).toHaveCount(29);
  await page.goto('./historicos/#classics');
  await expect(page.locator('.books')).not.toContainText('Demófilo');
  await expect(page.locator('.books')).toContainText('Blanco y Negro');
  await expect(page.locator('.books .book')).toHaveCount(8);
  for (const [title, number] of [['El Gato Negro', 939], ['La Ilustración Barcelonesa', 940], ['El Siglo Pintoresco', 941], ['El Museo Universal', 951], ['El Garbanzo', 999]] as const) {
    await page.locator('.books .book').filter({ hasText: title }).click();
    await expect(page.locator('.previewCard .clue')).toHaveText(getPuzzlesByLang('es').find(p => p.number === number)!.clue);
    await page.goto('./historicos/#classics');
  }
  await page.locator('.books .book').filter({ hasText: 'Cuba y América' }).click();
  await expect(page.locator('.previewCard .clue')).toHaveText(getPuzzlesByLang('es').find(p => p.number === 927)!.clue);
  await page.goto('./historicos/#classics');
  await page.locator('.books .book').filter({ hasText: 'El Diluvio' }).click();
  await expect(page.locator('.previewCard .clue')).toHaveText(getPuzzlesByLang('es').find(p => p.number === 895)!.clue);
  await page.goto('./historicos/?reto=es-14');
  await expect(page.locator('.inbox')).toBeVisible();
  await page.goto('./historicos/?modo=historia&l=es&nivel=1&j=1');
  await answer(page, getPuzzlesByLang('es')[0].answer);
  await expect(page.locator('.result.won')).toBeVisible();
  await page.goto('./historicos/');
  await expect(page.locator('.inbox')).toContainText('1 de 323');
  await page.goto('./');
  await expect(page.locator('.inbox')).toContainText('0 de 435');
});

test('Los enlaces históricos se resuelven a 320 píxeles', async ({ page }) => {
  test.setTimeout(360000);
  await page.setViewportSize({ width: 320, height: 680 });
  const puzzles = getPuzzlesByLang('es');
  const sample = process.env.ALL_HISTORICAL ? puzzles : puzzles.filter(p =>
    [355, 367, 497, 855, 866].includes(p.number) || p.number >= 867);
  for (const p of sample) {
    await page.goto('./historicos/?reto=es-' + p.number);
    await expect(page.locator('.clue').first()).toHaveText(p.clue);
    if (p.number === 941) {
      await expect(page.locator('.puzzle .rebusInset')).toHaveText(['QUI', 'NO', 'SI']);
    }
    if ([1025, 1033, 1034].includes(p.number)) {
      const expected = p.number === 1025 ? 'BUEN' : p.number === 1033 ? 'VALI' : 'QUI';
      await expect(page.locator('.puzzle .rebusInset')).toHaveText(expected);
    }
    const overflow = await page.locator('.puzzle .tok').evaluateAll(nodes => nodes.filter(n =>
      n.getBoundingClientRect().left < 0 || n.getBoundingClientRect().right > 321
    ).map(n => n.textContent));
    expect(overflow, String(p.number)).toEqual([]);
    await answer(page, p.answer);
    await expect(page.locator('.result.won')).toBeVisible();
  }
});
