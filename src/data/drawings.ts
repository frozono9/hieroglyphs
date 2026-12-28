// Six crests across the drawing, filled down to its base.
const wave = (y: number, shift = 0)=>`M${-shift} ${y}${'q6.25 -9 12.5 0t12.5 0'.repeat(7)}V104H${-shift}Z`

const emoji = (size: number, texts: [x: number, y: number, text: string, size?: number][]) =>
  `<g font-size="${size}" style="font-family:var(--emoji)" text-anchor="middle" fill="currentColor" stroke="none">${texts.map(([x, y, text, own]) => `<text x="${x}" y="${y}"${own ? ` font-size="${own}"` : ''}>${text}</text>`).join('')}</g>`;
// The scale of graphics.js with DO marked, bolder: it goes inside another drawing.
const lowDo = [8, 24, 40, 56, 72].map(y => `<path d="M2 ${y}H98" stroke-width="3" opacity=".45"/>`).join('') +
  [1, 2, 3, 4, 5, 6].map(i => `<circle cx="${13 + i * 12.3}" cy="${84 - i * 8}" r="5" fill="currentColor" stroke="none" opacity=".34"/>`).join('') +
  '<ellipse cx="13" cy="84" rx="12" ry="9.4" transform="rotate(-20 13 84)" fill="currentColor" stroke="none"/><path d="M23 81V42" stroke-width="5.5"/>';

/**
 * What no emoji says, drawn in ink like the letters (.tok.drawing in app.css). The apps download
 * these with the puzzles, so they can only be plain shapes: `isPlainDrawing` in content.ts checks it.
 * `plain` stands for the drawing where only text fits, as in what is shared.
 */
