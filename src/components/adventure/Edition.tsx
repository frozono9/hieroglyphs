import { LockKeyhole, Printer, Trophy } from 'lucide-react';
import { chapters } from '../../data/story';
import { SOLVES_PER_PAGE, TOTAL_CHALLENGES } from '../../data/story/collection';
import type { Language } from '../../types/game';
import type { JourneyState } from '../../lib/story';
import { BrandMark } from '../BrandMark';
import { I18N } from '../../data/i18n';
import { BackLink, Landmark, levelLabel, MainButton } from './common';

interface EditionProps {
  lang: Language;
  journey: JourneyState;
  onJourney: () => void;
  onContinue: () => void;
  onLevel: (n: number) => void;
}

export function Edition({ lang, journey, onJourney, onLevel, onContinue }: EditionProps) {
  const ca = lang === 'ca';
  const { levels, pagesFound, allSolved, bookComplete, totalSolved, firstTry, unassisted } = journey;
  const pending = TOTAL_CHALLENGES - totalSolved;
  const count = ca
    ? pending === 1 ? 'Et queda un repte' : `Et queden ${pending} reptes`
    : pending === 1 ? 'Te queda un reto' : `Te quedan ${pending} retos`;
  return (
    <main className="adventure gazette">
      <div className="journey__top">
        <BackLink onClick={onJourney}>{ca ? 'Mapa de nivells' : 'Mapa de niveles'}</BackLink>
        {bookComplete
          ? <button type="button" className="page-counter" onClick={() => window.print()}><Printer size={16} aria-hidden="true" />{ca ? 'Imprimeix' : 'Imprimir'}</button>
          : <b>{pagesFound}/{levels.length} {ca ? 'pàgines' : 'páginas'}</b>}
      </div>
      <article className="gazette__paper">
        <h1 className="masthead__title"><BrandMark className="masthead__eye" bare />{I18N[lang].brand}</h1>
        <div className="dateline">
          <span>Barcelona</span><span aria-hidden="true">✦</span>
          <span>{ca ? 'Edició especial' : 'Edición especial'}</span>
        </div>
        <h2>{bookComplete ? (ca ? 'El diari torna al carrer!' : '¡El periódico vuelve a la calle!') :
          (ca ? 'L’edició perduda' : 'La edición perdida')}</h2>
        <p className="gazette__deck">
          {allSolved ? <><Trophy size={20} /> {ca ? 'Edició d’or · 36 de 36 reptes resolts' : 'Edición de oro · 36 de 36 retos resueltos'}</> :
            bookComplete ? (ca ? `Has trobat les sis pàgines. ${count} per a l’edició d’or.`
              : `Has encontrado las seis páginas. ${count} para la edición de oro.`) :
              ca ? 'Amb quatre encerts en un mateix nivell recuperes una pàgina.' : 'Con cuatro aciertos en un mismo nivel recuperas una página.'}
        </p>
        <div className="gazette__grid">
          {levels.map(({ number, title, available, complete, solved, threshold }, i) => {
            const { headline, article } = chapters[lang][i];
            return (
              <section key={number} className={complete ? 'newsprint' : 'newsprint newsprint--missing'}>
                <header><span>{String(number).padStart(2, '0')}</span>{title}</header>
                <Landmark n={number} />
                {complete ? <><h3>{headline}</h3><p>{article}</p></> : <>
                  <h3>{ca ? 'Pàgina perduda' : 'Página perdida'}</h3>
                  {available ?
                    <button className="coach__link" type="button" onClick={() => onLevel(number)}>
                      {levelLabel(lang, number)} · {solved}/{SOLVES_PER_PAGE} {ca ? 'encerts' : 'aciertos'} →
                    </button> :
                    <p><LockKeyhole size={13} aria-hidden="true" /> {threshold} {ca ? 'encerts totals' : 'aciertos totales'}</p>}
                </>}
              </section>
            );
          })}
        </div>
        {bookComplete && <footer className="gazette__score">
          <span><b>{totalSolved}</b> {ca ? 'encerts' : 'aciertos'}</span>
          <span><b>{unassisted}</b> {ca ? 'sense pistes' : 'sin pistas'}</span>
          <span><b>{firstTry}</b> a la primera</span>
        </footer>}
      </article>
      {bookComplete && !allSolved && (
        <MainButton className="gazette__continue" onClick={onContinue}>
          {ca ? 'Aconsegueix l’edició d’or' : 'Ir a por la edición de oro'}
        </MainButton>
      )}
    </main>
  );
}
