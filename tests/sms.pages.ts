import { expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { storyPuzzles } from '../src/data/story';
import { getPuzzlesByLang } from '../src/data/historical';
import { hintsOf } from '../src/data/hints';
import { numberedJourney } from '../src/data/historicalEdition';
import { piecesOf, whyOf } from '../src/data/why';
import { buildGuessRecord, encodeCustomPuzzle, normalizeToInputLetters } from '../src/lib/gameEngine';
import { givenLetters } from '../src/lib/givenWords';
import { creditOf } from '../src/lib/credit';

const root = resolve('dist-pages');
const action = (page: Page, name: string) => page.locator('#phone [data-do="' + name + '"]:visible').last();
const press = (page: Page, name: string) => action(page, name).click();
// Start with whole levels won.
const winLevels = async (page: Page, count: number) => {
  const won = numberedJourney({}).levels.slice(0, count).flatMap(l => l.puzzles);
  await page.addInitScript(({ key, saved }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(saved));
  }, {
    key: 'jeroglifics-sms-v1:games:es',
    saved: Object.fromEntries(won.map(p => [p.id, {
      puzzleId: p.id, guesses: [buildGuessRecord(p.answer, p)], status: 'won',
      revealedIndices: [], extraHintUsed: false, draft: '', events: [],
    }])),
  });
  return won;
};
// «Letra» picks at random. 0 gives the first missing letter.
const randomIs = (page: Page, value: number) => page.addInitScript(v => { Math.random = () => v; }, value);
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

test('El reto del día recuerda letras y victorias, sin datos ficticios', async ({ page }) => {
  await randomIs(page, 0);
  const puzzle = getPuzzlesByLang('es')[0];
  const word = normalizeToInputLetters(puzzle.answer);
  await page.goto('./');
  await expect(page.locator('.front')).toContainText('0 de 10');
  await expect(page.locator('.today .when')).toHaveText('Hoy');
  await expect(page.locator('.today')).toContainText(puzzle.clue);
  await press(page, 'go:daily');
  await expect(page.locator('.puzzle')).toContainText(puzzle.clue);
  await press(page, 'hint:letter');
  await page.keyboard.type(word.slice(1, 3));
  await page.reload();
  await expect(page.locator('.draftPreview .known')).toHaveText(word[0]);
  await expect(page.locator('.draftPreview')).toHaveText(word.slice(0, 3));
  await expect(page.locator('.answerInput')).toHaveValue(word.slice(1, 3));
  await answer(page, word.slice(3));
  await expect(page.locator('.result')).toBeVisible();
  await page.reload();
  await expect(page.locator('.result')).toContainText(puzzle.answer, { ignoreCase: true });
  await expect(page.locator('.result')).toContainText('El siguiente, mañana a las 8:34');
  await expect(page.locator('.countdown')).toHaveCount(0);
  await press(page, 'back');
  await press(page, 'go:settings');
  await expect(page.locator('.settings a[href$="/privacidad.html"]')).toBeVisible();
  await expect(page.locator('.settings a[href*="clasico"]')).toHaveCount(0);
  await press(page, 'go:stats');
  await expect(page.locator('.streakCount')).toHaveText('1');
  await expect(page.locator('.statsStrip b').first()).toHaveText('1');
  await page.goto('./#win');
  // Its sheet has left the home screen. Settings still leads to it.
  await expect(page.locator('.front')).toBeVisible();
  await expect(page.locator('.today')).toHaveCount(0);
  await press(page, 'go:settings');
  await expect(action(page, 'go:daily')).toContainText(puzzle.answer);
  await press(page, 'go:daily');
  await expect(page.locator('.result .answer')).toHaveText(puzzle.answer);
  await press(page, 'back');
  await expect(page.locator('.settings')).toBeVisible();
  await expect(page.locator('.countdown')).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2026-12-17T07:33:59Z'));
  await page.goto('./#daily');
  await page.reload();
  await expect(page.locator('.result .answer')).toHaveText(puzzle.answer);
  await page.clock.setFixedTime(new Date('2026-12-17T07:34:01Z'));
  await page.reload();
  await expect(page.locator('.puzzle')).toContainText(getPuzzlesByLang('es')[1].clue);
  await expect(page.locator('.answerInput')).toBeVisible();
  await press(page, 'back');
  // Another day: the calendar comes up over the home screen.
  await expect(page.getByRole('dialog')).toContainText('1día seguido');
  await page.keyboard.press('Escape');
  await expect(page.locator('.today')).toContainText(getPuzzlesByLang('es')[1].clue);
  await press(page, 'go:settings');
  await expect(action(page, 'go:daily')).toHaveCount(0);
});

test('Los niveles se desbloquean y el progreso se conserva', async ({ page }) => {
  await page.goto('./#story');
  await expect(page.locator('.levelList .levelTile')).toHaveCount(100);
  await expect(page.locator('.levelTile.locked')).toHaveCount(numberedJourney({}).levels.length - 1);
  expect((await action(page, 'level:0').boundingBox())!.width).toBe(390);
  // Only the level in play is open, with its next puzzle.
  await expect(page.locator('.levelTile .rebus')).toHaveCount(1);
  await expect(page.locator('.levelTile.current .rebus')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Nivel 1 · 0 de 10 resueltos', exact: true })).toBeVisible();
  await expect(page.locator('.story')).not.toContainText('Barcelona');
  await press(page, 'level:1');
  await expect(page.locator('.sheet')).toContainText('8 aciertos');
  await press(page, 'close');
  await press(page, 'level:0');
  await expect(page.getByRole('heading', { name: 'Nivel 1', exact: true })).toBeVisible();
  await expect(page.locator('.levelPage .challenge')).toHaveCount(10);
  await expect(page.locator('.levelPage .challenge .storyIcon')).toHaveCount(10);
  await expect(page.getByRole('button', { name: 'Reto 1', exact: true })).toBeVisible();
  for (const puzzle of numberedJourney({}).levels[0].puzzles) {
    await expect(page.locator('.levelPage')).not.toContainText(puzzle.clue);
  }
  await expect(page.locator('.levelPage')).toContainText('0 de 10 resueltos');
  await press(page, 'slot:0');
  const puzzles = numberedJourney({}).levels[0].puzzles;
  for (let i = 0; i < 8; i++) {
    await expect(page.locator('.puzzle')).toContainText(puzzles[i].clue);
    await answer(page, puzzles[i].answer);
    if (i !== 7) await press(page, 'nextSlot');
  }
  await press(page, 'go:unlocked');
  await expect(page.getByRole('dialog')).toContainText('Nivel 2');
  await press(page, 'level:1');
  await expect(page.locator('.levelPage h1')).toContainText('Nivel 2');
  await page.reload();
  await expect(page.locator('.levelPage h1')).toContainText('Nivel 2');
  await press(page, 'back');
  await press(page, 'level:0');
  // A solved puzzle says its answer. The others say nothing.
  await expect(page.locator('.levelPage .challenge.solved em')).toHaveText(puzzles.slice(0, 8).map(p => p.answer));
  await expect(page.locator('.levelPage .challenge em')).toHaveCount(8);
  await expect(page.locator('.levelPage .challenge.solved')).toHaveCount(8);
  await expect(page.getByRole('button', { name: `Reto 1 · ${puzzles[0].answer} · Resuelto`, exact: true })).toBeVisible();
  await press(page, 'back');
  await press(page, 'back');
  await expect(page.locator('.front')).toContainText('Nivel 2');
  await press(page, 'go:story');
  await press(page, 'level:0');
  await expect(page.locator('.challenge.solved em .icon')).toHaveCount(8);
  // Full colour means solved. The one to play next is as pale as the others.
  const paint = (slot: number) => page.locator(`.challenge[data-do="slot:${slot}"]`).evaluate(n => getComputedStyle(n).backgroundColor);
  expect(await paint(8)).toContain('color(srgb');
  expect(await paint(0)).not.toContain('color(srgb');
  await expect(page.locator('.challenge.now')).toHaveAttribute('data-do', 'slot:8');
  await page.locator('.challenge.now').click();
  await expect(page.locator('.puzzle')).toContainText(puzzles[8].clue);
});

test('Los cinco primeros niveles se juegan seguidos y caben en 320 píxeles', async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 320, height: 640 });
  const levels = numberedJourney({}).levels.slice(0, 5);
  for (const level of levels) {
    await page.goto('./?modo=historia&l=es&nivel=' + level.number + '&j=1');
    for (const [i, puzzle] of level.puzzles.entries()) {
      await expect(page.locator('.gameBar h1')).toHaveText(`Nivel ${level.number} · Reto ${i + 1}`);
      await expect(page.locator('.puzzle')).toContainText(puzzle.clue);
      const drawing = (await page.locator('.puzzle .rebusButton').boundingBox())!;
      expect(drawing.x, puzzle.answer).toBeGreaterThanOrEqual(0);
      expect(drawing.x + drawing.width, puzzle.answer).toBeLessThanOrEqual(320);
      const given = givenLetters(puzzle);
      await page.keyboard.type(Array.from(normalizeToInputLetters(puzzle.answer)).filter((_, n) => !given.includes(n)).join(''));
      await page.keyboard.press('Enter');
      await expect(page.locator('.result.won')).toContainText(puzzle.answer);
      await expect(page.locator('.result')).not.toContainText('creado con');
      await expect(page.locator('.result [data-do="go:source"]')).toHaveCount(puzzle.source ? 1 : 0);
      if (i < level.puzzles.length - 1) await press(page, 'nextSlot');
    }
  }
  await page.goto('./?modo=historia&l=es&nivel=6&j=1');
  await expect(page.locator('.gameBar h1')).toHaveText('Nivel 6 · Reto 1');
});

