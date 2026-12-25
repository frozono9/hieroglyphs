import { describe, expect, it } from 'vitest';
import { normalizeToInputLetters } from '../lib/gameEngine';
import { getPuzzlesByLang, historical, puzzleByNumber } from './historical';
import { levelsBefore, library, numberedJourney } from './historicalEdition';
import { waves } from './ladder';
import { retired } from './retired';
import { givenLetters } from '../lib/givenWords';

const comprimido = (p: { id: string }) => /-v2-3\d{3}$/.test(p.id);

describe('calendario de Hoy', () => {
  const days = getPuzzlesByLang('es');
  it('dura más de un año sin repetir', () => {
    expect(days.length).toBeGreaterThanOrEqual(366);
    expect(new Set(days.map(p => p.id)).size).toBe(days.length);
    expect(new Set(days.map(p => normalizeToInputLetters(p.answer))).size).toBe(days.length);
  });
  it('se alarga por el final: los días ya publicados no cambian', () => {
    expect(days.slice(0, historical.length)).toEqual(historical);
    expect(days.slice(historical.length).every(comprimido)).toBe(true);
  });
});

describe('edición histórica', () => {
  it('solo incluye jeroglíficos de prensa y no repite soluciones', () => {
    expect(historical).toHaveLength(279);
    expect(library.revista.size).toBe(193);
    expect(library.diluvio.size).toBe(25);
    expect(library.cuba.size).toBe(1);
    expect(library.gato.size).toBe(2);
    expect(library.barcelonesa.size).toBe(5);
    expect(library.museo.size).toBe(43);
    expect(library.garbanzo.size).toBe(8);
    expect(library.siglo.size).toBe(2);
    expect(Object.values(library).flatMap(book => [...book.native.values()]).sort((a, b) => a.number - b.number)).toEqual(historical);
    expect(new Set(historical.map(p => normalizeToInputLetters(p.answer))).size).toBe(279);
    expect(new Set(historical.map(p => JSON.stringify(p.scene))).size).toBe(279);
    for (let n = 498; n <= 854; n++) expect(puzzleByNumber('es', n)).toBeUndefined();
    for (const p of historical) {
      if (p.source?.title.startsWith('El Garbanzo')) {
        expect(p.source.url).toMatch(/^https:\/\/ddd\.uab\.cat\/pub\/garbanzo\/garbanzo_a187(?:2(?:m8)?|3)n\d+\.pdf#page=4$/);
      } else if (p.source?.title.startsWith('El Museo Universal')) {
        expect(p.source.url).toMatch(/^https:\/\/archive\.org\/details\/(?:ElMuseoUniversal18(?:57|60|65|69)|elmuseouniversal18(?:6[3468]w|6[27])|LaIlustracinEspaolaYAmericana1859)\/page\/n\d+$/);
      } else if (p.source?.title.startsWith('El Gato Negro')) {
        expect(p.source.url).toMatch(/^https:\/\/ddd\.uab\.cat\/pub\/gatneg\/gatneg_a1898m\d+d\d+n\d+\.pdf#page=18$/);
      } else if (p.source?.title.startsWith('El Siglo Pintoresco')) {
        expect(p.source.url).toMatch(/^https:\/\/archive\.org\/details\/elsiglopintoresc0[13]madr\/page\/n\d+$/);
      } else if (p.source?.title.startsWith('La Ilustración Barcelonesa')) {
        expect(p.source.url).toMatch(/^https:\/\/archive\.org\/details\/lailustracionbar00unse\/page\/n\d+$/);
      } else if (p.number === 927) {
        expect(p.source?.url).toContain('bncjm_Cuba-y-America_1908-02-05.pdf#page=12');
      } else if (p.source?.title.startsWith('El Diluvio')) {
        expect(p.source?.url).toMatch(/^https:\/\/ddd\.uab\.cat\/pub\/dilsupilu\/dilsupilu_a19(?:0[567]|11)m\d+n\d+\.pdf#page=\d+$/);
      } else expect(p.source?.url).toMatch(/^https:\/\/archive\.org\/details\/blancoynegro\d+unse\/page\/n\d+$/);
    }
  });
  it('se lee con emojis: sin rótulos y con letras solo cuando no hay otra salida', () => {
    const pieces = (p: (typeof historical)[number]) => [...p.scene.tokens, ...(p.scene.bottomTokens ?? [])];
    // What a drawing cannot say goes in the written hint, never under the drawing.
    expect(historical.filter(p => pieces(p).some(token => token.sub))).toEqual([]);
    const lettered = historical.filter(p => pieces(p).some(token => token.kind === 'text'));
    // Roughly one in five: a syllable no emoji can say, never most of the drawing.
    expect(lettered.length).toBeLessThanOrEqual(75);
    for (const p of lettered) {
      const letters = pieces(p).filter(token => token.kind === 'text');
      expect(letters.length, p.answer).toBeLessThanOrEqual(2);
      expect(letters.length, p.answer).toBeLessThan(pieces(p).length);
      for (const { content } of letters) {
        expect(normalizeToInputLetters(content).length, p.answer).toBeLessThan(normalizeToInputLetters(p.answer).length * 0.67);
      }
    }
    // The question never gives letters away.
    expect(numberedJourney({}).levels.flatMap(l => l.puzzles).filter(p => /empieza por/i.test(p.clue))).toEqual([]);
    expect(puzzleByNumber('es', 895)?.source?.url).toBe(
      'https://ddd.uab.cat/pub/dilsupilu/dilsupilu_a1905m1n19.pdf#page=14',
    );
  });

  it('parte el dibujo donde se parte la palabra', () => {
    const gull = puzzleByNumber('es', 388)!;
    expect(gull.scene.tokens.map(t => [t.content, t.crop, t.ghost])).toEqual([
      ['🐈', [0, 50], undefined], ['👀', undefined, undefined], ['🐈', [50, 100], undefined],
    ]);
    expect(gull.sceneDescription).toContain('🐈 (solo el principio), 👀, 🐈 (solo el final)');
    // A lone piece keeps a faint trace of what was taken away.
    expect(puzzleByNumber('es', 886)!.scene.tokens[0]).toMatchObject({ content: '🏠', crop: [0, 70], ghost: true });
    expect(puzzleByNumber('es', 927)!.scene.tokens[0]).toMatchObject({ content: 'U', size: 'xxl' });
  });

  it('abre con cinco niveles fáciles de IA y sigue con 279 históricos y 729 comprimidos, sin mezclar partidas diarias', () => {
    const levels = numberedJourney({}).levels;
    expect(levels).toHaveLength(100);
    expect(numberedJourney({}).totalPuzzles).toBe(1058);
    expect(levels.map(l => l.threshold)).toEqual(levels.map((_, i) => i * 8));
    // The comprimidos come in turns: at most three of the former levels in a row.
    const all = levels.flatMap(l => l.puzzles);
    expect(new Set(all.filter(comprimido).map(p => p.id)).size).toBe(729);
    let run = 0;
    expect(Math.max(...all.map(p => run = comprimido(p) ? run + 1 : 0))).toBeLessThanOrEqual(36);
    expect(levels.every(l => [10, 11].includes(l.puzzles.length))).toBe(true);
    // Dealing them again in a hundred levels has not changed their order.
    expect(all.map(p => p.id)).toEqual(levelsBefore.flat());
    const old = all.slice(50).filter(p => !comprimido(p));
    expect(old.map(p => p.id).sort()).toEqual(historical.map(p => 'level-v1-' + p.id).sort());
  });

  it('los cinco primeros niveles se leen tal cual, sin repetir nada de los históricos', () => {
    const levels = numberedJourney({}).levels;
    const starters = levels.slice(0, 5).flatMap(l => l.puzzles), old = levels.slice(5).flatMap(l => l.puzzles);
    const key = (s: string) => normalizeToInputLetters(s);
    expect(starters).toHaveLength(50);
    expect(starters.every(p => p.generated && !p.source && p.difficulty === 1)).toBe(true);
    expect(old.some(p => p.generated)).toBe(false);
    expect(new Set([...starters, ...old].map(p => p.id)).size).toBe(1058);
    expect(new Set([...starters, ...old].map(p => key(p.answer))).size).toBe(1058);
    expect(new Set([...starters, ...old].map(p => JSON.stringify(p.scene))).size).toBe(1058);
    for (const p of starters) {
      expect(key((p as unknown as { reading: string }).reading), p.answer).toBe(key(p.answer));
      expect([...p.scene.tokens, ...(p.scene.bottomTokens ?? [])].length, p.answer).toBeLessThanOrEqual(3);
      // The solution must not slip out in the question or in the hint.
      for (const word of p.answer.split(' ').filter(w => key(w).length > 3)) {
        expect(key(p.clue), p.answer).not.toContain(key(word));
        expect(key(p.extraHint), p.answer).not.toContain(key(word));
      }
    }
  });

  it('cada reto tiene su propia pregunta, corta y abierta: sin el dibujo no se puede acertar', () => {
    const clues = numberedJourney({}).levels.flatMap(l => l.puzzles).map(p => p.clue);
    expect(clues.filter((c, i) => clues.indexOf(c) !== i)).toEqual([]);
    // Long questions, or a sentence before the question, are how the old ones gave the answer away.
    expect(clues.filter(c => !/^¿[^?]{3,60}\?$/.test(c))).toEqual([]);
  });

  it('sube de dificultad: empieza con respuestas cortas y nunca baja de categoría', () => {
    const levels = numberedJourney({}).levels;
    const order = levels.flatMap(l => l.puzzles.map(p => p.difficulty));
    expect(order).toEqual([...order].sort());
    const letters = (from: number, to: number) => {
      const answers = levels.slice(from, to).flatMap(l => l.puzzles.map(p => normalizeToInputLetters(p.answer).length));
      return answers.reduce((a, b) => a + b, 0) / answers.length;
    };
    expect(letters(0, 5)).toBeLessThan(letters(5, 15));
    expect(letters(5, 15)).toBeLessThan(letters(84, 100));
  });

  it('conserva los niveles abiertos de quien ya jugaba antes de añadir niveles', () => {
    const win = (ids: string[]) => Object.fromEntries(ids.map(id => [id, { status: 'won', guesses: [], revealedIndices: [] }])) as never;
    const open = (journey: ReturnType<typeof numberedJourney>) => journey.levels.filter(l => l.available).length;
    const levels = numberedJourney({}).levels, first = levelsBefore.filter(ids => !ids.some(id => Number(id.split('-').at(-1)) >= 3000));
    const reachable = (journey: ReturnType<typeof numberedJourney>, ids: string[]) => { const now = new Set(journey.levels.filter(l => l.available).flatMap(l => l.puzzles.map(p => p.id))); return ids.every(id => now.has(id)); };
    // Twenty wins used to open three historical levels. Each one is still open where it sits now.
    const old = getPuzzlesByLang('es').slice(0, 20).map(p => 'level-v1-' + p.id);
    const journey = numberedJourney(win(old));
    expect(journey.totalSolved).toBe(20);
    expect(reachable(journey, first.slice(0, 8).flat())).toBe(true);
    expect(old).not.toContain(journey.suggested?.id);
    for (const n of [40, 48, 100, 160, 239]) {
      const wins = first.flatMap(l => l.slice(0, 8)).slice(0, n);
      expect(reachable(numberedJourney(win(wins)), first[Math.floor(n / 8)]), String(n)).toBe(true);
    }
    // A new player climbs one level every eight wins, or a little faster because of those rules.
    const ids = levels.flatMap(l => l.puzzles.slice(0, 8).map(p => p.id));
    expect(open(numberedJourney({}))).toBe(1);
    for (let n = 0; n < ids.length; n++) {
      const natural = Math.floor(n / 8) + 1, now = open(numberedJourney(win(ids.slice(0, n))));
      expect(now >= natural && now <= natural + 8, n + ': ' + now).toBe(true);
      if (n < 48) expect(now, String(n)).toBe(natural);
    }
    expect(open(numberedJourney(win(ids)))).toBe(100);
  });

  it('una tanda nueva no cierra lo que abrieron las anteriores', () => {
    const win = (ids: string[]) => Object.fromEntries(ids.map(id => [id, { status: 'won', guesses: [], revealedIndices: [] }])) as never;
    const latest = new Set(waves.at(-1)!.flatMap(([, numbers]) => numbers));
    // What a player saw before the last wave, solving eight puzzles in each level.
    const before = levelsBefore.filter(level => !level.some(id => latest.has(Number(id.split('-').at(-1)))));
    expect(before).toHaveLength(84);
    const ids = before.flatMap(l => l.slice(0, 8));
    for (let n = 0; n < ids.length; n++) {
      const journey = numberedJourney(win(ids.slice(0, n)));
      const now = new Set(journey.levels.filter(l => l.available).flatMap(l => l.puzzles.map(p => p.id)));
      expect(before[Math.floor(n / 8)].every(id => now.has(id)), String(n)).toBe(true);
    }
  });

  it('retira frases olvidadas sin cerrar niveles a quien ya las había resuelto', () => {
    expect(retired.size).toBe(44);
    for (const number of retired) expect(puzzleByNumber('es', number)).toBeUndefined();
    const progress = Object.fromEntries([...retired].slice(0, 16)
      .map(n => ['level-v1-es-v2-' + n, { status: 'won', guesses: [], revealedIndices: [] }]));
    const journey = numberedJourney(progress as never);
    // Sixteen wins: the third historical level, with five of comprimidos before it.
    const now = new Set(journey.levels.filter(l => l.available).flatMap(l => l.puzzles.map(p => p.id)));
    expect(levelsBefore.slice(0, 13).flat().every(id => now.has(id))).toBe(true);
    expect(journey.totalSolved).toBe(0);
  });

  it('da escritas las palabras pequeñas de las frases largas, no las que juegan en el dibujo', () => {
    const shown = (number: number) => {
      const p = puzzleByNumber('es', number)!, given = givenLetters(p);
      return Array.from(normalizeToInputLetters(p.answer), (c, i) => given.includes(i) ? c : '·').join('');
    };
    expect(shown(980)).toBe('ENLA······YENLA····SE·······LOS······');
    expect(shown(454)).toBe('·····LA······YLA·····');
    // ALA UNA, ALAS DOS, ALAS TRES. And short answers are never touched.
    expect(givenLetters(puzzleByNumber('es', 391)!)).toEqual([]);
    expect(givenLetters(puzzleByNumber('es', 392)!)).toEqual([]);
    for (const p of historical) expect(givenLetters(p).length).toBeLessThan(normalizeToInputLetters(p.answer).length / 2);
  });
});
