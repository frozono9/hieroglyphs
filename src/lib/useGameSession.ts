import { useCallback, useEffect, useMemo, useState } from 'react';
import { getPuzzlesByLang } from '../data/puzzles';
import type { Language, Puzzle } from '../types/game';
import { challengeUrl, readChallenge } from './challenge';
import { getDailyPuzzle, getLocalDateKey } from './gameEngine';
import { fullArchive, nextChallenge, progressForDay, type ArchiveFilter } from './rotation';
import { loadLanguage, loadProgressMap, PROGRESS_KEY, rememberStory, saveLanguage, storyBookmark } from './storage';
import { journeyFor, nextInLevel } from './story';
import { addressFor, canOpen, game, page, readRoute, type Route } from './navigation';
import { useLocalDay } from './useLocalDay';
import { issueNumber, lastBook, lastIssue, type Book } from '../data/classics/collection';

const readLocation = () => readRoute(window.location.search, loadLanguage(), loadProgressMap());

/** Keep the daily calendar, numbered newspaper links and the six-stop route independent. */
export function useGameSession() {
  const [route, setRoute] = useState(readLocation);
  const [saved, setProgressMap] = useState(loadProgressMap);
  const { lang, challenge, screen, filter: archiveFilter } = route;
  const inSeries = archiveFilter.category !== 'all' || archiveFilter.difficulty !== 0 || archiveFilter.onlyPending;
  const day = useLocalDay();
  const dateKey = getLocalDateKey(day);
  const puzzles = getPuzzlesByLang(lang);
  const dailyPuzzle = getDailyPuzzle(puzzles, day);
  const activePuzzle = challenge ?? dailyPuzzle;
  const isDaily = screen === 'game' && activePuzzle.id === dailyPuzzle.id;
  const progressMap = useMemo(() => progressForDay(saved, dailyPuzzle, day), [saved, dailyPuzzle, day]);
  const [bookmark, setBookmark] = useState(() => storyBookmark(lang));
  const journey = useMemo(() => journeyFor(lang, progressMap, bookmark), [lang, progressMap, bookmark]);
  const storyStarted = journey.totalSolved > 0 || Boolean(bookmark && journey.suggested?.id === bookmark);
  const activeLevel = route.level ? journey.levels[route.level - 1] : undefined;

  const nextPuzzle = useMemo(() => {
    if (activeLevel) return nextInLevel(activeLevel, activePuzzle, progressMap) ?? null;
    if (activePuzzle.isCustom && (!progressMap[dailyPuzzle.id] || progressMap[dailyPuzzle.id].status === 'playing')) {
      return dailyPuzzle;
    }
    return nextChallenge(puzzles, activePuzzle, progressMap, day, archiveFilter) ?? null;
  }, [puzzles, dailyPuzzle, activePuzzle, progressMap, day, archiveFilter, activeLevel]);

  const shareLink = useMemo(() => challengeUrl(activePuzzle, window.location.href), [activePuzzle]);

  const navigate = useCallback((next: Route, intent: 'push' | 'back' | 'replace' = 'push') => {
    if (!canOpen(next, saved)) {
      next = { ...page(next.lang, 'journey'), locked: next.level };
    }
    const previous = window.location.href;
    const address = addressFor(next, previous, loadLanguage());
    if (intent === 'back' && window.history.state?.from === address && address !== previous) {
      window.history.back();
      return;
    }
    if (address !== previous) {
      if (intent === 'push') window.history.pushState({ from: previous }, '', address);
      else window.history.replaceState(window.history.state, '', address);
    }
    setRoute(next);
  }, [saved]);

  useEffect(() => {
    const canonical = addressFor(route, window.location.href, loadLanguage());
    if (canonical !== window.location.href) window.history.replaceState(window.history.state, '', canonical);
    if (route.challenge?.story) {
      rememberStory(route.lang, route.challenge.id);
      setBookmark(route.challenge.id);
    } else {
      setBookmark(storyBookmark(route.lang));
    }
  }, [route]);

  useEffect(() => {
    const onHistory = () => setRoute(readLocation());
    const sync = (event: StorageEvent) => {
      if (event.key && event.key !== PROGRESS_KEY) return;
      const progress = loadProgressMap();
      setProgressMap(progress);
      setRoute(current => canOpen(current, progress) ? current : page(current.lang, 'journey'));
    };
    window.addEventListener('popstate', onHistory);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('popstate', onHistory);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const selectPuzzle = useCallback((puzzle: Puzzle, filter: ArchiveFilter = fullArchive, replace = false) => {
    // Previews and the recipient of a custom link use exactly the same save key.
    const selected = puzzle.isCustom
      ? readChallenge(new URL(challengeUrl(puzzle, window.location.href)).search)
      : puzzle;
    if (!selected) return;
    const followCalendar = selected.id === dailyPuzzle.id && filter.category === 'all' && !filter.difficulty && !filter.onlyPending;
    navigate(followCalendar ? page(puzzle.lang, 'game') : game(selected, filter), replace ? 'replace' : 'push');
  }, [dailyPuzzle.id, navigate]);

  const selectLanguage = useCallback((language: Language) => {
    saveLanguage(language);
    // Each language has its own route and unlocks. Never switch to the other edition's solution.
    const inStory = challenge?.story || ['journey', 'edition', 'level'].includes(screen);
    navigate({ ...page(language, inStory ? 'journey' : screen), issue: route.issue, book: route.book }, 'replace');
  }, [challenge, navigate, route.issue, route.book, screen]);

  const goHome = () => navigate(page(lang, 'cover'), 'back');
  const goDaily = () => navigate(page(lang, 'game'));
  const goJourney = () => navigate(page(lang, 'journey'), screen === 'cover' ? 'push' : 'back');
  const goLevel = (n: number) => navigate(page(lang, 'level', n), screen === 'game' ? 'back' : 'push');
  const goEdition = () => navigate(page(lang, 'edition'));
  const goClassics = (book: Book = lastBook(), n = lastIssue(book)) => navigate({ ...page(lang, 'classics'), book, issue: issueNumber(n) },
    screen === 'classics' ? 'replace' : 'push');
  const resume = () => {
    if (journey.suggested) selectPuzzle(journey.suggested);
    else goEdition();
  };
  return {
    lang, puzzles, dailyPuzzle, activePuzzle, nextPuzzle, isDaily, dateKey, shareLink, journey,
    progressMap, setProgressMap, selectPuzzle, selectLanguage, archiveFilter, inSeries, route, activeLevel, storyStarted,
    goHome, goDaily, goJourney, goLevel, goEdition, goClassics, resume,
  };
}