test('Búsqueda, enlaces internos y versiones independientes en el mismo sitio', async ({ page }) => {
  // A shared link opens its puzzle, solved or not.
  await page.goto('./?reto=es-' + getPuzzlesByLang('es').at(-1)!.number);
  await expect(page.locator('.puzzle')).toContainText(getPuzzlesByLang('es').at(-1)!.clue);
  await page.reload();
  await expect(page.locator('.puzzle')).toContainText(getPuzzlesByLang('es').at(-1)!.clue);
  // A playing card is part of the drawing, without a label's background.
  await page.goto('./?reto=es-378');
  await expect(page.locator('.puzzle .tok.badge').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  // A withdrawn puzzle leads home instead of opening a different one.
  await page.goto('./?reto=es-32');
  await expect(page.locator('.inbox .today')).toBeVisible();
  await page.goto('./propuesta/#win');
  await expect(page.locator('.front')).toContainText('0 de 10');
  await page.goto('./#daily');
  await expect(page.locator('.answerInput')).toBeVisible();
  await page.goto('./clasico/');
  await expect(page.locator('.front')).toContainText('0 de 10');
});

test('Solo hay castellano: los enlaces en catalán van a la portada y se respeta la partida guardada', async ({ page }) => {
  // Someone who had been playing in Catalan keeps that progress for a future version.
  await page.addInitScript(() => {
    localStorage.setItem('jeroglifics-sms-v1:prefs', JSON.stringify({ lang: 'ca', theme: 'dark' }));
    localStorage.setItem('jeroglifics-sms-v1:games:ca', '{"ca-v2-1":{"status":"won"}}');
  });
  for (const link of ['./', './?reto=ca-1', './?modo=historia&l=ca&nivel=1&j=2']) {
    await page.goto(link);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.locator('.today .when')).toHaveText('Hoy');
  }
  await expect(action(page, 'switchLang')).toHaveCount(0);
  await press(page, 'go:settings');
  await expect(page.locator('.settings')).not.toContainText(/Idioma|Català/);
  for (const link of ['#classics', '?libro=5&ficha=1#volume', '?libro=2&ficha=1#practice', '?libro=1#booklet']) {
    await page.goto('./' + link);
    await expect(page.locator('.inbox')).toBeVisible();
    await expect(page.locator('.inbox')).not.toContainText('Clásicos');
    await expect(page.locator('.books, .booklet, .previewCard')).toHaveCount(0);
  }
  expect(await page.evaluate(() => localStorage.getItem('jeroglifics-sms-v1:games:ca'))).toContain('ca-v2-1');
});

test('La PWA funciona sin red tras abrirla una vez', async ({ page, context, browserName, baseURL }) => {
  test.skip(browserName !== 'chromium', 'Playwright expone los service workers en Chromium.');
  await page.goto('./');
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(scope).toBe(baseURL);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  try {
    const response = await page.reload();
    expect(response?.fromServiceWorker()).toBe(true);
    await press(page, 'go:daily');
    await answer(page, getPuzzlesByLang('es')[0].answer);
    await expect(page.locator('.result')).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
});

test('Las reglas y el ejemplo resuelto dejan intacto el reto de Hoy', async ({ page }) => {
  await page.goto('./#guide');
  await expect(page.locator('.guide')).toContainText('PI + RATA = PIRATA');
  await press(page, 'go:daily');
  await expect(page.locator('.gameBar .barTitle')).toHaveText('Hoy');
  await expect(page.getByRole('heading', { name: getPuzzlesByLang('es')[0].clue })).toBeVisible();
  await expect(page.locator('.rebusButton')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.bubble, .avatar, .typing, .thread')).toHaveCount(0);
  await expect(action(page, 'hint:author').locator('small')).toHaveText('Pista');
  await expect(page.locator('.attempts')).toContainText('Intento 1 de 6');
  await press(page, 'go:help');
  await expect(page.locator('.howto')).toContainText('Todo o nada');
  await press(page, 'go:guide');
  await expect(page.locator('.guide')).toBeVisible();
  await press(page, 'back');
  await press(page, 'back');
  await expect(page.locator('.answerInput')).toBeVisible();
});

test('Sin Archivo: los enlaces antiguos llevan a Niveles y los resueltos se vuelven a ver en su nivel', async ({ page }) => {
  const won = await winLevels(page, 1);
  await page.goto('./');
  await expect(action(page, 'go:archive')).toHaveCount(0);
  await expect(page.locator('.today.unread')).toBeVisible();
  await page.goto('./#archive');
  await expect(page.locator('.levelList')).toBeVisible();
  await expect(page.locator('.levelTile.current')).toContainText('Nivel 2');
  await press(page, 'level:0');
  await expect(page.locator('.goBar')).toContainText('Siguiente nivel');
  await press(page, 'slot:0');
  await expect(page.locator('.result .answer')).toHaveText(won[0].answer);
  await expect(page.locator('.answerInput')).toHaveCount(0);
  await press(page, 'back');
  await press(page, 'level:1');
  await expect(page.locator('.levelPage h1')).toHaveText('Nivel 2');
  await page.goto('./');
  await press(page, 'go:daily');
  await press(page, 'back');
  await expect(page.locator('.today.unread')).toHaveCount(0);
});

test('Se excluyen los retos personalizados, incluso por enlace', async ({ page }) => {
  await page.goto('./#create');
  await expect(page.locator('.inbox')).toBeVisible();
  await expect(page.locator('[data-do="go:create"]')).toHaveCount(0);
  await page.goto('./?custom=' + encodeCustomPuzzle({
    l: 'es', c: 'word', q: '¿Con qué miro?', a: 'Ojo', e: 'Un ojo.', au: 'Paco',
    s: { layout: 'row', tokens: [{ kind: 'emoji', content: '👁️' }] },
  }));
  await expect(page.locator('.inbox')).toBeVisible();
  await expect(page.locator('.puzzle')).toHaveCount(0);
  await expect(page.locator('[data-do="go:create"]')).toHaveCount(0);
});

test('Las pantallas se deslizan y no dejan restos al terminar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  const moving = (name: string, cls: string) => page.evaluate(({ name, cls }) => {
    const buttons = document.querySelectorAll<HTMLElement>('#phone [data-do="' + name + '"]');
    buttons[buttons.length - 1].click();
    return !!document.querySelector('.ghost.' + cls);
  }, { name, cls });
  expect(await moving('go:settings', 'out-push')).toBe(true);
  await expect(page.locator('.ghost')).toHaveCount(0);
  expect(await moving('back', 'out-pop')).toBe(true);
  await expect(page.locator('.ghost')).toHaveCount(0);
  // A sheet opens into its screen.
  expect(await moving('go:story', 'out-sheet')).toBe(true);
  await expect(page.locator('.ghost,.moving')).toHaveCount(0);
  await expect(page.locator('.page')).toHaveCount(1);
  expect(await moving('level:1', 'leaving')).toBe(false);
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await moving('close', 'leaving')).toBe(true);
  await expect(page.locator('.veil')).toHaveCount(0);
  await press(page, 'level:0');
  await press(page, 'slot:0');
  await answer(page, numberedJourney({}).levels[0].puzzles[0].answer);
  await expect(page.locator('.page.fresh .result')).toBeVisible();
  expect(await moving('nextSlot', 'out-rise')).toBe(true);
  await expect(page.locator('.answerInput')).toHaveCount(1);
  await expect(page.locator('.answerInput')).toBeFocused();
  // Two puzzles later, the one on screen goes back into its own sheet.
  await expect(page.locator('.ghost')).toHaveCount(0);
  expect(await moving('back', 'out-sheet')).toBe(true);
  // Two quick taps during a transition leave one clean page.
  await page.evaluate(() => {
    for (let i = 0; i < 2; i++) document.querySelector<HTMLElement>('#phone .page:not(.ghost) [data-do="back"]')!.click();
  });
  await expect(page.locator('.page')).toHaveCount(1);
  await expect(page.locator('.inbox')).toBeVisible();
  await expect(page.locator('.page')).not.toHaveClass(/in-/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // WebKit refreshes existing media queries on the next frame.
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  expect(await moving('go:story', 'out-sheet')).toBe(false);
});

