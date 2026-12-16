import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, Shuffle, X } from 'lucide-react';
import type { Puzzle, PuzzleCategory } from '../types/game';
import type { Translations } from '../data/i18n';
import type { ProgressMap } from '../lib/storage';
import { fullArchive, inCollection, type ArchiveFilter } from '../lib/rotation';
import { getLocalDateKey } from '../lib/gameEngine';
import { hasDraft } from '../lib/useDraft';
import { Plate, describeScene } from './RebusCard';
import { Sheet } from './Sheet';
import { cx } from './cx';

interface ArchiveModalProps {
  puzzles: Puzzle[];
  activePuzzleId: string;
  dailyPuzzleId: string;
  progressMap: ProgressMap;
  t: Translations;
  initialFilter: ArchiveFilter;
  onSelect: (puzzle: Puzzle, filter: ArchiveFilter) => void;
  onClose: () => void;
  onClassics: () => void;
}

const CATEGORY_ORDER: PuzzleCategory[] = ['phrase', 'word', 'movie', 'person', 'place', 'culture'];

type Status = 'won' | 'lost' | 'started' | 'new';
const PAGE_SIZE = 30;

export function ArchiveModal({
  puzzles,
  activePuzzleId,
  dailyPuzzleId,
  progressMap,
  initialFilter,
  t,
  onSelect,
  onClose,
  onClassics,
}: ArchiveModalProps) {
  const [filter, updateFilter] = useState(initialFilter);
  const [chosenPage, pickPage] = useState<number>();
  const ca = t.locale.startsWith('ca');
  const setFilter = (next: ArchiveFilter) => { updateFilter(next); pickPage(0); };
  const { category, difficulty, onlyPending } = filter;
  const toolbar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = toolbar.current;
    if (!bar) return;
    bar.closest('.sheet__body')?.scrollTo({ top: 0 });
    // Keep a selected category near the end of the horizontal strip visible.
    const active = bar.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!active) return;
    bar.scrollLeft = active.offsetLeft - bar.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2;
  }, [filter, chosenPage]);

  const statusOf = (p: Puzzle): Status => {
    const prog = progressMap[p.id];
    if (!prog) return 'new';
    if (prog.status === 'won' || prog.status === 'lost') return prog.status;
    return prog.guesses.length > 0 || prog.revealedIndices.length > 0 || prog.extraHintUsed ? 'started' : 'new';
  };

  const collection = puzzles.filter((p) => inCollection(p, filter));
  const solved = collection.filter((p) => statusOf(p) === 'won').length;
  const categories = useMemo(
    () => CATEGORY_ORDER.filter((c) => puzzles.some((p) => p.category === c)),
    [puzzles]
  );

  const visible = onlyPending
    ? collection.filter((p) => ['new', 'started'].includes(statusOf(p)))
    : collection;
  const pages = Math.ceil(visible.length / PAGE_SIZE);
  const activeIndex = visible.findIndex(p => p.id === activePuzzleId);
  const page = Math.max(0, Math.min(chosenPage ?? Math.floor(activeIndex / PAGE_SIZE), pages - 1));
  const pending = visible.filter(p => p.id !== dailyPuzzleId && ['new','started'].includes(statusOf(p)));
  const randomPuzzle = () => {
    const others = pending.filter(p => p.id !== activePuzzleId);
    const candidates = others.length ? others : pending;
    if (!candidates.length) return;
    onSelect(candidates[Math.floor(Math.random() * candidates.length)], filter);
    onClose();
  };
  const pager = pages > 1 && (
    <div className="archive__pager">
      <button type="button" disabled={!page} aria-label={ca ? 'Pàgina anterior' : 'Página anterior'}
        onClick={() => pickPage(page - 1)}><ChevronLeft aria-hidden="true" /></button>
      <label>
        <select aria-label={ca ? 'Pàgina' : 'Página'} value={page} onChange={e => pickPage(Number(e.target.value))}>
          {Array.from({ length: pages }, (_, n) =>
            <option key={n} value={n}>{category === 'all' && !difficulty && !onlyPending
              ? (n * PAGE_SIZE + 1) + '–' + Math.min((n + 1) * PAGE_SIZE, visible.length)
              : (n + 1) + ' / ' + pages}</option>)}
        </select>
        <ChevronDown aria-hidden="true" />
      </label>
      <button type="button" disabled={page + 1 >= pages} aria-label={ca ? 'Pàgina següent' : 'Página siguiente'}
        onClick={() => pickPage(page + 1)}><ChevronRight aria-hidden="true" /></button>
    </div>
  );

  const statusText: Record<Status, string> = {
    won: t.solved,
    lost: t.missed,
    started: t.inProgress,
    new: t.unplayed,
  };

  return (
    <Sheet
      title={t.archiveTitle}
      subtitle={<span aria-live="polite">{t.archiveProgress(solved, collection.length)}</span>}
      closeLabel={t.close}
      onClose={onClose}
      size="lg"
    >
      <div className="archive__extra">
        <button type="button" onClick={onClassics}><BookOpen aria-hidden="true" />
          {ca ? 'Col·leccions de clàssics' : 'Colecciones de clásicos'}</button>
        {pending.length > 0 && <button type="button" onClick={randomPuzzle}>
          <Shuffle aria-hidden="true" />{ca ? 'A l’atzar' : 'Al azar'}
        </button>}
      </div>
      <div className="archive__filters">
        <div ref={toolbar} className="tabs" role="group" aria-label={t.archiveCategories}>
          {(['all', 'press', ...categories] as const).map((c) => (
            <button
              key={c}
              type="button"
              className="tabs__item"
              aria-pressed={category === c}
              onClick={() => setFilter({ ...filter, category: c })}
            >
              {c === 'all' ? t.allCategories : c === 'press' ? 'La Vanguardia' : t.categories[c]}
            </button>
          ))}
        </div>
        <div className="archive__options">
          <label className="check">
            <input type="checkbox" checked={onlyPending}
              onChange={(e) => setFilter({ ...filter, onlyPending: e.target.checked })} />
            <span>{t.onlyPending}</span>
          </label>
          <label className="archive__level">
            <select aria-label={t.archiveDifficulty} value={difficulty}
              onChange={(e) => setFilter({ ...filter, difficulty: Number(e.target.value) as ArchiveFilter['difficulty'] })}>
              <option value="0">{t.allLevels}</option>
              {([1, 2, 3] as const).map((level) => (
                <option key={level} value={level}>{t.difficultyLabels[level]}</option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" />
          </label>
        </div>
        {pager}
      </div>

      {visible.length === 0 ? (
        <div className="archive__empty">
          <p className="muted">{collection.length ? t.collectionDone : t.archiveEmpty}</p>
          <button type="button" className="btn btn--ink btn--small" onClick={() => setFilter(fullArchive)}>
            {t.showAll}
          </button>
        </div>
      ) : (
        <ul className="archive__grid">
          {visible.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((puzzle) => {
            const isDaily = puzzle.id === dailyPuzzleId;
            const stored = statusOf(puzzle);
            const status = stored === 'new' && hasDraft(puzzle.id + (isDaily ? '-' + getLocalDateKey() : ''))
              ? 'started' : stored;
            const isActive = puzzle.id === activePuzzleId;
            const answerShown = status === 'won' || status === 'lost';
            return (
              <li key={puzzle.id}>
                <button
                  type="button"
                  className={cx('card', isActive && 'is-active')}
                  data-status={status}
                  aria-current={isActive || undefined}
                  onClick={() => {
                    onSelect(puzzle, filter);
                    onClose();
                  }}
                >
                  <span className="card__inner">
                    <Plate
                      variant="mini"
                      scene={puzzle.scene}
                      label={puzzle.sceneDescription ?? describeScene(puzzle.scene, t)}
                    />
                    <span className="card__meta">
                      <span className="card__num">{t.numberShort(puzzle.number)}</span>
                      {isDaily && <span className="card__today">{t.dailyTag}</span>}
                      <span className="card__cat">{t.categories[puzzle.category]}</span>
                    </span>
                    <span className="card__status">
                      {status === 'won' && <Check aria-hidden="true" />}
                      {status === 'lost' && <X aria-hidden="true" />}
                      {status === 'started' && <span className="card__half" />}
                      {answerShown && <span className="visually-hidden">{statusText[status]} </span>}
                      <span>{answerShown ? puzzle.answer : statusText[status]}</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {page + 1 < pages && <button type="button" className="btn btn--ink archive__more"
        onClick={() => pickPage(page + 1)}>
        {ca ? 'Veure’n més' : 'Ver más'} <ChevronRight aria-hidden="true" />
      </button>}
    </Sheet>
  );
}
