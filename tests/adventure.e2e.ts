import { expect, test, type Page } from '@playwright/test';
import { I18N } from '../src/data/i18n';
import { getPuzzlesByLang } from '../src/data/puzzles';
import { chapters, storyPuzzles } from '../src/data/story';
import { LEVEL_THRESHOLDS, SOLVES_PER_PAGE } from '../src/data/story/collection';
import { normalizeToInputLetters } from '../src/lib/gameEngine';

const es = storyPuzzles('es');
const chapter = (page: Page, n: number) => page.locator(`.stop__button[data-level="${n}"]`);
const card = (page: Page, n: number) => page.locator(`.challenge-card[data-slot="${n}"]`);

async function guess(page: Page, answer: string) {
  await page.keyboard.type(normalizeToInputLetters(answer).replaceAll('Ç', 'C').replaceAll('Ñ', 'N'));
  await page.keyboard.press('Enter');
}

async function checkWidth(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T12:00:00+01:00'));
});

for (const lang of ['es', 'ca'] as const) {
  test('full story in ' + lang + ' with all pages, unlocks, awards and replays', async ({ page }) => {
    test.setTimeout(150_000);
    const problems: string[] = [];
    page.on('pageerror', err => problems.push(err.message));
    await page.goto('/');
    if (lang === 'ca') await page.locator('.lang button[lang="ca"]').click();
    await page.locator('.cover-journey').click();
    await expect(page.locator('.stop__button[data-open=true]')).toHaveCount(1);
    const story = storyPuzzles(lang);
    for (const p of story) {
      const { level, slot } = p.story;
      await test.step(p.id, async () => {
        if (slot === 1) {
          await expect(chapter(page, level)).toHaveAttribute('data-open', 'true');
          await chapter(page, level).click();
          await expect(page.locator('.picker h1')).toHaveText(chapters[lang][level - 1].title);
          await expect(page.locator('.challenge-card')).toHaveCount(6);
          await checkWidth(page);
        }
        await expect(card(page, slot)).toHaveAttribute('data-status', 'new');
        await card(page, slot).click();
        await expect(page.locator('.clue__text')).toHaveText(p.clue);
        await expect(page.locator('.plate__stage')).toHaveAccessibleName(new RegExp(p.sceneDescription.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
        await expect(page.locator('.result')).toHaveCount(0);
        await expect(page.locator('.plate__folio-start')).toContainText(String(level));
        await expect(page.locator('.tiles--active .tile')).toHaveCount(normalizeToInputLetters(p.answer).length);
        await expect(page.locator('.kb')).toBeInViewport({ ratio: .99 });
        const overflow = await page.locator('.plate--main').evaluate(el => {
          const box = el.querySelector('.plate__stage')!.getBoundingClientRect();
          return Array.from(el.querySelectorAll('.tok')).some(item => {
            const rect = item.getBoundingClientRect();
            return rect.left < box.left - 1 || rect.top < box.top - 1 ||
              rect.right > box.right + 1 || rect.bottom > box.bottom + 1;
          });
        });
        expect(overflow).toBe(false);
        await guess(page, p.reading);
        await expect(page.locator('.result__answer strong')).toHaveText(p.answer);
        await expect(page.locator('.result__explain p')).toHaveText(p.explanation);
        if (p.source) await expect(page.locator('.result__credit a')).toHaveAttribute('href', p.source.url);
        else await expect(page.locator('.result__credit a')).toHaveCount(0);
        await expect(page.locator('.win-note__progress')).toContainText(slot + '/6');
        const unlocked = LEVEL_THRESHOLDS.findIndex(t => t === p.number);
        if (unlocked !== -1) await expect(page.locator('.btn--next')).toContainText(String(unlocked + 1));
        if (slot === SOLVES_PER_PAGE) {
          await expect(page.locator('.win-prize')).toBeVisible();
          if (level < 6) await expect(page.locator('.win-prize button')).toBeVisible();
          else await expect(page.locator('.btn--next')).toHaveText(lang === 'ca' ? 'Llegir el diari' : 'Leer el periódico');
        }
        if (p.number === 34) await expect(page.locator('.win-prize b')).toContainText(lang === 'ca' ? 'diari' : 'periódico');
        await checkWidth(page);
        if (p.number === story.length) {
          await expect(page.locator('.win-prize b')).toContainText(lang === 'ca' ? 'Edició d’or' : 'Edición de oro');
          await page.locator('.btn--next').click();
          return;
        }
        await page.locator('.folio__link').click();
        await expect(card(page, slot)).toHaveAttribute('data-status', 'won');
        await expect(page.locator('.picker__points b')).toHaveText(slot + '/6');
        if (slot === 6) {
          await page.locator('.story-back').click();
          await expect(page.locator('.stop__button[data-open=true]')).toHaveCount(
            LEVEL_THRESHOLDS.filter(goal => goal <= p.number).length
          );
          await expect(page.locator('.page-counter b')).toHaveText(level + '/6');
          await expect(page.locator('.progress-note__line strong')).toHaveText(p.number + '/36');
        }
      });
    }
    await expect(page.locator('.newsprint:not(.newsprint--missing)')).toHaveCount(6);
    await expect(page.locator('.gazette__deck')).toContainText('36');
    for (const entry of chapters[lang]) await expect(page.getByText(entry.headline, { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /Imprim/ })).toBeVisible();
    await checkWidth(page);
    await page.reload();
    await page.locator('.story-back').click();
    await expect(page.locator('.progress-note__line strong')).toHaveText('36/36');
    await chapter(page, 1).click();
    await card(page, 1).click();
    await expect(page.locator('.win-prize')).toHaveCount(0);
    await expect(page.locator('.result__answer strong')).toHaveText(story[0].answer);
    await expect(page.locator('.win-note__progress')).toContainText('36/36');
    await page.locator('.brand').click();
    await expect(page.locator('.dateline__streak')).toContainText('0');
    await expect(page.locator('.edition-card--story .issue-kicker')).toContainText('36/36');
    await page.locator('.cover-daily').click();
    await expect(page.locator('.clue__text')).toHaveText(getPuzzlesByLang(lang)[0].clue);
    await expect(page.locator('.history li')).toHaveCount(0);
    expect(problems).toEqual([]);
  });
}

test('linking to a locked level explains the requirement and does not unlock it', async ({ page }) => {
  await page.goto('/?modo=historia&l=es&nivel=6&j=4');
  await expect(page.getByRole('dialog')).toContainText('Te faltan 25 aciertos');
  await expect(page.locator('.clue__text')).toHaveCount(0);
  await expect(page).toHaveURL(/\?modo=historia&l=es$/);
  await page.getByRole('dialog').getByRole('button', { name: 'Ir al nivel 1' }).click();
  await expect(page.locator('.picker h1')).toHaveText('El puerto');
  await page.locator('.story-back').click();
  await chapter(page, 2).click();
  await expect(page.getByRole('dialog')).toContainText('Te faltan 4 aciertos');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(chapter(page, 2)).toHaveAttribute('data-open', 'false');
});

test('passing, history navigation, drafts, hints and continuing are per puzzle and per language', async ({ page }) => {
  await page.goto('/');
  await page.locator('.cover-journey').click();
  await chapter(page, 1).click();
  await card(page, 3).click();
  await page.keyboard.type('XYZ');
  await page.locator('.skip-link').click();
  await expect(page.locator('.clue__text')).toHaveText(es[3].clue);
  await expect(page.locator('.tiles--active .tile--typed')).toHaveCount(0);
  await page.locator('.board-meta .hint-link:not(.skip-link)').click();
  await page.getByRole('button', { name: I18N.es.extraHintAction }).click();
  await page.keyboard.press('Escape');
  await page.goBack();
  await expect(card(page, 4)).toHaveAttribute('data-status', 'started');
  await card(page, 3).click();
  await page.reload();
  await expect(page.locator('.tiles--active .tile--typed')).toHaveText(['X', 'Y', 'Z']);
  await page.locator('.brand').click();
  await page.locator('.cover-daily').click();
  await expect(page.locator('.tiles--active .tile--typed')).toHaveCount(0);
  await page.keyboard.type('T');
  await page.locator('.brand').click();
  await page.locator('.cover-journey').click();
  await page.locator('.journey-resume').click();
  await expect(page.locator('.tiles--active .tile--typed')).toHaveText(['X', 'Y', 'Z']);
  await page.locator('.lang button[lang="ca"]').click();
  await expect(page.locator('.progress-note__line strong')).toHaveText('0/36');
  await page.locator('.journey-resume').click();
  await expect(page.locator('.clue__text')).toHaveText(storyPuzzles('ca')[0].clue);
  await expect(page.locator('.tiles--active .tile--typed')).toHaveCount(0);
  await page.goto('/?modo=historia&l=es&nivel=1&j=4');
  await expect(page.locator('.clue__hint')).toContainText(es[3].extraHint);
  await page.goto('/?modo=diario&l=es');
  await expect(page.locator('.tiles--active .tile--typed')).toHaveText(['T']);
});

test('unlimited tries keep the earlier count and sharing never exposes the solution', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (s: string) => { document.documentElement.dataset.lastCopy = s; } },
    });
  });
  await page.goto('/?modo=historia&l=es&nivel=1&j=1');
  await expect(page.locator('.clue__text')).toHaveText(es[0].clue);
  for (let i=0; i<8; i++) {
    await guess(page, 'X'.repeat(es[0].answer.length));
    await expect(page.locator('.board-meta__attempts')).toHaveText('Intento ' + (i + 2));
  }
  await page.reload();
  await expect(page.locator('.board-meta__attempts')).toHaveText('Intento 9');
  await expect(page.locator('.history li')).toHaveCount(6);
  await expect(page.getByText(es[0].explanation)).toHaveCount(0);
  await guess(page, es[0].answer);
  await expect(page.locator('.result__kicker')).toHaveText('9 intentos');
  await page.getByRole('button', { name: I18N.es.copyResult }).click();
  const copy = await page.locator('html').getAttribute('data-last-copy');
  expect(copy).toContain('9 intentos');
  expect(copy).toContain('?modo=historia&l=es&nivel=1&j=1');
  expect(copy).not.toContain(es[0].answer);
  await page.locator('.btn--next').click();
  await expect(page.locator('.clue__text')).toHaveText(es[1].clue);
  await page.locator('.brand').click();
  await page.locator('.dateline__streak').click();
  await expect(page.locator('.stats-summary button b')).toHaveText('1/36');
  await expect(page.locator('.figures__item dd').first()).toHaveText('0');
});

