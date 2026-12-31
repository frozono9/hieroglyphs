import { expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { numberedJourney } from '../src/data/historicalEdition';
import { getPuzzlesByLang } from '../src/data/historical';
import { givenLetters } from '../src/lib/givenWords';
import { normalizeToInputLetters } from '../src/lib/gameEngine';

const root = resolve('dist-pages');
const missing = (value: string) => {
  const puzzle = getPuzzlesByLang('es').find(p => p.answer === value);
  const given = puzzle ? givenLetters(puzzle) : [];
  return Array.from(normalizeToInputLetters(value)).filter((_, i) => !given.includes(i)).join('');
};
const answer = async (page: Page, value: string) => {
  await page.keyboard.type(missing(value));
  await page.keyboard.press('Enter');
};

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

test('La edición histórica solo ofrece las fuentes antiguas y usa su propio progreso', async ({ page }) => {
  await page.goto('./historicos/');
  await expect(page.locator('.inbox')).toContainText('Vas por el 1 de 95');
  await page.locator('[data-do="go:story"]').first().click();
  await expect(page.locator('.levelList .levelTile')).toHaveCount(95);
  for (const link of ['#classics', '?libro=5&ficha=1#volume', '?libro=2&ficha=1#practice', '?libro=1#booklet']) {
    await page.goto('./historicos/' + link);
    await expect(page.locator('.inbox')).toBeVisible();
    await expect(page.locator('.inbox')).not.toContainText('Clásicos');
    await expect(page.locator('.books, .booklet, .previewCard')).toHaveCount(0);
  }
  await page.goto('./historicos/?reto=es-14');
  await expect(page.locator('.inbox')).toBeVisible();
  await page.goto('./historicos/?modo=historia&l=es&nivel=1&j=1');
  await answer(page, numberedJourney({}).levels[5].puzzles[0].answer);
  await expect(page.locator('.result.won')).toBeVisible();
  await page.goto('./historicos/');
  await expect(page.locator('.front')).toContainText('1 de ');
  await page.goto('./');
  await expect(page.locator('.front')).toContainText('0 de 10');
});

test('Los enlaces históricos se resuelven a 320 píxeles', async ({ page }) => {
  test.setTimeout(360000);
  await page.setViewportSize({ width: 320, height: 680 });
  const puzzles = getPuzzlesByLang('es');
  const sample = process.env.ALL_HISTORICAL ? puzzles : puzzles.filter(p =>
    [355, 367, 497, 855, 866].includes(p.number) || p.number >= 867);
  for (const p of sample) {
    await page.goto('./?reto=es-' + p.number);
    await expect(page.locator('.clue').first()).toHaveText(p.clue);
    // The drawing speaks for itself: no captions or letters printed over it.
    await expect(page.locator('.puzzle .cap, .puzzle .rebusInset')).toHaveCount(0);
    const overflow = await page.locator('.puzzle .tok').evaluateAll(nodes => nodes.filter(n =>
      n.getBoundingClientRect().left < 0 || n.getBoundingClientRect().right > 321
    ).map(n => n.textContent));
    expect(overflow, String(p.number)).toEqual([]);
    await answer(page, p.answer);
    await expect(page.locator('.result.won')).toBeVisible();
  }
});
