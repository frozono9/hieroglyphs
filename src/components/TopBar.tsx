import { CalendarDays, ChartColumn, CircleHelp, Contrast, Library, Map, Menu, Moon, Sun } from 'lucide-react';
import type { Language } from '../types/game';
import type { ThemeMode } from '../lib/storage';
import { I18N } from '../data/i18n';
import { BrandMark } from './BrandMark';

export function modeShortcut(lang: Language, toStory: boolean, run: () => void) {
  const ca = lang === 'ca';
  return toStory
    ? { label: ca ? 'Mode història' : 'Modo historia', Icon: Map, run }
    : { label: ca ? 'Repte diari' : 'Reto diario', Icon: CalendarDays, run };
}

export type ModeShortcut = ReturnType<typeof modeShortcut>;
export type NavSheet = 'stats' | 'archive' | 'menu' | 'help';

interface TopBarProps {
  lang: Language;
  theme: ThemeMode;
  highContrast: boolean;
  onHome: () => void;
  otherMode: ModeShortcut;
  onTheme: (theme: ThemeMode) => void;
  onHighContrast: (value: boolean) => void;
  setSheet: (sheet: NavSheet) => void;
}

export function TopBar({
  lang, theme, highContrast, onHome, otherMode, onTheme, onHighContrast, setSheet,
}: TopBarProps) {
  const t = I18N[lang];
  const ca = lang === 'ca';
  return (
    <header className="topbar">
      <button
        type="button"
        className="brand"
        onClick={onHome}
        title={ca ? 'Inici' : 'Inicio'}
        aria-label={`${t.brand}. ${ca ? 'Inici' : 'Inicio'}`}
      >
        <BrandMark className="brand__mark" />
        <span className="brand__word">{t.brand}</span>
      </button>

      <nav className="nav">
        <button type="button" className="nav__btn nav__mode" onClick={otherMode.run}
          aria-label={otherMode.label} title={otherMode.label}>
          <otherMode.Icon aria-hidden="true" />
          <span className="nav__label">{otherMode.label}</span>
        </button>
        <button type="button" className="nav__btn" onClick={() => setSheet('archive')} aria-label={t.navArchive}>
          <Library aria-hidden="true" />
          <span className="nav__label">{t.navArchive}</span>
        </button>
        <button type="button" className="nav__btn" onClick={() => setSheet('stats')} aria-label={t.navStats}>
          <ChartColumn aria-hidden="true" />
          <span className="nav__label">{t.navStats}</span>
        </button>
        <button type="button" className="nav__btn nav__btn--wide" onClick={() => setSheet('help')} aria-label={t.navHelp}>
          <CircleHelp aria-hidden="true" />
          <span className="nav__label">{t.navHelp}</span>
        </button>
        <button
          type="button"
          className="nav__btn nav__btn--wide"
          onClick={() => onHighContrast(!highContrast)}
          aria-label={t.highContrast}
          aria-pressed={highContrast}
          title={t.highContrast}
        >
          <Contrast aria-hidden="true" />
        </button>
        <button
          type="button"
          className="nav__btn nav__btn--wide"
          onClick={() => onTheme(theme === 'light' ? 'dark' : 'light')}
          aria-label={`${t.theme}: ${theme === 'light' ? t.themeDark : t.themeLight}`}
          title={`${t.theme}: ${theme === 'light' ? t.themeDark : t.themeLight}`}
        >
          {theme === 'light' ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
        </button>
        <button type="button" className="nav__btn nav__btn--menu" onClick={() => setSheet('menu')} aria-label={t.navMenu}>
          <Menu aria-hidden="true" />
        </button>
      </nav>
    </header>
  );
}