export const drawings: Record<string, { es: string; ca: string; plain: string; svg: string }> = {
  OJO: {
    es: 'el ojo de Ra', ca: 'l’ull de Ra', plain: '👁️',
    svg: '<svg viewBox="0 0 100 80" style="width:1.16em"><g stroke-width="6.5"><path d="M6 14C30 2 66 2 94 16"/><path d="M4 35C24 17 62 15 92 33 66 52 30 52 4 35Z"/><path d="M41 49C41 60 39 68 35 76"/><path d="M56 48C62 62 76 70 86 66c8-4 5-14-3-12-5 1-5 7-1 8"/></g><circle cx="48" cy="33" r="10.5" fill="currentColor" stroke="none"/></svg>',
  },
  GARRA: {
    es: 'tres marcas de garra', ca: 'tres marques d’urpa', plain: '🐾',
    svg: '<svg viewBox="0 0 90 90" style="width:1em"><g fill="currentColor" stroke="none"><path d="M30 4C27 34 20 60 4 84 28 64 38 36 30 4Z"/><path d="M57 4C54 36 45 63 27 88 54 66 66 36 57 4Z"/><path d="M84 6C81 36 73 60 56 82 80 63 92 36 84 6Z"/></g></svg>',
  },
  PISO: {
    es: 'la letra griega pi partida por la mitad, con el texto «SO» en medio',
    ca: 'la lletra grega pi partida per la meitat, amb el text «SO» al mig', plain: 'π',
    svg: '<svg viewBox="0 0 190 92" style="width:2.3em"><path d="M62 16H128" stroke-width="3" stroke-dasharray="1 8" opacity=".5"/><g stroke-width="12"><path d="M6 25C10 18 16 16 26 16H50"/><path d="M34 16C34 46 31 66 20 82"/><path d="M140 16H184"/><path d="M156 16V64C156 78 166 84 178 78"/></g><text x="95" y="80" font-size="54" text-anchor="middle" fill="currentColor" stroke="none" style="font-weight:700;letter-spacing:-.03em">SO</text></svg>',
  },
  REYES: {
    es: 'tres reyes en fila, con un círculo alrededor del segundo',
    ca: 'tres reis en fila, amb un cercle al voltant del segon',
    plain: '👑',
    svg: `<svg viewBox="0 0 250 96" style="width:2.6em"><g font-size="62" style="font-family:var(--emoji)" text-anchor="middle" fill="currentColor" stroke="none"><text x="38" y="70">🤴🏻</text><text x="125" y="70">🤴🏽</text><text x="212" y="70">🤴🏿</text></g><ellipse cx="125" cy="48" rx="42" ry="44" stroke="#e5342b" stroke-width="6"/></svg>`,
  },
  ESTE: {
    es: 'una brújula que señala el este', ca: 'una brúixola que assenyala l’est', plain: '🧭',
    svg: '<svg viewBox="0 0 120 120" style="width:1.3em"><circle cx="60" cy="60" r="55" stroke-width="6"/><g font-size="22" text-anchor="middle" fill="currentColor" stroke="none" style="font-weight:700"><text x="60" y="29">N</text><text x="60" y="107">S</text><text x="20" y="68">O</text><text x="99" y="68">E</text></g><path d="M32 60L58 50V70Z" fill="currentColor" stroke="none" opacity=".35"/><path d="M88 60L58 50V70Z" fill="#e5342b" stroke="none"/></svg>',
  },
  CIMA: {
    es: 'una montaña enorme al lado de unas casas diminutas', ca: 'una muntanya enorme al costat d’unes cases diminutes', plain: '🏔️',
    svg: `<svg viewBox="0 0 176 124" style="width:1.9em">${emoji(112, [[88, 102, '🏔️'], [16, 112, '🏠', 22], [40, 114, '🌳', 20], [138, 114, '🌳', 20], [161, 112, '🏠', 22]])}</svg>`,
  },
  SACO: {
    es: 'una bolsa con un agujero', ca: 'una bossa amb un forat', plain: '🛍️',
    svg: '<svg viewBox="0 0 104 120" style="width:1.1em"><path d="M34 36C34 0 70 0 70 36" stroke="#6b4a2b" stroke-width="6"/><path d="M12 32H92L99 114H5Z" fill="#c8935a" stroke="#6b4a2b" stroke-width="5"/><path d="M36 66L48 58 58 65 72 60 74 76 82 86 68 92 60 102 48 94 32 96 36 82 26 74Z" fill="#2b1d12" stroke="#f0d3ae" stroke-width="3"/></svg>',
  },
  ANILLO: {
    es: 'un anillo con la nota do dentro, en un pentagrama', ca: 'un anell amb la nota do a dins, en un pentagrama', plain: '💍',
    svg: `<svg viewBox="0 0 140 168" style="width:1.35em"><circle cx="70" cy="100" r="62" stroke="#e0a82e" stroke-width="10"/><path d="M50 8H90L104 22 70 48 36 22Z" fill="#9fdcff" stroke="#4aa8dc" stroke-width="4"/><path d="M36 22H104M56 22L70 46 84 22" stroke="#4aa8dc" stroke-width="3"/><g transform="translate(30 66) scale(.8)">${lowDo}</g></svg>`,
  },
  RUMOR: {
    es: 'una boca que habla a una oreja, con una tilde encima', ca: 'una boca que parla a una orella, amb un accent a sobre', plain: '🗣️👂',
    svg: `<svg viewBox="0 0 150 124" style="width:1.6em">${emoji(66, [[40, 110, '🗣️'], [112, 110, '👂']])}<path d="M68 38L90 10" stroke="#e5342b" stroke-width="13"/></svg>`,
  },
  SERIA: {
    es: 'una cara que ni ríe ni llora, con el símbolo femenino debajo', ca: 'una cara que ni riu ni plora, amb el símbol femení a sota', plain: '😐',
    svg: `<svg viewBox="0 0 92 152" style="width:.98em">${emoji(78, [[46, 72, '😐']])}<circle cx="46" cy="108" r="13" stroke-width="6.5"/><path d="M46 121V148M34 135H58" stroke-width="6.5"/></svg>`,
  },
  LUNA: {
    es: 'una luna girada, con forma de ce', ca: 'una lluna girada, amb forma de ce', plain: '🌙',
    svg: `<svg viewBox="0 0 88 100" style="width:1em"><g transform="rotate(135 50 50)">${emoji(84, [[50, 80, '🌙']])}</g></svg>`,
  },
  HUMO: {
    es: 'humo que sube', ca: 'fum que puja', plain: '💨',
    svg: `<svg viewBox="0 0 100 100" style="width:1.1em"><g transform="rotate(-90 50 50)">${emoji(84, [[50, 80, '💨']])}</g></svg>`,
  },
  SERPIENTE: {
    es: 'una serpiente con forma de zeta', ca: 'una serp amb forma de zeta', plain: '🐍',
    svg: '<svg viewBox="0 8 134 110" style="width:1.6em"><path d="M26 28L6 22M26 28L7 35" stroke="#e5342b" stroke-width="4"/><path d="M34 28H98L28 100H98Q112 100 116 88" stroke="#3f7d20" stroke-width="22"/><path d="M34 28H98L28 100H98Q112 100 116 88" stroke="#7cc243" stroke-width="14"/><ellipse cx="38" cy="28" rx="18" ry="14.5" fill="#7cc243" stroke="#3f7d20" stroke-width="4"/><circle cx="33" cy="23" r="3.6" fill="#17141f" stroke="none"/></svg>',
  },
  ALTO: {
    es: 'dos personas: debajo de la baja pone «TÚ» y debajo de la alta pone «YO»', ca: 'dues persones: sota la baixa hi posa «TÚ» i sota l’alta hi posa «YO»', plain: '🧍‍♂️🧍‍♂️',
    svg: `<svg viewBox="0 0 150 156" style="width:1.7em">${emoji(110, [[42, 109, '🧍🏽‍♂️', 58], [106, 104, '🧍🏻‍♂️']])}<g font-size="30" text-anchor="middle" fill="currentColor" stroke="none" style="font-weight:800"><text x="42" y="148">TÚ</text><text x="106" y="148">YO</text></g></svg>`,
  },
  AHOGO: {
    es: 'una cara que asoma del agua, con las olas por la barbilla',
    ca: 'una cara que treu el cap de l’aigua, amb les onades fins a la barbeta', plain: '😰🌊',
    svg: `<svg viewBox="0 0 150 104" style="width:1.9em"><text x="75" y="70" font-size="78" style="font-family:var(--emoji)" text-anchor="middle" fill="currentColor" stroke="none">😰</text><g stroke="none"><path d="${wave(67)}" fill="#5bb8f5"/><path d="${wave(82,12.5)}" fill="#2f8fe0"/></g></svg>`,
  },
};
