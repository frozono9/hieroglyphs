import { expect, test, type Page } from '@playwright/test';
import { I18N } from '../src/data/i18n';
import { PUZZLES_CA, PUZZLES_ES } from '../src/data/puzzles';
import { encodeCustomPuzzle, normalizeToInputLetters } from '../src/lib/gameEngine';
import type { Puzzle } from '../src/types/game';

const issues = [...PUZZLES_ES, ...PUZZLES_CA];
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function closeDialog(page: Page) {
  const dialog = page.getByRole('dialog');
  if (await dialog.isVisible()) await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
}

async function checkWidth(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

async function openPuzzle(page: Page, puzzle: Puzzle, inApp = false) {
  const path = `/?reto=${puzzle.lang}-${puzzle.number}`;
  if (inApp && page.url() !== 'about:blank') {
    // Exercise the same history listener as Back/Forward without 700+ fresh Vite boots.
    await page.evaluate(href => {
      history.replaceState(null, '', href);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
  } else await page.goto(path);
  await expect(page.getByText(puzzle.clue, { exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', puzzle.lang);
  await expect(page.getByRole('img', { name: puzzle.sceneDescription })).toBeVisible();
  await expect(page.getByText(puzzle.explanation)).toHaveCount(0);
  await expect(page.locator('.result__credit')).toHaveCount(0);
  await expect(page.locator('.tiles--active .tile')).toHaveCount(normalizeToInputLetters(puzzle.answer).length);
  await checkWidth(page);
}

async function typeAnswer(page: Page, answer: string) {
  await page.keyboard.type(normalizeToInputLetters(answer).replaceAll('Ç', 'C').replaceAll('Ñ', 'N'));
  await page.keyboard.press('Enter');
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+01:00'));
});

for (const edition of [PUZZLES_ES, PUZZLES_CA]) {
  test(`all ${edition[0].lang} drawings, answers, and sources`, async ({ page }) => {
    test.setTimeout(600_000);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const p of edition) {
      await test.step(`#${p.number} ${p.clue}`, async () => {
        await openPuzzle(page, p, p.number % 30 !== 1);
        await typeAnswer(page, p.reading);
        await expect(page.getByText(p.explanation)).toBeVisible();
        await expect(page.locator('.result__answer strong')).toHaveText(p.answer);
        if (p.source) await expect(page.getByRole('link', { name: p.source.title })).toHaveAttribute('href', p.source.url);
        else await expect(page.locator('.result__credit')).toHaveCount(0);
        await expect(page.locator('.tile--correct')).toHaveCount(normalizeToInputLetters(p.answer).length);
        await checkWidth(page);
      });
    }
    expect(errors).toEqual([]);
  });
}

test('drawings and keyboards fit and individual answer words stay together', async ({ page, isMobile }) => {
  test.setTimeout(600_000);
  await page.setViewportSize(isMobile ? { width: 320, height: 640 } : { width: 1120, height: 740 });
  for (const p of issues) {
    await test.step(p.id, async () => {
      await openPuzzle(page, p, p.number % 30 !== 1);
      const failures = await page.evaluate(() => {
        const plate = document.querySelector('.plate--main .plate__stage')!.getBoundingClientRect();
        return Array.from(document.querySelectorAll('.plate--main .tok, .tiles--active .tile, .kb .key'))
          .filter(n => {
            const r = n.getBoundingClientRect();
            if (n.matches('.tok')) {
              return r.left < plate.left - 1 || r.right > plate.right + 1 ||
                r.top < plate.top - 1 || r.bottom > plate.bottom + 1;
            }
            return r.left < -1 || r.right > innerWidth + 1 || (n.matches('.key') && n.scrollWidth > n.clientWidth + 1);
          }).map(n => n.textContent || n.className);
      });
      expect(failures).toEqual([]);
      const splitWord = await page.locator('.tiles--active .tiles__word').evaluateAll(words =>
        words.some(word => new Set(Array.from(word.querySelectorAll('.tile'))
          .map(tile => Math.round(tile.getBoundingClientRect().top))).size > 1)
      );
      expect(splitWord).toBe(false);
    });
  }
});

test('the on-screen keys work, including backspace, and a completed game survives a refresh', async ({ page }) => {
  const puzzle = PUZZLES_CA[1];
  const t = I18N.ca;
  await openPuzzle(page, puzzle);
  const keyboard = page.getByRole('group', { name: t.keyboardLabel });
  const tap = (name: string) => keyboard.getByRole('button', { name, exact: true }).click();
  await tap('X');
  await tap(t.delete);
  for (const key of normalizeToInputLetters(puzzle.answer)) await tap(key);
  await tap(t.submit);
  await expect(page.getByText(puzzle.explanation)).toBeVisible();
  await page.reload();
  await expect(page.getByText(puzzle.explanation)).toBeVisible();
  await expect(keyboard).toHaveCount(0);
});

test('hints persist and the shared message gives away neither the answer nor the hint', async ({ page }) => {
  const p = PUZZLES_ES[0];
  const t = I18N.es;
  // Capture the clipboard call in the page, leaving the user's clipboard untouched.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (s: string) => { document.documentElement.dataset.lastCopy = s; } },
    });
  });
  await openPuzzle(page, p);
  await button(page, t.hints).click();
  await button(page, t.extraHintAction).click();
  await closeDialog(page);
  await expect(page.locator('.clue__hint')).toContainText(p.extraHint);
  await page.getByRole('button', { name: /Pistas/ }).first().click();
  await button(page, t.revealLetterAction).click();
  await closeDialog(page);
  await page.reload();
  await expect(page.locator('.tile--revealed')).toHaveCount(1);
  await expect(page.locator('.clue__hint')).toContainText(p.extraHint);
  const target = normalizeToInputLetters(p.answer);
  const tiles = await page.locator('.tiles--active .tile').allTextContents();
  await typeAnswer(page, Array.from(target).filter((_, i) => !tiles[i]).join(''));
  await button(page, t.copyResult).click();
  const copy = await page.locator('html').getAttribute('data-last-copy');
  expect(copy).toContain('💡2');
  expect(copy).toContain('T 🪺 E');
  expect(copy).toContain('?reto=es-1');
  expect(copy).not.toContain(p.answer);
  expect(copy).not.toContain(p.extraHint);
  await button(page, t.nextPuzzleNumber(14)).click();
  await expect(page.getByText(PUZZLES_ES[13].clue)).toBeVisible();
  await expect(page).toHaveURL(/\?reto=es-14$/);
});

