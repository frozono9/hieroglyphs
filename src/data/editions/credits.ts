export const montesdeoca = (n: number) => ({
  collection: 'montesdeoca' as const, issue: n,
  title: `Ángel Montesdeoca · n.º ${n}`,
  url: `https://amontes.webs.ull.es/latexps/jeropag.pdf#page=${Math.ceil(n / 9)}`,
});

export const ocon = (n: number) => ({
  collection: 'ocon' as const, issue: n,
  title: `Pedro Ocón de Oro · 1972, n.º ${n}`,
  url: `https://juanlroldan.net/wp-content/uploads/2022/06/Los-jeroglificos-de-Ocon-de-Oro.pdf#page=${n <= 6 ? 1 : n <= 18 ? 2 : 3}`,
});

export const esteban = (block: number, n: number) => ({
  collection: 'esteban' as const, issue: (block - 1) * 15 + n,
  title: `Jordi Esteban · bloc ${block}, núm. ${n}`,
  url: `https://llengua.gencat.cat/web/.content/documents/aprendre/arxius/solucions.pdf#page=${block}`,
});

export const xerrem = (n: number) => ({
  collection: 'xerrem' as const, issue: n,
  title: `Projecte Xerrem · CAL, núm. ${n}`,
  url: `https://www.cal.cat/wp-content/uploads/2015/02/D.pdf#page=${14 + Math.ceil(n / 12)}`,
});

export const batut = (n: number) => ({
  collection: 'municipis' as const, issue: n,
  title: `Batut de Coco · Municipis ${n <= 40 ? 'I' : 'II'}, núm. ${n <= 40 ? n : n - 40}`,
  url: `https://batutdecoco.blogspot.com/2015/${n <= 40 ? '03' : '12'}/jeroglifics-de-municipis-de-catalunya.html`,
});

// The website numbers articles. Our practice selection numbers the individual cards.
export const tocat = (issue: number) => {
  const article = issue === 1 ? 5 : issue <= 3 ? 7 : issue <= 9 ? 8 : 9;
  return {
    collection: 'tocat' as const, issue,
    title: `Tocat del Bolet · Endevina la paraula ${article}`,
    url: `https://tocatdelbolet.cat/endevina-la-paraula-amagada-a-la-imatge-${article}/`,
  };
};

const volumes: Record<string, string> = { '93': '8713', '94': '1401', '00': '4525', '02': '5576', '95': '1922', '96': '2442', '98': '3483', '99': '4004', '05': '7147', '07': '8188', '08': '8709', '09': '9229' };
// Solutions appeared in later issues, sometimes after the monthly contest closed.
export const blancoYNegro = (year: string, leaf: number, credit: 'n' | 'j' | 'g' | 'h') => {
  const signature = { n: '', j: ' · A. Novejarque', g: ' · T. Gascón', h: ' · Doctor Thebussem' };
  if (!volumes[year] || !leaf) throw new Error(`Unknown Blanco y Negro page: ${year} ${leaf}`);
  return {
    title: `Blanco y Negro · ${year < '90' ? '19' : '18'}${year}${signature[credit]}`,
    url: `https://archive.org/details/blancoynegro${volumes[year]}unse/page/n${leaf}`,
  };
};

// YY MM NNN PP, where PP is the PDF page including the cover.
export function elDiluvio(code: string) {
  const match = /^(05|06|07|11)(0[1-9]|1[0-2])(\d{3})(\d{2})$/.exec(code);
  if (!match || !Number(match[3]) || !Number(match[4])) throw new Error('Invalid El Diluvio reference: ' + code);
  const [, year, month, issue, page] = match;
  return {
    title: `El Diluvio · 19${year} · n.º ${Number(issue)}${code === '050302714' ? ' · El Mero' : ''}`,
    url: `https://ddd.uab.cat/pub/dilsupilu/dilsupilu_a19${year}m${Number(month)}n${Number(issue)}.pdf#page=${Number(page)}`,
  };
}

