import { Delete } from 'lucide-react';
import type { Language, LetterStatus } from '../types/game';
import type { Translations } from '../data/i18n';

interface KeyboardProps {
  lang: Language;
  hasDigits?: boolean;
  keyStatuses: Record<string, LetterStatus>;
  onChar: (char: string) => void;
  onDelete: () => void;
  onSubmit: () => void;
  /** Every slot is filled: the submit key lights up. */
  ready: boolean;
  disabled?: boolean;
  t: Translations;
}

const TOP = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
const MIDDLE = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
const BOTTOM = ['Z', 'X', 'C', 'V', 'B', 'N', 'M'];

export function Keyboard({ lang, hasDigits, keyStatuses, onChar, onDelete, onSubmit, ready, disabled, t }: KeyboardProps) {
  const middle = [...MIDDLE, lang === 'ca' ? 'Ç' : 'Ñ'];

  const letter = (key: string) => {
    const status = keyStatuses[key];
    return (
      <button
        key={key}
        type="button"
        className="key"
        data-status={status}
        onClick={() => onChar(key)}
        aria-label={status && status !== 'empty' ? `${key}, ${t.tileStatus[status]}` : key}
        disabled={disabled}
      >
        {key}
      </button>
    );
  };

  return (
    <div className="kb" role="group" aria-label={t.keyboardLabel} data-disabled={disabled || undefined}>
      {hasDigits && <div className="kb__row">{Array.from('1234567890').map(letter)}</div>}
      <div className="kb__row">{TOP.map(letter)}</div>
      <div className="kb__row">{middle.map(letter)}</div>
      <div className="kb__row">
        <button
          type="button"
          className="key key--wide key--enter"
          data-ready={ready || undefined}
          onClick={onSubmit}
          disabled={disabled}
        >
          {t.submit}
        </button>
        {BOTTOM.map(letter)}
        <button
          type="button"
          className="key key--wide key--del"
          onClick={onDelete}
          aria-label={t.delete}
          disabled={disabled}
        >
          <Delete aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
