import { Check, CircleDashed, MapPin } from 'lucide-react';
import { I18N } from '../../data/i18n';
import { SOLVES_PER_PAGE } from '../../data/story/collection';
import type { LevelPickerProps } from '../../types/storyUI';
import { Plate, describeScene } from '../RebusCard';
import { BackLink, Landmark, PageCounter, ScoreDots, levelLabel } from './common';
import { hasDraft } from '../../lib/useDraft';

export function LevelPicker({ lang, level, levels, totalSolved, pagesFound, progress, onJourney, onPuzzle, onEdition }: LevelPickerProps) {
  const ca = lang === 'ca';
  const t = I18N[lang];
  const left = SOLVES_PER_PAGE - level.solved;
  const next = levels.find(l => !l.available);
  const opens = next ? next.threshold - totalSolved : 0;
  return (
    <main className="adventure picker">
      <div className="journey__top">
        <BackLink onClick={onJourney}>{ca ? 'Mapa de nivells' : 'Mapa de niveles'}</BackLink>
        <PageCounter lang={lang} value={pagesFound} onClick={onEdition} />
      </div>
      <header className="picker__intro">
        <Landmark n={level.number} />
        <div>
          <p className="issue-kicker"><MapPin size={16} aria-hidden="true" />{levelLabel(lang, level.number)}</p>
          <h1 className="story-title">{level.title}</h1>
          <p>{level.intro}</p>
        </div>
      </header>
      <div className="picker__status">
        <span className="picker__points"><ScoreDots value={level.solved} /><b>{level.solved}/{level.puzzles.length}</b></span>
        {level.complete ? <button type="button" className="page-won" onClick={onEdition}>
          <Check size={17} aria-hidden="true" />{ca ? 'Pàgina recuperada' : 'Página recuperada'}
        </button> : <span>{ca ? (left === 1 ? '1 encert per recuperar la pàgina' : `${left} encerts per recuperar la pàgina`)
          : left === 1 ? '1 acierto para recuperar la página' : `${left} aciertos para recuperar la página`}</span>}
      </div>
      <ol className="picker__grid" aria-label={ca ? 'Tria un repte' : 'Elige un reto'}>
        {level.puzzles.map(puzzle => {
          const slot = puzzle.story!.slot;
          const state = progress[puzzle.id];
          const solved = state?.status === 'won';
          const started = !solved && (state || hasDraft(puzzle.id));
          const description = puzzle.sceneDescription ?? describeScene(puzzle.scene, t);
          return (
            <li key={puzzle.id}>
              <button type="button" className="challenge-card" data-slot={slot} data-status={solved ? 'won' : started ? 'started' : 'new'}
                onClick={() => onPuzzle(puzzle)}>
                <span className="challenge-card__line">
                  <span className="visually-hidden">{ca ? 'Repte' : 'Reto'} </span>
                  <span className="challenge-card__number">{String(slot).padStart(2, '0')}</span>
                  <span className="challenge-card__label">{solved ? puzzle.answer : started ? t.inProgress : t.categories[puzzle.category]}</span>
                  {started && <CircleDashed size={14} aria-hidden="true" />}
                  {!started && !solved && (
                    <span className="clue__dots" role="img" aria-label={t.difficultyAria(t.difficultyLabels[puzzle.difficulty])}>
                      {[1, 2, 3].map(n => <i key={n} className={n <= puzzle.difficulty ? 'is-on' : ''} />)}
                    </span>
                  )}
                  {!started && <span className="visually-hidden"> · {solved ? t.solved : t.unplayed}</span>}
                </span>
                <span className="challenge-card__print">
                  <Plate variant="mini" scene={puzzle.scene} label={description} />
                  {solved && <span className="challenge-card__check"><Check size={20} strokeWidth={3.5} /></span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="picker__goal">
        {next ? (ca ? `Nivell ${next.number} · Et ${opens === 1 ? 'falta 1 encert' : 'falten ' + opens + ' encerts'} entre totes les parades.`
          : `Nivel ${next.number} · Te ${opens === 1 ? 'falta 1 acierto' : 'faltan ' + opens + ' aciertos'} entre todas las paradas.`)
          : ca ? 'Tens tots els nivells oberts.' : 'Tienes todos los niveles abiertos.'}
      </p>
    </main>
  );
}
