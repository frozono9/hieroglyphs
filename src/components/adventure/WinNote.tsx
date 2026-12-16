import { ArrowUpRight, Check, LockKeyholeOpen, Newspaper, Trophy } from 'lucide-react';
import type { Language } from '../../types/game';
import type { StoryLevel } from '../../types/storyUI';
import type { JourneyState, StoryAward } from '../../lib/story';
import { Landmark, PaperBurst, ScoreDots } from './common';

interface WinNoteProps {
  lang: Language;
  level: StoryLevel;
  journey: JourneyState;
  award: StoryAward | null;
  onEdition: () => void;
}

export function WinNote({ lang, level, journey, award, onEdition }: WinNoteProps) {
  const ca = lang === 'ca';
  const { totalSolved, nextLevel, nextGoal } = journey;
  const left = nextGoal - totalSolved;
  const title = award?.perfect ? (ca ? 'Edició d’or!' : '¡Edición de oro!')
    : award?.book ? (ca ? 'Has recuperat el diari!' : '¡Has recuperado el periódico!')
    : award?.page ? (ca ? 'Pàgina recuperada!' : '¡Página recuperada!')
    : award?.unlocked ? (ca ? `Nivell ${award.unlocked.number} obert!` : `¡Nivel ${award.unlocked.number} abierto!`) : '';
  return (
    <div className="win-note" role="status">
      {award && <div className="win-prize">
        <Landmark n={award.unlocked?.number ?? level.number} />
        <PaperBurst />
        <div>
          <b>{title}</b>
          {award.unlocked && <p><LockKeyholeOpen size={14} />
            {award.page && <>{ca ? 'Nivell' : 'Nivel'} {award.unlocked.number} · </>}{award.unlocked.title}
          </p>}
          {(award.book || award.perfect) && <p>
            <Trophy size={16} aria-hidden="true" />{ca ? 'Les sis pàgines, a la impremta.' : 'Las seis páginas, en la imprenta.'}
          </p>}
          {award.page && !award.book && <button type="button" onClick={onEdition}>
            <Newspaper size={15}/>
            {ca ? 'Veure el diari' : 'Ver mi periódico'} <ArrowUpRight size={15}/>
          </button>}
        </div>
      </div>}
      <div className="win-note__progress">
        <span><ScoreDots value={level.solved} />{level.solved}/{level.puzzles.length}</span>
        {nextLevel && !award?.unlocked
          ? <span>{ca ? `Nivell ${nextLevel.number} en ${left} ${left === 1 ? 'encert' : 'encerts'}`
            : `Nivel ${nextLevel.number} en ${left} ${left === 1 ? 'acierto' : 'aciertos'}`}</span>
          : <span><Check size={14} />{totalSolved}/36 {ca ? 'resolts' : 'resueltos'}</span>}
      </div>
    </div>
  );
}
