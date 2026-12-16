import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import { ArrowLeft, ArrowRight, Lightbulb, SkipForward } from 'lucide-react';
import type { Language, PlayerStats, PuzzleProgress } from './types/game';
import { I18N } from './data/i18n';
import { useGameSession } from './lib/useGameSession';
import {
  MAX_ATTEMPTS,
  buildShareText,
  getKeyboardStatuses,
  getLocalDateKey,
  isInputtableChar,
  normalizeChar,
  parseAnswerSlots,
} from './lib/gameEngine';
import {
  dailyStreak,
  loadStats,
  loadTheme,
  recordGameOutcome,
  saveProgress,
  saveTheme,
  STATS_KEY,
  type ThemeMode,
} from './lib/storage';
import { Plate, describeScene, type StampInfo } from './components/RebusCard';
import { GuessBoard } from './components/GuessBoard';
import { Keyboard } from './components/Keyboard';
import { ResultActions, ResultPanel } from './components/ResultPanel';
import { StatsModal } from './components/StatsModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { ArchiveModal } from './components/ArchiveModal';
import { CreatorModal } from './components/CreatorModal';
import { MenuModal } from './components/MenuModal';
import { HintsModal } from './components/HintsModal';
import { modeShortcut, TopBar, type NavSheet } from './components/TopBar';
import { cx } from './components/cx';
import { Confetti } from './components/Confetti';
import { Cover, Edition, Journey, LevelPicker, WinNote } from './components/adventure';
import { levelLabel, puzzleLabel as storyPuzzleLabel } from './components/adventure/common';
import { useDraft } from './lib/useDraft';
import { applyGuess, attemptCount, journeyFor, storyAward, type StoryAward } from './lib/story';

type SheetKind = 'none' | 'hints' | NavSheet;
const ClassicsReader = lazy(() => import('./components/classics/ClassicsReader'));

const CONTRAST_KEY = 'jeroglific_contrast_v1';
const MAX_REVEALED_LETTERS = 3;

function emptyProgress(puzzleId: string): PuzzleProgress {
  return { puzzleId, guesses: [], status: 'playing', revealedIndices: [], extraHintUsed: false };
}

function loadContrast(): boolean {
  try {
    return localStorage.getItem(CONTRAST_KEY) === 'high';
  } catch {
    return false;
  }
}

