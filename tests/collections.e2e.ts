import { expect, test } from '@playwright/test';
import { library } from '../src/data/classics/library';
import { books } from '../src/data/classics/collection';
import { CLASSICS_SCORES, scoreKey } from '../src/lib/classics';
import { PROGRESS_KEY, STATS_KEY } from '../src/lib/storage';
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
  for (const lang of ['es', 'ca'] as const) {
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

test('independent practice has real challenges, local scoring and a bookmark in every volume', async ({page}) => {
  await page.goto('/');
  await page.getByRole('button', {name:'Clásicos', exact:true}).click();
  const select = page.locator('.classic-select select');
  const answer = page.locator('#classic-guess');
  for (const book of books) {
    await select.selectOption(book);
    const p = library[book].native.get(1)!;
    await expect(page.getByText(p.clue, {exact:true})).toBeVisible();
    await expect(page.getByText(p.explanation)).toHaveCount(0);
    await answer.fill('No encaja');
    await answer.press('Enter');
    await expect(page.getByRole('alert')).toBeVisible();
    await page.getByRole('button', {name:'Dame una pista'}).click();
    await expect(page.getByText(p.extraHint)).toBeVisible();
    await answer.fill(p.answer.toUpperCase());
    await answer.press('Enter');
    await expect(page.locator('.classic-resolution strong')).toHaveText(p.answer);
    await expect(page.getByText(p.explanation)).toBeVisible();
    await page.getByRole('button', {name:'Siguiente pendiente'}).click();
    await expect(page).toHaveURL(/ficha=2(?:&|$)/);
    await expect(answer).toHaveValue('');
    await expect(page.locator('.classic-score')).toContainText('1 /');
    expect(await page.evaluate(k => localStorage.getItem(k), scoreKey(book))).toBe('[1]');
  }
  await page.reload();
  await expect(select).toHaveValue(books[books.length-1]);
  await select.selectOption('ocon');
  await expect(page).toHaveURL(/coleccion=ocon&ficha=2/);
  const unrelated = await page.evaluate(keys => keys.map(k => localStorage.getItem(k)), [PROGRESS_KEY, STATS_KEY]);
  expect(unrelated).toEqual([null, null]);
  await page.goto('/?modo=clasicos');
  await expect(select).toHaveValue('ocon');
  await expect(page.locator('input[name=numero]')).toHaveValue('2');
});

test('originals link to the exact page without exposing the answer or accepting the wrong document', async ({page}) => {
  const n = library.montesdeoca.all.find(i => i > 950 && !library.montesdeoca.native.has(i))!;
  await page.goto('/?modo=clasicos&ficha=' + n);
  const file = page.locator('input[type=file]');
  await expect(page.getByRole('link', {name:'Ver dibujo'})).toHaveAttribute('href', /jeropag\.pdf#page=106$/);
  await expect(page.locator('.classic-locator__page [aria-current]')).toHaveText(String(n));
  await expect(page.getByRole('link', {name:'Solución del autor'})).toHaveAttribute('href', new RegExp('jerosol.htm#s' + n + '$'));
  await file.setInputFiles({ name:'wrong.pdf', mimeType:'application/pdf', buffer:Buffer.from('other document') });
  await expect(page.getByText(/archivo original jeropag/)).toBeVisible();
  expect(await page.evaluate(k => localStorage.getItem(k), CLASSICS_SCORES)).toBeNull();
  const issue = page.locator('input[name=numero]');
  await issue.fill('1163');
  await issue.press('Enter');
  await expect(page.locator('.classic-art h2')).toBeVisible();
  await expect(file).toHaveCount(0);
  await page.locator('#classic-guess').fill('sobreseido');
  await page.locator('#classic-guess').press('Enter');
  await expect(page.locator('.classic-resolution strong')).toHaveText('Sobreseído');
  await page.reload();
  await expect(page.locator('.classic-resolution strong')).toHaveText('Sobreseído');
  await page.locator('.lang button[lang="ca"]').click();
  await expect(page.locator('.classic-resolution strong')).toHaveText('Sobreseído');
  await page.getByRole('button', {name:'Següent',exact:true}).click();
  await expect(page).toHaveURL(/ficha=1(?:&|$)/);
  await expect(page.locator('#classic-guess')).toHaveAccessibleName('Resposta en castellà');
});

test('a PDF stays optional and the game and cover do not fetch the reader engine', async ({page}) => {
  const history: string[] = [];
  page.on('request', req => history.push(req.url()));
  await page.goto('/?modo=diario');
  await expect(page.locator('.clue__text')).toBeVisible();
  await page.goto('/?modo=clasicos&coleccion=esteban&ficha=1');
  await expect(page.locator('#classic-guess')).toBeVisible();
  expect(history.filter(url => /pdf\.worker|openBooklet|\.pdf$/.test(url))).toEqual([]);
  await page.getByRole('button', {name:'Ver solución'}).click();
  await expect(page.locator('.classic-resolution strong')).toHaveText('Ovella');
  await expect(page.locator('.classic-score')).toContainText('0 / 60');
  await page.getByRole('button', {name:'Reintentar'}).click();
  await expect(page.locator('#classic-guess')).toHaveValue('');
});
