// Builds the difficulty test (dist-valorar/): every puzzle of Niveles, drawn as in the app, for
// the author to grade. Its source is design/valorar/index.src.html.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const { build } = createRequire(import.meta.resolve('vite'))('esbuild');

const out = new URL('../dist-valorar/', import.meta.url);
mkdirSync(out, { recursive: true });
const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import { numberedJourney } from './src/data/historicalEdition';
    import { art } from './design/sms/src/graphics.js';
    export const puzzles = numberedJourney({}).levels.flatMap(l => l.puzzles).map(p => ({
      n: Number(p.id.match(/(\\d+)$/)[1]), clue: p.clue, answer: p.answer, why: p.explanation, art: art(p),
    }));` },
  bundle: true, format: 'esm', write: false, platform: 'node',
  define: { __SEPARATE_ARCHIVE__: 'false' },
  plugins: [{ name: 'icons', setup(b) {
    b.onResolve({ filter: /^ui:icons$/ }, () => ({ path: 'icons', namespace: 'none' }));
    b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: '{}', loader: 'json' }));
  } }],
});
const { puzzles } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));

// Golden-ratio steps through the ladder: wherever the author stops, the graded ones are
// spread evenly over all the levels.
const gcd = (a, b) => b ? gcd(b, a % b) : a;
let step = Math.round(puzzles.length * 0.618);
while (gcd(step, puzzles.length) !== 1) step++;
const order = puzzles.map((_, i) => puzzles[(i * step + 7) % puzzles.length]);
if (new Set(order.map(p => p.n)).size !== puzzles.length) throw new Error('Retos repetidos');

const css = readFileSync(new URL('../design/sms/src/app.css', import.meta.url), 'utf8');
const rebus = css.slice(css.indexOf('/* ---------- Rebus ---------- */'), css.indexOf('.rebus.hero{'));
writeFileSync(new URL('retos.json', out), '[\n' + order.map(p => JSON.stringify(p)).join(',\n') + '\n]\n');
writeFileSync(new URL('index.html', out),
  readFileSync(new URL('../design/valorar/index.src.html', import.meta.url), 'utf8').replace('%%rebus%%', () => rebus));
console.log(order.length + ' retos en dist-valorar/');
