import { BookOpen, CalendarDays, ChartColumn, Check, CircleHelp, Flame, Library, LockKeyhole, Map, Menu, PenLine } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatCountdown, getMillisecondsUntilMidnight } from '../../lib/gameEngine';
import type { CoverProps } from '../../types/storyUI';
import { I18N } from '../../data/i18n';
import { LanguageSwitch } from '../TopBar';
import { BrandMark } from '../BrandMark';
import { Plate, describeScene } from '../RebusCard';
import { cx } from '../cx';
import { Landmark, MainButton, levelLabel } from './common';
import { hasDraft } from '../../lib/useDraft';
import { LEVEL_SIZE, PAGES_NEEDED, TOTAL_CHALLENGES } from '../../data/story/collection';

function Countdown() {
  const [remaining, setRemaining] = useState(getMillisecondsUntilMidnight);
  useEffect(() => {
    const id = window.setInterval(() => setRemaining(getMillisecondsUntilMidnight()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <b>{formatCountdown(remaining)}</b>;
}

export function Cover({
  lang, dateKey, daily, dailyProgress, streak, totalSolved, pagesFound, currentLevel, storyStarted, levels,
  onDaily, onJourney, onMenu, onLanguage, onStats, onHelp, onCreate, onArchive, onClassics, archiveSize,
}: CoverProps) {
  const t = I18N[lang];
  const ca = lang === 'ca';
  const date = new Intl.DateTimeFormat(t.locale, { weekday: 'long', month: 'long', day: 'numeric' })
    .format(new Date(dateKey + 'T12:00:00'));
  const finished = dailyProgress && dailyProgress.status !== 'playing';
  const won = dailyProgress?.status === 'won';
  const started = Boolean(dailyProgress || hasDraft(daily.id + '-' + dateKey));
  const completed = totalSolved === TOTAL_CHALLENGES;
  const again = 'Continuar';
  const dailyButton = finished ? (ca ? 'Veure el resultat' : 'Ver resultado')
    : started ? again : (ca ? 'Jugar avui' : 'Jugar hoy');
  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 6) return ca ? 'Bona nit' : 'Buenas noches';
    if (h < 14) return ca ? 'Bon dia' : 'Buenos días';
    if (h < 21) return ca ? 'Bona tarda' : 'Buenas tardes';
    return ca ? 'Bona nit' : 'Buenas noches';
  })();

  return (
    <main className="cover">
      <header className="masthead">
        <LanguageSwitch lang={lang} onLanguage={onLanguage} />
        <h1 className="masthead__title">
          <BrandMark className="masthead__eye" />
          {t.brand}
        </h1>
        <div className="masthead__tools">
          <button type="button" className="nav__btn" aria-label={t.navStats} title={t.navStats} onClick={onStats}>
            <ChartColumn aria-hidden="true" />
          </button>
          <button type="button" className="nav__btn" aria-label={t.navMenu} title={t.navMenu} onClick={onMenu}>
            <Menu aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="dateline">
        <p className="dateline__hello">
          <span>{greeting}!</span>
          <time dateTime={dateKey}>{date}</time>
        </p>
        <button type="button" className={cx('dateline__streak', streak > 0 && 'is-hot')} onClick={onStats}>
          <Flame size={18} strokeWidth={2.4} aria-hidden="true" />
          {ca ? 'Ratxa' : 'Racha'} <strong>{streak}</strong> {streak === 1 ? (ca ? 'dia' : 'día') : ca ? 'dies' : 'días'}
        </button>
      </div>

      <div className="editions">
        <section className="edition-card edition-card--day">
          <div className="edition-card__art" aria-hidden="true">
            <span className="edition-card__print" />
            <span className="edition-card__badge">{ca ? 'Avui' : 'Hoy'}</span>
            <span className={cx('postcard', finished && 'postcard--done')}>
              <Plate variant="mini" scene={daily.scene} label={daily.sceneDescription ?? describeScene(daily.scene, t)} />
              <span className="postcard__caption">{t.numberShort(daily.number)}</span>
              {finished && (
                <span className="postcard__stamp">{won ? <Check strokeWidth={3.5} /> : '✕'}</span>
              )}
            </span>
          </div>
          <div className="edition-card__body">
            <p className="issue-kicker">
              <CalendarDays size={16} aria-hidden="true" />
              {t.numberShort(daily.number)}
              <span>·</span>
              {finished ? <><Check size={15} />{ca ? 'Jugat' : 'Jugado'}</> :
                (ca ? '6 intents' : '6 intentos')}
            </p>
            <h2>{ca ? 'El repte diari' : 'El reto diario'}</h2>
            <p className="edition-card__sub">
              {finished
                ? <>{ca ? 'Nou repte d’aquí a ' : 'Nuevo reto en '}<Countdown /></>
                : ca ? 'Un jeroglífic nou cada dia, el mateix per a tothom.' : 'Un jeroglífico nuevo cada día, el mismo para todos.'}
            </p>
            <MainButton onClick={onDaily} className="cover-daily"><span className="cover-long">{dailyButton}</span>
              <span className="cover-short">{finished ? (ca ? 'Resultat' : 'Resultado') : started ? again : 'Jugar'}</span>
            </MainButton>
          </div>
        </section>

        <section className="edition-card edition-card--story">
          <div className="edition-card__art" aria-hidden="true">
            <span className="edition-card__print" />
            <span className="edition-card__badge">Barcelona</span>
            <ol className="route-strip">
              {levels.map((level) => (
                <li key={level.number} className={cx(
                  !level.available && 'is-locked', level.complete && 'is-done',
                  storyStarted && level.number === currentLevel && !completed && 'is-here',
                )}>
                  <Landmark n={level.number} />
                  {level.complete ? <Check strokeWidth={3.5} /> : !level.available ? <LockKeyhole strokeWidth={2.6} />
                    : <b>{level.solved}/{LEVEL_SIZE}</b>}
                </li>
              ))}
            </ol>
          </div>
          <div className="edition-card__body">
            <p className="issue-kicker">
              <Map size={17} aria-hidden="true" />
              {storyStarted ? levelLabel(lang, currentLevel) : (ca ? '6 nivells' : '6 niveles')}
              <span>·</span>
              {storyStarted ? totalSolved + '/' : ''}{TOTAL_CHALLENGES} {ca ? 'reptes' : 'retos'}
            </p>
            <h2>{ca ? 'Mode història' : 'Modo historia'}</h2>
            <p className="edition-card__sub">
              {completed ? (ca ? 'Edició d’or! Ja pots imprimir el teu diari.' : '¡Edición de oro! Ya puedes imprimir tu periódico.')
                : pagesFound === PAGES_NEEDED ? (ca ? 'Ja tens el diari sencer. Ara, a buscar l’or!' : 'Ya tienes el periódico completo. ¡A por el oro!')
                : ca ? 'Recorre Barcelona i recupera les pàgines perdudes.' : 'Recorre Barcelona y recupera las páginas perdidas.'}
            </p>
            <MainButton className="cover-journey" onClick={onJourney}>
              <span className="cover-long">{completed ? (ca ? 'Veure el mapa' : 'Ver mapa') : storyStarted ? 'Seguir la ruta'
                : ca ? 'Comença l’aventura' : 'Empezar aventura'}</span>
              <span className="cover-short">{completed ? 'Mapa' : storyStarted ? 'Continuar' : ca ? 'Començar' : 'Empezar'}</span>
            </MainButton>
          </div>
        </section>
      </div>

      <nav className="cover-links" aria-label={t.navMenu}>
        <button type="button" onClick={onArchive}><Library aria-hidden="true" />
          <span className="cover-links__text">{t.navArchive}</span><b aria-hidden="true">{archiveSize}</b></button>
        <button type="button" onClick={onClassics}><BookOpen aria-hidden="true" />
          <span className="cover-links__text">{ca ? 'Clàssics' : 'Clásicos'}</span></button>
        <button type="button" onClick={onHelp}>
          <CircleHelp aria-hidden="true" /><span className="cover-links__text"><span className="cover-links__full">{ca ? 'Com s’hi juga?' : 'Cómo se juega'}</span>
          <span className="cover-links__short">{ca ? 'Ajuda' : 'Ayuda'}</span></span>
        </button>
        <button type="button" onClick={onCreate} aria-label={t.navCreate}><PenLine aria-hidden="true" />
          <span className="cover-links__text"><span className="cover-links__full">{t.navCreate}</span><span className="cover-links__short">Crear</span></span>
        </button>
      </nav>
    </main>
  );
}
