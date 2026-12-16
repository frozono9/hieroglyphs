import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import type { Language } from '../../types/game';
import { LEVEL_SIZE } from '../../data/story/collection';
import { cx } from '../cx';
import type { CSSProperties, ReactNode } from 'react';

export const levelLabel = (lang: Language, n: number) => lang === 'ca' ? `Nivell ${n}` : `Nivel ${n}`;
export const puzzleLabel = (lang: Language, n: number) => lang === 'ca' ? `Repte ${n}` : `Reto ${n}`;

export function Landmark({ n, className }: { n: number; className?: string }) {
  const pos = ((n - 1) % 3) * 50 + '% ' + (n > 3 ? 100 : 0) + '%';
  return <span aria-hidden="true" className={cx('landmark', className)} style={{ backgroundPosition: pos }} />;
}

export function ScoreDots({ value, count = LEVEL_SIZE }: { value: number; count?: number }) {
  return (
    <span className="score-dots" aria-hidden="true">
      {Array.from({ length: count }, (_, i) =>
        <i key={i} className={value > i ? 'filled' : ''} />
      )}
    </span>
  );
}

export function MainButton({ children, onClick, className }: {
  children: ReactNode; onClick: () => void; className?: string;
}) {
  return (
    <button type="button" className={cx('play-btn', className)} onClick={onClick}>
      <span>{children}</span><ArrowRight strokeWidth={2.5} aria-hidden="true" />
    </button>
  );
}

export function BackLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className="story-back" onClick={onClick}>
      <ArrowLeft aria-hidden="true" size={18}/>{children}
    </button>
  );
}

export function PageCounter({ value, lang, onClick }: { value: number; lang: Language; onClick: () => void }) {
  return (
    <button type="button" className="page-counter" onClick={onClick}>
      <BookOpen size={18} aria-hidden="true" />
      {lang === 'ca' ? 'El meu diari' : 'Mi periódico'}
      <b>{value}/6</b>
    </button>
  );
}

/** Paper flecks have deterministic trajectories, independent of the player's guess. */
export function PaperBurst() {
  return (
    <span className="paper-burst" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => {
        const a = i * 2.4;
        const radius = 68 + (i % 6) * 19;
        const style = {
          '--dx': Math.cos(a) * radius + 'px', '--dy': Math.sin(a) * radius - 30 + 'px',
          '--spin': i * 121 + 'deg', animationDelay: (i % 7) * 42 + 'ms',
        } as CSSProperties;
        return <i key={i} style={style} />;
      })}
    </span>
  );
}
