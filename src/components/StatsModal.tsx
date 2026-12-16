import type { CSSProperties } from 'react';
import type { PlayerStats } from '../types/game';
import type { Translations } from '../data/i18n';
import { Sheet } from './Sheet';
import { cx } from './cx';
import type { JourneyState } from '../lib/story';
import { ArrowRight, Flame, Map } from 'lucide-react';

interface StatsModalProps {
  stats: PlayerStats;
  streakDays: number;
  journey: JourneyState;
  onJourney: () => void;
  /** Attempts used in the game just finished, to highlight its bar. */
  highlight?: number;
  t: Translations;
  onClose: () => void;
}

export function StatsModal({ stats, streakDays, journey, onJourney, highlight, t, onClose }: StatsModalProps) {
  const ca = t.locale === 'ca-ES';
  const winRate = stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0;
  const maxBucket = Math.max(1, ...stats.distribution);

  const figures = [
    { label: t.played, value: stats.played },
    { label: t.winRate, value: `${winRate}%` },
    { label: t.currentStreak, value: stats.currentStreak },
    { label: t.maxStreak, value: stats.maxStreak },
  ];

  return (
    <Sheet title={t.statsTitle} closeLabel={t.close} onClose={onClose} size="sm">
      <div className="stats-summary">
        <p><Flame size={20} aria-hidden="true" />{ca ? 'Ratxa diària' : 'Racha diaria'}
          <b>{streakDays} {streakDays === 1 ? ca ? 'dia' : 'día' : ca ? 'dies' : 'días'}</b>
        </p>
        <button type="button" onClick={() => { onClose(); onJourney(); }}>
          <Map size={20} aria-hidden="true" />{ca ? 'Mode història' : 'Modo historia'}
          <b>{journey.totalSolved}/36</b><ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
      <h3 className="section-label">{ca ? 'Partides de sis intents' : 'Partidas de seis intentos'}</h3>
      {stats.played === 0 && <p className="muted">{t.statsEmpty}</p>}
      <dl className="figures">
        {figures.map((item) => (
          <div key={item.label} className="figures__item">
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>

      <h3 className="section-label">{t.distribution}</h3>
      <ol className="dist">
        {stats.distribution.map((count, i) => (
          <li key={i} className={cx('dist__row', highlight === i + 1 && 'is-current')}>
            <span className="dist__n">{i + 1}</span>
            <span className="dist__track">
              <span
                className={cx('dist__bar', count === 0 && 'is-empty')}
                style={{ '--w': `${count === 0 ? 0 : Math.max(8, (count / maxBucket) * 100)}%` } as CSSProperties}
              >
                {count}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </Sheet>
  );
}