test('an incomplete guess is free and the sixth miss reveals the solution and the source', async ({ page }) => {
  const p = PUZZLES_ES[11];
  await openPuzzle(page, p);
  await page.keyboard.press('Enter');
  await expect(page.locator('.history li')).toHaveCount(0);
  for (const [i, ch] of Array.from('XZQKJW').entries()) {
    await typeAnswer(page, ch.repeat(normalizeToInputLetters(p.answer).length));
    await expect(page.locator('.history li')).toHaveCount(i + 1);
    if (i !== 5) await expect(page.locator('.kb button').first()).toBeEnabled();
  }
  await expect(page.getByText(I18N.es.lostTitle)).toBeVisible();
  await expect(page.getByText(p.explanation)).toBeVisible();
  await expect(page.getByRole('link', { name: p.source!.title })).toHaveAttribute('href', p.source!.url);
  await checkWidth(page);
});

test('archive categories filter the library and reopening a link keeps the selected edition', async ({ page }) => {
  const t = I18N.es;
  await page.goto('/');
  await button(page, t.navArchive).first().click();
  const archive = page.getByRole('dialog');
  await expect(archive.locator('.archive__grid > li')).toHaveCount(Math.min(30, PUZZLES_ES.length));
  await archive.getByRole('button', { name: t.categories.movie, exact: true }).click();
  const films = PUZZLES_ES.filter(p => p.category === 'movie');
  await expect(archive.locator('.archive__grid > li')).toHaveCount(Math.min(30, films.length));
  await archive.locator('.archive__grid button').first().click();
  await page.reload();
  await expect(page.getByText(films[0].clue)).toBeVisible();
  await openPuzzle(page, PUZZLES_CA[14]);
  await page.goto('/?modo=diario');
  await expect(page.getByText(PUZZLES_ES[0].clue)).toBeVisible();
});

test('a saved archive result never spoils the next day', async ({ page }) => {
  const p = PUZZLES_ES[1];
  await openPuzzle(page, p);
  await typeAnswer(page, p.answer);
  await expect(page.getByText(p.explanation)).toBeVisible();
  await page.clock.setFixedTime(new Date('2026-12-17T10:00:00+01:00'));
  await page.goto('/?modo=diario');
  await expect(page.getByText(p.clue)).toBeVisible();
  await expect(page.getByText(p.explanation)).toHaveCount(0);
  await expect(page.locator('.tiles--active .tile')).toHaveCount(normalizeToInputLetters(p.answer).length);
});