test('Deslizar a la derecha vuelve atrás y hacia abajo cierra un panel', async ({ page, context, browserName }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  const cdp = browserName === 'chromium' ? await context.newCDPSession(page) : null;
  const touch = async (kind: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) => {
    if (cdp) {
      await cdp.send('Input.dispatchTouchEvent', { type: kind, touchPoints: kind === 'touchEnd' ? [] : [{ x, y }] });
      return;
    }
    await page.evaluate(({ kind, x, y }) => {
      const w = window as unknown as { held?: Element };
      if (kind === 'touchStart') w.held = document.elementFromPoint(x, y)!;
      const event = new Event(kind.toLowerCase(), { bubbles: true, cancelable: true });
      const point = { clientX: x, clientY: y };
      Object.assign(event, { touches: kind === 'touchEnd' ? [] : [point], changedTouches: [point] });
      w.held!.dispatchEvent(event);
    }, { kind, x, y });
  };
  const drag = async (from: number[], to: number[], lift = true) => {
    await touch('touchStart', from[0], from[1]);
    for (let i = 1; i <= 8; i++) {
      await touch('touchMove', from[0] + (to[0] - from[0]) * i / 8, from[1] + (to[1] - from[1]) * i / 8);
      await page.waitForTimeout(16);
    }
    if (lift) await touch('touchEnd', to[0], to[1]);
  };
  const settled = async (view: string) => {
    await expect(page.locator('.ghost')).toHaveCount(0);
    await expect(page.locator('.page')).toHaveCount(1);
    await expect(page.locator('#phone')).toHaveAttribute('data-view', view);
  };
  // Nothing lies behind the home screen.
  await drag([60, 500], [340, 500]);
  await settled('inbox');
  await press(page, 'go:story');
  await settled('story');
  await press(page, 'level:0');
  await settled('level');
  await press(page, 'slot:2');
  await settled('mission');
  await expect(page.locator('.answerInput')).toBeFocused();
  await page.keyboard.type('a');
  // The previous screen is visible underneath, and a short drag changes nothing.
  await drag([60, 300], [150, 304], false);
  await expect(page.locator('.page.under.levelPage')).toHaveCount(1);
  await page.waitForTimeout(120);
  await touch('touchEnd', 150, 304);
  await settled('mission');
  await expect(page.locator('.answerInput')).toHaveValue('a');
  await expect(page.locator('.answerInput')).toBeFocused();
  // A vertical drag never goes back.
  await drag([60, 500], [90, 300]);
  await settled('mission');
  // In a browser tab the very edge is left to the browser's own gesture.
  await drag([10, 300], [330, 310]);
  await settled('mission');
  await drag([40, 300], [350, 310]);
  await settled('level');
  await expect(page.locator('.challenge')).toHaveCount(10);
  await press(page, 'slot:3');
  await settled('mission');
  await press(page, 'back');
  await settled('level');
  await press(page, 'slot:3');
  await settled('mission');
  await press(page, 'go:puzzleArt');
  await page.waitForTimeout(400);
  const sheet = (await page.getByRole('dialog').boundingBox())!;
  await drag([200, sheet.y + 30], [200, sheet.y + 40]);
  await expect(page.getByRole('dialog')).toBeVisible();
  await drag([200, sheet.y + 30], [200, sheet.y + 230]);
  await expect(page.locator('.veil')).toHaveCount(0);
  await expect(page.locator('.gameBar h1')).toContainText('Reto 4');
  await expect(page.locator('.answerInput')).toBeFocused();
  await drag([60, 300], [340, 300]);
  await settled('level');
  await drag([60, 300], [340, 300]);
  await settled('story');
  await drag([60, 300], [340, 300]);
  await settled('inbox');
});

test('Pista, letra y resolver están a un toque, sin paneles ni perder el teclado', async ({ page }) => {
  await randomIs(page, 0);
  await page.goto('./?modo=historia&l=es&nivel=1&j=3');
  const puzzle = numberedJourney({}).levels[0].puzzles[2];
  const word = normalizeToInputLetters(puzzle.answer);
  const input = page.locator('.answerInput');
  await expect(page.locator('.shortcuts .tool small')).toHaveText(['Pista', 'Letra', 'Resolver']);
  await input.tap();
  await page.keyboard.type(word.slice(0, 2));
  await action(page, 'hint:letter').tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.draftPreview .known')).toHaveText(word[0]);
  await expect(input).toBeFocused();
  await expect(input).toHaveValue(word.slice(1, 2).toLowerCase());
  await expect(action(page, 'hint:letter').locator('.toolIcon i')).toHaveText('2');
  await page.keyboard.type(word[2]);
  await expect(page.locator('.draftPreview')).toHaveText(word.slice(0, 3));
  await action(page, 'hint:author').tap();
  // The revealed letter is in its box: only the clue takes up room.
  await expect(page.locator('.board .hintNote')).toHaveCount(1);
  await expect(input).toBeFocused();
  // Two more, one under the other. On the web they are free.
  await expect(action(page, 'hint:author').locator('.toolIcon i')).toHaveText('2');
  await action(page, 'hint:author').tap();
  await action(page, 'hint:author').tap();
  await expect(page.locator('.board .hintNote')).toHaveText(hintsOf(puzzle));
  await expect(page.locator('.board .hintNote').last()).toBeInViewport({ ratio: 1 });
  await expect(action(page, 'hint:author')).toBeDisabled();
  await expect(input).toBeFocused();
  await action(page, 'hint:letter').tap();
  await action(page, 'hint:letter').tap();
  await expect(action(page, 'hint:letter')).toBeDisabled();
  await page.waitForTimeout(600);
  await page.locator('.page:not(.ghost) .nextSheet').tap();
  await expect(page.locator('.gameBar h1')).toContainText('Reto 4');
  await expect(input).toBeFocused();
});

test('En un iPhone SE con el teclado, las tres pistas no tapan el dibujo', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('./?modo=historia&l=es&nivel=1&j=3');
  for (let i = 0; i < 3; i++) await press(page, 'hint:author');
  await expect(page.locator('.hintNote')).toHaveCount(3);
  await expect(page.locator('.hintNote:visible')).toHaveCount(3);
  await page.evaluate(() => window.dispatchEvent(Object.assign(new Event('nativeKeyboard'), { height: 260, duration: 0 })));
  await expect(page.locator('.hintNote:visible')).toHaveCount(1);
  await expect(page.locator('.rebus.hero')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.hintNote').last()).toBeInViewport({ ratio: 1 });
});

test('«Letra» destapa cualquier casilla y se puede escribir la palabra entera', async ({ page }) => {
  await randomIs(page, 0.45);
  await page.goto('./?modo=historia&l=es&nivel=1&j=3');
  const puzzle = numberedJourney({}).levels[0].puzzles[2];
  const word = normalizeToInputLetters(puzzle.answer);
  const known = page.locator('.draftPreview .known'), input = page.locator('.answerInput');
  await input.tap();
  await action(page, 'hint:letter').tap();
  await expect(known).toHaveText(word[4]);
  // The revealed letter is already in its box: typing it again changes nothing.
  await page.keyboard.type(word);
  await expect(page.locator('.draftPreview')).toHaveText(word);
  await expect(input).toHaveValue(new RegExp('^' + word.slice(0, 4) + word.slice(5) + '$', 'i'));
  await page.keyboard.press('Enter');
  await expect(page.locator('.result.won')).toBeVisible();

  // Every box can come up.
  const seen = new Set<number>();
  for (let i = 0; i < word.length; i++) {
    const spot = (i + 0.5) / word.length;
    await page.evaluate(() => localStorage.clear());
    await page.goto('./?modo=historia&l=es&nivel=1&j=3');
    await page.evaluate(v => { Math.random = () => v; }, spot);
    await action(page, 'hint:letter').tap();
    seen.add(await page.locator('.draftPreview span span').evaluateAll(all => all.findIndex(c => c.classList.contains('known'))));
  }
  expect(seen.size).toBe(word.length);
});