export function cubaAmerica(code: string) {
  const match = /^(07|08)(\d{2})(\d{2})(\d{2})$/.exec(code);
  if (!match) throw new Error('Invalid Cuba y América reference: ' + code);
  const [, year, month, day, page] = match;
  return {
    title: `Cuba y América · ${day}/${month}/19${year} · Sección amena (Udelcé)`,
    url: `https://sos-de-fra-1.exo.io/patria-libros/books/Periodico-Cuba-y-America-488-tomos/bncjm_Cuba-y-America_19${year}-${month}-${day}.pdf#page=${Number(page)}`,
  };
}

export function gatoNegro(issue: number) {
  const date = issue === 1 ? 'm1d15' : issue === 5 ? 'm2d12' : undefined;
  if (!date) throw new Error('Unknown El Gato Negro issue');
  return {
    title: `El Gato Negro · 1898 · n.º ${issue}`,
    url: `https://ddd.uab.cat/pub/gatneg/gatneg_a1898${date}n${issue}.pdf#page=18`,
  };
}

export const ilustracionBarcelonesa = (leaf: number) => ({
  title: 'La Ilustración Barcelonesa · 1858',
  url: `https://archive.org/details/lailustracionbar00unse/page/n${leaf}`,
});

export function sigloPintoresco(code: string) {
  const match = /^([123])(\d{3})$/.exec(code);
  if (!match) throw new Error('Invalid El Siglo Pintoresco reference');
  return {
    title: `El Siglo Pintoresco · ${1844 + Number(match[1])}`,
    url: `https://archive.org/details/elsiglopintoresc0${match[1]}madr/page/n${Number(match[2])}`,
  };
}

const museoScans: Record<string, string> = {
  '57': 'ElMuseoUniversal1857',
  // The archive uses a later magazine title for this scan. The masthead reads El Museo Universal.
  '59': 'LaIlustracinEspaolaYAmericana1859',
  '60': 'ElMuseoUniversal1860',
  '62': 'elmuseouniversal1862',
  '63': 'elmuseouniversal1863w',
  '64': 'elmuseouniversal1864w',
  '65': 'ElMuseoUniversal1865',
  '66': 'elmuseouniversal1866w',
  '67': 'elmuseouniversal1867',
  '68': 'elmuseouniversal1868w',
  '69': 'ElMuseoUniversal1869',
};

export function museoUniversal(code: string) {
  const year = code.slice(0, 2);
  if (!/^\d{5}$/.test(code) || !museoScans[year]) throw new Error('Invalid El Museo Universal reference');
  return {
    title: `El Museo Universal · 18${year}`,
    url: `https://archive.org/details/${museoScans[year]}/page/n${Number(code.slice(2))}`,
  };
}

export function elGarbanzo(issue: number) {
  const year = issue < 25 ? 1872 : 1873;
  const month = issue < 7 ? 'm8' : '';
  if (!Number.isInteger(issue) || issue < 4 || issue > 47) throw new Error('Invalid El Garbanzo issue');
  return {
    title: `El Garbanzo · ${year} · n.º ${issue}`,
    url: `https://ddd.uab.cat/pub/garbanzo/garbanzo_a${year}${month}n${issue}.pdf#page=4`,
  };
}

// A weekly that never skipped a Saturday, except for one double issue. The scans are named by date.
const carasDates: Record<number, string> = { 417: '1906-10-06', 848: '1915-01-01', 875: '1915-07-09' };
export function carasYCaretas(code: string) {
  const issue = Number(code.slice(0, 3)), leaf = Number(code.slice(3));
  if (!/^[1-9]\d{3,5}$/.test(code) || (issue > 421 && issue < 805) || issue > 924 || !leaf) {
    throw new Error('Invalid Caras y Caretas reference: ' + code);
  }
  const date = carasDates[issue] ?? new Date(Date.UTC(1898, 9, 8 + 7 * (issue - 1))).toISOString().slice(0, 10);
  return {
    title: `Caras y Caretas · ${date.slice(0, 4)} · n.º ${issue}`,
    url: `https://archive.org/details/Caras_y_Caretas_Buenos_Aires_${date}_N_${issue}/page/n${leaf}`,
  };
}

