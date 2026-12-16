import { ChevronRight, CircleHelp, House, PenLine } from 'lucide-react';
import type { Language } from '../types/game';
import type { Translations } from '../data/i18n';
import type { ThemeMode } from '../lib/storage';
import type { ModeShortcut } from './TopBar';
import { Sheet } from './Sheet';

interface MenuModalProps {
  lang: Language;
  theme: ThemeMode;
  onHome?: () => void;
  otherMode?: ModeShortcut;
  highContrast: boolean;
  t: Translations;
  onLanguage: (lang: Language) => void;
  onTheme: (theme: ThemeMode) => void;
  onHighContrast: (on: boolean) => void;
  onHelp: () => void;
  onCreate: () => void;
  onClose: () => void;
}

export function MenuModal({
  lang,
  theme,
  onHome,
  otherMode,
  highContrast,
  t,
  onLanguage,
  onTheme,
  onHighContrast,
  onHelp,
  onCreate,
  onClose,
}: MenuModalProps) {
  return (
    <Sheet title={t.brand} subtitle={t.subtitle} closeLabel={t.close} onClose={onClose} size="sm">
      <nav className="menu" aria-label={t.navMenu}>
        {onHome && <button type="button" className="menu__item" onClick={onHome}>
          <House aria-hidden="true" />
          <span>{lang === 'ca' ? 'Inici' : 'Inicio'}</span>
          <ChevronRight aria-hidden="true" className="menu__chev" />
        </button>}
        {otherMode && <button type="button" className="menu__item" onClick={otherMode.run}>
          <otherMode.Icon aria-hidden="true" />
          <span>{otherMode.label}</span>
          <ChevronRight aria-hidden="true" className="menu__chev" />
        </button>}
        <button type="button" className="menu__item" onClick={onHelp}>
          <CircleHelp aria-hidden="true" />
          <span>{t.navHelp}</span>
          <ChevronRight aria-hidden="true" className="menu__chev" />
        </button>
        <button type="button" className="menu__item" onClick={onCreate}>
          <PenLine aria-hidden="true" />
          <span>{t.navCreate}</span>
          <ChevronRight aria-hidden="true" className="menu__chev" />
        </button>
      </nav>

      <div className="settings">
        <div className="setting">
          <span className="setting__label" id="menu-lang">
            {t.language}
          </span>
          <div className="segmented" role="group" aria-labelledby="menu-lang">
            {(['es', 'ca'] as const).map((code) => (
              <button
                key={code}
                type="button"
                lang={code}
                aria-pressed={lang === code}
                onClick={() => onLanguage(code)}
              >
                {t.languageNames[code]}
              </button>
            ))}
          </div>
        </div>

        <div className="setting">
          <span className="setting__label" id="menu-theme">
            {t.theme}
          </span>
          <div className="segmented" role="group" aria-labelledby="menu-theme">
            <button type="button" aria-pressed={theme === 'light'} onClick={() => onTheme('light')}>
              {t.themeLight}
            </button>
            <button type="button" aria-pressed={theme === 'dark'} onClick={() => onTheme('dark')}>
              {t.themeDark}
            </button>
          </div>
        </div>

        <label className="setting setting--switch">
          <span>
            <span className="setting__label">{t.highContrast}</span>
            <span id="contrast-hint" className="setting__hint">{t.highContrastHint}</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            className="switch"
            aria-label={t.highContrast}
            aria-describedby="contrast-hint"
            checked={highContrast}
            onChange={(e) => onHighContrast(e.target.checked)}
          />
        </label>
      </div>
    </Sheet>
  );
}
