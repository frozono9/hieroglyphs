import type { Language, PuzzleCategory } from '../types/game';

/** A mini rebus used only in the tutorial. Never taken from the catalogue. */
export interface TutorialExample {
  clue: string;
  /** Emoji or letters, in reading order. Operators are written as '+'. */
  pieces: Array<{ content: string; kind: 'emoji' | 'text' | 'operator' }>;
  reading: string;
  answer: string;
  /** A wrong guess of the same length to show the colours. */
  guess: string;
}

export interface Translations {
  locale: string;
  brand: string;
  masthead: string;
  subtitle: string;
  today: string;
  numberShort: (n: number) => string;
  dailyTag: string;
  customTag: string;
  customBy: (name: string) => string;
  archiveTag: string;
  backToToday: string;
  categories: Record<PuzzleCategory, string>;
  allCategories: string;
  archiveCategories: string;
  archiveDifficulty: string;
  allLevels: string;
  difficultyLabels: Record<1 | 2 | 3, string>;
  difficultyAria: (label: string) => string;

  navArchive: string;
  navStats: string;
  navMenu: string;
  navHelp: string;
  navCreate: string;
  language: string;
  languageNames: Record<Language, string>;
  theme: string;
  themeLight: string;
  themeDark: string;
  highContrast: string;
  highContrastHint: string;

  puzzleHeading: (label: string) => string;
  enumerationAria: (counts: string) => string;
  sceneLabel: string;

  attemptOf: (current: number, max: number) => string;
  attemptsLeft: (n: number) => string;
  yourAnswer: string;
  answerAria: (filled: number, total: number) => string;
  tileStatus: { correct: string; present: string; absent: string; empty: string; revealed: string };
  attemptAria: (n: number, detail: string) => string;
  attemptsListLabel: string;
  submit: string;
  delete: string;
  keyboardLabel: string;
  incompleteGuess: string;
  firstTimeHint: string;
  firstTimeLink: string;
  guessFeedback: (n: number, correct: number, present: number) => string;

  hints: string;
  hintsIntro: string;
  revealLetter: string;
  revealLetterBody: string;
  revealLetterLeft: (n: number) => string;
  revealLetterNone: string;
  revealLetterAction: string;
  revealedToast: string;
  extraHint: string;
  extraHintBody: string;
  extraHintAction: string;
  hintBadge: string;
  hintsUsed: (n: number) => string;
  hintsAfterGame: string;

  wonTitles: [string, string, string, string, string, string];
  lostTitle: string;
  wonKicker: (attempts: number, max: number) => string;
  lostKicker: string;
  withHints: (n: number) => string;
  theAnswerWas: string;
  explanationTitle: string;
  adaptedFrom: string;
  archiveAccess: string;
  shareWhatsApp: string;
  shareWhatsAppAria: string;
  copyResult: string;
  copied: string;
  nextPuzzleIn: string;
  nextPuzzle: string;
  nextPuzzleNumber: (n: number) => string;
  playToday: string;
  allDone: string;
  allDoneBody: string;
  stamp: string;
  seeStats: string;

  statsTitle: string;
  played: string;
  winRate: string;
  winRateLine: (pct: number) => string;
  currentStreak: string;
  maxStreak: string;
  distribution: string;
  statsEmpty: string;

  howToPlayTitle: string;
  howToIntro: string;
  howToExampleLabel: string;
  howToExample: TutorialExample;
  howToColoursTitle: string;
  howToLegend: { correct: string; present: string; absent: string };
  howToConventionsTitle: string;
  /** Mirrored word for the flip demo: it must read as another word backwards. */
  howToFlipWord: string;
  howToConventions: {
    flip: string;
    strike: string;
    inside: string;
    overUnder: string;
    element: string;
    caption: string;
  };
  howToNotes: string[];
  howToStart: string;

