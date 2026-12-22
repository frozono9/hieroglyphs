import { expect, test } from '@playwright/test';
import { getPuzzlesByLang } from '../src/data/puzzles';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+01:00'));
});

test('browse the entire archive, jump to the last issue and switch filters without losing a page', async ({page}) => {
  const catalogue = getPuzzlesByLang('es');
  const end = catalogue[catalogue.length - 1];
  await page.goto('/');
  await page.getByRole('button', { name: 'Hemeroteca', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  const cards = dialog.locator('.archive__grid button');
  const pages = Math.ceil(catalogue.length / 30);
  const pager = dialog.getByRole('combobox', {name:'Página', exact: true});
  await expect(cards).toHaveCount(30);
  await expect(pager.locator('option')).toHaveCount(pages);
  await dialog.getByRole('button', {name:'Página siguiente'}).click();
  await expect(pager).toHaveValue('1');
  await expect(cards.first().locator('.card__num')).toContainText('31');
  await pager.selectOption(String(pages - 1));
  await expect(cards).toHaveCount((catalogue.length - 1) % 30 + 1);
  await expect(cards.last().locator('.card__num')).toContainText(String(end.number));
  await cards.last().click();
  await expect(page.getByText(end.clue, {exact:true})).toBeVisible();
  await page.getByRole('button', {name:'Hemeroteca', exact: true}).first().click();
  await expect(pager).toHaveValue(String(pages - 1));
  await dialog.getByRole('button', {name:'La Vanguardia',exact:true}).click();
  await expect(cards).toHaveCount(catalogue.filter(p => p.source?.publication).length);
  await dialog.getByRole('button', {name:'Todos',exact:true}).click();
  await expect(pager).toHaveValue('0');
  await dialog.getByRole('button', {name:'Al azar'}).click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/reto=es-/);
  await expect(page.locator('.clue__text')).not.toHaveText(end.clue);
});

test('every archive thumbnail fits its frame, including captions and reversed pieces', async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
  for (const lang of ['es'] as const) {
    const catalogue = getPuzzlesByLang(lang);
    await page.goto('/?reto=' + lang + '-1');
    await page.getByRole('button', { name: 'Hemeroteca', exact: true }).first().click();
    const dialog = page.getByRole('dialog');
    const cards = dialog.locator('.card');
    const pager = dialog.locator('.archive__pager select');
    await expect(cards.first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    let seen = 0;
    for (let i = 0; i < await pager.locator('option').count(); ++i) {
      await pager.selectOption(String(i));
      await expect(cards.first().locator('.card__num')).toContainText(String(catalogue[seen].number));
      const count = await cards.count();
      await expect(cards.locator('.scene[data-fitted]')).toHaveCount(count);
      await expect.poll(() => cards.evaluateAll(elements => elements.flatMap(card => {
        const frame = card.querySelector('.plate__stage')!.getBoundingClientRect();
        const clipped = [...card.querySelectorAll('.tok, .tok__glyph, .tok__sub, .scene')].some(piece => {
          const box = piece.getBoundingClientRect();
          return box.left < frame.left - 1 || box.right > frame.right + 1
            || box.top < frame.top - 1 || box.bottom > frame.bottom + 1;
        });
        return clipped ? [card.querySelector('.card__num')?.textContent] : [];
      }))).toEqual([]);
      seen += count;
    }
    expect(seen).toBe(catalogue.length);
  }
});

test('a draft counts as started and an archive run keeps the pending filter and leaves the daily for later', async ({ page }) => {
  const chosen = getPuzzlesByLang('es')[13];
  await page.goto('/?reto=es-14&pendientes=1');
  await page.keyboard.type('BI');
  await page.getByRole('button', { name: 'Hemeroteca', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('checkbox')).toBeChecked();
  await expect(dialog.locator('.card[aria-current]')).toHaveAttribute('data-status', 'started');
  await dialog.locator('.card[aria-current]').click();
  await page.reload();
  await expect(page.locator('.tiles--active')).toContainText('BI');
  await page.keyboard.type(chosen.answer.slice(2).normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
  await page.keyboard.press('Enter');
  await expect(page.getByText(chosen.explanation)).toBeVisible();
  await page.locator('.btn--next').click();
  await expect(page).toHaveURL(/reto=es-\d+&pendientes=1/);
  const n = new URL(page.url()).searchParams.get('reto');
  expect(['es-1', 'es-2', 'es-14']).not.toContain(n);
  await expect(page.locator('.tiles--active')).toBeVisible();
});

test('retired reader links open the cover without loading the PDF reader', async ({page}) => {
  const requests: string[] = [];
  page.on('request', req => requests.push(req.url()));
  await page.goto('/?modo=clasicos&coleccion=ocon&ficha=1');
  await expect(page.locator('.cover-links')).toBeVisible();
  await expect(page.getByRole('button', {name: /clásicos/i})).toHaveCount(0);
  expect(requests.filter(url => /ClassicsReader|pdf\.worker|openBooklet|\.pdf$/.test(url))).toEqual([]);
});