test('El campo se coloca con el aviso del teclado de iOS', async ({ page }) => {
  await page.goto('./');
  await press(page, 'go:daily');
  const keyboard = (height: number) => page.evaluate(height =>
    window.dispatchEvent(Object.assign(new Event('nativeKeyboard'), { height, duration: 250 })), height);
  const bottom = () => page.locator('#phone').evaluate(n => Math.round(n.getBoundingClientRect().bottom));
  await keyboard(336);
  expect(await bottom()).toBe(844 - 336);
  await expect(page.locator('.answerInput')).toBeInViewport();
  await keyboard(0);
  expect(await bottom()).toBe(844);
});

test('Las hojas no dejan ver la pantalla anterior cuando terminan de moverse', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    const w = window as unknown as { flashes: number };
    w.flashes = 0;
    const look = () => {
      // An old screen that is still there when nothing moves is a flash.
      const phone = document.querySelector('#phone')!;
      if (phone.querySelector('.ghost') && !phone.getAnimations({ subtree: true }).length) w.flashes++;
      requestAnimationFrame(look);
    };
    look();
  });
  for (const name of ['go:cine', 'room:0', 'back', 'back', 'go:story', 'level:0', 'slot:2', 'back', 'back', 'back', 'go:daily', 'back']) {
    await page.locator(`.page:not(.ghost) [data-do="${name}"]`).first().click();
    await page.waitForTimeout(650);
    await expect(page.locator('.ghost, .moving')).toHaveCount(0);
  }
  expect(await page.evaluate(() => (window as unknown as { flashes: number }).flashes)).toBe(0);
});

test('Las hojas acaban justo donde empieza la pantalla: ni el dibujo ni el título saltan', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    const w = window as unknown as { seen: { drawing?: number[]; title?: number[] } };
    w.seen = {};
    const middle = (el: Element) => { const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return b.top + b.height / 2; };
    const look = () => {
      const phone = document.querySelector('#phone')!;
      const [real, copy] = phone.querySelectorAll('.game:not(.ghost) .rebus.hero');
      if (copy) w.seen.drawing = [middle(copy), middle(real)];
      const titles = [...phone.querySelectorAll('.cineSheet strong')].map(n => n.getBoundingClientRect().height);
      if (titles.length > 1) w.seen.title = titles;
      requestAnimationFrame(look);
    };
    look();
  });
  const seen = () => page.evaluate(() => (window as unknown as { seen: { drawing?: number[]; title?: number[] } }).seen);
  await page.locator('.front .goOn').click();
  await page.waitForTimeout(700);
  const [copy, real] = (await seen()).drawing!;
  expect(Math.abs(copy - real)).toBeLessThan(12);
  await press(page, 'back');
  await page.waitForTimeout(700);
  await press(page, 'go:cine');
  await page.waitForTimeout(700);
  await press(page, 'back');
  await page.waitForTimeout(700);
  const sizes = (await seen()).title!;
  expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThan(1);
});

test('La portada se arrastra: encoge el nivel y crecen los niveles, Cine y Hoy', async ({ page }) => {
  await page.goto('./');
  const pull = (by: number) => page.evaluate(by => {
    const target = document.querySelector('.deck')!;
    const send = (type: string, y: number) => {
      const touch = { identifier: 1, target, clientX: 190, clientY: y };
      target.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: type === 'touchend' ? [] : [touch], changedTouches: [touch] }));
    };
    send('touchstart', 400);
    for (let i = 1; i <= 8; i++) send('touchmove', 400 + by * i / 8);
    send('touchend', 400 + by);
  }, by);
  const top = (name: string) => page.locator('.deck > ' + name).evaluate(n => Math.round(n.getBoundingClientRect().top));
  const height = page.viewportSize()!.height, start = await top('.front');
  await expect(page.locator('.allSheet .goOn')).toBeHidden();
  await pull(260);
  await expect(page.locator('.allSheet .goOn')).toBeVisible();
  await expect(page.locator('.cineSheet .goOn')).toBeHidden();
  expect(await top('.front')).toBeGreaterThan(height - 120);
  // The title grows without leaving its margins.
  expect(await page.locator('.allSheet strong').evaluate(n => {
    const line = document.createRange();
    line.selectNodeContents(n);
    return line.getBoundingClientRect().right - n.closest('.allSheet')!.getBoundingClientRect().right;
  })).toBeLessThan(-14);
  await pull(260);
  await expect(page.locator('.cineSheet .goOn')).toBeVisible();
  expect(await top('.allSheet')).toBeGreaterThan(height - 220);
  await pull(260);
  await expect(page.locator('.today .goOn')).toBeVisible();
  expect(await top('.cineSheet')).toBeGreaterThan(height - 320);
  // A small pull is not enough to change, and there is nothing beyond the last one.
  await pull(40);
  await expect(page.locator('.today .goOn')).toBeVisible();
  await pull(-300);
  await expect(page.locator('.today .goOn')).toBeHidden();
  // The one that is open is still there on the way back from it.
  await press(page, 'go:cine');
  await press(page, 'back');
  await expect(page.locator('.cineSheet .goOn')).toBeVisible();
  // Down at the edge, the level only comes back up.
  await page.locator('.front').click({ position: { x: 60, y: 30 } });
  await expect(page.locator('.inbox')).toBeVisible();
  expect(await top('.front')).toBe(start);
  await page.locator('.front .goOn').click();
  await expect(page.locator('.game')).toBeVisible();
});

test('Un reto se abre ya en su sitio, con el teclado subiendo a la vez', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'webkit', { configurable: true, value: { messageHandlers: { bridge: { postMessage() {} } } } });
    (window as unknown as Record<string, unknown>).Capacitor = {
      PluginHeaders: [{ name: 'GameStore', methods: ['load', 'save'].map(name => ({ name, rtype: 'promise' })) }],
      nativePromise: async (_: string, method: string) => method === 'load' ? { saves: {} } : {},
    };
    // The phone says how tall the keyboard is a moment after the field has the focus.
    let up = false;
    const tell = (height: number) => dispatchEvent(Object.assign(new Event('nativeKeyboard'), { height, duration: 250 }));
    addEventListener('focusin', e => { if ((e.target as Element).matches('.answerInput') && !up) { up = true; setTimeout(() => tell(291), 60); } });
    setInterval(() => { if (up && !document.querySelector('.answerInput:focus')) { up = false; tell(0); } }, 30);
  });
  await page.goto('./');
  await expect(page.locator('.front')).toBeVisible();
  await page.waitForTimeout(1500);
  const open = (name: string) => page.evaluate(async name => {
    (document.querySelector(`.page:not(.ghost) [data-do="${name}"]`) as HTMLElement).click();
    // Where the layout puts things, apart from the way each of them comes in.
    const spots = () => ['.clue', '.rebusButton', '.composer'].map(s => {
      let top = 0;
      for (let el = document.querySelector<HTMLElement>('.page:not(.ghost) ' + s); el && !el.matches('.page'); el = el.offsetParent as HTMLElement) top += el.offsetTop;
      return top;
    });
    const seen: string[] = [], sizes: number[] = [];
    for (const start = performance.now(); performance.now() - start < 1300;) {
      seen.push(JSON.stringify(spots()));
      sizes.push(Math.round(document.querySelector('.page:not(.ghost)')!.getBoundingClientRect().bottom));
      await new Promise(requestAnimationFrame);
    }
    return { seen: [...new Set(seen)], sizes, composer: document.querySelector('.composer')!.getBoundingClientRect().bottom };
  }, name);
  const check = async (name: string) => {
    const { seen, sizes, composer } = await open(name);
    expect(seen, name).toHaveLength(1);
    expect(composer).toBeLessThanOrEqual(844 - 291);
    // On its way there is never a gap between the page and the edge of the screen.
    expect(sizes.slice(0, 20).every(bottom => bottom >= 843)).toBe(true);
    await expect(page.locator('.answerInput')).toBeFocused();
    await expect(page.locator('.ghost')).toHaveCount(0);
    await expect(page.locator('body')).not.toHaveClass(/reaching/);
  };
  await check('go:daily');
  await press(page, 'back');
  await page.waitForTimeout(700);
  await press(page, 'go:story');
  await page.waitForTimeout(700);
  await press(page, 'level:0');
  await page.waitForTimeout(700);
  await check('slot:2');
  await answer(page, numberedJourney({}).levels[0].puzzles[2].answer);
  await page.waitForTimeout(900);
  await check('nextSlot');
});

