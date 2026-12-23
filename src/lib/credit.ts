// What each publication was, for players who have never heard of it.
const PRESS: Record<string, string> = {
  'Blanco y Negro': 'una revista ilustrada de Madrid',
  'El Museo Universal': 'una revista ilustrada de Madrid',
  'El Siglo Pintoresco': 'una revista de Madrid',
  'El Garbanzo': 'un semanario de humor de Madrid',
  'El Diluvio': 'el suplemento semanal de un diario de Barcelona',
  'El Gato Negro': 'un semanario ilustrado de Barcelona',
  'La Ilustración Barcelonesa': 'una revista de Barcelona',
  'Caras y Caretas': 'una revista ilustrada de Buenos Aires',
  'PBT': 'un semanario ilustrado de Buenos Aires',
  'Mundo Uruguayo': 'un semanario ilustrado de Montevideo',
  'El Día de Palencia': 'un diario de Palencia',
  'Cuba y América': 'una revista ilustrada de La Habana',
};

export interface Credit { name: string; what: string; year: string; author?: string }

// Titles read «Blanco y Negro · 1908 · A. Novejarque»: publication, date and,
// at times, the issue number or the signature.
export function creditOf(source?: { title: string }): Credit | null {
  if (!source) return null;
  const [name, date = '', ...rest] = source.title.split(' · ');
  const what = PRESS[name], year = date.match(/\d{4}$/)?.[0];
  if (!what || !year) return null;
  const signed = rest.find(part => !part.startsWith('n.º'));
  const author = signed?.match(/\((.+)\)$/)?.[1] ?? signed;
  return { name, what, year, ...(author ? { author } : {}) };
}
