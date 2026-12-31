// Builds dist-pages/revisar/: every puzzle with its answer and hints, for the author to
// comment on from the phone. Its source is design/revisar/index.src.html. Nothing links to it.
import { createRequire } from 'node:module';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const { build } = createRequire(import.meta.resolve('vite'))('esbuild');

const out = new URL('../dist-pages/revisar/', import.meta.url);
mkdirSync(out, { recursive: true });
const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import { numberedJourney } from './src/data/historicalEdition';
    import { calendar } from './src/data/historical';
    import { rooms } from './src/data/cine';
    import { hintsOf } from './src/data/hints';
    import { whyOf } from './src/data/why';
    import { art } from './design/sms/src/graphics.js';
    const number = p => p.id.match(/(\\d+)$/)[1];
    const row = (p, k, g) => ({ k, g, clue: p.clue, answer: p.answer, why: p.explanation, because: whyOf(p), hints: hintsOf(p).filter(Boolean), art: art(p) });
    const levels = numberedJourney({}).levels.flatMap((l, i) => l.puzzles.map(p => row(p, number(p), 'Nivel ' + (i + 1))));
    const seen = new Set(levels.map(p => p.k));
    export const smallest = Math.min(...numberedJourney({}).levels.map(l => l.puzzles.length));
    export const puzzles = [...levels,
      ...calendar.filter(p => !seen.has(number(p))).map(p => row(p, number(p), 'Solo en Hoy')),
      ...rooms.flatMap(r => r.films.map(p => row(p, 'C' + p.number, 'Cine: ' + r.title)))];` },
  bundle: true, format: 'esm', write: false, platform: 'node',
  define: { __SEPARATE_ARCHIVE__: 'false' },
  plugins: [{ name: 'icons', setup(b) {
    b.onResolve({ filter: /^ui:icons$/ }, () => ({ path: 'icons', namespace: 'none' }));
    b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: '{}', loader: 'json' }));
  } }],
});
const { puzzles, smallest } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
if (new Set(puzzles.map(p => p.k)).size !== puzzles.length) throw new Error('Retos repetidos');

// Eight wins open the next level, so nobody may be left without room to skip one.
if (smallest < 9) throw new Error('Hay un nivel con solo ' + smallest + ' retos: añade retos o reparte menos niveles');

const css = readFileSync(new URL('../design/sms/src/app.css', import.meta.url), 'utf8');
const rebus = css.slice(css.indexOf('/* ---------- Rebus ---------- */'), css.indexOf('.rebus.hero{'));
// Notes written before a round have been dealt with: the page shows them as past ones.
const { rondas, primero = [] } = JSON.parse(readFileSync(new URL('../design/revisar/hechos.json', import.meta.url), 'utf8'));
for (const { cuando, cambiados, sinCambio } of rondas) {
  for (const p of puzzles) {
    if (cambiados.includes(p.k)) p.new = 1;
    if (cambiados.includes(p.k) || sinCambio.includes(p.k)) p.done = Date.parse(cuando);
  }
}
// The ones that come out soon in Hoy have a group of their own, first in the menu. They keep their number and notes.
const soon = primero.map(k => puzzles.find(p => p.k === k)).filter(Boolean);
for (const p of soon) p.g = 'Próximos en Hoy';
const sorted = [...puzzles.filter(p => !soon.includes(p)), ...soon];
writeFileSync(new URL('retos.json', out), JSON.stringify(sorted));
writeFileSync(new URL('index.html', out),
  readFileSync(new URL('../design/revisar/index.src.html', import.meta.url), 'utf8').replace('%%rebus%%', () => rebus));
copyFileSync(new URL('../node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2', import.meta.url), new URL('letra.woff2', out));
for (const file of ['revisar.webmanifest', 'sw.js', 'icono-180.png', 'icono-512.png'])
  copyFileSync(new URL('../design/revisar/' + file, import.meta.url), new URL(file, out));
const groups = Map.groupBy(puzzles, p => p.g.replace(/[ :].*/, ''));
console.log('Revisar: ' + [...groups].map(([g, l]) => g + ' ' + l.length).join(', ') + ' · sin pistas ' + puzzles.filter(p => !p.hints.length).length);
