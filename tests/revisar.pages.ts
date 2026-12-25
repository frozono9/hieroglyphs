import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

test.beforeEach(async ({ baseURL, context }) => {
  if (process.env.PAGES_URL) return;
  await context.route(baseURL + '**', async route => {
    const file = new URL(route.request().url()).pathname.slice(new URL(baseURL!).pathname.length);
    const path = resolve('dist-pages', file.endsWith('/') ? file + 'index.html' : file);
    return existsSync(path) ? route.fulfill({ path }) : route.abort();
  });
});

test('La página de revisión guarda cada nota al momento y las copia todas', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t: string) => { (window as unknown as { copied: string }).copied = t; } } });
  });
  await page.goto('./revisar/');
  await expect(page.locator('#where')).toContainText('1 de ');
  await expect(page.locator('#hints li')).toHaveCount(3);
  await page.screenshot({ path: test.info().outputPath('revisar.png') });
  await page.locator('#next').click();
  const second = await page.locator('#answer').textContent();
  await page.locator('[data-flag=pregunta]').click();
  await page.locator('#text').fill('Muy fácil\notra línea');
  await expect(page.locator('#copy')).toHaveText('Copiar notas · 1');
  // Closing the page without doing anything else loses nothing, and it opens where it was.
  await page.reload();
  await expect(page.locator('#answer')).toHaveText(second!);
  await expect(page.locator('#text')).toHaveValue('Muy fácil\notra línea');
  await expect(page.locator('[data-flag=pregunta]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#copy').click();
  await expect(page.locator('#copy')).toHaveText('Copiado');
  const copied = await page.evaluate(() => (window as unknown as { copied: string }).copied);
  expect(copied).toContain('1 con notas, 1 bien');
  expect(copied).toContain(second + ' [pregunta]: Muy fácil / otra línea');
  await expect(page.locator('#copy')).toHaveText('Copiar notas');
});

test('Todos los retos caben en la página de revisión', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('./revisar/');
  await expect(page.locator('#answer')).not.toBeEmpty();
  const wrong = await page.evaluate(() => {
    const w = window as unknown as { eval(s: string): unknown };
    return w.eval(`list.flatMap((p,i)=>{show(i);const a=document.querySelector('#art .piecesArt').getBoundingClientRect();
      return a.left<-1||a.right>innerWidth+1||document.documentElement.scrollWidth>innerWidth||!p.answer||!p.hints.length?[p.k]:[]})`);
  });
  expect(wrong).toEqual([]);
});