// YYMMDD, issue in three digits and page of the scan.
export function pbt(code: string) {
  const match = /^((?:0[4-9]|1[0-7])\d{4})(\d{3})(\d{1,3})$/.exec(code);
  if (!match || !Number(match[3])) throw new Error('Invalid PBT reference: ' + code);
  const [, date, issue, leaf] = match;
  return {
    title: `PBT · 19${date.slice(0, 2)} · n.º ${Number(issue)}`,
    url: `https://archive.org/details/PBT_19${date}N${issue}/page/n${leaf}`,
  };
}

// A weekly that came out every Thursday from January 1919: issue in three digits and page of the scan.
export function mundoUruguayo(code: string) {
  const issue = Number(code.slice(0, 3)), leaf = Number(code.slice(3));
  if (!/^[1-5]\d{3,4}$/.test(code) || !leaf) throw new Error('Invalid Mundo Uruguayo reference: ' + code);
  const year = new Date(Date.UTC(1919, 0, 16 + 7 * (issue - 1))).getUTCFullYear();
  return {
    title: `Mundo Uruguayo · ${year} · n.º ${issue}`,
    url: `https://archive.org/details/MundoUruguayo${issue}/page/n${leaf}`,
  };
}

// MMDD of 1899, issue in four digits and page of the scan.
export function elDiaDePalencia(code: string) {
  const match = /^((?:0[1-9]|1[0-2])\d{2})(2\d{3})(\d)$/.exec(code);
  if (!match || !Number(match[3])) throw new Error('Invalid El Día de Palencia reference: ' + code);
  const [, date, issue, leaf] = match;
  return {
    title: `El Día de Palencia · 1899 · n.º ${Number(issue)}`,
    url: `https://archive.org/details/ElDiaDePalencia_0${issue}_1899${date}/page/n${leaf}`,
  };
}

// Local dailies: which one, YYMMDD, issue in five digits and page of the scan.
const dailies: Record<string, [name: string, scan: (date: string, issue: number) => string]> = {
  1: ['El Porvenir Segoviano', (date, issue) => {
    const volume: Record<string, string> = { 1899: 'I', 1902: 'IV', 1903: 'V', 1905: 'VII' };
    return `ElPorvenirSegoviano_Segovia_${volume[date.slice(0, 4)]}_${pad(issue, 4)}_${date}`;
  }],
  2: ['El Adelantado', (date, issue) => `ElAdelantado_Segovia_${pad(issue, 5)}_${date}`],
  3: ['Diario del Comercio', (date, issue) =>
    `Diario_del_Comercio_Tarragona_${date.startsWith('1897') ? 'III' : 'IV'}_${pad(issue, 5)}_${date}`],
  4: ['Los Debates', (date, issue) => `LosDebates_Tortosa_${pad(issue, 4)}_${date}`],
  5: ['Heraldo de Zamora', (date, issue) => `HeraldoDeZamora_${date}_${pad(issue, 5)}`],
  6: ['La Opinión', (date, issue) => `LaOpinion_Tarragona_XXIV_${pad(issue, 3)}_${date}`],
  7: ['La Unión Republicana', (date, issue) => `LaUnionRepublicana_Palma_${date}_${pad(issue, 4)}`],
};
const pad = (n: number, size: number) => String(n).padStart(size, '0');
// Garrido signed his column in El Porvenir Segoviano, except on these two days.
const notGarrido = ['18991208', '19050114'];
export function diario(code: string) {
  const match = /^([1-7])((?:9[6-9]|0[1-5])\d{4})(\d{5})(\d)$/.exec(code);
  if (!match) throw new Error('Invalid daily reference: ' + code);
  const [name, scan] = dailies[match[1]], issue = Number(match[3]);
  const date = (match[2].startsWith('9') ? '18' : '19') + match[2];
  const author = match[1] === '1' && !notGarrido.includes(date) ? ' · Ubaldo García Garrido'
    : match[1] === '4' ? ' · Ángel Novejarque' : '';
  return {
    title: `${name} · ${date.slice(0, 4)} · n.º ${issue}${author}`,
    url: `https://archive.org/details/${scan(date, issue)}/page/n${match[4]}`,
  };
}