test('Deslizar hacia arriba pasa al siguiente y hacia abajo vuelve al anterior, resuelto o no', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const [first, second] = numberedJourney({}).levels[0].puzzles;
  await page.goto('./');
  await press(page, 'go:story');
  await press(page, 'level:0');
  await press(page, 'slot:0');
  const pull = (dx: number, dy: number, lift = true) => page.evaluate(async ({ dx, dy, lift }) => {
    const target = document.querySelector('.page:not(.ghost) .scroll')!.firstElementChild!;
    const send = (type: string, x: number, y: number) => {
      const touch = { identifier: 1, target, clientX: x, clientY: y };
      target.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: type === 'touchend' ? [] : [touch], changedTouches: [touch] }));
    };
    send('touchstart', 60, 300);
    for (let i = 1; i <= 8; i++) { send('touchmove', 60 + dx * i / 8, 300 + dy * i / 8); await new Promise(r => setTimeout(r, 16)); }
    // A finger that has stopped: only the distance counts.
    await new Promise(r => setTimeout(r, 120));
    if (lift) send('touchend', 60 + dx, 300 + dy);
  }, { dx, dy, lift });
  const clue = page.locator('.page:not(.ghost) .clue');
  await expect(clue).toContainText(first.clue);
  // Before it is solved too, both ways. The first one has nothing before it.
  await page.waitForTimeout(700);
  await pull(0, 280);
  await page.waitForTimeout(700);
  await expect(clue).toContainText(first.clue);
  await pull(0, -300);
  await expect(clue).toContainText(second.clue);
  await expect(page.locator('.page')).toHaveCount(1);
  // A short pull down comes back.
  await pull(0, 50);
  await page.waitForTimeout(700);
  await expect(clue).toContainText(second.clue);
  await pull(0, 280);
  await expect(clue).toContainText(first.clue);
  await expect(page.locator('.page')).toHaveCount(1);
  await page.waitForTimeout(700);
  await answer(page, first.answer);
  const sheet = page.locator('.page:not(.ghost) .nextSheet');
  await expect(sheet).toBeVisible();
  await page.waitForTimeout(900);
  const rest = (await sheet.boundingBox())!.y;
  // The sheet goes with the finger, and a short pull leaves it where it was.
  await pull(0, -90, false);
  const lifted = (await sheet.boundingBox())!.y;
  expect(rest - lifted).toBeGreaterThan(60);
  expect(rest - lifted).toBeLessThan(91);
  // Only the sheet has its colour: nothing is painted behind the answer.
  expect(await page.locator('.page:not(.ghost) .scroll').evaluate(n => getComputedStyle(n).backgroundImage)).toBe('none');
  await pull(0, -60);
  await expect(page.locator('.nextSheet.lifted')).toHaveCount(0);
  await expect(page.locator('.result')).toBeVisible();
  expect(Math.abs((await sheet.boundingBox())!.y - rest)).toBeLessThan(1);
  await pull(0, -300);
  await expect(clue).toContainText(second.clue);
  await expect(page.locator('.page')).toHaveCount(1);
  await expect(page.locator('.answerInput')).toBeFocused();
  // Tapping it still works, and so does going back by swiping to the right.
  await answer(page, second.answer);
  await page.waitForTimeout(900);
  await sheet.click();
  await expect(page.locator('.result')).toHaveCount(0);
  await expect(clue).not.toContainText(second.clue);
});

test('La hoja de todos los niveles lleva a la lista y nunca se confunde con el nivel', async ({ page }) => {
  await page.goto('./');
  const names = await page.locator('.pile > *').evaluateAll(all => all.map(n => n.className.split(' ')[1] ?? n.className));
  expect(names).toEqual(['today', 'cineSheet', 'allSheet', 'front']);
  const sheet = page.locator('.allSheet'), tone = (name: string) => page.locator(name).evaluate(n => getComputedStyle(n).backgroundColor);
  await expect(sheet).toContainText('Vas por el 1 de 100');
  await expect(sheet.locator('.sample > *')).toHaveCount(5);
  const blue = await tone('.allSheet');
  await press(page, 'go:story');
  await expect(page.locator('.levelTile.current')).toBeInViewport();
  await press(page, 'back');
  // The second puzzle is blue too: the sheet changes its colour while that lasts.
  const [first] = numberedJourney({}).levels[0].puzzles;
  await page.evaluate(([id, game]) => localStorage.setItem('jeroglifics-sms-v1:games:es', JSON.stringify({ [id as string]: game })),
    [first.id, { puzzleId: first.id, guesses: [buildGuessRecord(first.answer, first)], status: 'won', revealedIndices: [], extraHintUsed: false, draft: '', events: [] }] as const);
  await page.reload();
  await expect(page.locator('.front')).toContainText('1 de 10');
  expect(await tone('.allSheet')).not.toBe(blue);
  expect(await tone('.allSheet')).not.toBe(await tone('.front'));
});

test('La pregunta y el dibujo acompañan al teclado sin saltos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  await press(page, 'go:daily');
  await page.waitForTimeout(700);
  const jumps = await page.evaluate(() => {
    const tops = () => ['.clue', '.rebus.hero', '.foot'].map(name => document.querySelector('.game ' + name)!.getBoundingClientRect().top);
    const before = tops();
    window.dispatchEvent(Object.assign(new Event('nativeKeyboard'), { height: 336, duration: 250 }));
    for (const a of document.getAnimations()) { a.pause(); a.currentTime = 0; }
    return tops().map((top, i) => Math.abs(top - before[i]));
  });
  expect(jumps[0]).toBeLessThan(2);
  // The drawing changes its box as well as its size: only its middle stays exactly in place.
  expect(jumps[1]).toBeLessThan(60);
  expect(jumps[2]).toBeLessThan(2);
});

test('Es todo o nada: un fallo vacía las casillas y no se queda escrito en la pantalla', async ({ page }) => {
  await page.goto('./#daily');
  const input = page.getByRole('textbox', { name: /Respuesta/ });
  await input.fill('Marinos');
  await input.press('Enter');
  await expect(input).toHaveValue('');
  // Only a screen reader is told what it was.
  await expect(page.locator('.board > *')).toHaveText(['No es: Marinos']);
  await expect(page.locator('.board > *')).toHaveClass('sr');
  expect(await page.locator('.board').evaluate(n => n.getBoundingClientRect().height)).toBe(0);
  // One plain piece of text: no letter is marked, by colour or by class.
  await expect(page.locator('.game').locator('.correct, .present, .absent')).toHaveCount(0);
  await expect(page.locator('.composer')).toHaveClass(/shake/);
  await expect(page.locator('.attempts')).toContainText('Intento 2 de 6');
  await input.fill('Entre');
  await press(page, 'back');
  await expect(page.locator('.today')).toContainText('Hoy, intento 2 de 6');
  await press(page, 'go:daily');
  await expect(input).toHaveValue('Entre');
  await expect(page.locator('.board .sr')).toHaveText(['No es: Marinos']);
  await expect(page.locator('.composer .send')).toBeHidden();
  await input.fill(getPuzzlesByLang('es')[0].answer);
  // With every box full, checking takes the place of the helps.
  await expect(page.locator('.shortcuts .tool').first()).toBeHidden();
  await page.locator('.composer .send').tap();
  await expect(page.locator('.result')).toBeVisible();
  await expect(page.locator('.result .answer')).toHaveText(getPuzzlesByLang('es')[0].answer);
  // Playing is all there is: nothing to share, and a way to say that something is wrong.
  await expect(action(page, 'go:share')).toHaveCount(0);
  await expect(page.getByRole('link', { name: '¿Algo raro en este reto?' })).toHaveAttribute('href', new RegExp('^mailto:.+subject=Reto%20' + getPuzzlesByLang('es')[0].number + '%3A'));
});

test('En una respuesta larga, un fallo deja lo escrito y devuelve las ayudas', async ({ page }) => {
  const levels = numberedJourney({}).levels;
  const long = (p: { answer: string }) => normalizeToInputLetters(p.answer).length > 15;
  const level = levels.find(l => l.puzzles.some(long))!;
  await winLevels(page, level.number - 1);
  await page.goto('./?modo=historia&l=es&nivel=' + level.number + '&j=' + (level.puzzles.findIndex(long) + 1));
  const input = page.getByRole('textbox', { name: /Respuesta/ }), send = page.locator('.composer .send'), help = page.locator('.shortcuts .tool');
  await input.fill(level.puzzles.find(long)!.answer);
  await input.press('Backspace');
  await page.keyboard.insertText('X');
  await expect(send).toBeVisible();
  const wrong = await input.inputValue();
  await send.tap();
  await expect(page.locator('.composer')).toHaveClass(/shake/);
  await expect(input).toHaveValue(wrong);
  // Checking the same again leads nowhere: the helps are what is of use now.
  await expect(send).toBeHidden();
  await expect(help).toHaveCount(3);
  for (const one of await help.all()) await expect(one).toBeVisible();
  // One letter changed and it can be checked again. Back to the one that failed, and it cannot.
  await input.press('Backspace');
  await page.keyboard.insertText('W');
  await expect(send).toBeVisible();
  await input.press('Backspace');
  await page.keyboard.insertText('X');
  await expect(send).toBeHidden();
  await page.reload();
  await expect(input).toHaveValue(wrong);
  await expect(send).toBeHidden();
  // A letter uncovered with every box full takes its place, and the rest stay where they were.
  await page.locator('[data-do="hint:letter"]').tap();
  await expect(page.locator('.draftPreview .known:not(.given)')).toHaveCount(1);
  await expect(page.locator('.draftPreview .blank')).toHaveCount(0);
});

