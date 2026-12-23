import { expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { storyPuzzles } from '../src/data/story';
import { getPuzzlesByLang } from '../src/data/historical';
import { numberedJourney } from '../src/data/historicalEdition';
import { buildGuessRecord, encodeCustomPuzzle, normalizeToInputLetters } from '../src/lib/gameEngine';
import { givenLetters } from '../src/lib/givenWords';
import { creditOf } from '../src/lib/credit';

const root = resolve('dist-pages');
const action = (page: Page, name: string) => page.locator('#phone [data-do="' + name + '"]:visible').last();
const press = (page: Page, name: string) => action(page, name).click();
// The archive only holds puzzles solved in the levels. Start with whole levels won.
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
  await expect(page.locator('.inbox')).toContainText('0 de 937');
  await expect(page.locator('.today .kicker')).toContainText('Hoy');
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
  await expect(action(page, 'go:share')).toBeVisible();
  await page.reload();
  await expect(page.locator('.result')).toContainText(puzzle.answer, { ignoreCase: true });
  await expect(page.locator('.result')).not.toContainText('Próximo reto');
  await expect(page.locator('.countdown')).toHaveCount(0);
  await press(page, 'back');
  await press(page, 'go:settings');
  await expect(page.locator('.settings a[href$="/privacidad.html"]')).toBeVisible();
  await expect(page.locator('.settings a[href*="clasico"]')).toHaveCount(0);
  await press(page, 'go:stats');
  await expect(page.locator('.streakCount')).toHaveText('1');
  await expect(page.locator('.statsStrip b').first()).toHaveText('1');
  await page.goto('./#win');
  await expect(page.locator('.today.won')).toContainText(puzzle.answer);
  await expect(page.locator('.today.won')).toContainText('El siguiente, mañana a las 8:34');
  await expect(page.locator('.today .rebus')).toHaveCount(0);
  await expect(page.locator('.inbox')).not.toContainText('Próximo reto');
  await expect(page.locator('.countdown')).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2026-12-17T07:33:59Z'));
  await page.goto('./#daily');
  await page.reload();
  await expect(page.locator('.puzzle')).toContainText(puzzle.clue);
  await page.clock.setFixedTime(new Date('2026-12-17T07:34:01Z'));
  await page.reload();
  await expect(page.locator('.puzzle')).toContainText(getPuzzlesByLang('es')[1].clue);
  await expect(page.locator('.answerInput')).toBeVisible();
});

test('Los niveles se desbloquean y el progreso se conserva', async ({ page }) => {
  await page.goto('./#story');
  await expect(page.locator('.levelGrid .levelTile')).toHaveCount(84);
  await expect(page.locator('.levelTile.locked')).toHaveCount(numberedJourney({}).levels.length - 1);
  const columns = await page.locator('.levelTile').evaluateAll(nodes =>
    nodes.filter(n => n.getBoundingClientRect().top === nodes[0].getBoundingClientRect().top).length);
  expect(columns).toBeGreaterThanOrEqual(5);
  expect((await action(page, 'level:0').boundingBox())!.width).toBeGreaterThanOrEqual(44);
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
  await expect(page.locator('.levelPage .challenge.solved')).toHaveCount(8);
  await expect(page.getByRole('button', { name: 'Reto 1 · Resuelto', exact: true })).toBeVisible();
  await press(page, 'back');
  await press(page, 'back');
  await expect(page.locator('.inbox')).toContainText('8 de 937');
});