/** A tiny haptic tap where the browser supports it (Android). */
function buzz(pattern: number | number[]) {
  try {
    if (!prefersReducedMotion()) navigator.vibrate?.(pattern);
  } catch {
    // ignore
  }
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * After the last guess, scroll the phone stage so the attempts and the verdict
 * share the screen — or, when they can't, so the verdict starts at the top.
 * Never leaves a line of text sliced in half under the top bar.
 */
function bringResultIntoView(stage: HTMLElement | null, result: HTMLElement | null) {
  if (!stage || !result) return;
  const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
  if (getComputedStyle(stage).display === 'contents') {
    // On wide screens the controls sit below the verdict in the same column.
    // Let the player read the answer and advance without a second scroll.
    const controls = stage.nextElementSibling;
    const bottom = (controls?.getBoundingClientRect().bottom ?? result.getBoundingClientRect().bottom) + 16;
    const start = result.getBoundingClientRect().top - 12;
    if (bottom > window.innerHeight && start > 0) {
      const board = stage.querySelector('.board')?.getBoundingClientRect().top ?? start;
      const offset = bottom - (board - 12) <= window.innerHeight ? board - 12 : start;
      if (offset > 0) window.scrollBy({ top: offset, behavior });
    }
    return;
  }
  const origin = stage.getBoundingClientRect().top - stage.scrollTop;
  const top = (el: Element) => el.getBoundingClientRect().top - origin;
  const view = stage.clientHeight;
  const maxScroll = stage.scrollHeight - view;
  const pad = 12;
  const resultTop = top(result);
  const resultBottom = resultTop + result.getBoundingClientRect().height;
  if (resultTop >= stage.scrollTop && resultBottom <= stage.scrollTop + view) return;

  const board = stage.querySelector('.board');
  const boardTop = board ? top(board) : resultTop;
  let target = resultBottom - boardTop + pad * 2 <= view ? boardTop - pad : resultTop - pad;
  if (target > maxScroll) {
    // Not enough page below to park there: settle on the nearest clean edge above,
    // so the top bar never slices a line of text in half.
    const edges = [...stage.querySelectorAll('.plate, .clue, .board, .result-wrap')]
      .map((el) => top(el) - pad)
      .filter((y) => y <= maxScroll);
    target = edges.length ? Math.max(...edges) : 0;
  }
  if (target > stage.scrollTop) stage.scrollTo({ top: Math.max(0, target), behavior });
}

export function App() {
  const {
    lang, puzzles, dailyPuzzle, activePuzzle, nextPuzzle, isDaily, dateKey, shareLink,
    progressMap, setProgressMap, selectPuzzle: handleSelectPuzzle, selectLanguage, archiveFilter, inSeries,
    journey, route, activeLevel, goHome, goDaily, goJourney, goLevel, goEdition, goClassics, resume, storyStarted,
  } = useGameSession();
  const browsing = route.screen !== 'game';
  const inStory = Boolean(activePuzzle.story);
  const ca = lang === 'ca';
  const viewKey = browsing ? [route.screen, lang, route.level, route.book, route.issue].join('/') : activePuzzle.id;
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [highContrast, setHighContrast] = useState(loadContrast);
  const [stats, setStats] = useState<PlayerStats>(() => loadStats());
  const [sheet, setSheet] = useState<SheetKind>('none');

  const [currentInput, setCurrentInput] = useDraft(
    browsing ? '' : activePuzzle.id + (isDaily ? '-' + dateKey : '')
  );
  const [award, setAward] = useState<StoryAward | null>(null);
  const [shake, setShake] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [flipRow, setFlipRow] = useState<number | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [freshWin, setFreshWin] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const activeRowRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const activeIdRef = useRef(viewKey);

  const t = I18N[lang];
  const progress = progressMap[activePuzzle.id] ?? emptyProgress(activePuzzle.id);
  const parsedAnswer = useMemo(() => parseAnswerSlots(activePuzzle.answer), [activePuzzle.answer]);
  const keyStatuses = useMemo(
    () => getKeyboardStatuses(progress.guesses, progress.earlierKeys), [progress.guesses, progress.earlierKeys]
  );
  const revealedSet = useMemo(() => new Set(progress.revealedIndices), [progress.revealedIndices]);
  const total = parsedAnswer.totalInputSlots;
  const target = parsedAnswer.targetLetters;
  const playing = !browsing && progress.status === 'playing';
  const finished = !browsing && !playing && !revealing;
  const streak = dailyStreak(stats, dateKey);
  const hintsUsed = progress.revealedIndices.length + (progress.extraHintUsed ? 1 : 0);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  // Revealed hint letters are part of the answer: typing skips over them.
  const withRevealed = useCallback(
    (input: string) => {
      let out = input;
      while (out.length < total && revealedSet.has(out.length)) out += target[out.length];
      return out;
    },
    [revealedSet, target, total]
  );
  const complete = withRevealed(currentInput).length >= total;

  // ---------- Preferences ----------
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (!event.key || event.key === STATS_KEY) setStats(loadStats());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0c1030' : '#dcecff');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (highContrast) root.dataset.contrast = 'high';
    else delete root.dataset.contrast;
    try {
      localStorage.setItem(CONTRAST_KEY, highContrast ? 'high' : 'normal');
    } catch {
      // ignore
    }
  }, [highContrast]);

  const section = activeLevel ? `${levelLabel(lang, activeLevel.number)} · ${activeLevel.title}`
    : route.screen === 'journey' ? (ca ? 'L’edició perduda' : 'La edición perdida')
    : route.screen === 'edition' ? (ca ? 'El meu diari' : 'Mi periódico')
    : route.screen === 'classics' ? (ca ? 'Clàssics' : 'Clásicos') + ' · ' + route.issue
    : isDaily ? (ca ? 'Repte diari' : 'Reto diario')
    : !browsing && !activePuzzle.isCustom ? t.numberShort(activePuzzle.number) : t.subtitle;
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = `${I18N[lang].brand} · ${section}`;
  }, [lang, section]);

  // ---------- Feedback ----------
  const showToast = useCallback(
    (text: string) => {
      const id = Date.now();
      setToast({ id, text });
      setAnnouncement(text);
      later(() => setToast((prev) => (prev?.id === id ? null : prev)), 2200);
    },
    [later]
  );

  // Stop a previous board's animations even if the player leaves during the last flip.
  useLayoutEffect(() => {
    if (activeIdRef.current === viewKey) return;
    activeIdRef.current = viewKey;
    timers.current.forEach(id => window.clearTimeout(id));
    timers.current = [];
    setAward(null);
    setSheet('none');
    setShake(false);
    setToast(null);
    setAnnouncement('');
    setFlipRow(null);
    setRevealing(false);
    setFreshWin(false);
    stageRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [viewKey]);

  const handleLanguage = (next: Language) => {
    if (next !== lang) selectLanguage(next);
  };

  const handleChar = useCallback(
    (char: string) => {
      if (!playing || revealing || !isInputtableChar(char)) return;
      const letter = normalizeChar(char);
      setCurrentInput((prev) => {
        let next = withRevealed(prev);
        if (next.length >= total) return next;
        next += letter;
        return withRevealed(next);
      });
    },
    [playing, revealing, total, withRevealed, setCurrentInput]
  );

  const handleDelete = useCallback(() => {
    if (!playing || revealing) return;
    setCurrentInput((prev) => {
      let next = prev;
      while (next.length > 0 && revealedSet.has(next.length - 1)) next = next.slice(0, -1);
      if (next.length > 0) next = next.slice(0, -1);
      while (next.length > 0 && revealedSet.has(next.length - 1)) next = next.slice(0, -1);
      return next;
    });
  }, [playing, revealing, revealedSet, setCurrentInput]);

  const handleSubmit = useCallback(() => {
    if (!playing || revealing) return;
    const guess = withRevealed(currentInput);
    if (guess.length < total) {
      setShake(true);
      buzz(30);
      showToast(t.incompleteGuess);
      later(() => setShake(false), 420);
      return;
    }

    const next = applyGuess(activePuzzle, progress, guess);
    const { guesses, status } = next;
    const record = guesses[guesses.length - 1];
    const updated = saveProgress(next, progressMap);
    setProgressMap(updated);
    if (activePuzzle.story && record.isWin) {
      setAward(storyAward(journey, journeyFor(lang, updated), activePuzzle.story.level));
    }
    setCurrentInput('');

    const row = attemptCount(next) - 1;
    const stagger = Math.min(90, Math.round(720 / Math.max(1, total)));
    const flipTime = prefersReducedMotion() ? 0 : stagger * (total - 1) + 520;
    setFlipRow(row);
    later(() => setFlipRow((r) => (r === row ? null : r)), flipTime + 900);

    const correct = record.evaluation.filter((e) => e.status === 'correct').length;
    const present = record.evaluation.filter((e) => e.status === 'present').length;
    setAnnouncement(
      record.isWin ? `${t.stamp} ${activePuzzle.answer}` : t.guessFeedback(attemptCount(next), correct, present)
    );

    if (status !== 'playing') {
      if (!activePuzzle.story) {
        setStats(recordGameOutcome(status === 'won', guesses.length, isDaily ? getLocalDateKey() : undefined));
      }
      setRevealing(true);
      const puzzleId = activePuzzle.id;
      const settle = flipTime + (prefersReducedMotion() ? 0 : status === 'won' ? 380 : 160);
      later(() => {
        if (activeIdRef.current !== puzzleId) return;
        setRevealing(false);
        if (status === 'won') {
          setFreshWin(true);
          buzz([18, 60, 28]);
        }
      }, settle);
      later(() => {
        if (activeIdRef.current !== puzzleId) return;
        bringResultIntoView(stageRef.current, resultRef.current);
      }, settle + (prefersReducedMotion() ? 30 : status === 'won' ? 1100 : 500));
    }
  }, [
    playing,
    revealing,
    withRevealed,
    currentInput,
    total,
    activePuzzle,
    progress,
    progressMap,
    journey,
    lang,
    setCurrentInput,
    setProgressMap,
    isDaily,
    t,
    showToast,
    later,
  ]);

  // Keep the answer row in view while typing on small screens.
  useEffect(() => {
    activeRowRef.current?.scrollIntoView({ block: 'nearest' });
  }, [currentInput, progress.guesses, viewKey]);

  // Physical keyboard
  useEffect(() => {
    if (!playing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (sheet !== 'none' || e.isComposing) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Enter') {
        if (!playing) return;
        // Enter activates a focused control for keyboard-only navigation.
        if (e.target instanceof HTMLElement && e.target.closest('button, a') &&
            e.target.matches(':focus-visible') && !e.target.closest('.kb')) return;
        e.preventDefault();
        handleSubmit();
      } else if (e.key === 'Backspace') {
        if (!playing) return;
        e.preventDefault();
        handleDelete();
      } else if (e.key.length === 1 && isInputtableChar(e.key)) {
        if (!playing) return;
        e.preventDefault();
        if (e.target instanceof HTMLElement && e.target.closest('button, a')) e.target.blur();
        handleChar(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheet, playing, handleSubmit, handleDelete, handleChar]);

  // ---------- Hints ----------
  const revealCandidates = useMemo(() => {
    const solved = new Set<number>();
    for (const g of progress.guesses) {
      g.evaluation.forEach((ev, i) => ev.status === 'correct' && solved.add(i));
    }
    const out: number[] = [];
    for (let i = 0; i < total; i++) if (!revealedSet.has(i) && !solved.has(i)) out.push(i);
    return out;
  }, [progress.guesses, revealedSet, total]);

  const letterLimit = Math.min(MAX_REVEALED_LETTERS, Math.max(1, total - 1));
  const lettersLeft = Math.max(0, letterLimit - progress.revealedIndices.length);
  const canReveal = playing && lettersLeft > 0 && revealCandidates.length > 0;

  const handleRevealLetter = () => {
    if (!canReveal) return;
    const chosen = revealCandidates[Math.floor(Math.random() * revealCandidates.length)];
    setProgressMap(saveProgress({ ...progress, revealedIndices: [...progress.revealedIndices, chosen] }, progressMap));
    // A typed letter in that slot is replaced by the right one.
    setCurrentInput((prev) =>
      prev.length > chosen ? prev.slice(0, chosen) + target[chosen] + prev.slice(chosen + 1) : prev
    );
    setSheet('none');
    showToast(t.revealedToast);
  };

  const handleExtraHint = () => {
    if (!playing || progress.extraHintUsed) return;
    setProgressMap(saveProgress({ ...progress, extraHintUsed: true }, progressMap));
  };

  // ---------- After the game ----------
  const shareText = finished
    ? buildShareText(activePuzzle, progress, t.categories[activePuzzle.category], inStory ? 0 : isDaily ? streak : stats.currentStreak, shareLink)
    : '';

  // ---------- Labels ----------
  const dateShort = useMemo(
    () =>
      new Intl.DateTimeFormat(t.locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(
        new Date(`${dateKey}T12:00:00`)
      ),
    [t.locale, dateKey]
  );
  const dateLong = useMemo(
    () =>
      new Intl.DateTimeFormat(t.locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(
        new Date(`${dateKey}T12:00:00`)
      ),
    [t.locale, dateKey]
  );

  const enumeration = parsedAnswer.words
    .map((word) => {
      let out = '';
      let run = 0;
      for (const slot of word.slots) {
        if (slot.inputIndex === -1) {
          out += `${run || ''}${slot.displayChar}`;
          run = 0;
        } else run += 1;
      }
      return out + (run || '');
    })
    .join(', ');

  const story = activePuzzle.story;
  const puzzleLabel = story
    ? levelLabel(lang, story.level) + ' · ' + storyPuzzleLabel(lang, story.slot)
    : activePuzzle.isCustom
      ? activePuzzle.author ? t.customBy(activePuzzle.author) : t.customTag
      : t.numberShort(activePuzzle.number);

  const sceneLabel = activePuzzle.sceneDescription
    ? `${t.sceneLabel}: ${activePuzzle.sceneDescription}`
    : describeScene(activePuzzle.scene, t);

  const stamp: StampInfo | null =
    progress.status === 'won' && !revealing
      ? {
          main: t.stamp,
          sub: story ? puzzleLabel : `${progress.guesses.length}/${MAX_ATTEMPTS} · ${new Intl.DateTimeFormat(t.locale, {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          }).format(progress.completedAt ? new Date(progress.completedAt) : new Date())}`,
          animate: freshWin && !prefersReducedMotion(),
        }
      : null;

  const firstVisit = stats.played === 0 && Object.keys(progressMap).length === 0;
  const closeSheet = useCallback(() => setSheet('none'), []);

  const folioStart = story ? puzzleLabel : isDaily ? (
    <>
      {t.numberShort(activePuzzle.number)} <span className="folio__sep">·</span> {t.today}
    </>
  ) : activePuzzle.isCustom ? (
    puzzleLabel
  ) : (
    <>
      <span className="folio__tag">
        {t.archiveTag} <span className="folio__sep">·</span>{' '}
      </span>
      {t.numberShort(activePuzzle.number)}
    </>
  );

  const folioEnd = story ? (
    <button type="button" className="folio__link" onClick={() => goLevel(story.level)}>
      <ArrowLeft aria-hidden="true" />
      {ca ? 'Veure el nivell' : 'Ver nivel'}
    </button>
  ) : isDaily ? (
    <span>
      <span className="folio__date-short">{dateShort}</span>
      <span className="folio__date-long">{dateLong}</span>
    </span>
  ) : (
    <button type="button" className="folio__link" onClick={goDaily}>
      {t.backToToday}
      <ArrowRight aria-hidden="true" />
    </button>
  );

  const overview = {
    lang, levels: journey.levels, progress: progressMap, totalSolved: journey.totalSolved,
    pagesFound: journey.pagesFound, nextGoal: journey.nextGoal, currentLevel: journey.currentLevel, storyStarted,
    onLevel: goLevel, onContinue: resume, onEdition: goEdition,
  };

  const showStory = !browsing && !inStory;
  const otherMode = modeShortcut(lang, showStory, showStory ? goJourney : goDaily);
  const advance = () => nextPuzzle && handleSelectPuzzle(nextPuzzle, archiveFilter, inStory);
  const unlocked = award?.unlocked;
  const afterDaily = isDaily && !inSeries;
  const storyAction = afterDaily ? {
    label: ca ? 'Ves al mapa' : 'Ir a la aventura', run: goJourney, journey: true,
  } : !story ? undefined
    : award?.book || award?.perfect
      ? { label: ca ? 'Llegir el diari' : 'Leer el periódico', run: goEdition }
    : unlocked
      ? { label: ca ? `Obrir el nivell ${unlocked.number}` : `Abrir nivel ${unlocked.number}`, run: () => goLevel(unlocked.number) }
    : nextPuzzle
      ? { label: ca ? 'Repte següent' : 'Siguiente reto', run: advance }
    : { label: ca ? 'Tornar al mapa' : 'Volver al mapa', run: goJourney };

  return (
    <div className={cx('app', browsing && 'app--browse', inStory && 'app--story')}
      data-phase={finished ? 'done' : revealing ? 'revealing' : 'playing'}>
      {route.screen !== 'cover' && (
        <TopBar lang={lang} theme={theme} highContrast={highContrast} onHome={goHome} otherMode={otherMode}
          onLanguage={handleLanguage} onTheme={setTheme} onHighContrast={setHighContrast} setSheet={setSheet} />
      )}

      {route.screen === 'cover' && (
        <Cover {...overview} dateKey={dateKey} streak={streak} daily={dailyPuzzle}
          archiveSize={puzzles.length} onClassics={() => goClassics()}
          dailyProgress={progressMap[dailyPuzzle.id]} onDaily={goDaily} onJourney={goJourney}
          onLanguage={handleLanguage} onMenu={() => setSheet('menu')} onStats={() => setSheet('stats')}
          onHelp={() => setSheet('help')} onCreate={() => setSheet('creator')} onArchive={() => setSheet('archive')} />
      )}
      {route.screen === 'journey' && (
        <Journey key={lang} {...overview} initialLocked={route.locked} onHome={goHome} />
      )}
      {route.screen === 'level' && activeLevel && (
        <LevelPicker {...overview} level={activeLevel} onJourney={goJourney} onPuzzle={p => handleSelectPuzzle(p)} />
      )}
      {route.screen === 'edition' && (
        <Edition lang={lang} journey={journey} onJourney={goJourney} onLevel={goLevel} onContinue={resume} />
      )}
      {route.screen === 'classics' && (
        <Suspense fallback={<main className="adventure" aria-busy="true">{section}…</main>}>
          <ClassicsReader lang={lang} book={route.book ?? 'montesdeoca'} issue={route.issue ?? 1}
            onHome={goHome} onNumber={goClassics} />
        </Suspense>
      )}

      {!browsing && (
        <main className="game">
          <div className="stage" ref={stageRef}>
            <div className="puzzle">
              <h1 className="visually-hidden">{t.puzzleHeading(puzzleLabel)}</h1>
              <Plate
                scene={activePuzzle.scene}
                label={sceneLabel}
                folioStart={folioStart}
                folioEnd={folioEnd}
                stamp={stamp}
              />

              <div className="clue">
                <p className="clue__meta">
                  <span className="clue__cat">{t.categories[activePuzzle.category]}</span>
                  <span className="clue__enum" role="img" aria-label={t.enumerationAria(enumeration)}>
                    ({enumeration})
                  </span>
                  {!activePuzzle.isCustom && (
                    <span className="clue__level" role="img" aria-label={t.difficultyAria(t.difficultyLabels[activePuzzle.difficulty])}>
                      <span className="clue__dots" aria-hidden="true">
                        {[1, 2, 3].map((n) => (
                          <i key={n} className={cx(n <= activePuzzle.difficulty && 'is-on')} />
                        ))}
                      </span>
                      <span aria-hidden="true">{t.difficultyLabels[activePuzzle.difficulty]}</span>
                    </span>
                  )}
                </p>
                <p className="clue__text">{activePuzzle.clue}</p>
                {progress.extraHintUsed && (
                  <p className="clue__hint">
                    <Lightbulb aria-hidden="true" />
                    <span>
                      <span className="visually-hidden">{t.hintBadge}: </span>
                      {activePuzzle.extraHint}
                    </span>
                  </p>
                )}
              </div>
            </div>

            <div className="solve">
              <GuessBoard
                answer={activePuzzle.answer}
                guesses={progress.guesses}
                previousAttempts={progress.previousAttempts}
                currentInput={currentInput}
                status={progress.status}
                revealedIndices={progress.revealedIndices}
                shake={shake}
                flipRow={flipRow}
                complete={complete}
                t={t}
                activeRowRef={activeRowRef}
              />

              {playing && (
                <div className="board-meta">
                  <p className="board-meta__attempts">
                    <span>{inStory
                      ? (ca ? 'Intent ' : 'Intento ') + (attemptCount(progress) + 1)
                      : t.attemptOf(progress.guesses.length + 1, MAX_ATTEMPTS)}</span>
                    {!inStory && <span className="pips" aria-hidden="true">
                      {Array.from({ length: MAX_ATTEMPTS }, (_, i) => (
                        <i
                          key={i}
                          className={cx(
                            i < progress.guesses.length && 'is-used',
                            i === progress.guesses.length && 'is-now'
                          )}
                        />
                      ))}
                    </span>}
                  </p>
                  {inStory && nextPuzzle && (
                    <button type="button" className="hint-link skip-link" onClick={advance}>
                      <SkipForward aria-hidden="true" /> {ca ? 'Passa' : 'Pasar'}
                    </button>
                  )}
                  <button type="button" className="hint-link" onClick={() => setSheet('hints')}>
                    <Lightbulb aria-hidden="true" />
                    <span>{t.hints}</span>
                    {hintsUsed > 0 && <span className="hint-link__count">{hintsUsed}</span>}
                  </button>
                </div>
              )}

              {playing && firstVisit && (
                <p className="coach">
                  <span className="coach__intro">
                    {inStory ? (ca ? 'Tens intents il·limitats.' : 'Tienes intentos ilimitados.') : t.firstTimeHint}{' '}
                  </span>
                  <button type="button" className="coach__link" onClick={() => setSheet('help')}>
                    {t.firstTimeLink}
                  </button>
                </p>
              )}

              {finished && (
                <div ref={resultRef} className="result-wrap">
                  <ResultPanel
                    puzzle={activePuzzle}
                    progress={progress}
                    isDaily={isDaily}
                    stats={stats}
                    streak={streak}
                    storyNote={activeLevel && (
                      <WinNote lang={lang} level={activeLevel} journey={journey} award={award} onEdition={goEdition} />
                    )}
                    archiveNext={afterDaily && nextPuzzle ? { label: t.nextPuzzleNumber(nextPuzzle.number), run: advance } : undefined}
                    hintsUsed={hintsUsed}
                    shareText={shareText}
                    t={t}
                    onOpenStats={() => setSheet('stats')}
                  />
                </div>
              )}
            </div>
          </div>

          <div className={cx('dock', finished && 'dock--actions')}>
            {toast && (
              <div key={toast.id} className="toast" aria-hidden="true">
                {toast.text}
              </div>
            )}
            {finished ? (
              <ResultActions
                shareText={shareText}
                next={nextPuzzle}
                nextIsDaily={nextPuzzle?.id === dailyPuzzle.id}
                t={t}
                onNext={advance}
                specialAction={storyAction}
                onArchive={inSeries ? () => setSheet('archive') : undefined}
                onCreate={() => setSheet('creator')}
                onCopied={() => showToast(t.copied)}
              />
            ) : (
              <Keyboard
                lang={lang}
                hasDigits={/\d/.test(target)}
                keyStatuses={keyStatuses}
                onChar={handleChar}
                onDelete={handleDelete}
                onSubmit={handleSubmit}
                ready={complete}
                disabled={revealing}
                t={t}
              />
            )}
          </div>
        </main>
      )}

      {freshWin && !prefersReducedMotion() && <Confetti key={activePuzzle.id} />}

      <div className="visually-hidden" role="status" aria-live="polite">
        {announcement}
      </div>

      {sheet === 'stats' && (
        <StatsModal
          stats={stats}
          streakDays={streak}
          journey={journey}
          onJourney={goJourney}
          highlight={!inStory && !browsing && progress.status === 'won' ? progress.guesses.length : undefined}
          t={t}
          onClose={closeSheet}
        />
      )}
      {sheet === 'help' && <HowToPlayModal t={t} onClose={closeSheet} />}
      {sheet === 'archive' && (
        <ArchiveModal
          puzzles={puzzles}
          activePuzzleId={activePuzzle.id}
          dailyPuzzleId={dailyPuzzle.id}
          initialFilter={archiveFilter}
          progressMap={progressMap}
          t={t}
          onSelect={handleSelectPuzzle}
          onClassics={() => { closeSheet(); goClassics(); }}
          onClose={closeSheet}
        />
      )}
      {sheet === 'creator' && (
        <CreatorModal lang={lang} t={t} onPlayCustom={handleSelectPuzzle} onClose={closeSheet} />
      )}
      {sheet === 'hints' && (
        <HintsModal
          t={t}
          lettersLeft={lettersLeft}
          canReveal={canReveal}
          extraHint={activePuzzle.extraHint}
          extraHintUsed={progress.extraHintUsed}
          playing={playing}
          onReveal={handleRevealLetter}
          onExtraHint={handleExtraHint}
          onClose={closeSheet}
        />
      )}
      {sheet === 'menu' && (
        <MenuModal
          lang={lang}
          onHome={route.screen !== 'cover' ? goHome : undefined}
          otherMode={route.screen !== 'cover' ? otherMode : undefined}
          theme={theme}
          highContrast={highContrast}
          t={t}
          onLanguage={handleLanguage}
          onTheme={setTheme}
          onHighContrast={setHighContrast}
          onHelp={() => setSheet('help')}
          onCreate={() => setSheet('creator')}
          onClose={closeSheet}
        />
      )}
    </div>
  );
}

export default App;