for (const edition of [PUZZLES_ES, PUZZLES_CA]) {
  const lang = edition[0].lang;
  test(`play the advanced La Vanguardia collection in ${lang} without leaving the selection`, async ({ page, isMobile }) => {
    const t = I18N[lang];
    if (isMobile) await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/?l=' + lang);
    await button(page, t.navArchive).first().click();
    const dialog = page.getByRole('dialog');
    const cards = dialog.locator('.archive__grid button');
    const press = edition.filter(p => p.source?.publication === 'La Vanguardia');
    const advanced = press.filter(p => p.difficulty === 3);
    const level = dialog.getByRole('combobox', { name: t.archiveDifficulty });
    await dialog.getByRole('button', { name: 'La Vanguardia' }).click();
    await expect(cards).toHaveCount(press.length);
    await level.selectOption('3');
    await dialog.getByRole('checkbox', { name: t.onlyPending }).check();
    await expect(cards).toHaveCount(advanced.length);
    await expect(dialog.getByText(t.archiveProgress(0, advanced.length))).toBeVisible();
    const overflow = await dialog.locator('.sheet__body').evaluate(el => el.scrollWidth - el.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await cards.first().click();
    await expect(page).toHaveURL(/serie=lv&nivel=3&pendientes=1/);
    await page.reload();
    const left = new Set(advanced);
    while (left.size) {
      await expect(page.locator('.tiles--active')).toBeVisible();
      const clue = await page.locator('.clue__text').innerText();
      const current = advanced.find(p => p.clue === clue);
      expect(left.delete(current!)).toBe(true);
      await typeAnswer(page, current!.answer);
      await expect(page.getByText(current!.explanation)).toBeVisible();
      await page.locator('.btn--next').click();
    }
    await expect(dialog).toBeVisible();
    await expect(level).toHaveValue('3');
    await expect(dialog.getByText(t.collectionDone)).toBeVisible();
    await dialog.getByRole('checkbox').uncheck();
    await expect(cards).toHaveCount(advanced.length);
    await level.selectOption('0');
    await expect(cards).toHaveCount(press.length);
    await level.selectOption('1');
    await expect(dialog.getByText(t.archiveEmpty)).toBeVisible();
    await dialog.getByRole('button', { name: t.showAll }).click();
    await expect(cards).toHaveCount(Math.min(30, edition.length));
  });
}

test('a tab reopened after midnight advances the daily while a numbered link stays put', async ({ page }) => {
  const [first, second] = PUZZLES_ES;
  await page.goto('/?modo=diario');
  await expect(page.getByText(first.clue)).toBeVisible();
  await page.clock.setFixedTime(new Date('2026-12-17T00:01:00+01:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByText(second.clue)).toBeVisible();
  await openPuzzle(page, first);
  await page.clock.setFixedTime(new Date('2026-12-18T00:01:00+01:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByText(first.clue)).toBeVisible();
});

test('menu choices survive reload and keyboard shortcuts leave a dialog alone', async ({ page }) => {
  const t = I18N.es;
  await page.goto('/?modo=diario');
  await expect(page.getByText(PUZZLES_ES[0].clue)).toBeVisible();
  await button(page, t.navStats).click();
  await page.keyboard.type('XYZ');
  await closeDialog(page);
  await expect(page.locator('.tiles--active .tile--typed')).toHaveCount(0);
  if (await button(page, t.navMenu).isVisible()) {
    await button(page, t.navMenu).click();
    await button(page, t.themeDark).click();
    await closeDialog(page);
  } else {
    await button(page, `${t.theme}: ${t.themeDark}`).click();
  }
  await page.locator('.lang button[lang="ca"]').click();
  await expect(page.getByText(PUZZLES_CA[0].clue)).toBeVisible();
  await page.reload();
  await expect(page.getByText(PUZZLES_CA[0].clue)).toBeVisible();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('high contrast remains available across desktop, compact navigation and languages', async ({ page, isMobile }) => {
  const desktop = { width: 1024, height: 768 };
  const compact = { width: 375, height: 812 };
  await page.setViewportSize(isMobile ? compact : desktop);
  await page.goto('/?modo=diario');
  async function toggle(lang: 'es' | 'ca', mobile: boolean, wasOn: boolean) {
    const t = I18N[lang];
    if (mobile) {
      await button(page, t.navMenu).click();
      const control = page.getByRole('switch', { name: t.highContrast, exact: true });
      await expect(control).toBeChecked({ checked: wasOn });
      await control.click();
      await closeDialog(page);
    } else {
      await expect(button(page, t.navMenu)).toHaveCount(0);
      const control = button(page, t.highContrast);
      await expect(control).toHaveAttribute('aria-pressed', String(wasOn));
      await control.click();
      await expect(control).toHaveAttribute('aria-pressed', String(!wasOn));
    }
    await checkWidth(page);
  }
  await toggle('es', isMobile, false);
  await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
  await page.locator('.lang button[lang="ca"]').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-contrast', 'high');
  await page.setViewportSize(isMobile ? desktop : compact);
  await toggle('ca', !isMobile, true);
  await page.reload();
  await expect(page.getByText(PUZZLES_CA[0].clue)).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-contrast', 'high');
});

test('a player can author a challenge and play the generated link from a fresh page', async ({ page, context }) => {
  const t = I18N.es;
  await page.goto('/');
  await expect(page.locator('main')).toBeVisible();
  if (await button(page, t.navMenu).isVisible()) await button(page, t.navMenu).click();
  await button(page, t.navCreate).last().click();
  const creator = page.getByRole('dialog');
  await button(page, t.creatorGenerateLink).click();
  await expect(creator.getByText(t.creatorFillRequired)).toBeVisible();
  await creator.getByRole('button', { name: '👁️', exact: true }).click();
  const clue = '¿Con qué miro por el catalejo?';
  await creator.getByPlaceholder(t.creatorCluePlaceholder).fill(clue);
  await creator.getByPlaceholder(t.creatorAnswerPlaceholder).fill('Ojo');
  await creator.getByPlaceholder(t.creatorAuthorPlaceholder).fill('Paco');
  await creator.getByPlaceholder(t.creatorExplanationPlaceholder).fill('Para mirar solo necesito un ojo.');
  await button(page, t.creatorGenerateLink).click();
  const url = await creator.getByRole('textbox', { name: t.creatorCopyLink }).inputValue();
  expect(new URL(url).searchParams.has('custom')).toBe(true);
  await button(page, t.creatorPlayPreview).click();
  await expect(page).toHaveURL(url);
  const other = await context.newPage();
  await other.goto(url);
  await expect(other.getByText(clue, { exact: true })).toBeVisible();
  await typeAnswer(other, 'OJO');
  await expect(other.locator('.result__answer strong')).toHaveText('Ojo');
  await expect(other.locator('.result__credit')).toContainText('Paco');
  await expect(other.locator('.result__credit a')).toHaveCount(0);
  await other.close();
  await page.reload();
  await expect(page.locator('.result__answer strong')).toHaveText('Ojo');
});

test('a custom answer containing digits can be entered entirely on screen', async ({ page }) => {
  const payload = encodeCustomPuzzle({
    l: 'es', c: 'word', q: '¿Qué piso es?', a: '2B', e: 'Un 2 y una B.',
    s: { layout: 'row', tokens: [{ kind: 'text', content: '2' }, { kind: 'text', content: 'B' }] },
  });
  await page.goto(`/?custom=${payload}`);
  const keyboard = page.getByRole('group', { name: I18N.es.keyboardLabel });
  for (const key of ['2', 'B', I18N.es.submit]) {
    await keyboard.getByRole('button', { name: key, exact: true }).click();
  }
  await expect(page.locator('.result__answer strong')).toHaveText('2B');
});

test('long questions leave the answer and hint button above the keyboard on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const puzzle of [PUZZLES_ES[57], PUZZLES_ES[168], PUZZLES_ES[338], PUZZLES_CA[55]]) {
    await openPuzzle(page, puzzle, true);
    await expect.poll(() => page.evaluate(() => {
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      return rect('.plate__stage').top >= rect('.topbar').bottom - 1
        && rect('.tiles--active').bottom <= rect('.kb').top + 1
        && rect('.hint-link').bottom <= rect('.kb').top + 1;
    }), { message: puzzle.id }).toBe(true);
  }
});

test('in landscape the clue, input, and keyboard remain visible together', async ({ page }) => {
  await page.goto('/?modo=diario');
  await expect(page.getByText(PUZZLES_ES[0].clue)).toBeVisible();
  for (const [width, height] of [[667, 375], [700, 350], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await checkWidth(page);
    await expect(page.locator('.clue__text')).toBeInViewport({ ratio: 0.99 });
    await expect(page.locator('.tiles--active')).toBeInViewport({ ratio: 0.99 });
    await expect(page.locator('.kb')).toBeInViewport({ ratio: 0.99 });
    const gap = await page.evaluate(() =>
      document.querySelector('.nav')!.getBoundingClientRect().left -
      document.querySelector('.brand')!.getBoundingClientRect().right
    );
    expect(gap).toBeGreaterThanOrEqual(0);
  }
});
