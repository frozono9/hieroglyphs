import { expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { storyPuzzles } from '../src/data/story';
import { getPuzzlesByLang } from '../src/data/puzzles';
import { numberedJourney } from '../src/lib/numberedStory';
import { buildGuessRecord, encodeCustomPuzzle, normalizeToInputLetters } from '../src/lib/gameEngine';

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

test('El reto del día recuerda letras y victorias, sin datos ficticios', async ({ page }) => {
  const puzzle = getPuzzlesByLang('es')[0];
  const word = normalizeToInputLetters(puzzle.answer);
  await page.goto('./');
  await expect(page.locator('.inbox')).toContainText('0 de 483');
  await expect(page.locator('.today .kicker')).toContainText('Hoy');
  await expect(page.locator('.today')).toContainText(puzzle.clue);
  await press(page, 'go:daily');
  await expect(page.locator('.puzzle')).toContainText(puzzle.clue);
  await press(page, 'go:hints');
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
  await expect(page.locator('.settings a[href*="clasico"]')).toHaveCount(0);
  await press(page, 'go:stats');
  await expect(page.locator('.streakCount')).toHaveText('1');
  await expect(page.locator('.statsStrip b').first()).toHaveText('1');
  await page.goto('./#win');
  await expect(page.locator('.inbox')).toContainText('Acertado');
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
  await expect(page.locator('.levelGrid .levelTile')).toHaveCount(36);
  await expect(page.locator('.levelTile.locked')).toHaveCount(numberedJourney({}).levels.length - 1);
  const columns = await page.locator('.levelTile').evaluateAll(nodes =>
    nodes.filter(n => n.getBoundingClientRect().top === nodes[0].getBoundingClientRect().top).length);
  expect(columns).toBeGreaterThanOrEqual(5);
  expect((await action(page, 'level:0').boundingBox())!.width).toBeGreaterThanOrEqual(44);
  await expect(page.getByRole('button', { name: 'Nivel 1 · 0 de 15 resueltos', exact: true })).toBeVisible();
  await expect(page.locator('.story')).not.toContainText('Barcelona');
  await press(page, 'level:1');
  await expect(page.locator('.sheet')).toContainText('8 aciertos');
  await press(page, 'close');
  await press(page, 'level:0');
  await expect(page.getByRole('heading', { name: 'Nivel 1', exact: true })).toBeVisible();
  await expect(page.locator('.levelPage .challenge')).toHaveCount(15);
  await expect(page.locator('.levelPage .challenge .storyIcon')).toHaveCount(15);
  await expect(page.getByRole('button', { name: 'Reto 1', exact: true })).toBeVisible();
  for (const puzzle of numberedJourney({}).levels[0].puzzles) {
    await expect(page.locator('.levelPage')).not.toContainText(puzzle.clue);
  }
  await expect(page.locator('.levelPage')).toContainText('0 de 15 resueltos');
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
  await expect(page.locator('.inbox')).toContainText('8 de 483');
});

test('Búsqueda, enlaces internos y versiones independientes en el mismo sitio', async ({ page }) => {
  // A shared link opens its puzzle even if the archive has not unlocked it.
  await page.goto('./?reto=es-' + getPuzzlesByLang('es').at(-1)!.number);
  await expect(page.locator('.puzzle')).toContainText(getPuzzlesByLang('es').at(-1)!.clue);
  await page.reload();
  await expect(page.locator('.puzzle')).toContainText(getPuzzlesByLang('es').at(-1)!.clue);
  // A playing card is part of the drawing, without a label's background.
  await page.goto('./?reto=es-371');
  await expect(page.locator('.puzzle .tok.badge').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  // A withdrawn puzzle leads home instead of opening a different one.
  await page.goto('./?reto=es-32');
  await expect(page.locator('.inbox .today')).toBeVisible();
  await page.goto('./propuesta/#win');
  await expect(page.locator('.result')).toContainText('Chocolate');
  await page.goto('./#daily');
  await expect(page.locator('.answerInput')).toBeVisible();
  await page.goto('./clasico/');
  await expect(page.locator('#root')).not.toBeEmpty();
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
  await expect(page.locator('.guide')).toContainText('GA + LEÓN = GALEÓN');
  await press(page, 'go:daily');
  await expect(page.locator('.gameBar .barTitle')).toHaveText('Jeroglíficos');
  await expect(page.getByRole('heading', { name: getPuzzlesByLang('es')[0].clue })).toBeVisible();
  await expect(page.locator('.rebusButton')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.bubble, .avatar, .typing, .thread')).toHaveCount(0);
  await expect(action(page, 'go:hints')).toHaveText('Pista');
  await expect(page.locator('.attempts')).toContainText('Intento 1 de 6');
  await press(page, 'go:help');
  await expect(page.locator('.howto')).toContainText('Mira los colores');
  await press(page, 'go:guide');
  await expect(page.locator('.guide')).toBeVisible();
  await press(page, 'back');
  await press(page, 'back');
  await expect(page.locator('.answerInput')).toBeVisible();
});

test('El archivo busca al escribir, sin perder el foco ni revelar soluciones', async ({ page }) => {
  const won = await winLevels(page, 4);
  const last = won[41];
  await page.goto('./');
  await expect(page.locator('.today.unread')).toContainText(getPuzzlesByLang('es')[0].clue);
  await expect(action(page, 'go:archive')).toContainText('60 retos desbloqueados');
  await press(page, 'go:archive');
  await expect(page.locator('.count')).toContainText('60 de 483');
  const search = page.getByRole('searchbox');
  await search.tap();
  await search.pressSequentially('42');
  await expect(search).toBeFocused();
  await expect(page.locator('.issue')).toHaveCount(1);
  await expect(page.locator('.issue')).toContainText(last.clue);
  await expect(page.locator('.archiveResults')).not.toContainText(last.answer);
  await press(page, 'archive:0');
  await expect(page.locator('.puzzle')).toContainText(last.clue);
  await press(page, 'back');
  await expect(search).toHaveValue('42');
  await search.fill('xxzzxx');
  await expect(page.locator('.archiveResults')).toContainText('No hay retos');
  await press(page, 'all');
  await expect(search).toHaveValue('');
  await expect(page.locator('.issue')).toHaveCount(8);
  await press(page, 'nextPage');
  await expect(page.locator('.pagerLabel')).toContainText('9–16');
  await press(page, 'back');
  await press(page, 'go:daily');
  await press(page, 'back');
  await expect(page.locator('.today.unread')).toHaveCount(0);
});

test('El archivo se llena con los niveles y volver a jugar no borra el acierto', async ({ page }) => {
  const [first, second] = numberedJourney({}).levels[0].puzzles;
  await page.goto('./#archive');
  await expect(page.locator('.emptyArchive')).toBeVisible();
  await expect(page.locator('.issue')).toHaveCount(0);
  await expect(page.getByRole('searchbox')).toHaveCount(0);
  await press(page, 'go:story');
  await press(page, 'level:0');
  await press(page, 'slot:0');
  await answer(page, first.answer);
  await page.goto('./#archive');
  await expect(page.locator('.issue')).toHaveCount(1);
  await expect(page.locator('.issue')).toContainText(first.clue);
  await expect(page.locator('.archive')).not.toContainText(second.clue);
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
  await expect(page.locator('.inbox')).toContainText('1 de 483');
  await expect(action(page, 'go:archive')).toContainText('1 reto desbloqueado');
});

test('Ya no se pueden crear retos, pero los enlaces recibidos se abren', async ({ page }) => {
  await page.goto('./#create');
  await expect(page.locator('.inbox')).toBeVisible();
  await expect(page.locator('[data-do="go:create"]')).toHaveCount(0);
  await page.goto('./?custom=' + encodeCustomPuzzle({
    l: 'es', c: 'word', q: '¿Con qué miro?', a: 'Ojo', e: 'Un ojo.', au: 'Paco',
    s: { layout: 'row', tokens: [{ kind: 'emoji', content: '👁️' }] },
  }));
  await expect(page.locator('.puzzle')).toContainText('¿Con qué miro?');
  await answer(page, 'Ojo');
  await expect(page.locator('.result')).toContainText('Ojo');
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
  await answer(page, storyPuzzles('es')[0].answer);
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

test('Cada intento queda como una fila de fichas de colores por palabra', async ({ page }) => {
  await page.goto('./#daily');
  const input = page.getByRole('textbox', { name: /Respuesta/ });
  await input.fill('Maravillosa');
  await input.press('Enter');
  await expect(page.locator('.board .attempt')).toHaveCount(1);
  await expect(page.locator('.attempt .sr')).toContainText('Maravillosa');
  await expect(page.locator('.attempt .t')).toHaveCount(11);
  for (const width of [347, 320, 390]) {
    await page.setViewportSize({ width, height: 752 });
    await expect.poll(() => page.locator('.feedbackWord .t').evaluateAll(nodes =>
      new Set(nodes.map(n => n.getBoundingClientRect().top)).size,
    )).toBe(1);
  }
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
  await expect(page.locator('.attempt.win .sr')).toContainText(getPuzzlesByLang('es')[0].answer);
});

test('El reto usa el teclado nativo, conserva el cursor y permite corregir y enviar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  await action(page, 'go:daily').tap();
  const input = page.getByRole('textbox', { name: /Respuesta/ });
  await expect(page.locator('.keyboard, .keyRow, [data-do^="key:"]')).toHaveCount(0);
  await expect(input).not.toBeFocused();
  await input.tap();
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
  await press(page, 'go:hints');
  await press(page, 'close');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('Entre');
  await input.selectText();
  await expect(page.locator('.draftPreview .selectedCell')).toHaveCount(5);
  await page.keyboard.insertText('Maravillosa');
  await expect(page.locator('.draftPreview .got')).toHaveCount(11);
  const field = await input.elementHandle();
  await page.locator('.composer .send').tap();
  await expect(page.locator('.attempt .sr')).toContainText('Maravillosa');
  await expect(input).toBeFocused();
  await page.keyboard.insertText('Árbol');
  await input.press('ArrowLeft');
  await expect(page.locator('.feedbackWord')).toBeVisible();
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
  await expect(input).not.toBeFocused();
  await expect.poll(canvas).toEqual(Array(5).fill('rgb(255, 255, 255)'));
  const checkEditor = async (bottom: number, inset: number) => {
    const field = (await bounds('.answerInput'))[1];
    const hint = (await bounds('.shortcuts [data-do="go:hints"]'))[1];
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
  await action(page, 'go:hints').tap();
  await action(page, 'hint:letter').tap();
  await expect(input).toBeFocused();
  await expect.poll(() => bounds('#phone')).toEqual([20, 480, 390]);
  await input.blur();
  await expect.poll(() => bounds('#phone')).toEqual([0, 844, 390]);
  await visual(810, 0);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(canvas).toEqual(Array(5).fill('rgb(0, 0, 0)'));
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', 'rgb(0, 0, 0)');
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
  await input.tap();
  await visual(460, 20);
  await expect.poll(() => bounds('#phone')).toEqual([20, 480, 390]);
  await checkEditor(480, 0);
  await expect(page.locator('.game .foot')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await expect.poll(canvas).toEqual(Array(5).fill('rgb(0, 0, 0)'));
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
  await page.locator('.answerInput').fill('x'.repeat(normalizeToInputLetters(puzzle.answer).length));
  await page.locator('.composer .send').tap();
  const words = page.locator('.feedbackWord');
  await expect(words).toHaveCount(puzzle.answer.split(/\s+/).map(normalizeToInputLetters).filter(Boolean).length);
  const layout = await words.evaluateAll(nodes => nodes.map(node => {
    const r = node.getBoundingClientRect();
    const letters = Array.from(node.children, n => n.getBoundingClientRect());
    return {
      y: r.top, visible: r.left >= 0 && r.right <= innerWidth,
      legible: letters.every(l => l.width >= 15 && l.top === letters[0].top),
    };
  }));
  expect(new Set(layout.map(word => word.y)).size).toBeGreaterThan(1);
  expect(layout.every(word => word.visible && word.legible)).toBe(true);
});

test('El ancla del Puerto se lee en la partida y el dibujo se puede ampliar sin perder el borrador', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('./?modo=historia&l=es&nivel=1');
  const preview = action(page, 'slot:9');
  await expect(preview.locator('.storyIcon .emoji .g')).toHaveText(['👨‍✈️', '⚓️']);
  const previewSizes = await preview.locator('.storyIcon .emoji .g').evaluateAll(nodes =>
    nodes.map(n => n.getBoundingClientRect().height),
  );
  expect(Math.min(...previewSizes)).toBeGreaterThanOrEqual(24);
  await preview.tap();
  const attachment = page.locator('.rebusButton');
  await expect(page.locator('.puzzle')).toContainText('¿Vinieron las dos hermanas, Ana y Mari?');
  await expect(attachment).toBeInViewport({ ratio: 1 });
  const groupSizes = () => page.locator('.draftPreview .slotWord').evaluateAll(words =>
    words.map(word => word.children.length),
  );
  expect(await groupSizes()).toEqual([4, 2]);
  const rows = await page.locator('.draftPreview .slotWord').evaluateAll(words =>
    new Set(words.map(word => Math.round(word.getBoundingClientRect().top))).size,
  );
  expect(rows).toBe(1);
  await expect(page.locator('.draftPreview .blank')).toHaveCount(6);
  await expect(page.locator('.game')).not.toContainText('4 + 2 letras');

  const glyphs = attachment.locator('.emoji .g');
  await expect(glyphs).toHaveText(['👨‍✈️', '⚓️']);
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
  expect(await groupSizes()).toEqual([4, 2]);
  await attachment.tap();
  const dialog = page.getByRole('dialog', { name: 'Jeroglífico' });
  await expect(dialog.getByRole('img', { name: /junto a un ancla/i })).toBeVisible();
  expect(await dialog.locator('.emoji .g').last().evaluate(n => n.getBoundingClientRect().height)).toBeGreaterThan(iconSizes[1]);
  await dialog.getByRole('button', { name: 'Cerrar' }).tap();
  await expect(page.locator('.answerInput')).toHaveValue('Mari');
  await page.locator('.answerInput').fill('Marina');
  await page.locator('.answerInput').press('Enter');
  await expect(page.locator('.feedbackWord').first()).toBeVisible();
  await page.getByRole('button', { name: 'Ver el jeroglífico' }).tap();
  await expect(dialog).toContainText('Ana y Mari');
});

test('La partida y su resultado se desplazan como una sola página', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 320, height: 410 });
  await page.goto('./#daily');
  for (const attempt of ['Maravillosa', 'Entretenida', 'Celebración', 'xxxxxxxxxxx', 'yyyyyyyyyyy']) {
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

test('El nivel 4 abre con las partidas antiguas y su progreso es independiente del diario', async ({ page }) => {
  const legacyWins = storyPuzzles('es').filter(p => p.story.slot <= 4);
  const oldProgress = Object.fromEntries(legacyWins.map(p => [p.id, {
    puzzleId: p.id, guesses: [buildGuessRecord(p.answer, p)], status: 'won' as const,
    revealedIndices: [], extraHintUsed: false, draft: '', events: [],
  }]));
  const extra = numberedJourney(oldProgress).levels[3].puzzles[0];
  await page.addInitScript(saved => {
    localStorage.setItem('jeroglifics-sms-v1:games:es', JSON.stringify(saved));
  }, oldProgress);
  await page.goto('./?modo=historia&l=es&nivel=4&j=1');
  await expect(page.locator('.gameBar h1')).toHaveText('Nivel 4');
  await expect(page.locator('.puzzle')).toContainText(extra.clue);
  await answer(page, extra.answer);
  await expect(page.locator('.result')).toContainText(extra.answer);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('jeroglifics-sms-v1:games:es')!));
  expect(saved[extra.id].status).toBe('won');
  expect(saved[getPuzzlesByLang('es')[0].id]).toBeUndefined();
  await page.goto('./?modo=historia&l=es&nivel=36');
  await expect(page.getByRole('dialog')).toContainText('Nivel 36');
});

test('Los retos de IA se resuelven a 320 px y los enlaces antiguos mantienen su dibujo', async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./?modo=historia&l=es&nivel=1&j=6');
  await expect(page.locator('.puzzle')).toContainText('¿Vinieron las dos hermanas, Ana y Mari?');
  const { levels } = numberedJourney({});
  const wins = levels.flatMap(l => l.puzzles.filter(p => !p.generated).slice(0, 8));
  await page.addInitScript(saved => {
    localStorage.setItem('jeroglifics-sms-v1:games:es', JSON.stringify(saved));
  }, Object.fromEntries(wins.map(p => [p.id, {
    puzzleId: p.id, guesses: [buildGuessRecord(p.answer, p)], status: 'won',
    revealedIndices: [], extraHintUsed: false, draft: '', events: [],
  }])));
  for (const level of levels) {
    for (const p of level.puzzles.filter(p => p.generated)) {
      await page.goto('./?modo=historia&l=es&nivel=' + level.number + '&j=' + p.linkSlot);
      await expect(page.locator('.puzzle .clue')).toHaveText(p.clue);
      const fits = await page.locator('.puzzle .tok').evaluateAll(nodes => nodes.length > 0 &&
        nodes.every(n => n.getBoundingClientRect().left >= -1 && n.getBoundingClientRect().right <= 321));
      expect(fits, p.answer).toBe(true);
      await answer(page, p.answer);
      await expect(page.locator('.result.won')).toContainText('Jeroglífico creado con IA');
    }
  }
});