  creatorTitle: string;
  creatorSubtitle: string;
  creatorClueLabel: string;
  creatorCluePlaceholder: string;
  creatorAnswerLabel: string;
  creatorAnswerPlaceholder: string;
  creatorCategoryLabel: string;
  creatorExplanationLabel: string;
  creatorExplanationPlaceholder: string;
  creatorAuthorLabel: string;
  creatorAuthorPlaceholder: string;
  creatorEmojisLabel: string;
  creatorEmojisHint: string;
  creatorAddTextPlaceholder: string;
  creatorAddButton: string;
  creatorPreview: string;
  creatorGenerateLink: string;
  creatorSendWhatsApp: string;
  creatorCopyLink: string;
  creatorPlayPreview: string;
  creatorClear: string;
  creatorFillRequired: string;
  creatorLinkReady: string;
  creatorFlip: string;
  creatorStrike: string;
  creatorRemove: string;
  creatorQuickPick: string;
  creatorShareMessage: (clue: string, url: string) => string;
  creatorDefaultExplanation: string;
  creatorDefaultHint: string;

  archiveTitle: string;
  archiveProgress: (solved: number, total: number) => string;
  onlyPending: string;
  solved: string;
  missed: string;
  unplayed: string;
  inProgress: string;
  archiveEmpty: string;
  collectionDone: string;
  showAll: string;

  scene: {
    plus: string;
    minus: string;
    equals: string;
    times: string;
    divided: string;
    arrow: string;
    reversed: string;
    struck: string;
    rotated: (deg: number) => string;
    upsideDown: string;
    emphasised: string;
    letters: (text: string) => string;
    element: (symbol: string, n?: number) => string;
    caption: (text: string) => string;
    inside: (outer: string, inner: string) => string;
    over: (top: string, bottom: string) => string;
    stacked: (top: string, bottom: string) => string;
    split: (left: string, right: string) => string;
  };

  close: string;
  byAuthor: (name: string) => string;
}

