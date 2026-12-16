import { Lightbulb, SquareDashedBottom } from 'lucide-react';
import type { Translations } from '../data/i18n';
import { Sheet } from './Sheet';

interface HintsModalProps {
  t: Translations;
  lettersLeft: number;
  canReveal: boolean;
  extraHint: string;
  extraHintUsed: boolean;
  playing: boolean;
  onReveal: () => void;
  onExtraHint: () => void;
  onClose: () => void;
}

export function HintsModal({
  t,
  lettersLeft,
  canReveal,
  extraHint,
  extraHintUsed,
  playing,
  onReveal,
  onExtraHint,
  onClose,
}: HintsModalProps) {
  return (
    <Sheet title={t.hints} subtitle={t.hintsIntro} closeLabel={t.close} onClose={onClose} size="sm">
      <ol className="hints">
        <li className="hint">
          <span className="hint__num" aria-hidden="true">
            1
          </span>
          <div className="hint__body">
            <h3 className="hint__title">
              <SquareDashedBottom aria-hidden="true" /> {t.revealLetter}
            </h3>
            <p>{t.revealLetterBody}</p>
            <p className="hint__meta">{canReveal ? t.revealLetterLeft(lettersLeft) : t.revealLetterNone}</p>
          </div>
          <button type="button" className="btn btn--ink btn--small" onClick={onReveal} disabled={!canReveal || !playing}>
            {t.revealLetterAction}
          </button>
        </li>
        <li className="hint">
          <span className="hint__num" aria-hidden="true">
            2
          </span>
          <div className="hint__body">
            <h3 className="hint__title">
              <Lightbulb aria-hidden="true" /> {t.extraHint}
            </h3>
            {extraHintUsed ? (
              <blockquote className="hint__quote">{extraHint}</blockquote>
            ) : (
              <p>{t.extraHintBody}</p>
            )}
          </div>
          {!extraHintUsed && (
            <button type="button" className="btn btn--ink btn--small" onClick={onExtraHint} disabled={!playing}>
              {t.extraHintAction}
            </button>
          )}
        </li>
      </ol>
      {!playing && <p className="muted">{t.hintsAfterGame}</p>}
    </Sheet>
  );
}
