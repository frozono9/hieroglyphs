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