export const I18N: Record<Language, Translations> = {
  es: {
    locale: 'es-ES',
    brand: 'Jeroglífico',
    masthead: 'JEROGLÍFICO',
    subtitle: 'Reto diario y modo historia',
    today: 'Hoy',
    numberShort: (n) => `Nº ${n}`,
    dailyTag: 'Hoy',
    customTag: 'Reto personal',
    customBy: (name) => `Reto de ${name}`,
    archiveTag: 'Hemeroteca',
    backToToday: 'Ir al de hoy',
    categories: {
      movie: 'Película o serie',
      person: 'Personaje',
      phrase: 'Frase',
      word: 'Palabra',
      place: 'Lugar',
      culture: 'Cultura',
    },
    allCategories: 'Todos',
    archiveCategories: 'Colecciones y temas',
    archiveDifficulty: 'Dificultad',
    allLevels: 'Todos los niveles',
    difficultyLabels: { 1: 'Fácil', 2: 'Medio', 3: 'Ingenioso' },
    difficultyAria: (label) => `Dificultad: ${label}`,

    navArchive: 'Hemeroteca',
    navStats: 'Estadísticas',
    navMenu: 'Más opciones',
    navHelp: 'Cómo se juega',
    navCreate: 'Crear un jeroglífico',
    language: 'Idioma',
    languageNames: { es: 'Castellano', ca: 'Català' },
    theme: 'Tema',
    themeLight: 'Claro',
    themeDark: 'Oscuro',
    highContrast: 'Colores de alto contraste',
    highContrastHint: 'Naranja y azul en lugar de verde y amarillo.',

    puzzleHeading: (label) => `Jeroglífico ${label}`,
    enumerationAria: (counts) => `Letras por palabra: ${counts}`,
    sceneLabel: 'El jeroglífico',

    attemptOf: (c, m) => `Intento ${c} de ${m}`,
    attemptsLeft: (n) => (n === 1 ? 'Último intento' : `Quedan ${n} intentos`),
    yourAnswer: 'Tu respuesta',
    answerAria: (filled, total) => `Tu respuesta: ${filled} de ${total} letras escritas`,
    tileStatus: {
      correct: 'en su sitio',
      present: 'está en otro sitio',
      absent: 'no está',
      empty: 'vacía',
      revealed: 'destapada',
    },
    attemptAria: (n, detail) => `Intento ${n}: ${detail}`,
    attemptsListLabel: 'Intentos anteriores',
    submit: 'Probar',
    delete: 'Borrar',
    keyboardLabel: 'Teclado',
    incompleteGuess: 'Faltan letras por rellenar',
    firstTimeHint: 'Escribe la solución y pulsa Probar.',
    firstTimeLink: '¿Cómo se juega?',
    guessFeedback: (n, c, p) => `Intento ${n}: ${c} en su sitio y ${p} en otro sitio.`,

    hints: 'Pistas',
    hintsIntro: 'Para cuando te atasques. Cada pista que uses saldrá con 💡 en el resultado que compartas.',
    revealLetter: 'Destapar una letra',
    revealLetterBody: 'Ponemos una letra de la solución en su casilla.',
    revealLetterLeft: (n) => (n === 1 ? 'Queda 1' : `Quedan ${n}`),
    revealLetterNone: 'No quedan letras por destapar',
    revealLetterAction: 'Destapar',
    revealedToast: 'Letra destapada',
    extraHint: 'Pista del autor',
    extraHintBody: 'Un empujoncito para leer el dibujo.',
    extraHintAction: 'Leer la pista',
    hintBadge: 'Pista',
    hintsUsed: (n) => (n === 1 ? '1 pista' : `${n} pistas`),
    hintsAfterGame: 'Las pistas solo se pueden usar mientras juegas.',

    wonTitles: [
      '¡A la primera!',
      '¡Magnífico!',
      '¡Muy bien visto!',
      '¡Bien resuelto!',
      '¡Conseguido!',
      '¡Por los pelos!',
    ],
    lostTitle: 'Esta vez se resistió',
    wonKicker: (a, m) => `Descifrado en ${a} de ${m}`,
    lostKicker: 'Se acabaron los intentos',
    withHints: (n) => (n === 1 ? 'con 1 pista' : `con ${n} pistas`),
    theAnswerWas: 'La solución',
    explanationTitle: 'Cómo se lee',
    adaptedFrom: 'Adaptación de',
    archiveAccess: 'La hemeroteca puede pedir acceso.',
    shareWhatsApp: 'WhatsApp',
    shareWhatsAppAria: 'Compartir el resultado por WhatsApp',
    copyResult: 'Copiar resultado',
    copied: '¡Copiado!',
    nextPuzzleIn: 'Nuevo jeroglífico en',
    nextPuzzle: 'Siguiente jeroglífico',
    nextPuzzleNumber: (n) => `Siguiente jeroglífico · nº ${n}`,
    playToday: 'Jugar el de hoy',
    allDone: '¡Hemeroteca completa!',
    allDoneBody: 'Has jugado todos los jeroglíficos. ¿Te animas a crear uno?',
    stamp: '¡Descifrado!',
    seeStats: 'Ver estadísticas',

    statsTitle: 'Estadísticas',
    played: 'Jugados',
    winRate: '% aciertos',
    winRateLine: (pct) => `${pct}% de aciertos`,
    currentStreak: 'Racha',
    maxStreak: 'Mejor racha',
    distribution: 'Intentos por jeroglífico resuelto',
    statsEmpty: 'Aún no has terminado ningún reto de seis intentos.',

    howToPlayTitle: 'Cómo se juega',
    howToIntro:
      'Lee en voz alta lo que ves. Los emojis, las letras y hasta la posición de cada pieza forman la respuesta a la pregunta.',
    howToExampleLabel: 'Un ejemplo',
    howToExample: {
      clue: '¿Qué animal cambia de color?',
      pieces: [
        { content: '🛏️', kind: 'emoji' },
        { content: '+', kind: 'operator' },
        { content: '🦁', kind: 'emoji' },
      ],
      reading: 'CAMA + LEÓN',
      answer: 'CAMALEÓN',
      guess: 'LIMONERA',
    },
    howToColoursTitle: 'Pulsa Probar y fíjate en el color de las casillas.',
    howToLegend: {
      correct: 'La letra está en su sitio.',
      present: 'Está en la solución, pero en otro sitio.',
      absent: 'No está en la solución.',
    },
    howToConventionsTitle: 'Trucos de la casa',
    howToFlipWord: 'SOL',
    howToConventions: {
      flip: 'La flecha roja manda leer al revés: SOL → LOS.',
      strike: 'Lo tachado se quita, o se lee «sin».',
      inside: 'Algo dentro de otra cosa se lee «en»: pez en bote.',
      overUnder: 'Encima o debajo de la raya: «sobre» y «bajo».',
      element: 'La casilla química vale por su símbolo (He) o por su nombre (helio).',
      caption: 'El rótulo pequeño concreta qué palabra elegir.',
    },
    howToNotes: [
      'Los acentos no cuentan y los espacios ya vienen puestos: si la solución tiene varias palabras, verás las casillas separadas.',
      'Escribe con tu teclado o con el de la pantalla. La Ñ y la Ç cuentan como letras propias.',
      '¿Atascado? Abre Pistas para destapar una letra o leer la pista del autor.',
    ],
    howToStart: '¡A jugar!',

    creatorTitle: 'Crea tu jeroglífico',
    creatorSubtitle: 'Compón un acertijo con emojis y mándaselo a quien quieras por WhatsApp.',
    creatorClueLabel: 'La pregunta',
    creatorCluePlaceholder: 'Ej.: ¿Qué animal cambia de color?',
    creatorAnswerLabel: 'Solución',
    creatorAnswerPlaceholder: 'Ej.: Camaleón',
    creatorCategoryLabel: 'Categoría',
    creatorExplanationLabel: 'Cómo se lee (opcional)',
    creatorExplanationPlaceholder: 'Ej.: Una CAMA (🛏️) y un LEÓN (🦁) → CAMALEÓN',
    creatorAuthorLabel: 'Tu nombre (opcional)',
    creatorAuthorPlaceholder: 'Ej.: Dani',
    creatorEmojisLabel: 'El dibujo',
    creatorEmojisHint: 'Toca una pieza para darle la vuelta, tacharla o quitarla.',
    creatorAddTextPlaceholder: 'Emoji, letras o + − =',
    creatorAddButton: 'Añadir',
    creatorPreview: 'Así se verá',
    creatorGenerateLink: 'Crear enlace',
    creatorSendWhatsApp: 'Enviar por WhatsApp',
    creatorCopyLink: 'Copiar enlace',
    creatorPlayPreview: 'Probarlo',
    creatorClear: 'Vaciar',
    creatorFillRequired: 'Añade la pregunta, la solución y al menos una pieza.',
    creatorLinkReady: 'Enlace listo. Quien lo abra jugará tu jeroglífico.',
    creatorFlip: 'Al revés',
    creatorStrike: 'Tachar',
    creatorRemove: 'Quitar',
    creatorQuickPick: 'Emojis a mano',
    creatorShareMessage: (clue, url) =>
      `🗞️ ¡Te reto a descifrar mi jeroglífico!\n\n«${clue}»\n\nJuégalo aquí: ${url}`,
    creatorDefaultExplanation: 'Jeroglífico creado por un jugador.',
    creatorDefaultHint: 'Fíjate en cada emoji y dilo en voz alta.',

    archiveTitle: 'Hemeroteca',
    archiveProgress: (s, total) => `Has resuelto ${s} de ${total}.`,
    onlyPending: 'Solo pendientes',
    solved: 'Resuelto',
    missed: 'Fallado',
    unplayed: 'Pendiente',
    inProgress: 'A medias',
    archiveEmpty: 'No hay jeroglíficos con este filtro.',
    collectionDone: '¡Has jugado todos los de esta selección!',
    showAll: 'Ver toda la hemeroteca',

    scene: {
      plus: 'más',
      minus: 'menos',
      equals: 'igual a',
      times: 'por',
      divided: 'entre',
      arrow: 'flecha',
      reversed: 'al revés',
      struck: 'tachado',
      rotated: (deg) => `inclinado ${Math.abs(deg)} grados`,
      upsideDown: 'boca abajo',
      emphasised: 'destacado',
      letters: (text) => /^\d+$/.test(text) ? `el número ${text}`
        : /^\p{L}$/u.test(text) ? `la letra ${text}` : `el texto «${text}»`,
      element: (symbol, n) => `la casilla del elemento químico ${symbol}${n ? `, número ${n}` : ''}`,
      caption: (text) => `con el rótulo «${text}»`,
      inside: (outer, inner) => `${inner}, dentro ${outer.startsWith('el ') ? 'del ' + outer.slice(3) : 'de ' + outer}`,
      over: (top, bottom) => `Encima de una raya: ${top}. Debajo: ${bottom}`,
      stacked: (top, bottom) => `Arriba: ${top}. Abajo: ${bottom}`,
      split: (left, right) => `A la izquierda: ${left}. A la derecha: ${right}`,
    },

    close: 'Cerrar',
    byAuthor: (name) => `Propuesto por ${name}`,
  },
  ca: {
    locale: 'ca-ES',
    brand: 'Jeroglífic',
    masthead: 'JEROGLÍFIC',
    subtitle: 'Repte diari i mode història',
    today: 'Avui',
    numberShort: (n) => `Núm. ${n}`,
    dailyTag: 'Avui',
    customTag: 'Repte personal',
    customBy: (name) => `Repte de ${name}`,
    archiveTag: 'Hemeroteca',
    backToToday: 'Anar al d’avui',
    categories: {
      movie: 'Pel·lícula o sèrie',
      person: 'Personatge',
      phrase: 'Frase',
      word: 'Paraula',
      place: 'Lloc',
      culture: 'Cultura',
    },
    allCategories: 'Tots',
    archiveCategories: 'Col·leccions i temes',
    archiveDifficulty: 'Dificultat',
    allLevels: 'Tots els nivells',
    difficultyLabels: { 1: 'Fàcil', 2: 'Mitjà', 3: 'Enginyós' },
    difficultyAria: (label) => `Dificultat: ${label}`,

    navArchive: 'Hemeroteca',
    navStats: 'Estadístiques',
    navMenu: 'Més opcions',
    navHelp: 'Com s’hi juga',
    navCreate: 'Crear un jeroglífic',
    language: 'Idioma',
    languageNames: { es: 'Castellano', ca: 'Català' },
    theme: 'Tema',
    themeLight: 'Clar',
    themeDark: 'Fosc',
    highContrast: 'Colors d’alt contrast',
    highContrastHint: 'Taronja i blau en lloc de verd i groc.',

    puzzleHeading: (label) => `Jeroglífic ${label}`,
    enumerationAria: (counts) => `Lletres per paraula: ${counts}`,
    sceneLabel: 'El jeroglífic',

    attemptOf: (c, m) => `Intent ${c} de ${m}`,
    attemptsLeft: (n) => (n === 1 ? 'Últim intent' : `Queden ${n} intents`),
    yourAnswer: 'La teva resposta',
    answerAria: (filled, total) => `La teva resposta: ${filled} de ${total} lletres escrites`,
    tileStatus: {
      correct: 'al seu lloc',
      present: 'és en un altre lloc',
      absent: 'no hi és',
      empty: 'buida',
      revealed: 'destapada',
    },
    attemptAria: (n, detail) => `Intent ${n}: ${detail}`,
    attemptsListLabel: 'Intents anteriors',
    submit: 'Provar',
    delete: 'Esborrar',
    keyboardLabel: 'Teclat',
    incompleteGuess: 'Falten lletres per omplir',
    firstTimeHint: 'Escriu la solució i prem Provar.',
    firstTimeLink: 'Com s’hi juga?',
    guessFeedback: (n, c, p) => `Intent ${n}: ${c} al seu lloc i ${p} en un altre lloc.`,

    hints: 'Pistes',
    hintsIntro: 'Per quan t’encallis. Cada pista que facis servir sortirà amb 💡 al resultat que comparteixis.',
    revealLetter: 'Destapar una lletra',
    revealLetterBody: 'Posem una lletra de la solució a la seva casella.',
    revealLetterLeft: (n) => (n === 1 ? 'En queda 1' : `En queden ${n}`),
    revealLetterNone: 'No queden lletres per destapar',
    revealLetterAction: 'Destapar',
    revealedToast: 'Lletra destapada',
    extraHint: 'Pista de l’autor',
    extraHintBody: 'Una empenteta per llegir el dibuix.',
    extraHintAction: 'Llegir la pista',
    hintBadge: 'Pista',
    hintsUsed: (n) => (n === 1 ? '1 pista' : `${n} pistes`),
    hintsAfterGame: 'Les pistes només es poden fer servir mentre jugues.',

    wonTitles: [
      'A la primera!',
      'Magnífic!',
      'Molt ben vist!',
      'Ben resolt!',
      'Aconseguit!',
      'Pels pèls!',
    ],
    lostTitle: 'Aquesta vegada s’ha resistit',
    wonKicker: (a, m) => `Desxifrat en ${a} de ${m}`,
    lostKicker: 'S’han acabat els intents',
    withHints: (n) => (n === 1 ? 'amb 1 pista' : `amb ${n} pistes`),
    theAnswerWas: 'La solució',
    explanationTitle: 'Com es llegeix',
    adaptedFrom: 'Adaptació de',
    archiveAccess: 'L’hemeroteca pot demanar accés.',
    shareWhatsApp: 'WhatsApp',
    shareWhatsAppAria: 'Compartir el resultat per WhatsApp',
    copyResult: 'Copiar resultat',
    copied: 'Copiat!',
    nextPuzzleIn: 'Nou jeroglífic d’aquí a',
    nextPuzzle: 'Següent jeroglífic',
    nextPuzzleNumber: (n) => `Següent jeroglífic · núm. ${n}`,
    playToday: 'Jugar el d’avui',
    allDone: 'Hemeroteca completa!',
    allDoneBody: 'Has jugat tots els jeroglífics. T’animes a crear-ne un?',
    stamp: 'Desxifrat!',
    seeStats: 'Veure estadístiques',

    statsTitle: 'Estadístiques',
    played: 'Jugats',
    winRate: '% encerts',
    winRateLine: (pct) => `${pct}% d’encerts`,
    currentStreak: 'Ratxa',
    maxStreak: 'Millor ratxa',
    distribution: 'Intents per jeroglífic resolt',
    statsEmpty: 'Encara no has acabat cap repte de sis intents.',

    howToPlayTitle: 'Com s’hi juga',
    howToIntro:
      'Llegeix en veu alta el que veus. Els emojis, les lletres i fins i tot la posició de cada peça formen la resposta a la pregunta.',
    howToExampleLabel: 'Un exemple',
    howToExample: {
      clue: 'Quina fruita refresca l’estiu?',
      pieces: [
        { content: '🍯', kind: 'emoji' },
        { content: '+', kind: 'operator' },
        { content: 'Ó', kind: 'text' },
      ],
      reading: 'MEL + Ó',
      answer: 'MELÓ',
      guess: 'MOLA',
    },
    howToColoursTitle: 'Prem Provar i fixa’t en el color de les caselles.',
    howToLegend: {
      correct: 'La lletra és al seu lloc.',
      present: 'És a la solució, però en un altre lloc.',
      absent: 'No és a la solució.',
    },
    howToConventionsTitle: 'Trucs de la casa',
    howToFlipWord: 'ROC',
    howToConventions: {
      flip: 'La fletxa vermella mana llegir al revés: ROC → COR.',
      strike: 'El que està ratllat es treu, o es llegeix «sense».',
      inside: 'Una cosa dins d’una altra es llegeix «en»: peix en pot.',
      overUnder: 'Damunt o sota de la ratlla: «sobre» i «sota».',
      element: 'La casella química val pel seu símbol (He) o pel seu nom (heli).',
      caption: 'El rètol petit concreta quina paraula triar.',
    },
    howToNotes: [
      'Els accents no compten i els espais ja hi són: si la solució té diverses paraules, veuràs les caselles separades.',
      'Escriu amb el teu teclat o amb el de la pantalla. La Ç i la Ñ compten com a lletres pròpies.',
      'T’has encallat? Obre Pistes per destapar una lletra o llegir la pista de l’autor.',
    ],
    howToStart: 'Som-hi!',

    creatorTitle: 'Crea el teu jeroglífic',
    creatorSubtitle: 'Compon una endevinalla amb emojis i envia-la a qui vulguis per WhatsApp.',
    creatorClueLabel: 'La pregunta',
    creatorCluePlaceholder: 'Ex.: Quina fruita refresca l’estiu?',
    creatorAnswerLabel: 'Solució',
    creatorAnswerPlaceholder: 'Ex.: Meló',
    creatorCategoryLabel: 'Categoria',
    creatorExplanationLabel: 'Com es llegeix (opcional)',
    creatorExplanationPlaceholder: 'Ex.: MEL (🍯) + Ó → MELÓ',
    creatorAuthorLabel: 'El teu nom (opcional)',
    creatorAuthorPlaceholder: 'Ex.: Dani',
    creatorEmojisLabel: 'El dibuix',
    creatorEmojisHint: 'Toca una peça per girar-la, ratllar-la o treure-la.',
    creatorAddTextPlaceholder: 'Emoji, lletres o + − =',
    creatorAddButton: 'Afegir',
    creatorPreview: 'Així es veurà',
    creatorGenerateLink: 'Crear enllaç',
    creatorSendWhatsApp: 'Enviar per WhatsApp',
    creatorCopyLink: 'Copiar enllaç',
    creatorPlayPreview: 'Provar-lo',
    creatorClear: 'Buidar',
    creatorFillRequired: 'Afegeix la pregunta, la solució i com a mínim una peça.',
    creatorLinkReady: 'Enllaç llest. Qui l’obri jugarà el teu jeroglífic.',
    creatorFlip: 'Al revés',
    creatorStrike: 'Ratllar',
    creatorRemove: 'Treure',
    creatorQuickPick: 'Emojis a mà',
    creatorShareMessage: (clue, url) =>
      `🗞️ Et repto a desxifrar el meu jeroglífic!\n\n«${clue}»\n\nJuga-hi aquí: ${url}`,
    creatorDefaultExplanation: 'Jeroglífic creat per un jugador.',
    creatorDefaultHint: 'Mira bé cada emoji i prova de dir-lo en veu alta.',

    archiveTitle: 'Hemeroteca',
    archiveProgress: (s, total) => `Has resolt ${s} de ${total}.`,
    onlyPending: 'Només pendents',
    solved: 'Resolt',
    missed: 'Fallat',
    unplayed: 'Pendent',
    inProgress: 'A mitges',
    archiveEmpty: 'No hi ha jeroglífics amb aquest filtre.',
    collectionDone: 'Ja has jugat tots els d’aquesta selecció!',
    showAll: 'Veure tota l’hemeroteca',

    scene: {
      plus: 'més',
      minus: 'menys',
      equals: 'igual a',
      times: 'per',
      divided: 'entre',
      arrow: 'fletxa',
      reversed: 'al revés',
      struck: 'ratllat',
      rotated: (deg) => `inclinat ${Math.abs(deg)} graus`,
      upsideDown: 'cap per avall',
      emphasised: 'destacat',
      letters: (text) => /^\d+$/.test(text) ? `el número ${text}`
        : /^\p{L}$/u.test(text) ? `la lletra ${text}` : `el text «${text}»`,
      element: (symbol, n) => `la casella de l’element químic ${symbol}${n ? `, número ${n}` : ''}`,
      caption: (text) => `amb el rètol «${text}»`,
      inside: (outer, inner) => `${inner}, dins ${outer.startsWith('el ') ? 'del ' + outer.slice(3) : 'de ' + outer}`,
      over: (top, bottom) => `Damunt d’una ratlla: ${top}. A sota: ${bottom}`,
      stacked: (top, bottom) => `A dalt: ${top}. A baix: ${bottom}`,
      split: (left, right) => `A l’esquerra: ${left}. A la dreta: ${right}`,
    },

    close: 'Tancar',
    byAuthor: (name) => `Proposat per ${name}`,
  },
};