test('El reto usa el teclado nativo, conserva el cursor y permite corregir y enviar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  await action(page, 'go:daily').tap();
  const input = page.getByRole('textbox', { name: /Respuesta/ });
  await expect(page.locator('.keyboard, .keyRow, [data-do^="key:"]')).toHaveCount(0);
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('inputmode', 'text');
  await expect(input).toHaveAttribute('enterkeyhint', 'send');
  await expect(input).toHaveAttribute('lang', 'es');
  await expect(input).toHaveCSS('font-size', '17px');
  await input.fill('Entre');
  await input.press('ArrowLeft');
  await expect(page.locator('.draftPreview .activeCell')).toHaveText('E');
  await input.press('Backspace');
  await expect(input).toHaveValue('Ente');
  await expect(page.locator('.draftPreview .got')).toHaveCount(4);
  await page.keyboard.insertText('r');
  await expect(input).toHaveValue('Entre');
  await press(page, 'go:puzzleArt');
  await press(page, 'close');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('Entre');
  await input.selectText();
  await expect(page.locator('.draftPreview .selectedCell')).toHaveCount(5);
  await page.keyboard.insertText('Marinos');
  await expect(page.locator('.draftPreview .got')).toHaveCount(7);
  const field = await input.elementHandle();
  await page.locator('.composer .send').tap();
  await expect(page.locator('.board .sr')).toContainText('Marinos');
  await expect(input).toBeFocused();
  await page.keyboard.insertText('Árbol');
  await input.press('ArrowLeft');
  await expect(input).toHaveValue('Árbol');
  expect(await field!.evaluate(el => el === document.activeElement && (el as HTMLInputElement).selectionStart)).toBe(4);
  await input.fill(getPuzzlesByLang('es')[0].answer);
  await input.press('Enter');
  await expect(page.locator('.result')).toBeVisible();
  await expect(input).toHaveCount(0);
});

test('El fondo cubre la pantalla y el campo sigue el teclado al abrirse, girar y cerrar', async ({ page, context, browserName }) => {
  // Emulate iOS reporting a shorter visual viewport, with the layout viewport
  // unchanged. The keyboard's size and the indicator inset are independent.
  const visual = async (height: number, top: number, event = 'resize') => {
    await page.evaluate(({ height, top, event }) => {
      Object.defineProperty(visualViewport, 'height', { configurable: true, value: height });
      Object.defineProperty(visualViewport, 'offsetTop', { configurable: true, value: top });
      visualViewport!.dispatchEvent(new Event(event));
    }, { height, top, event });
  };
  const cdp = browserName === 'chromium' ? await context.newCDPSession(page) : null;
  const safeArea = async (top: number, bottom: number) => {
    if (cdp) return cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom } });
    await page.evaluate(({ top, bottom }) => {
      document.documentElement.style.setProperty('--safe-top', top + 'px');
      document.documentElement.style.setProperty('--safe-bottom', bottom + 'px');
    }, { top, bottom });
  };
  const bounds = (selector: string) => page.locator(selector).evaluate(node => {
    const { top, bottom, width } = node.getBoundingClientRect();
    return [top, bottom, width].map(Math.round);
  });
  const canvas = () => page.evaluate(() =>
    ['html', 'body', '#layout', '#stage', '#phone'].map(s => getComputedStyle(document.querySelector(s)!).backgroundColor),
  );
  const input = page.locator('.answerInput');
  await page.goto('./');
  await expect(page.locator('meta[name=viewport]')).toHaveAttribute('content', /viewport-fit=cover/);
  await expect(page.locator('meta[name=apple-mobile-web-app-status-bar-style]')).toHaveAttribute('content', 'black-translucent');
  await expect(page.locator('meta[name=apple-mobile-web-app-capable]')).toHaveAttribute('content', 'yes');
  await safeArea(59, 34);
  await visual(810, 0);
  await expect.poll(() => bounds('#phone')).toEqual([0, 844, 390]);
  expect(await canvas()).toEqual(Array(5).fill('rgb(255, 255, 255)'));
  await action(page, 'go:daily').tap();
  await expect(input).toBeFocused();
  await expect.poll(canvas).toEqual(Array(5).fill('rgb(255, 143, 112)'));
  const checkEditor = async (bottom: number, inset: number) => {
    const field = (await bounds('.answerInput'))[1];
    const hint = (await bounds('.shortcuts [data-do="hint:author"]'))[1];
    expect(field).toBeLessThan(hint);
    expect(hint).toBeLessThanOrEqual(bottom - inset);
    expect((await bounds('.answerInput'))[0]).toBeGreaterThanOrEqual((await bounds('.gameBar'))[1]);
  };
  await checkEditor(844, 34);
  await input.tap();
  await expect(input).toBeFocused();
  await visual(460, 0);
  await expect.poll(() => bounds('#phone')).toEqual([0, 460, 390]);
  await visual(460, 20, 'scroll');
  await expect.poll(() => bounds('#phone')).toEqual([20, 480, 390]);
  await checkEditor(480, 0);
  await input.fill('Entre');
  await action(page, 'hint:letter').tap();
  await expect(input).toBeFocused();
  await expect.poll(() => bounds('#phone')).toEqual([20, 480, 390]);
  await input.blur();
  await expect.poll(() => bounds('#phone')).toEqual([0, 844, 390]);
  await visual(810, 0);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(canvas).toEqual(Array(5).fill('rgb(255, 143, 112)'));
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', 'rgb(255, 143, 112)');
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
  await input.tap();
  await visual(460, 20);
  await expect.poll(() => bounds('#phone')).toEqual([20, 480, 390]);
  await checkEditor(480, 0);
  await expect(page.locator('.game .foot')).toHaveCSS('background-color', 'rgb(255, 143, 112)');
  await expect.poll(canvas).toEqual(Array(5).fill('rgb(255, 143, 112)'));
  await input.blur();
  await visual(810, 0);
  await expect.poll(() => bounds('#phone')).toEqual([0, 844, 390]);
  await page.setViewportSize({ width: 844, height: 390 });
  await safeArea(0, 21);
  await visual(369, 0);
  await expect.poll(() => bounds('#phone')).toEqual([0, 390, 844]);
  await input.scrollIntoViewIfNeeded();
  await checkEditor(390, 21);
  await input.tap();
  await visual(175, 0);
  await expect.poll(() => bounds('#phone')).toEqual([0, 175, 844]);
  await checkEditor(175, 0);
  await visual(369, 0);
  await expect.poll(() => bounds('#phone')).toEqual([0, 390, 844]);
  await input.scrollIntoViewIfNeeded();
  await checkEditor(390, 21);
  expect(await page.evaluate(() => document.scrollingElement!.scrollHeight)).toBe(390);
});

test('Una frase larga conserva palabras enteras y letras legibles en una pantalla de 320 px', async ({ page }) => {
  const puzzle = getPuzzlesByLang('es').reduce((a, b) => a.answer.length > b.answer.length ? a : b);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./?reto=es-' + puzzle.number);
  await page.locator('.answerInput').fill('x'.repeat(missing(puzzle.answer).length));
  await page.locator('.composer .send').tap();
  // Typed without spaces, a screen reader hears the miss with the words of the answer.
  const lengths = puzzle.answer.split(/\s+/).map(w => normalizeToInputLetters(w).length).filter(Boolean);
  const miss = page.locator('.board .sr');
  await expect(miss).toContainText(new RegExp('^No es: ' + lengths.map(n => `[a-z]{${n}}`).join(' ') + '$', 'i'));
  const words = page.locator('.draftPreview .slotWord');
  await expect(words).toHaveCount(lengths.length);
  const layout = await words.evaluateAll(nodes => nodes.map(node => {
    const r = node.getBoundingClientRect();
    const letters = Array.from(node.children, n => n.getBoundingClientRect());
    // Words already in place are plain text: narrower, but never broken in two.
    const least = node.querySelector('.given') ? 11 : 15;
    return {
      y: r.top, visible: r.left >= 0 && r.right <= innerWidth,
      legible: letters.every(l => l.width >= least && l.top === letters[0].top),
    };
  }));
  expect(new Set(layout.map(word => word.y)).size).toBeGreaterThan(1);
  expect(layout.every(word => word.visible && word.legible)).toBe(true);
});

