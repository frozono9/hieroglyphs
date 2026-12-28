import type { Language, Puzzle, PuzzleCategory, RebusScene, RebusToken } from '../../types/game';
import { describeScene } from '../../lib/describeScene';
import { I18N } from '../i18n';
import { batut, blancoYNegro, carasYCaretas, cubaAmerica, diario, elDiaDePalencia, elDiluvio, elGarbanzo, elHogar, esteban, frayMocho, gatoNegro, ilustracionBarcelonesa, montesdeoca, mundoGrafico, mundoUruguayo, museoUniversal, ocon, pbt, plumaYLapiz, rojoYBlanco, sigloPintoresco, tocat, xerrem } from '../editions/credits';
import { cinema, element, row, stack, type } from '../editions/edition';
import { keys } from './press';
import { content as catalogue } from '../content';

// One editorial record per line: category/difficulty[/credit], answer, reading,
// artwork, question, optional hint for the player, and the complete explanation.
// A space separates pieces, / starts a second row, // adds a line, {} encloses
// another piece. ^ reads backwards, ~ crosses out, ! highlights, @ is an element,
// [0-50] keeps only that part of an emoji or a letter, from left to right in percent.
// & is a card, < shrinks, > enlarges, % rotates a quarter turn, %% a half turn, %%% three quarters, %135 those degrees, : adds a caption and _ a space. ¦ divides two columns.
// # is one of our own drawings, for what no emoji says: #DO to #SI mark that note on the
// scale (graphics.js) and the others are in drawings.ts.
// Examples: ^☀️, A{B}, @Fe, DO:♫. A visible gap should use □.
const categories: Record<string, PuzzleCategory> = {
  w: 'word', f: 'phrase', m: 'movie', p: 'person', l: 'place', c: 'culture',
};
const symbols = ('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr ' +
  'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu ' +
  'Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr ' +
  'Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og').split(' ');
// Unicode property tables differ between the browser and the build machine
// (e.g. the chess rook). Keep authored glyphs and their alt text consistent.
const pictogram = /[\u231a\u231b\u23e9-\u23fa\u2600-\u27bf\u2b00-\u2bff\ufe0f\u{1f000}-\u{1faff}]/u;

