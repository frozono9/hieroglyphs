import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, ExternalLink, Lightbulb, Shuffle } from 'lucide-react';
import type { Language, Puzzle } from '../../types/game';
import { library } from '../../data/classics/library';
import { bookmarkKey, books, CLASSICS_BOOKMARK, type Book } from '../../data/classics/collection';
import { checkClassic, classicInfo, neighbouring, nextUnsolved, readSolved, scoreKey } from '../../lib/classics';
import { isWinningGuess, normalizeToInputLetters } from '../../lib/gameEngine';
import { BackLink, MainButton } from '../adventure/common';
import { Plate } from '../RebusCard';
import { Drawing, LocalFile, useBooklet } from './Original';
import './classics.css';

interface Props {
  lang: Language;
  book: Book;
  issue: number;
  onNumber: (book: Book, n?: number) => void;
  onHome: () => void;
}

const external = { target: '_blank', rel: 'noopener noreferrer' };

function PageGuide({ issue, solved, onGo, ca }: {
  issue: number; solved: Set<number>; onGo: (n: number) => void; ca: boolean;
}) {
  const { page, slot, original } = classicInfo(issue);
  return (
    <div className="classic-locator">
      <div className="classic-locator__page">
        <b>{ca ? 'Pàgina ' : 'Página '}{page}</b>
        {Array.from({ length: 9 }, (_, i) => {
          const number = issue - slot + i;
          return <button type="button" key={number} onClick={() => onGo(number)}
            data-solved={solved.has(number)} aria-current={i === slot ? 'true' : undefined}>
            {number}{solved.has(number) && <Check size={12} aria-hidden="true" />}
          </button>;
        })}
      </div>
      <div>
        <h2>{ca ? 'Vinyeta ' : 'Viñeta '}{slot + 1}</h2>
        <p>{ca ? 'Busca el requadre marcat al quadern de l’autor.' : 'Busca la casilla señalada en el cuaderno del autor.'}</p>
        <a {...external} href={original}>{ca ? 'Veure el dibuix' : 'Ver dibujo'} <ExternalLink size={16} aria-hidden="true" /></a>
      </div>
    </div>
  );
}

function AnswerForm({ ca, solved, onWin, next, issue, book, puzzle }: {
  ca: boolean; solved: boolean; onWin: () => void; next?: () => void;
  issue: number; book: Book; puzzle?: Puzzle;
}) {
  const [guess, type] = useState('');
  const [hint, showHint] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [reveal, giveUp] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const isMontes = book === 'montesdeoca';
  const display = solved || reveal;
  const lang = library[book].lang;
  const label = lang === 'ca' ? (ca ? 'Resposta en català' : 'Respuesta en catalán')
    : (ca ? 'Resposta en castellà' : 'Respuesta en castellano');
  const letters = puzzle ? normalizeToInputLetters(puzzle.answer).length : classicInfo(issue).letters;
  const submit = () => {
    const correct = isMontes ? checkClassic(issue, guess) : puzzle && isWinningGuess(guess, puzzle);
    if (correct) onWin();
    else {
      setWrong(true);
      input.current?.focus();
      input.current?.select();
    }
  };

  return (
    <section className="classic-answer">
      <div className="classic-answer__tag">
        <span>{ca ? 'Pràctica lliure' : 'Práctica libre'}</span><span>№ {issue}</span>
      </div>
      {display ? (
        <div className="classic-resolution" role="status">
          <h2>{solved ? (ca ? 'Desxifrat!' : '¡Descifrado!') : (ca ? 'Solució' : 'Solución')}</h2>
          {puzzle && <>
            <strong lang={lang}>{puzzle.answer}</strong>
            <p lang={lang}>{puzzle.explanation}</p>
          </>}
          {!puzzle && guess && <strong lang="es">{guess}</strong>}
          {next && <MainButton onClick={next}>{ca ? 'Següent pendent' : 'Siguiente pendiente'}</MainButton>}
        </div>
      ) : (
        <form onSubmit={e => { e.preventDefault(); submit(); }}>
          <label htmlFor="classic-guess">{label}</label>
          <input ref={input} id="classic-guess" type="text" enterKeyHint="go" autoComplete="off" lang={lang}
            placeholder={ca ? 'Què hi llegeixes?' : '¿Qué lees aquí?'} value={guess} required
            spellCheck={false} autoCorrect="off" maxLength={140} aria-invalid={wrong}
            onChange={e => { setWrong(false); type(e.target.value); }} />
          {wrong && <p role="alert">{ca ? 'Encara no. Prova una altra lectura.' : 'Aún no. Prueba otra lectura.'}</p>}
          <button type="submit" className="play-btn">{ca ? 'Comprova' : 'Comprobar'} <ArrowRight aria-hidden="true" /></button>
        </form>
      )}
      <div className="classic-answer__links">
        {!display && <button type="button" onClick={() => showHint(!hint)} aria-expanded={hint}>
          <Lightbulb aria-hidden="true" />{hint ? (ca ? 'Amaga la pista' : 'Ocultar pista') : (ca ? 'Dona’m una pista' : 'Dame una pista')}
        </button>}
        {puzzle && !display && <button type="button" onClick={() => giveUp(true)}>
          {ca ? 'Veure solució' : 'Ver solución'}</button>}
        {isMontes && (!puzzle || display) &&
          <a {...external} href={classicInfo(issue).solution}>{ca ? 'Solució de l’autor' : 'Solución del autor'} <ExternalLink /></a>}
        {display && !solved && <button type="button" onClick={() => { type(''); giveUp(false); setWrong(false); }}>
          {ca ? 'Torna-ho a provar' : 'Reintentar'}</button>}
        {display && !isMontes && puzzle?.source && <a {...external} href={puzzle.source.url}>
          {puzzle.source.title} <ExternalLink /></a>}
      </div>
      {hint && !display &&
        <p className="classic-hint" role="status">
          <b>{letters} {ca ? 'lletres' : 'letras'}</b>
          {puzzle && <> · <span lang={lang}>{puzzle.extraHint}</span></>}
        </p>}
    </section>
  );
}