// Volume (1 is 1900), issue in three digits and page of the scan. The scans are named in Roman
// numerals, and in the second volume the forties are written XXXX.
export function rojoYBlanco(code: string) {
  const match = /^([1-3])(\d{3})(\d{1,2})$/.exec(code);
  if (!match || !Number(match[2])) throw new Error('Invalid Rojo y Blanco reference: ' + code);
  const volume = Number(match[1]), issue = Number(match[2]);
  let rest = issue, roman = '';
  for (const [value, sign] of [[100, 'C'], [90, 'XC'], [50, 'L'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']] as const) {
    for (; rest >= value; rest -= value) roman += sign;
  }
  return {
    title: `Rojo y Blanco · ${1899 + volume} · n.º ${issue}`,
    url: `https://archive.org/details/Revista_Rojo_y_Blanco_A_${'I'.repeat(volume)}_N_${roman}/page/n${match[3]}`,
  };
}

// Issue in four digits and page of the scan. Number 1159 came out on 1 January 1932.
export function elHogar(code: string) {
  const match = /^(1[12]\d{2})(\d{1,3})$/.exec(code);
  if (!match) throw new Error('Invalid El Hogar reference: ' + code);
  return {
    title: `El Hogar · ${Number(match[1]) < 1159 ? 1931 : 1932} · n.º ${match[1]}`,
    url: `https://archive.org/details/RevistaElHogar_${match[1]}/page/n${match[2]}`,
  };
}

// YYMMDD and page of the scan. These two came out unsigned. Ángel Novejarque signed the rest.
const unsignedMundoGrafico = ['170829', '180213'];
export function mundoGrafico(code: string) {
  const match = /^(1[1-8]\d{4})(\d{1,2})$/.exec(code);
  if (!match) throw new Error('Invalid Mundo Gráfico reference: ' + code);
  return {
    title: `Mundo Gráfico · 19${match[1].slice(0, 2)}${unsignedMundoGrafico.includes(match[1]) ? '' : ' · Ángel Novejarque'}`,
    url: `https://archive.org/details/MundoGrafico_Madrid_19${match[1]}/page/n${match[2]}`,
  };
}

// Issue in three digits and page of the scan. Number 819 came out on 3 January 1928 and number 871
// on 1 January 1929. The page of puzzles was unsigned, apart from a few this game leaves out.
export function frayMocho(code: string) {
  const match = /^([89]\d{2})(\d{2})$/.exec(code);
  if (!match) throw new Error('Invalid Fray Mocho reference: ' + code);
  const issue = Number(match[1]);
  return {
    title: `Fray Mocho · ${issue < 819 ? 1927 : issue < 871 ? 1928 : 1929} · n.º ${issue}`,
    url: `https://archive.org/details/RevistaFrayMocho_${issue}/page/n${match[2]}`,
  };
}

// Volume (1 for 1901, 2 for 1902) and page of the scan. Gascón signed two of the drawings.
export function plumaYLapiz(code: string) {
  const match = /^([12])(\d{1,3})$/.exec(code);
  if (!match) throw new Error('Invalid Pluma y Lápiz reference: ' + code);
  return {
    title: `Pluma y Lápiz · 190${match[1]}${['173', '1437'].includes(code) ? ' · T. Gascón' : ''}`,
    url: `https://archive.org/details/plumaylapiz190${match[1]}unse/page/n${match[2]}`,
  };
}
