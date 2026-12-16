import { useState } from 'react';
import { Check, LockKeyhole, MapPin, Trophy } from 'lucide-react';
import type { JourneyProps } from '../../types/storyUI';
import { LEVEL_SIZE, SOLVES_PER_PAGE } from '../../data/story/collection';
import { I18N } from '../../data/i18n';
import { Sheet } from '../Sheet';
import { cx } from '../cx';
import { BackLink, Landmark, MainButton, PageCounter, levelLabel } from './common';

// A pair of paths per connection so a newly opened stop can be inked onto either map.
const paths = {
  wide: [
    'M92 95 C178 186 203 13 300 92',
    'M300 92 C397 171 418 82 500 90',
    'M500 90 C620 99 620 299 504 312',
    'M504 312 C388 325 378 240 302 318',
    'M302 318 C226 396 180 242 96 317',
  ],
  tall: [
    'M89 62 C161 143 193 -8 273 68',
    'M273 68 C368 155 350 209 266 243',
    'M266 243 C190 279 150 178 91 244',
    'M91 244 C-7 306 4 397 91 423',
    'M91 423 C180 467 199 354 277 422',
  ],
};

function Trail({ opened }: { opened: number }) {
  const paint = (segments: string[]) => segments.map((d, i) => (
    <path key={d} d={d} className={cx(i + 1 < opened && 'trail__ink', i + 2 === opened && 'trail__new')} pathLength="1" />
  ));
  return (
    <div className="trail" aria-hidden="true">
      <svg className="trail__wide" viewBox="0 0 600 460" preserveAspectRatio="none">
        {paint(paths.wide)}
      </svg>
      <svg className="trail__tall" viewBox="0 0 360 550" preserveAspectRatio="none">
        {paint(paths.tall)}
      </svg>
    </div>
  );
}