function piece(spelling: string): RebusToken {
  // Unlike the scene-wide braces, AB[QUI] can occur several times in a stacked drawing.
  const nested = /^([A-ZÑ]{1,4})\[([A-ZÑ]{1,4})\]$/.exec(spelling);
  if (nested) return { ...type(nested[1]), inset: nested[2] };
  const cut = /^(.+)\[(\d+)-(\d+)\]$/.exec(spelling);
  if (cut) {
    const [from, to] = [Number(cut[2]), Number(cut[3])];
    const token = piece(cut[1]);
    if ((token.kind !== 'emoji' && token.kind !== 'text') || from >= to || to > 100 || (from > 0 && to < 100)) throw new Error('Malformed cut: ' + spelling);
    return { ...token, crop: [from, to] };
  }
  const [base, sub, extra] = spelling.split(':');
  const content = base.replace(/^%135|^[<>~!^&%]+/, '').replaceAll('_', ' ');
  if (!content.trim() || extra !== undefined || sub === '') throw new Error('Malformed piece: ' + spelling);
  if (content.startsWith('@')) {
    if (base !== content || sub) throw new Error('Unsupported element modifier: ' + spelling);
    const symbol = content.slice(1);
    const atomicNumber = symbols.indexOf(symbol) + 1;
    if (!atomicNumber) throw new Error('Unknown symbol ' + symbol);
    return element(symbol, atomicNumber);
  }
  if (content.startsWith('#')) {
    const name = content.slice(1);
    if (!/^[<>^]?#/.test(base) || sub || !(/^(DO|RE|MI|FA|SOL|LA|SI)$/.test(name) || name in catalogue.drawings)) throw new Error('Unknown drawing: ' + spelling);
    return { kind: 'drawing', content: name, ...(base[0] === '^' && { flipX: true }),
      ...(base[0] === '>' && { size: 'xxl' as const }), ...(base[0] === '<' && { size: 'sm' as const }) };
  }
  const token = type(content);
  if (base.startsWith('&')) token.kind = 'badge';
  else if (/^[+×=÷→←−-]$/.test(content)) token.kind = 'operator';
  else if (pictogram.test(content) && content !== '♫') token.kind = 'emoji';
  else if (content.length > 3) token.size = 'md';
  if (base.startsWith('<')) token.size = 'sm';
  if (base.startsWith('>')) token.size = 'xxl';
  if (base.startsWith('%')) token.rotate = base.startsWith('%135') ? 135 : base.startsWith('%%%') ? 270 : base.startsWith('%%') ? 180 : 90;
  if (base.includes('^')) token.flipX = true;
  if (base.includes('!')) token.accent = true;
  if (base.includes('~')) token.strike = true;
  if (sub) token.sub = sub.replaceAll('_', ' ');
  return token;
}

const pieces = (s: string) => s.trim().split(/\s+/).map(piece);
export function artwork(composition: string): RebusScene {
  const scene = compose(composition);
  const cuts = [...scene.tokens, ...(scene.bottomTokens ?? [])].filter(token => token.crop);
  // A lone piece shows what was taken away. Two halves of one drawing explain themselves.
  for (const token of cuts) {
    if (cuts.filter(other => other.content === token.content).length === 1) token.ghost = true;
  }
  return scene;
}
function compose(composition: string): RebusScene {
  const rows = composition.split(/ (\/{1,2}|¦) /);
  if (rows.length > 3 || (/[{}]/.test(composition) &&
      (rows.length !== 1 || !/^[^{}]+\{[^{}]+\}[^{}]*$/.test(composition)))) {
    throw new Error('Unsupported layout: ' + composition);
  }
  if (composition.includes('{')) {
    const [before, inside, after] = composition.split(/[{}]/);
    return { layout: 'inside', tokens: pieces(before + after),
      containerIndex: pieces(before).length - 1, bottomTokens: pieces(inside) };
  }
  const [top, separator, bottom] = rows;
  if (!bottom) return row(...pieces(top));
  if (separator === '¦') return { layout: 'split', tokens: pieces(top), bottomTokens: pieces(bottom) };
  return stack(pieces(top), pieces(bottom), separator === '//');
}

function credit(code: string): Puzzle['source'] {
  if (!code) return;
  if (!/^[a-zFGP]\d+$/.test(code)) throw new Error('Invalid reference: ' + code);
  const n = Number(code.slice(1));
  switch (code[0]) {
    case 'v':
      if (!keys[n]) throw new Error('Unknown press reference: ' + code);
      return keys[n];
    case 'q': return elGarbanzo(n);
    case 'm': return museoUniversal(code.slice(1));
    case 'k': return gatoNegro(n);
    case 'i': return ilustracionBarcelonesa(n);
    case 's': return sigloPintoresco(code.slice(1));
    case 'c': return cubaAmerica(code.slice(1));
    case 'd': return elDiluvio(code.slice(1));
    case 'b': return batut(n);
    case 'a': return montesdeoca(n);
    case 'o': return ocon(n);
    case 'e': return esteban(Math.ceil(n / 15), (n - 1) % 15 + 1);
    case 'x': return xerrem(n);
    case 'r': return cinema(n);
    case 't': return tocat(n);
    case 'p': return carasYCaretas(code.slice(1));
    case 'y': return pbt(code.slice(1));
    case 'u': return mundoUruguayo(code.slice(1));
    case 'f': return elDiaDePalencia(code.slice(1));
    case 'l': return diario(code.slice(1));
    case 'F': return frayMocho(code.slice(1));
    case 'G': return mundoGrafico(code.slice(1));
    case 'P': return plumaYLapiz(code.slice(1));
    case 'w': return elHogar(code.slice(1));
    case 'z': return rojoYBlanco(code.slice(1));
    // Two digits for the year, then the page of the scan. The prefix identifies the signature.
    case 'n': case 'j': case 'g': case 'h':
      return blancoYNegro(code.slice(1, 3), Number(code.slice(3)), code[0]);
    default: throw new Error('Unknown reference ' + code);
  }
}

export type Issue = Puzzle & { reading: string; sceneDescription: string };
export function compile(lang: Language, lines: string, offset: number): Issue[] {
  let number = offset;
  return lines.trim().split('\n').filter(Boolean).flatMap(line => {
    // «-12» leaves out twelve withdrawn issues, so later ones keep their number and saved games.
    if (/^-\d+$/.test(line)) { number += Number(line.slice(1)); return []; }
    number += 1;
    const fields = line.trim().split('|');
    const [key, answer, reading, composition, clue, extraHint, explanation] = fields;
    const category = categories[key[0]];
    const difficulty = Number(key[1]);
    if (fields.length !== 7 || !category || (difficulty !== 1 && difficulty !== 2 && difficulty !== 3)) {
      throw new Error('Check entry ' + key + ' ' + answer);
    }
    const scene = artwork(composition);
    const description = describeScene(scene, I18N[lang], false);
    const sceneDescription = (lang === 'ca' ? 'A la làmina, ' : 'En la lámina, ') + description + '.';
    return [{ id: lang + '-v2-' + number, lang, number, answer, reading, category,
      difficulty, scene, sceneDescription, clue, extraHint, explanation, source: credit(key.slice(2)) }];
  });
}
