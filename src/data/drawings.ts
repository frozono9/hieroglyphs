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
  TIA: {
    es: 'un árbol de familia: una mujer que levanta la mano, su hermana con su marido y, debajo, el hijo de los dos', ca: 'un arbre de família: una dona que aixeca la mà, la seva germana amb el marit i, a sota, el fill de tots dos', plain: '🙋🏽‍♀️👩🏽👨🏻🧒🏽',
    svg: `<svg viewBox="0 0 216 156" style="width:2.2em"><path d="M34 18V8H108V18M134 44H156M145 44V96" stroke-width="5"/>${emoji(52, [[34, 68, '🙋🏽‍♀️'], [108, 68, '👩🏽'], [182, 68, '👨🏻'], [145, 146, '🧒🏽']])}</svg>`,
  },
  TIO: {
    es: 'un árbol de familia: un hombre que levanta la mano, su hermana con su marido y, debajo, el hijo de los dos', ca: 'un arbre de família: un home que aixeca la mà, la seva germana amb el marit i, a sota, el fill de tots dos', plain: '🙋🏻‍♂️👩🏻👨🏽🧒🏽',
    svg: `<svg viewBox="0 0 216 156" style="width:2.2em"><path d="M34 18V8H108V18M134 44H156M145 44V96" stroke-width="5"/>${emoji(52, [[34, 68, '🙋🏻‍♂️'], [108, 68, '👩🏻'], [182, 68, '👨🏽'], [145, 146, '🧒🏽']])}</svg>`,
  },
  SELLO: {
    es: 'un sello de goma que deja una marca de tinta en un sobre', ca: 'un segell de goma que deixa una marca de tinta en un sobre', plain: '✉️',
    svg: '<svg viewBox="0 0 176 160" style="width:1.8em"><path d="M8 72H168V152H8Z" fill="#fffdf6" stroke="#6b4a2b" stroke-width="5"/><path d="M10 74L88 122 166 74" stroke="#6b4a2b" stroke-width="4" opacity=".45"/><g stroke="#e5342b" stroke-width="5"><circle cx="46" cy="116" r="24"/><circle cx="46" cy="116" r="14"/></g><g stroke="#17141f" stroke-width="4"><path d="M118 34H134L140 74H112Z" fill="#c8935a"/><circle cx="126" cy="22" r="17" fill="#c8935a"/><path d="M96 74H156V92H96Z" fill="#5b6b85"/><path d="M100 92H152V101H100Z" fill="#e5342b"/></g><path d="M84 48V66M168 40V58" stroke="#17141f" stroke-width="4" opacity=".5"/></svg>',
  },
  RECUERDO: {
    es: 'una señora mayor que piensa en África', ca: 'una senyora gran que pensa en Àfrica', plain: '👵🏼💭🌍',
    svg: `<svg viewBox="0 0 196 158" style="width:2.1em"><path d="M98 78C78 78 68 62 78 50 70 32 88 16 104 22 112 4 140 2 150 14 168 6 188 20 184 38 198 50 190 72 172 74 164 88 142 90 132 82 122 90 106 88 98 78Z" fill="#fff" stroke="#17141f" stroke-width="5"/><g fill="#fff" stroke="#17141f" stroke-width="4"><circle cx="104" cy="102" r="8"/><circle cx="92" cy="118" r="5"/></g>${emoji(52, [[132, 66, '🌍'], [44, 146, '👵🏼', 80]])}</svg>`,
  },
  DRON: {
    es: 'un dron', ca: 'un dron', plain: '🚁',
    svg: '<svg viewBox="0 0 160 104" style="width:1.7em"><g stroke="#3b4252" stroke-width="7"><path d="M30 26L62 48M130 26L98 48M30 26V16M130 26V16M52 66L42 92M108 66L118 92M32 93H52M108 93H128"/></g><g fill="#9fdcff" stroke="#4aa8dc" stroke-width="3"><ellipse cx="30" cy="14" rx="27" ry="6"/><ellipse cx="130" cy="14" rx="27" ry="6"/></g><path d="M50 40H110L122 54 108 70H52L38 54Z" fill="#5b6b85" stroke="#3b4252" stroke-width="5"/><circle cx="80" cy="72" r="13" fill="#17141f" stroke="#3b4252" stroke-width="5"/><circle cx="84" cy="68" r="4" fill="#9fdcff" stroke="none"/><circle cx="56" cy="54" r="4" fill="#e5342b" stroke="none"/><circle cx="104" cy="54" r="4" fill="#7cc243" stroke="none"/></svg>',
  },
  PALA: {
    es: 'una pala de ping-pong con un sujetador y la bandera de Estados Unidos dentro', ca: 'una pala de ping-pong amb uns sostenidors i la bandera dels Estats Units a dins', plain: '🏓👙🇺🇸',
    svg: `<svg viewBox="0 0 150 206" style="width:1.75em"><path d="M62 138H88L93 198H57Z" fill="#c8935a" stroke="#6b4a2b" stroke-width="5"/><path d="M75 6C116 6 144 36 144 74 144 108 122 134 96 146H54C28 134 6 108 6 74 6 36 34 6 75 6Z" fill="#e5342b" stroke="#8f1d17" stroke-width="5"/><path d="M46 40L50 13M104 40L100 13" stroke="#fff" stroke-width="5"/><path d="M30 74L12 66M120 74L138 66" stroke="#fff" stroke-width="9"/><g fill="#fff" stroke="#17141f" stroke-width="3.5"><path d="M46 38C30 48 24 66 30 80 42 92 64 90 73 78 72 60 62 46 46 38Z"/><path d="M104 38C120 48 126 66 120 80 108 92 86 90 77 78 78 60 88 46 104 38Z"/></g><path d="M31 74C44 83 62 81 72 72M119 74C106 83 88 81 78 72" stroke="#17141f" stroke-width="2" opacity=".45"/>${emoji(48, [[75, 136, '🇺🇸']])}</svg>`,
  },
  ORBITA: {
    es: 'una letra «G» enorme y, dentro, la Tierra dando la vuelta al Sol', ca: 'una lletra «G» enorme i, a dins, la Terra fent la volta al Sol', plain: 'G🌍🔄☀️',
    svg: `<svg viewBox="0 -18 230 242" style="width:2.3em"><path d="M189 48A92 92 0 1 0 202 128H164" stroke-width="28" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M139 127C124 152 84 152 68 126 54 98 78 70 108 70 132 70 148 80 152 96" stroke="#7a7f8c" stroke-width="4" stroke-dasharray="8 7"/><path d="M142 90L153 101 160 87" stroke="#e5342b" stroke-width="5.5"/>${emoji(48, [[108, 126, '☀️'], [140, 145, '🌍', 32]])}</svg>`,
  },
  LITERA: {
    es: 'una cama de dos pisos', ca: 'un llit de dos pisos', plain: '🛏️🛏️',
    svg: '<svg viewBox="0 0 170 150" style="width:1.75em"><g stroke="#6b4a2b" stroke-width="4"><g fill="#fff"><rect x="18" y="30" width="38" height="17" rx="7"/><rect x="18" y="92" width="38" height="17" rx="7"/></g><path d="M12 46H158V62H12Z" fill="#5bb8f5"/><path d="M12 108H158V124H12Z" fill="#e5342b"/><path d="M6 60H164V72H6ZM6 122H164V134H6Z" fill="#c8935a"/><path d="M4 14H16V146H4ZM154 14H166V146H154Z" fill="#c8935a"/></g><path d="M112 40V142M140 40V142M112 58H140M112 80H140M112 101H140M112 122H140" stroke="#6b4a2b" stroke-width="6"/></svg>',
  },
  SOTA: {
    es: 'la sota de oros de la baraja española', ca: 'la sota d’oros de la baralla espanyola', plain: '🃏',
    svg: '<svg viewBox="0 0 120 172" style="width:1.35em"><rect x="4" y="4" width="112" height="164" rx="12" fill="#fffdf6" stroke="#17141f" stroke-width="5"/><g font-size="24" text-anchor="middle" fill="#17141f" stroke="none" style="font-weight:800"><text x="24" y="32">10</text><text x="96" y="158">10</text></g><g stroke="#17141f" stroke-width="3"><path d="M49 118H59V150H45V144H49ZM63 118H73V144H77V150H63Z" fill="#2f8fe0"/><path d="M42 78H80L86 122H36Z" fill="#e5342b"/><path d="M39 106H83" stroke="#f3c53c" stroke-width="6"/><path d="M44 80L28 100 36 108 48 94ZM78 80L94 70 88 60 74 76Z" fill="#7cc243"/><path d="M47 48C44 66 46 72 48 74H74C77 72 78 66 75 48Z" fill="#6b4a2b"/><ellipse cx="61" cy="59" rx="12" ry="15" fill="#f6cfa6"/><path d="M42 48C44 32 78 32 80 48Z" fill="#2f8fe0"/><path d="M76 40C88 34 90 22 84 16 78 22 74 30 76 40Z" fill="#fff"/><circle cx="92" cy="54" r="14" fill="#f3c53c"/><circle cx="92" cy="54" r="6" fill="#e5342b"/></g><g fill="#17141f" stroke="none"><circle cx="57" cy="58" r="1.9"/><circle cx="66" cy="58" r="1.9"/></g><path d="M58 66Q61.500 69 65 66" stroke="#17141f" stroke-width="2"/></svg>',
  },
  TERA: {
    es: 'un disquete con el texto «TB»', ca: 'un disquet amb el text «TB»', plain: '💾TB',
    svg: '<svg viewBox="0 0 120 120" style="width:1.3em"><path d="M8 14Q8 6 16 6H94L114 26V106Q114 114 106 114H16Q8 114 8 106Z" fill="#3b4c78" stroke="#1d2744" stroke-width="5"/><path d="M34 8H84V38H34Z" fill="#d5dbe6" stroke="#1d2744" stroke-width="3"/><path d="M66 13H77V33H66Z" fill="#3b4c78" stroke="none"/><path d="M22 54H98V112H22Z" fill="#fff" stroke="#1d2744" stroke-width="3"/><text x="60" y="98" font-size="42" text-anchor="middle" fill="#17141f" stroke="none" style="font-weight:800">TB</text></svg>',
  },
  ENCIMA: {
    es: 'un gato subido a una caja, con una flecha que lo señala', ca: 'un gat dalt d’una caixa, amb una fletxa que l’assenyala', plain: '🐈📦',
    svg: `<svg viewBox="0 0 176 164" style="width:1.8em">${emoji(80, [[118, 76, '🐈'], [118, 154, '📦', 84]])}<path d="M8 46H58M42 30L60 46 42 62" stroke="#e5342b" stroke-width="10"/></svg>`,
  },
  AHOGO: {
    es: 'una cara que asoma del agua, con las olas por la barbilla',
    ca: 'una cara que treu el cap de l’aigua, amb les onades fins a la barbeta', plain: '😰🌊',
    svg: `<svg viewBox="0 0 150 104" style="width:1.9em"><text x="75" y="70" font-size="78" style="font-family:var(--emoji)" text-anchor="middle" fill="currentColor" stroke="none">😰</text><g stroke="none"><path d="${wave(67)}" fill="#5bb8f5"/><path d="${wave(82,12.5)}" fill="#2f8fe0"/></g></svg>`,
  },
};