test('each daily date counts once and tomorrow changes the cover without interrupting the story', async ({ page }) => {
  await page.goto('/');
  for (const lang of ['es', 'ca'] as const) {
    await page.locator(`.lang button[lang="${lang}"]`).click();
    await page.locator('.cover-daily').click();
    await expect(page.locator('.clue__text')).toHaveText(getPuzzlesByLang(lang)[0].clue);
    await guess(page, getPuzzlesByLang(lang)[0].answer);
    await expect(page.locator('.result__stats')).toContainText('1');
    await page.locator('.result__journey').click();
    await expect(page.locator('.progress-note__line strong')).toHaveText('0/36');
    await page.locator('.story-back').click();
    await expect(page.locator('.dateline__streak strong')).toHaveText('1');
  }
  await page.locator('.cover-journey').click();
  await page.locator('.journey-resume').click();
  await expect(page.locator('.clue__text')).toHaveText(storyPuzzles('ca')[0].clue);
  await page.keyboard.type('T');
  await page.clock.setFixedTime(new Date('2026-12-17T00:01:00+01:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('.clue__text')).toHaveText(storyPuzzles('ca')[0].clue);
  await expect(page.locator('.tiles--active .tile--typed')).toHaveText(['T']);
  await page.locator('.brand').click();
  await expect(page.locator('.dateline time')).toHaveAttribute('datetime', '2026-12-17');
  await page.locator('.cover-daily').click();
  await expect(page.locator('.clue__text')).toHaveText(getPuzzlesByLang('ca')[1].clue);
  await guess(page, getPuzzlesByLang('ca')[1].answer);
  await expect(page.locator('.result__stats b')).toHaveText('2');
  await page.locator('.brand').click();
  await expect(page.locator('.dateline__streak strong')).toHaveText('2');
});

test('a different stop can supply the ninth win and the earlier page stays earned', async ({ page }) => {
  await page.goto('/');
  await page.locator('.cover-journey').click();
  await page.locator('.journey-resume').click();
  for (const [level, start] of [[1, 0], [2, 6]]) {
    if (level === 2) await card(page, 1).click();
    for (let i=0; i<4; i++) {
      const puzzle = es[start + i];
      await expect(page.locator('.clue__text')).toHaveText(puzzle.clue);
      await guess(page, puzzle.answer);
      await expect(page.locator('.result__answer strong')).toHaveText(puzzle.answer);
      if (i < 3) await page.locator('.btn--next').click();
    }
    await expect(page.locator('.win-prize')).toContainText('¡Página recuperada!');
    if (level === 1) {
      await expect(page.locator('.btn--next')).toHaveText('Abrir nivel 2');
      await page.locator('.btn--next').click();
      await expect(page.locator('.picker h1')).toHaveText('La Boqueria');
    }
  }
  await expect(page.locator('.win-note__progress')).toContainText('Nivel 3 en 1 acierto');
  await page.locator('.win-prize button').click();
  await expect(page.locator('.newsprint:not(.newsprint--missing)')).toHaveCount(2);
  await page.locator('.story-back').click();
  await expect(chapter(page, 3)).toHaveAttribute('data-open', 'false');
  await chapter(page, 1).click();
  await card(page, 6).click();
  await expect(page.locator('.clue__text')).toHaveText(es[5].clue);
  await guess(page, es[5].answer);
  await expect(page.locator('.win-prize')).toContainText('¡Nivel 3 abierto!');
  await expect(page.locator('.btn--next')).toHaveText('Abrir nivel 3');
  await page.locator('.btn--next').click();
  await expect(page.locator('.page-counter b')).toHaveText('2/6');
  await expect(page.locator('.picker h1')).toHaveText('El Gótico');
  await page.reload();
  await expect(page.locator('.picker h1')).toHaveText('El Gótico');
  await page.locator('.lang button[lang="ca"]').click();
  await expect(chapter(page, 3)).toHaveAttribute('data-open', 'false');
  await expect(page.locator('.page-counter b')).toHaveText('0/6');
  await page.locator('.lang button[lang="es"]').click();
  await expect(page.locator('.progress-note__line strong')).toHaveText('9/36');
  await expect(chapter(page, 3)).toHaveAttribute('data-open', 'true');
});

test('direct switches between modes preserve both drafts before the first submit', async ({ page, isMobile }) => {
  await page.goto('/?modo=diario');
  async function switchMode(label: string) {
    if (isMobile) await page.locator('.nav__btn--menu').click();
    await page.getByRole('button', { name: label, exact: true }).click();
  }
  await expect(page.locator('.kb')).toBeVisible();
  await page.keyboard.type('DA');
  await switchMode('Modo historia');
  await chapter(page, 1).click();
  await card(page, 2).click();
  await expect(page.locator('.clue__text')).toHaveText(es[1].clue);
  await page.keyboard.type('XY');
  await page.locator('.folio__link').click();
  await expect(card(page, 2)).toHaveAttribute('data-status', 'started');
  await switchMode('Reto diario');
  await expect(page.locator('.tile--typed')).toHaveText(['D', 'A']);
  await page.locator('.brand').click();
  await expect(page.locator('.cover-daily')).toHaveAccessibleName('Continuar');
  await page.locator('.cover-journey').click();
  await expect(page.locator('.journey-resume')).toContainText('Continuar');
  await page.locator('.journey-resume').click();
  await expect(page.locator('.tile--typed')).toHaveText(['X', 'Y']);
});

test('progress in a second tab updates an open map and daily streak', async ({ page, context }) => {
  await page.goto('/?modo=historia&l=es');
  const other = await context.newPage();
  await other.clock.setFixedTime(new Date('2026-12-16T12:00:00+01:00'));
  await other.goto('/?modo=historia&l=es&nivel=1&j=1');
  await expect(other.locator('.kb')).toBeVisible();
  await guess(other, es[0].answer);
  await expect(page.locator('.progress-note__line strong')).toHaveText('1/36');
  await page.locator('.story-back').click();
  await other.goto('/?modo=diario');
  await expect(other.locator('.clue__text')).toHaveText(getPuzzlesByLang('es')[0].clue);
  await guess(other, getPuzzlesByLang('es')[0].answer);
  await expect(page.locator('.dateline__streak strong')).toHaveText('1');
  await expect(page.locator('.edition-card--story .issue-kicker')).toContainText('1/36');
  await other.close();
});

test.describe('animations with touch or mouse', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('changing boards in mid-flip does not carry a stamp or lock the next keyboard', async ({ page, isMobile }) => {
    test.setTimeout(60_000);
    if (isMobile) await page.setViewportSize({ width: 320, height: 568 });
    const touch = (selector: string) => isMobile ? page.locator(selector).tap() : page.locator(selector).click();
    await page.goto('/');
    await touch('.cover-journey');
    await touch('.stop__button[data-level="1"]');
    await touch('.challenge-card[data-slot="1"]');
    for (const [index, puzzle] of es.slice(0, 4).entries()) {
      await expect(page.locator('.clue__text')).toHaveText(puzzle.clue);
      await expect(page.locator('.stamp')).toHaveCount(0);
      await expect(page.locator('.key--enter')).toBeEnabled();
      for (const char of normalizeToInputLetters(puzzle.answer)) {
        const key = page.locator('.key').filter({ hasText: new RegExp('^' + char + '$') });
        if (isMobile) await key.tap();
        else await key.click();
      }
      await touch('.key--enter');
      if (!index) {
        await expect(page.locator('.app')).toHaveAttribute('data-phase', 'revealing');
        await touch('.folio__link');
        await expect(card(page, 1)).toHaveAttribute('data-status', 'won');
        await touch('.challenge-card[data-slot="2"]');
      } else {
        await expect(page.locator('.stamp')).toBeVisible();
        await expect(page.locator('.result__answer strong')).toHaveText(puzzle.answer);
        if (index < 3) await touch('.btn--next');
      }
    }
    await expect(page.locator('.win-prize')).toContainText('¡Página recuperada!');
    await expect(page.locator('.btn--next')).toBeInViewport({ ratio: .99 });
    await touch('.btn--next');
    await expect(page.locator('.picker h1')).toHaveText('La Boqueria');
    await touch('.story-back');
    await expect(page.locator('.trail__ink:visible')).toHaveCount(1);
    await expect(chapter(page, 2)).toHaveAttribute('data-open', 'true');
    await checkWidth(page);
  });
});