test('Los cinco primeros niveles se juegan seguidos y caben en 320 píxeles', async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 320, height: 640 });
  const levels = numberedJourney({}).levels.slice(0, 5);
  for (const level of levels) {
    await page.goto('./?modo=historia&l=es&nivel=' + level.number + '&j=1');
    for (const [i, puzzle] of level.puzzles.entries()) {
      await expect(page.locator('.gameBar h1')).toHaveText('Nivel ' + level.number);
      await expect(page.locator('.puzzle')).toContainText(puzzle.clue);
      const drawing = (await page.locator('.puzzle .rebusButton').boundingBox())!;
      expect(drawing.x, puzzle.answer).toBeGreaterThanOrEqual(0);
      expect(drawing.x + drawing.width, puzzle.answer).toBeLessThanOrEqual(320);
      const given = givenLetters(puzzle);
      await page.keyboard.type(Array.from(normalizeToInputLetters(puzzle.answer)).filter((_, n) => !given.includes(n)).join(''));
      await page.keyboard.press('Enter');
      await expect(page.locator('.result.won')).toContainText(puzzle.answer);
      await expect(page.locator('.result')).not.toContainText('creado con');
      await expect(page.locator('.result [data-do="go:source"]')).toHaveCount(0);
      if (i < level.puzzles.length - 1) await press(page, 'nextSlot');
    }
  }
  await page.goto('./?modo=historia&l=es&nivel=6&j=1');
  await expect(page.locator('.gameBar h1')).toHaveText('Nivel 6');
});

test('Búsqueda, enlaces internos y versiones independientes en el mismo sitio', async ({ page }) => {
  // A shared link opens its puzzle even if the archive has not unlocked it.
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
  await expect(page.locator('.inbox')).toContainText('0 de 937');
  await page.goto('./#daily');
  await expect(page.locator('.answerInput')).toBeVisible();
  await page.goto('./clasico/');
  await expect(page.locator('.inbox')).toContainText('0 de 937');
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
    await expect(page.locator('.today .kicker')).toContainText('Hoy');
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
    await expect(action(page, 'go:share')).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
});

