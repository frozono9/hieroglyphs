import cine from './anthology/cine';

/**
 * The pack for a limited time. The apps download this too, so another one can take its place
 * without an update: change the texts and the lines, and give `first` a range of its own
 * (5000, 6000…), since the saved games depend on those numbers. Its hints go in hints.json.
 */
export const pack = {
  name: 'Cine', one: 'Película', many: 'películas', allDone: '¡Las tienes todas!', guess: 'Adivina la película',
  /** Last day to play, as a local date. The only thing to change to extend it. */
  lastDay: '2027-03-31',
  first: 3000,
  roomSize: 30,
  rooms: ['Taquillazos', 'Muy conocidas', 'Clásicos', 'Para aficionados', 'Para cinéfilos', 'De filmoteca'],
  lines: cine,
};