export default function ClassicsReader(props: Props) {
  const reader = useBooklet();
  return <Volume key={props.book} {...props} reader={reader} />;
}

function Volume({ lang, issue, book, onHome, onNumber, reader }: Props & { reader: ReturnType<typeof useBooklet> }) {
  const ca = lang === 'ca';
  const edition = library[book];
  const isMontes = book === 'montesdeoca';
  const [solved, setSolved] = useState(() => readSolved(book, edition.size));
  const [saved, setSaved] = useState(true);
  const [view, setView] = useState<'all' | 'native'>(() =>
    isMontes && edition.native.has(issue) && !reader.booklet ? 'native' : 'all');
  const n = issue <= edition.size ? issue : 1;
  const puzzle = edition.native.get(n);
  const numbers = view === 'native' && puzzle ? edition.numbers : edition.all;
  const { original, page } = classicInfo(n);
  const native = puzzle && (view === 'native' || !original || !isMontes || !reader.booklet);
  const next = nextUnsolved(n, solved, false, numbers);
  const go = (to: number) => { if (!edition.native.has(to)) setView('all'); onNumber(book, to); };
  const last = useRef(Boolean(reader.booklet));
  const currentSolved = numbers.filter(i => solved.has(i)).length;

  useEffect(() => {
    if (issue !== n) onNumber(book, n);
    try {
      localStorage.setItem(bookmarkKey(book), String(n));
      localStorage.setItem(CLASSICS_BOOKMARK + '_book', book);
    } catch { setSaved(false); }
  }, [book, issue, n, onNumber]);
  useEffect(() => {
    if (reader.booklet && !last.current) setView('all');
    last.current = Boolean(reader.booklet);
  }, [reader.booklet]);
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (!e.key || e.key === scoreKey(book)) setSolved(readSolved(book, edition.size));
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [book, edition]);

  const win = () => {
    const done = new Set([...readSolved(book, edition.size), ...solved, n]);
    setSolved(done);
    try { localStorage.setItem(scoreKey(book), JSON.stringify([...done].sort((a, b) => a - b))); }
    catch { setSaved(false); }
  };

  return (
    <main className="adventure classics">
      <div className="journey__top">
        <BackLink onClick={onHome}>Portada</BackLink>
        <h1><BookOpen aria-hidden="true" />{ca ? 'Clàssics' : 'Clásicos'}</h1>
        <span className="classic-score" aria-live="polite">
          <Check size={17} aria-hidden="true" />
          <span className="visually-hidden">{ca ? 'Resolts ' : 'Resueltos '}</span>{solved.size} / {edition.size}
        </span>
      </div>
      <div className="classic-ribbon">
        <label className="classic-select">
          <select aria-label={ca ? 'Col·lecció' : 'Colección'} value={book}
            onChange={e => onNumber(e.target.value as Book)}>
            {books.map(key => <option key={key} value={key}>
              {library[key].title} · {library[key].lang.toUpperCase()} ({library[key].size})
            </option>)}
          </select>
          <ChevronDown aria-hidden="true" />
        </label>
        <div className="classic-sequence">
          <button type="button" aria-label="Anterior" onClick={() => go(neighbouring(numbers, n, -1))}>
            <ChevronLeft aria-hidden="true" /></button>
          <form key={n} onSubmit={e => {
            e.preventDefault();
            const field = e.currentTarget.elements.namedItem('numero') as HTMLInputElement;
            field.blur();
            go(Number(field.value));
          }}>
            <label>№ <input type="number" inputMode="numeric" name="numero" required min={1} max={edition.size}
              defaultValue={n} aria-label={ca ? 'Número de fitxa' : 'Número de ficha'}
              onFocus={e => e.currentTarget.select()} /></label>
            <button type="submit">{ca ? 'Ves-hi' : 'Ir'}</button>
          </form>
          <button type="button" aria-label={ca ? 'Següent' : 'Siguiente'} onClick={() => go(neighbouring(numbers, n, 1))}>
            <ChevronRight aria-hidden="true" /></button>
          <button type="button" className="classic-random" disabled={!next}
            onClick={() => go(nextUnsolved(n, solved, true, numbers) ?? n)}><Shuffle aria-hidden="true" />
            {ca ? 'A l’atzar' : 'Al azar'}</button>
        </div>
      </div>
      {isMontes && (
        <div className="classic-filter">
          <button type="button" aria-pressed={view === 'native'} onClick={() => {
            setView('native');
            if (!puzzle) onNumber(book, nextUnsolved(n, solved, false, edition.numbers) ?? edition.numbers[0]);
          }}>{ca ? 'Amb emojis' : 'Con emojis'} · {edition.numbers.length}</button>
          <button type="button" aria-pressed={view !== 'native'} onClick={() => setView('all')}>
            {ca ? 'Tota la col·lecció' : 'Colección completa'} · 1.163</button>
        </div>
      )}
      <div className="classic-spread">
        <section className="classic-art">
          {native && puzzle ? <>
            <Plate scene={puzzle.scene} variant="demo" label={puzzle.sceneDescription ?? puzzle.clue} />
            <h2 lang={puzzle.lang}>{puzzle.clue}</h2>
          </> : reader.booklet ? <Drawing key={n} issue={n} booklet={reader.booklet} ca={ca} />
            : <PageGuide issue={n} solved={solved} onGo={go} ca={ca} />}
          {isMontes && original && (
            <div className="classic-paper">
              {(native || reader.booklet) && <a {...external} href={original}>
                Original · {ca ? 'pàg.' : 'pág.'} {page} <ExternalLink aria-hidden="true" />
              </a>}
              {view !== 'native' && <LocalFile ca={ca} reader={reader} />}
            </div>
          )}
        </section>
        <AnswerForm key={n} book={book} issue={n} ca={ca} solved={solved.has(n)} onWin={win}
          next={next ? () => go(next) : undefined} puzzle={native ? puzzle : undefined} />
      </div>
      {!saved && <p className="classic-warning" role="status">
        {ca ? 'El navegador no ha pogut desar el progrés.' : 'El navegador no ha podido guardar el progreso.'}</p>}
      <div className="classic-foot">
        <span>{ca ? 'Intents il·limitats. No afecta la ratxa.' : 'Intentos ilimitados. No afecta a la racha.'}</span>
        {isMontes && view === 'native' && <span>{currentSolved} / {numbers.length} {ca ? 'amb emojis' : 'con emojis'}</span>}
        {book === 'esteban' && <span>Bloc {Math.ceil(n / 15)} · Núm. {(n - 1) % 15 + 1}</span>}
        {book === 'ocon' && <a {...external} href="https://juanlroldan.net/wp-content/uploads/2022/06/Los-jeroglificos-de-Ocon-de-Oro.pdf">Juan Luis Roldán · CC BY-NC 4.0 <ExternalLink /></a>}
        {book === 'xerrem' && <a {...external} href="https://www.cal.cat/wp-content/uploads/2015/02/D.pdf#page=15">Projecte Xerrem · CAL · CC BY-NC <ExternalLink /></a>}
      </div>
    </main>
  );
}