test('Las reglas y el ejemplo resuelto dejan intacto el reto de Hoy', async ({ page }) => {
  await page.goto('./#guide');
  await expect(page.locator('.guide')).toContainText('PI + RATA = PIRATA');
  await press(page, 'go:daily');
  await expect(page.locator('.gameBar .barTitle')).toHaveText('Jeroglíficos');
  await expect(page.getByRole('heading', { name: getPuzzlesByLang('es')[0].clue })).toBeVisible();
  await expect(page.locator('.rebusButton')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.bubble, .avatar, .typing, .thread')).toHaveCount(0);
  await expect(action(page, 'hint:author')).toHaveText('Pista');
  await expect(page.locator('.attempts')).toContainText('Intento 1 de 6');
  await press(page, 'go:help');
  await expect(page.locator('.howto')).toContainText('Todo o nada');
  await press(page, 'go:guide');
  await expect(page.locator('.guide')).toBeVisible();
  await press(page, 'back');
  await press(page, 'back');
  await expect(page.locator('.answerInput')).toBeVisible();
});

test('El archivo busca al escribir, sin perder el foco ni revelar soluciones', async ({ page }) => {
  const won = await winLevels(page, 5);
  const last = won[41];
  await page.goto('./');
  await expect(page.locator('.today.unread')).toContainText(getPuzzlesByLang('es')[0].clue);
  await expect(action(page, 'go:archive')).toContainText('50 retos desbloqueados');
  await press(page, 'go:archive');
  await expect(page.locator('.count')).toContainText('50 de 937');
  const search = page.getByRole('searchbox');
  await search.tap();
  // The archive looks like the levels: every drawing, grouped, in a single scroll.
  const cards = page.locator('.archive .challenge');
  await expect(cards).toHaveCount(50);
  await expect(page.locator('.archive .challenge .storyIcon')).toHaveCount(50);
  await expect(page.locator('.archiveLevel h2')).toHaveText(['Nivel 1', 'Nivel 2', 'Nivel 3', 'Nivel 4', 'Nivel 5']);
  await expect(page.locator('.pager')).toHaveCount(0);
  // Opening a puzzle far down and coming back keeps the place.
  await action(page, 'archive:45').scrollIntoViewIfNeeded();
  const scrolled = () => page.locator('.archive:not(.ghost) .scroll').evaluate(n => Math.round(n.scrollTop));
  const place = await scrolled();
  expect(place).toBeGreaterThan(300);
  await press(page, 'archive:45');
  await expect(page.locator('.puzzle')).toContainText(won[45].clue);
  await press(page, 'back');
  await expect.poll(scrolled).toBe(place);
  // A number finds a level. Words look in the question, never in the answer.
  await search.tap();
  await search.pressSequentially('5');
  await expect(search).toBeFocused();
  await expect(page.locator('.archiveLevel h2')).toHaveText(['Nivel 5']);
  const words = last.clue.slice(0, 60);
  await search.fill(words);
  await expect(cards.first()).toBeVisible();
  await expect(page.getByRole('button', { name: `Reto ${last.story!.slot} · ${last.clue}`, exact: true })).toBeVisible();
  await expect(page.locator('.archiveResults')).not.toContainText(last.answer);
  await page.getByRole('button', { name: `Reto ${last.story!.slot} · ${last.clue}`, exact: true }).click();
  await expect(page.locator('.puzzle')).toContainText(last.clue);
  await press(page, 'back');
  await expect(search).toHaveValue(words);
  await search.fill('xxzzxx');
  await expect(page.locator('.archiveResults')).toContainText('No hay retos');
  await press(page, 'all');
  await expect(search).toHaveValue('');
  await expect(cards).toHaveCount(50);
  await press(page, 'back');
  await press(page, 'go:daily');
  await press(page, 'back');
  await expect(page.locator('.today.unread')).toHaveCount(0);
});

test('El archivo se llena con los niveles y volver a jugar no borra el acierto', async ({ page }) => {
  const [first, second] = numberedJourney({}).levels[0].puzzles;
  await page.goto('./#archive');
  await expect(page.locator('.emptyArchive')).toBeVisible();
  await expect(page.locator('.challenge')).toHaveCount(0);
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  await press(page, 'go:story');
  await press(page, 'level:0');
  await press(page, 'slot:0');
  await answer(page, first.answer);
  await page.goto('./#archive');
  await expect(page.locator('.challenge')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Reto 1 · ' + first.clue, exact: true })).toBeVisible();
  await expect(page.locator('.archive .challenge[aria-label*="' + second.clue + '"]')).toHaveCount(0);
  await press(page, 'archive:0');
  await expect(page.locator('.result .answer')).toHaveText(first.answer);
  await press(page, 'retry');
  await expect(page.locator('.result')).toHaveCount(0);
  await answer(page, 'x'.repeat(normalizeToInputLetters(first.answer).length));
  await expect(page.locator('.board .attempt')).toHaveCount(1);
  await answer(page, first.answer);
  await expect(page.locator('.result')).toContainText('¡Acertado!');
  await press(page, 'back');
  await press(page, 'back');
  await expect(page.locator('.inbox')).toContainText('1 de 937');
  await expect(action(page, 'go:archive')).toContainText('1 reto desbloqueado');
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
  expect(await moving('go:story', 'out-push')).toBe(true);
  await expect(page.locator('.ghost')).toHaveCount(0);
  await expect(page.locator('.page')).toHaveCount(1);
  expect(await moving('level:1', 'leaving')).toBe(false);
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await moving('close', 'leaving')).toBe(true);
  await expect(page.locator('.veil')).toHaveCount(0);
  await press(page, 'level:0');
  await press(page, 'slot:0');
  await answer(page, numberedJourney({}).levels[0].puzzles[0].answer);
  await expect(page.locator('.page.fresh .result')).toBeVisible();
  expect(await moving('nextSlot', 'out-swap')).toBe(true);
  await expect(page.locator('.answerInput')).toHaveCount(1);
  await expect(page.locator('.answerInput')).toBeFocused();
  expect(await moving('back', 'out-pop')).toBe(true);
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
  expect(await moving('go:story', 'out-push')).toBe(false);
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
  // Opening the list of puzzles from a puzzle returns to it instead of piling up.
  await press(page, 'slot:3');
  await settled('mission');
  await press(page, 'go:level');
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
  await expect(page.locator('.kicker')).toContainText('Reto 4');
  await expect(page.locator('.answerInput')).toBeFocused();
  await drag([60, 300], [340, 300]);
  await settled('level');
  await drag([60, 300], [340, 300]);
  await settled('story');
  await drag([60, 300], [340, 300]);
  await settled('inbox');
});

test('Pista, letra y pasar están a un toque, sin paneles ni perder el teclado', async ({ page }) => {
  await randomIs(page, 0);
  await page.goto('./?modo=historia&l=es&nivel=1&j=3');
  const puzzle = numberedJourney({}).levels[0].puzzles[2];
  const word = normalizeToInputLetters(puzzle.answer);
  const input = page.locator('.answerInput');
  await expect(page.locator('.shortcuts .tool small')).toHaveText(['Pista', 'Letra', 'Pasar']);
  await input.tap();
  await page.keyboard.type(word.slice(0, 2));
  await action(page, 'hint:letter').tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.draftPreview .known')).toHaveText(word[0]);
  await expect(input).toBeFocused();
  await expect(input).toHaveValue(word.slice(1, 2).toLowerCase());
  await expect(page.locator('.toolIcon i')).toHaveText('2');
  await page.keyboard.type(word[2]);
  await expect(page.locator('.draftPreview')).toHaveText(word.slice(0, 3));
  await action(page, 'hint:author').tap();
  await expect(page.locator('.board .hintNote')).toHaveCount(2);
  // The written hint is spent. The wildcard takes its place.
  await expect(page.locator('.shortcuts .tool small')).toHaveText(['Comodín', 'Letra', 'Pasar']);
  await expect(input).toBeFocused();
  await action(page, 'hint:letter').tap();
  await action(page, 'hint:letter').tap();
  await expect(action(page, 'hint:letter')).toBeDisabled();
  await action(page, 'nextSlot').tap();
  await expect(page.locator('.game .kicker')).toContainText('Reto 4');
  await expect(input).toBeFocused();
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

test('Es todo o nada: un fallo queda anotado sin decir qué letras van bien', async ({ page }) => {
  await page.goto('./#daily');
  const input = page.getByRole('textbox', { name: /Respuesta/ });
  await input.fill('Marinos');
  await input.press('Enter');
  await expect(page.locator('.board .attempt')).toHaveCount(1);
  await expect(page.locator('.board .attempt')).toHaveText('No es: Marinos');
  // One plain piece of text: no letter is marked, by colour or by class.
  await expect(page.locator('.game').locator('.correct, .present, .absent')).toHaveCount(0);
  await expect(page.locator('.composer')).toHaveClass(/shake/);
  await expect(page.locator('.attempts')).toContainText('Intento 2 de 6');
  await input.fill('Entre');
  await press(page, 'back');
  await expect(page.locator('.today')).toContainText('Intento 2 de 6');
  await expect(page.locator('.today')).toContainText('Continuar');
  await press(page, 'go:daily');
  await expect(input).toHaveValue('Entre');
  await input.fill(getPuzzlesByLang('es')[0].answer);
  await page.locator('.composer .send').tap();
  await expect(action(page, 'go:share')).toBeVisible();
  await expect(page.locator('.board .attempt')).toHaveText(['No es: Marinos']);
  await expect(page.locator('.result .answer')).toHaveText(getPuzzlesByLang('es')[0].answer);
  await press(page, 'go:share');
  await expect(page.locator('.tries i')).toHaveCount(2);
  await expect(page.locator('.tries .hit')).toHaveCount(1);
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
  await expect(page.locator('.attempt')).toContainText('Marinos');
  await expect(input).toBeFocused();
  await page.keyboard.insertText('Árbol');
  await input.press('ArrowLeft');
  await expect(page.locator('.attempt')).toBeVisible();
  await expect(input).toHaveValue('Árbol');
  expect(await field!.evaluate(el => el === document.activeElement && (el as HTMLInputElement).selectionStart)).toBe(4);
  await input.fill(getPuzzlesByLang('es')[0].answer);
  await input.press('Enter');
  await expect(action(page, 'go:share')).toBeVisible();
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
  await expect.poll(canvas).toEqual(Array(5).fill('rgb(255, 255, 255)'));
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
  await expect.poll(canvas).toEqual(Array(5).fill('rgb(255, 255, 255)'));
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', 'rgb(255, 255, 255)');
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
  await input.tap();
  await visual(460, 20);
  await expect.poll(() => bounds('#phone')).toEqual([20, 480, 390]);
  await checkEditor(480, 0);
  await expect(page.locator('.game .foot')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect.poll(canvas).toEqual(Array(5).fill('rgb(255, 255, 255)'));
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
  // Typed without spaces, the miss is listed with the words of the answer.
  const lengths = puzzle.answer.split(/\s+/).map(w => normalizeToInputLetters(w).length).filter(Boolean);
  const miss = page.locator('.attempt');
  await expect(miss).toContainText(new RegExp('^No es: ' + lengths.map(n => `[a-z]{${n}}`).join(' ') + '$', 'i'));
  expect(await miss.evaluate(n => n.scrollWidth <= n.clientWidth && n.getBoundingClientRect().right <= innerWidth)).toBe(true);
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
  await expect(page.locator('.attempt')).toHaveText('No es: En la carcel y en la cama se hablanx los piedra');
  // Pasting the whole sentence works as well.
  await input.fill('En la cárcel y en la cama se conocen los amigos');
  await expect(page.locator('.composer .send')).toHaveClass(/ready/);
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
  await expect(page.locator('.draftPreview .blank')).toHaveCount(13);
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
  await expect(page.locator('.attempt')).toContainText('Marina los ojos');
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
  await page.locator('.answerInput').blur();
  await expect(scroll.locator('.board .attempt')).toHaveCount(5);
  await expect.poll(() => scroll.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  if (browserName === 'chromium') {
    const send = await scroll.locator('.send').boundingBox();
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
  await expect(scroll.locator('.result')).toBeVisible();
  await expect(scroll.locator('.foot [data-do="go:share"]')).toBeInViewport();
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
  await expect(page.locator('.gameBar h1')).toHaveText('Nivel 2');
  await expect(page.locator('.puzzle')).toContainText(extra.clue);
  await answer(page, extra.answer);
  await expect(page.locator('.result')).toContainText(extra.answer);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('jeroglifics-sms-v1:games:es')!));
  expect(saved[extra.id].status).toBe('won');
  expect(saved[getPuzzlesByLang('es')[0].id]).toBeUndefined();
  await page.goto('./?modo=historia&l=es&nivel=30');
  await expect(page.getByRole('dialog')).toContainText('Nivel 30');
});

test('En la app, la partida vuelve de los archivos del iPhone y el widget recibe el resultado', async ({ page }) => {
  const puzzle = getPuzzlesByLang('es')[0];
  // A stand-in for the native side: its files outlive the storage of the page.
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    const files = () => JSON.parse(sessionStorage.getItem('files') || '{}');
    const methods = (names: string[]) => names.map(name => ({ name, rtype: 'promise' }));
    const calls: unknown[] = w.daily = [] as unknown[];
    Object.defineProperty(window, 'webkit', { configurable: true, value: { messageHandlers: { bridge: { postMessage() {} } } } });
    w.Capacitor = {
      PluginHeaders: [{ name: 'GameStore', methods: [...methods(['load', 'save', 'daily']), { name: 'addListener', rtype: 'callback' }] }],
      nativePromise: async (_: string, method: string, data: { key: string; value: string }) => {
        if (method === 'save') sessionStorage.setItem('files', JSON.stringify({ ...files(), [data.key]: data.value }));
        if (method === 'daily') calls.push(data);
        return method === 'load' ? { saves: files() } : {};
      },
      nativeCallback: (_: string, method: string, __: unknown, callback: unknown) => { if (method === 'addListener') w.openWidget = callback; return '1'; },
    };
  });
  const daily = () => page.evaluate(() => (window as unknown as { daily: unknown[] }).daily.at(-1));
  await page.goto('./');
  await expect(page.locator('.inbox')).toBeVisible();
  await expect.poll(daily).toEqual({ day: '2026-12-16', status: 'playing', tries: 0, streak: 0 });
  await press(page, 'go:daily');
  await answer(page, puzzle.answer);
  await expect(page.locator('.result')).toBeVisible();
  await expect.poll(daily).toEqual({ day: '2026-12-16', status: 'won', tries: 1, streak: 1, lastWin: '2026-12-16' });
  // iOS clears the page's own storage between two launches.
  await page.addInitScript(() => localStorage.clear());
  await page.goto('./#story');
  await page.reload();
  await expect(page.locator('.levelGrid')).toBeVisible();
  await page.evaluate(() => (window as unknown as { openWidget: (e: unknown) => void }).openWidget({ screen: 'hoy' }));
  await expect(page.locator('.result')).toContainText(puzzle.answer, { ignoreCase: true });
  await press(page, 'back');
  await press(page, 'go:stats');
  await expect(page.locator('.streakCount')).toHaveText('1');
});

test('El resultado explica de dónde viene cada jeroglífico', async ({ page }) => {
  const puzzle = getPuzzlesByLang('es')[0];
  const credit = creditOf(puzzle.source)!;
  await page.goto('./#daily');
  await answer(page, puzzle.answer);
  const row = action(page, 'go:source');
  await expect(row).toContainText('Publicado en ' + credit.year);
  await expect(row).toContainText(credit.name + ', ' + credit.what);
  await row.click();
  await expect(page.locator('.origin')).toContainText(`salió en ${credit.year} en ${credit.name}, ${credit.what}.`);
  await expect(page.locator('.sourcePage .richLink')).toContainText('Ver la página original');
  await expect(page.locator('.sourcePage .richLink')).toHaveAttribute('href', puzzle.source!.url);
});

test('Cine está debajo de Archivo, por tiempo limitado, y tiene su propio progreso', async ({ page }) => {
  await page.goto('./');
  const card = action(page, 'go:cine');
  await expect(card).toContainText('Tiempo limitado');
  await expect(card).toContainText('180 películas · Hasta el 28 de febrero');
  const [archive, cinema] = [await action(page, 'go:archive').boundingBox(), await card.boundingBox()];
  expect(cinema!.y).toBeGreaterThanOrEqual(archive!.y + archive!.height);
  await card.click();
  await expect(page.locator('.cine .archiveLevel')).toHaveCount(6);
  await expect(page.locator('.cine .challenge')).toHaveCount(180);
  await press(page, 'resumeCine');
  await expect(page.locator('.kicker')).toHaveText('Taquillazos · 1 de 180');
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
  await expect(page.locator('.kicker')).toContainText('2 de 180');
  await press(page, 'nextFilm');
  await expect(page.locator('.kicker')).toContainText('3 de 180');
  // One step back is the list, and one more is the home screen.
  await press(page, 'back');
  await expect(page.locator('.cineHead')).toContainText('1 de 180');
  await page.reload();
  await expect(page.locator('.cineHead')).toContainText('1 de 180');
  await press(page, 'back');
  await expect(page.locator('.inbox')).toContainText('0 de 937');
  await expect(action(page, 'go:cine')).toContainText('1 de 180');
});

test('Cine avisa cuando se acaba y desaparece al día siguiente', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-02-24T12:00:00Z'));
  await page.goto('./');
  await expect(action(page, 'go:cine')).toContainText('Quedan 5 días');
  await page.clock.setFixedTime(new Date('2027-02-28T22:00:00Z'));
  await page.goto('./#cine');
  await page.reload();
  await expect(page.locator('.cineHead')).toContainText('Último día');
  await page.clock.setFixedTime(new Date('2027-03-01T08:00:00Z'));
  await page.reload();
  await expect(page.locator('.inbox')).toBeVisible();
  await expect(page.locator('.cineCard')).toHaveCount(0);
});

test('La edición histórica no tiene Cine', async ({ page }) => {
  await page.goto('./historicos/#cine');
  await expect(page.locator('.inbox')).toBeVisible();
  await expect(page.locator('.cineCard')).toHaveCount(0);
});

test('Una palabra de lado no se sale de su recuadro ni tapa la pregunta', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const levels = numberedJourney({}).levels;
  const level = levels.find(l => l.puzzles.some(p => p.answer === 'Dolores de costado'))!;
  await winLevels(page, level.number - 1);
  const at = level.puzzles.findIndex(p => p.answer === 'Dolores de costado');
  await page.goto('./?modo=historia&l=es&nivel=' + level.number + '&j=' + (at + 1));
  await expect(page.locator('.puzzle')).toContainText(level.puzzles[at].clue);
  const box = (await page.locator('.puzzle .rebusButton').boundingBox())!;
  const word = (await page.locator('.puzzle .rebus .g').boundingBox())!;
  expect(word.height).toBeGreaterThan(word.width);
  expect(word.y).toBeGreaterThanOrEqual(box.y);
  expect(word.y + word.height).toBeLessThanOrEqual(box.y + box.height);
});