export function Journey({
  lang, levels, pagesFound, currentLevel, totalSolved, nextGoal, initialLocked, storyStarted,
  onHome, onLevel, onContinue, onEdition,
}: JourneyProps) {
  const ca = lang === 'ca';
  const t = I18N[lang];
  const [lockedNumber, setLocked] = useState(initialLocked);
  const locked = levels.find(l => l.number === lockedNumber && !l.available);
  const firstLocked = levels.find(l => !l.available);
  const target = levels.length * LEVEL_SIZE;
  const remaining = nextGoal - totalSolved;
  const title = ca ? 'L’edició perduda' : 'La edición perdida';
  const toGo = (n: number) => ca ? (n === 1 ? 'Et falta 1 encert' : `Et falten ${n} encerts`)
    : n === 1 ? 'Te falta 1 acierto' : `Te faltan ${n} aciertos`;
  const goal = firstLocked
    ? ca ? `${toGo(remaining)} per obrir el nivell ${firstLocked.number}.`
      : `${toGo(remaining)} para abrir el nivel ${firstLocked.number}.`
    : pagesFound < levels.length
      ? (ca ? 'Recupera les pàgines que et falten.' : 'Recupera las páginas que te faltan.')
      : remaining ? (ca ? `${toGo(remaining)} per fer el ple.` : `${toGo(remaining)} para hacer pleno.`)
        : (ca ? 'Has resolt tota l’aventura!' : '¡Has resuelto toda la aventura!');
  return (
    <main className="adventure journey">
      <div className="journey__top">
        <BackLink onClick={onHome}>{ca ? 'Inici' : 'Inicio'}</BackLink>
        <PageCounter value={pagesFound} lang={lang} onClick={onEdition} />
      </div>
      <div className="journey__body">
        <div className="journey__intro">
          <p className="issue-kicker"><MapPin size={16} aria-hidden="true" />{ca ? 'Mode història' : 'Modo historia'} · Barcelona</p>
          <h1 className="story-title">{title}</h1>
          <p className="journey__description">
            {pagesFound === levels.length
              ? ca ? 'Ja tens el diari sencer. Pots llegir les sis cròniques o tornar a jugar.'
                : 'Ya tienes el periódico entero. Puedes leer las seis crónicas o volver a jugar.'
              : ca ? 'El vent s’ha endut el diari. Amb quatre encerts per parada recuperes una pàgina.'
                : 'El viento se llevó el periódico. Con cuatro aciertos por parada recuperas una página.'}
          </p>
        </div>

        <div className="route-map">
          <Trail opened={levels.filter(l => l.available).length} />
          <ol className="route-map__stops" aria-label={ca ? 'Nivells' : 'Niveles'}>
            {levels.map(level => {
              const { number, title, available, solved, threshold } = level;
              const active = number === currentLevel && totalSolved < target;
              return (
                <li key={number} className={'stop stop--' + number}>
                  <button type="button" className={cx('stop__button', active && 'is-active', !available && 'is-locked',
                    level.complete && 'has-page')} aria-current={active ? 'step' : undefined}
                    data-level={number} data-open={available}
                    onClick={() => available ? onLevel(number) : setLocked(number)}>
                    <span className="visually-hidden">{levelLabel(lang, number)} · </span>
                    <span className="stop__picture">
                      <Landmark n={number} />
                      <span className="stop__number" aria-hidden="true">
                        {solved === LEVEL_SIZE ? <Trophy size={18} /> : level.complete ? <Check strokeWidth={3} size={20} /> : number}
                      </span>
                    </span>
                    <span className="stop__title">{title}</span>
                    <span className="stop__count">
                      {available ? <><strong>{solved}/{LEVEL_SIZE}</strong> {ca ? 'resolts' : 'resueltos'}</> :
                        <><LockKeyhole size={13} strokeWidth={2.25} aria-hidden="true" /> {threshold} {ca ? 'encerts' : 'aciertos'}</>}
                    </span>
                    {!available && <span className="visually-hidden">
                      {ca ? 'Bloquejat. ' : 'Bloqueado. '}{toGo(threshold - totalSolved)}
                    </span>}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="journey__action">
          <div className="progress-note">
            <div className="progress-note__line">
              <strong>{totalSolved}/{target}</strong>
              <span>{goal}</span>
            </div>
            <progress value={totalSolved} max={target} aria-label={ca ? 'Progrés total' : 'Progreso total'} />
          </div>
          <MainButton onClick={onContinue} className="journey-resume">
            {totalSolved === target ? (ca ? 'Llegir el diari' : 'Leer el periódico') :
              storyStarted ? `Continuar · ${levelLabel(lang, currentLevel)}` : (ca ? 'Jugar el primer repte' : 'Jugar el primer reto')}
          </MainButton>
        </div>
      </div>
      {locked && (
        <Sheet title={levelLabel(lang, locked.number) + ' · ' + locked.title} closeLabel={t.close} onClose={() => setLocked(undefined)} size="sm">
          <div className="lock-info">
            <Landmark n={locked.number} />
            <h3>{toGo(locked.threshold - totalSolved)}</h3>
            <p>{ca ? `Aquest nivell s’obre amb ${locked.threshold} encerts en total. Compten tots els reptes diferents que resolguis a les parades anteriors.`
              : `Este nivel se abre con ${locked.threshold} aciertos en total. Cuenta cada reto distinto que resuelvas en las paradas anteriores.`}</p>
            <p>{ca ? `Amb ${SOLVES_PER_PAGE} encerts en una mateixa parada recuperes la seva pàgina.`
              : `Con ${SOLVES_PER_PAGE} aciertos en una misma parada recuperas su página.`}</p>
            <MainButton onClick={() => onLevel(currentLevel)}>
              {ca ? 'Anar al nivell ' : 'Ir al nivel '}{currentLevel}
            </MainButton>
          </div>
        </Sheet>
      )}
    </main>
  );
}