test('En una frase larga las palabras pequeñas ya están escritas y solo se teclea el resto', async ({ page }) => {
  await randomIs(page, 0);
  // «En la cárcel y en la cama se conocen los amigos»
  await page.goto('./?reto=es-980');
  const input = page.getByRole('textbox', { name: /Ya están: en, la, y, en, la, se, los/ });
  const board = page.locator('.draftPreview');
  await expect(board).toHaveText('ENLAYENLASELOS');
  await input.tap();
  await page.keyboard.type('carcelcama');
  await expect(board).toHaveText('ENLACARCELYENLACAMASELOS');
  await expect(page.locator('.composer .send')).not.toHaveClass(/ready/);
  await action(page, 'hint:letter').tap();
  await expect(board).toHaveText('ENLACARCELYENLACAMASELOS');
  await expect(page.locator('.draftPreview .known:not(.given)')).toHaveText('C');
  await page.keyboard.type('hablanxpiedra');
  await page.keyboard.press('Enter');
  await expect(page.locator('.board .sr').last()).toHaveText('No es: En la carcel y en la cama se hablanx los piedra');
  // Pasting the whole sentence works as well.
  await input.fill('En la cárcel y en la cama se conocen los amigos');
  await expect(page.locator('.composer .send')).toHaveClass(/ready/);
  await page.keyboard.press('Enter');
  await expect(page.locator('.result.won')).toBeVisible();
});

test('En una respuesta corta también están, y quien las escribe otra vez no se equivoca', async ({ page }) => {
  const level = numberedJourney({}).levels.find(l => l.puzzles.some(p => p.answer === 'Pagar el pato'))!;
  await winLevels(page, level.number - 1);
  await page.goto('./?modo=historia&l=es&nivel=' + level.number + '&j=' + (level.puzzles.findIndex(p => p.answer === 'Pagar el pato') + 1));
  const board = page.locator('.draftPreview');
  await expect(board).toHaveText('EL');
  await page.locator('.answerInput').tap();
  await page.keyboard.type('pagar el ');
  await expect(board).toHaveText('PAGAREL');
  await expect(page.locator('.answerInput')).toHaveValue('pagar ');
  await page.keyboard.type('pato');
  await expect(board).toHaveText('PAGARELPATO');
  // Without spaces it falls into place as soon as it no longer fits.
  await page.locator('.answerInput').fill('');
  await page.keyboard.type('pagarelpato');
  await expect(board).toHaveText('PAGARELPATO');
  await page.keyboard.press('Enter');
  await expect(page.locator('.result.won')).toBeVisible();
});

test('El martillo se lee en la partida y el dibujo se puede ampliar sin perder el borrador', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const levels = numberedJourney({}).levels;
  const hammer = levels.flatMap(l => l.puzzles).find(p => p.answer === 'Clavar los ojos')!;
  await winLevels(page, hammer.story!.level - 1);
  await page.goto('./?modo=historia&l=es&nivel=' + hammer.story!.level);
  const preview = action(page, 'slot:' + (hammer.story!.slot - 1));
  await expect(preview.locator('.storyIcon .emoji .g')).toHaveText(['🔨', '👀']);
  const previewSizes = await preview.locator('.storyIcon .emoji .g').evaluateAll(nodes =>
    nodes.map(n => n.getBoundingClientRect().height),
  );
  expect(Math.min(...previewSizes)).toBeGreaterThanOrEqual(24);
  await preview.tap();
  const attachment = page.locator('.rebusButton');
  await expect(page.locator('.puzzle')).toContainText('¿Qué hizo al verla entrar?');
  await expect(attachment).toBeInViewport({ ratio: 1 });
  const groupSizes = () => page.locator('.draftPreview .slotWord').evaluateAll(words =>
    words.map(word => word.children.length),
  );
  expect(await groupSizes()).toEqual([6, 3, 4]);
  const rows = await page.locator('.draftPreview .slotWord').evaluateAll(words =>
    new Set(words.map(word => Math.round(word.getBoundingClientRect().top))).size,
  );
  expect(rows).toBe(2);
  await expect(page.locator('.draftPreview .given')).toHaveText(['L', 'O', 'S']);
  await expect(page.locator('.draftPreview .blank')).toHaveCount(10);
  await expect(page.locator('.game')).not.toContainText('6 + 3 + 4 letras');

  const glyphs = attachment.locator('.emoji .g');
  await expect(glyphs).toHaveText(['🔨', '👀']);
  const iconSizes = await glyphs.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().height));
  expect(iconSizes[1]).toBeGreaterThanOrEqual(50);
  expect(iconSizes[0]).toBeCloseTo(iconSizes[1]);
  const editor = page.locator('.answerInput');
  const firstCell = page.locator('.draftPreview .blank').first();
  const cellRect = (await firstCell.boundingBox())!;
  const fieldRect = (await editor.boundingBox())!;
  await editor.tap({ position: { x: cellRect.x - fieldRect.x + 3, y: cellRect.y - fieldRect.y + 3 } });
  await expect(editor).toBeFocused();
  await page.keyboard.type('Mari');
  await expect(page.locator('.draftPreview .got')).toHaveText(['M', 'A', 'R', 'I']);
  expect(await groupSizes()).toEqual([6, 3, 4]);
  await attachment.tap();
  const dialog = page.getByRole('dialog', { name: 'Jeroglífico' });
  await expect(dialog.getByRole('img', { name: /🔨/ })).toBeVisible();
  expect(await dialog.locator('.emoji .g').last().evaluate(n => n.getBoundingClientRect().height)).toBeGreaterThan(iconSizes[1]);
  await dialog.getByRole('button', { name: 'Cerrar' }).tap();
  await expect(page.locator('.answerInput')).toHaveValue('Mari');
  await page.locator('.answerInput').fill('Marina los ojos');
  await page.locator('.answerInput').press('Enter');
  await expect(page.locator('.board .sr')).toContainText('Marina los ojos');
  await attachment.tap();
  await expect(dialog).toContainText('al verla entrar');
});

test('La partida y su resultado se desplazan como una sola página', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 320, height: 410 });
  await page.goto('./#daily');
  for (const attempt of ['Marinos', 'Cartero', 'Celebré', 'xxxxxxx', 'yyyyyyy']) {
    await page.locator('.answerInput').fill(attempt);
    await page.locator('.composer .send').tap();
  }
  const scroll = page.locator('.game .scroll');
  const footer = scroll.locator('.foot');
  await expect(footer).toHaveCount(1);
  for (let i = 0; i < 3; i++) await press(page, 'hint:author');
  await page.locator('.answerInput').blur();
  await expect(scroll.locator('.hintNote')).toHaveCount(3);
  await expect.poll(() => scroll.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  if (browserName === 'chromium') {
    const send = await scroll.locator('.shortcuts').boundingBox();
    await page.mouse.move(send!.x + send!.width / 2, send!.y + send!.height / 2);
    await page.mouse.wheel(0, -1000);
  } else {
    // Playwright's mobile WebKit does not accept wheel events.
    await scroll.evaluate(el => { el.scrollTop = 0; });
  }
  await expect.poll(() => scroll.evaluate(el => el.scrollTop)).toBe(0);
  await expect(page.locator('.game .clue')).toBeInViewport();
  await expect(footer).not.toBeInViewport({ ratio: 1 });
  await page.locator('.puzzle .rebusButton').tap();
  await press(page, 'close');
  await expect.poll(() => scroll.evaluate(el => el.scrollTop)).toBe(0);
  await page.locator('.answerInput').fill(getPuzzlesByLang('es')[0].answer);
  await page.locator('.composer .send').tap();
  // The answer comes first. The rest is a scroll away on a screen this short.
  await expect(scroll.locator('.result .answer')).toBeInViewport({ ratio: 1 });
  await footer.scrollIntoViewIfNeeded();
  await expect(scroll.locator('.foot .nextSheet')).toBeInViewport();
});

test('El nivel 2 abre con las partidas antiguas y su progreso es independiente del diario', async ({ page }) => {
  const legacyWins = storyPuzzles('es').filter(p => p.source?.title.startsWith('Blanco y Negro')).slice(0, 8);
  const oldProgress = Object.fromEntries(legacyWins.map(p => [p.id, {
    puzzleId: p.id, guesses: [buildGuessRecord(p.answer, p)], status: 'won' as const,
    revealedIndices: [], extraHintUsed: false, draft: '', events: [],
  }]));
  const extra = numberedJourney({}).levels[1].puzzles[0];
  await page.addInitScript(saved => {
    localStorage.setItem('jeroglifics-sms-v1:games:es', JSON.stringify(saved));
  }, oldProgress);
  await page.goto('./?modo=historia&l=es&nivel=2&j=1');
  await expect(page.locator('.gameBar h1')).toHaveText('Nivel 2 · Reto 1');
  await expect(page.locator('.puzzle')).toContainText(extra.clue);
  await answer(page, extra.answer);
  await expect(page.locator('.result')).toContainText(extra.answer);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('jeroglifics-sms-v1:games:es')!));
  expect(saved[extra.id].status).toBe('won');
  expect(saved[getPuzzlesByLang('es')[0].id]).toBeUndefined();
  await page.goto('./?modo=historia&l=es&nivel=30');
  await expect(page.getByRole('dialog')).toContainText('Nivel 30');
});

test('En la app, la partida vuelve de los archivos del iPhone', async ({ page }) => {
  const puzzle = getPuzzlesByLang('es')[0];
  // A stand-in for the native side: its files outlive the storage of the page.
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    const files = () => JSON.parse(sessionStorage.getItem('files') || '{}');
    const methods = (names: string[]) => names.map(name => ({ name, rtype: 'promise' }));
    Object.defineProperty(window, 'webkit', { configurable: true, value: { messageHandlers: { bridge: { postMessage() {} } } } });
    w.Capacitor = {
      PluginHeaders: [{ name: 'GameStore', methods: methods(['load', 'save']) }],
      nativePromise: async (_: string, method: string, data: { key: string; value: string }) => {
        if (method === 'save') sessionStorage.setItem('files', JSON.stringify({ ...files(), [data.key]: data.value }));
        return method === 'load' ? { saves: files() } : {};
      },
    };
  });
  await page.goto('./');
  await expect(page.locator('.inbox')).toBeVisible();
  await press(page, 'go:daily');
  await answer(page, puzzle.answer);
  await expect(page.locator('.result')).toBeVisible();
  // iOS clears the page's own storage between two launches.
  await page.addInitScript(() => localStorage.clear());
  await page.goto('./#story');
  await page.reload();
  await expect(page.locator('.levelList')).toBeVisible();
  await page.goto('./#daily');
  await page.reload();
  await expect(page.locator('.result')).toContainText(puzzle.answer, { ignoreCase: true });
  await press(page, 'back');
  await press(page, 'go:settings');
  await press(page, 'go:stats');
  await expect(page.locator('.streakCount')).toHaveText('1');
});

test('El resultado explica de dónde viene cada jeroglífico', async ({ page }) => {
  const puzzle = getPuzzlesByLang('es')[0];
  const credit = creditOf(puzzle.source)!;
  await page.goto('./#daily');
  await answer(page, puzzle.answer);
  const row = action(page, 'go:source');
  await expect(row).toContainText(credit.name + ', ' + credit.year);
  await expect(row).toContainText(credit.what);
  await row.click();
  await expect(page.locator('.origin')).toContainText(`salió en ${credit.year} en ${credit.name}, ${credit.what}.`);
  await expect(page.locator('.sourcePage .richLink')).toContainText('Ver la página original');
  await expect(page.locator('.sourcePage .richLink')).toHaveAttribute('href', puzzle.source!.url);
});

test('Al acertar se ve por qué es esa la respuesta: la pregunta, los dibujos con su palabra y una frase', async ({ page }) => {
  const [first] = numberedJourney({}).levels[0].puzzles;
  await page.goto('./?modo=historia&l=es&nivel=1&j=1');
  await answer(page, first.answer);
  const result = page.locator('.result');
  await expect(result.locator('.asked')).toHaveText(first.clue);
  await expect(result.locator('.recap .piece')).toHaveCount(piecesOf(first)!.length);
  await expect(result.locator('.because')).toHaveText(whyOf(first)!);
});

test('Cine asoma detrás del nivel, por tiempo limitado, en seis salas, y tiene su propio progreso', async ({ page }) => {
  await page.goto('./');
  const card = action(page, 'go:cine');
  await expect(card).toContainText('Hasta el 31 de marzo');
  // Its drawing waits out of sight until the sheet is dragged open.
  await expect(card.locator('.rebus')).toBeHidden();
  await card.click();
  await expect(page.locator('.cine .roomSheet')).toHaveCount(6);
  await press(page, 'room:0');
  await expect(page.locator('.roomPage .challenge')).toHaveCount(30);
  await press(page, 'film:0');
  await expect(page.locator('.gameBar h1')).toHaveText('Taquillazos · Película 1');
  // Only the emojis. What the film is about is a hint, for whoever asks.
  await expect(page.locator('.puzzle .clue')).toHaveCount(0);
  await expect(page.locator('.game')).not.toContainText('¿');
  await press(page, 'hint:author');
  await expect(page.locator('.hintNote')).toHaveText('¿A quiénes llamas si pasa algo raro en tu barrio?');
  // As many attempts as needed, like in the levels.
  for (let i = 0; i < 7; i++) {
    await page.keyboard.type('z'.repeat(13));
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('.game')).not.toHaveClass(/done/);
  await page.keyboard.type('cazafantasmas');
  await page.keyboard.press('Enter');
  await expect(page.locator('.result .answer')).toHaveText('Cazafantasmas');
  await press(page, 'nextFilm');
  await expect(page.locator('.gameBar h1')).toContainText('Película 2');
  await page.locator('.page:not(.ghost) .nextSheet').click();
  await expect(page.locator('.gameBar h1')).toContainText('Película 3');
  // One step back is the room, then the six rooms and the home screen.
  await press(page, 'back');
  await expect(page.locator('.roomPage .challenge.solved')).toHaveText(/Cazafantasmas/);
  await press(page, 'back');
  await expect(page.locator('.cineHead')).toContainText('1 de 180');
  await page.reload();
  await expect(page.locator('.cineHead')).toContainText('1 de 180');
  await press(page, 'back');
  await expect(page.locator('.front')).toContainText('0 de 10');
});

test('Cine avisa cuando se acaba y desaparece al día siguiente', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-03-27T12:00:00Z'));
  await page.goto('./');
  await expect(action(page, 'go:cine')).toContainText('Quedan 5 días');
  await page.clock.setFixedTime(new Date('2027-03-31T21:00:00Z'));
  await page.goto('./#cine');
  await page.reload();
  await expect(page.locator('.cineHead')).toContainText('Último día');
  await page.clock.setFixedTime(new Date('2027-04-01T08:00:00Z'));
  await page.reload();
  await expect(page.locator('.inbox')).toBeVisible();
  await expect(page.locator('.cineSheet')).toHaveCount(0);
});

test('La edición histórica no tiene Cine', async ({ page }) => {
  await page.goto('./historicos/#cine');
  await expect(page.locator('.inbox')).toBeVisible();
  await expect(page.locator('.cineSheet')).toHaveCount(0);
});

test('Una palabra de lado no se sale de su recuadro ni tapa la pregunta', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const levels = numberedJourney({}).levels;
  const level = levels.find(l => l.puzzles.some(p => p.answer === 'Alicaído'))!;
  await winLevels(page, level.number - 1);
  const at = level.puzzles.findIndex(p => p.answer === 'Alicaído');
  await page.goto('./?modo=historia&l=es&nivel=' + level.number + '&j=' + (at + 1));
  await expect(page.locator('.puzzle')).toContainText(level.puzzles[at].clue);
  const box = (await page.locator('.puzzle .rebusButton').boundingBox())!;
  const word = (await page.locator('.puzzle .rebus .g').boundingBox())!;
  expect(word.height).toBeGreaterThan(word.width);
  expect(word.y).toBeGreaterThanOrEqual(box.y);
  expect(word.y + word.height).toBeLessThanOrEqual(box.y + box.height);
});

test('Los dibujos propios salen en la guía, y al acertar nunca asoma su nombre', async ({ page }) => {
  await page.goto('./?modo=historia&l=es&nivel=1&j=1');
  await page.goto('./#help');
  await press(page, 'signs');
  await expect(page.locator('.sign .tok.drawing svg')).toHaveCount(2);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/0.png` });
  await winLevels(page, 100);
  await page.evaluate(() => localStorage.removeItem('jeroglifics-sms-v1:games:es'));
  const levels = numberedJourney({}).levels;
  for (const [i, [name, shows]] of [['Lenguado', '👅'], ['Notario', '🎵'], ['Estar con el agua al cuello', '😰'], ['Entrepiso', 'π']].entries()) {
    const level = levels.find(l => l.puzzles.some(p => p.answer === name))!;
    await page.goto(`./?modo=historia&l=es&nivel=${level.number}&j=${level.puzzles.findIndex(p => p.answer === name) + 1}`);
    await expect(page.locator('.bits').first()).toContainText(shows);
    await expect(page.locator('.bits').first()).not.toContainText(/AHOGO|PISO|OJO|GARRA|DO/);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${i + 1}.png` });
  }
});
