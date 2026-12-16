import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, Check, Copy, ExternalLink, Flame, Library, Map, MessageCircle, PenLine } from 'lucide-react';
import type { PlayerStats, Puzzle, PuzzleProgress } from '../types/game';
import type { Translations } from '../data/i18n';
import { MAX_ATTEMPTS, formatCountdown, getMillisecondsUntilMidnight } from '../lib/gameEngine';
import { attemptCount } from '../lib/story';

interface ResultPanelProps {
  puzzle: Puzzle;
  progress: PuzzleProgress;
  isDaily: boolean;
  stats: PlayerStats;
  streak: number;
  storyNote?: ReactNode;
  archiveNext?: { label: string; run: () => void };
  hintsUsed: number;
  /** The message friends will receive, previewed as a chat bubble. */
  shareText?: string;
  t: Translations;
  onOpenStats: () => void;
}

function useCountdown(active: boolean) {
  const [value, setValue] = useState(() => formatCountdown(getMillisecondsUntilMidnight()));
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setValue(formatCountdown(getMillisecondsUntilMidnight())), 1000);
    return () => window.clearInterval(id);
  }, [active]);
  return value;
}

export function ResultPanel({
  puzzle, progress, isDaily, stats, streak, storyNote, hintsUsed, shareText, t, onOpenStats, archiveNext,
}: ResultPanelProps) {
  const won = progress.status === 'won';
  const attempts = attemptCount(progress);
  const ca = puzzle.lang === 'ca';
  const countdown = useCountdown(isDaily);
  const winRate = stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0;

  const verdict = puzzle.story
    ? attempts + (ca ? ' intent' : ' intento') + (attempts === 1 ? '' : 's')
    : won ? t.wonKicker(attempts, MAX_ATTEMPTS) : t.lostKicker;
  const kicker = [verdict, hintsUsed > 0 ? t.withHints(hintsUsed) : '']
    .filter(Boolean)
    .join(' · ');

  // Links travel in the real message; the preview keeps only what people will read.
  const preview = shareText?.split('\n').filter((line) => !/https?:\/\//.test(line)).join('\n').trim();

  return (
    <section className="result" aria-labelledby="result-title" data-outcome={won ? 'won' : 'lost'}>
      <p className="result__kicker">{kicker}</p>
      <h2 id="result-title" className="result__title">
        {puzzle.story ? t.stamp : won ? t.wonTitles[attempts - 1] : t.lostTitle}
      </h2>
      {storyNote}

      <p className="result__answer">
        <span className="result__label">{t.theAnswerWas}</span>
        <strong>{puzzle.answer}</strong>
      </p>

      <div className="result__explain">
        <h3 className="result__label">{t.explanationTitle}</h3>
        <p>{puzzle.explanation}</p>
      </div>

      {(puzzle.source || puzzle.author) && (
        <p className="result__credit">
          {puzzle.source ? (
            <>
              {t.adaptedFrom}{' '}
              <a href={puzzle.source.url} target="_blank" rel="noopener noreferrer">
                {puzzle.source.title}
                <ExternalLink aria-hidden="true" />
              </a>
              {puzzle.source.archive && <span className="result__access"> {t.archiveAccess}</span>}
            </>
          ) : (
            <>
              <PenLine aria-hidden="true" /> {t.byAuthor(puzzle.author ?? '')}
            </>
          )}
        </p>
      )}

      {preview && (
        <figure className="share-preview">
          <figcaption className="share-bubble__label">
            <MessageCircle aria-hidden="true" />
            {ca ? 'Així ho veuran els teus amics' : 'Así lo verán tus amigos'}
          </figcaption>
          <p className="share-bubble">{preview}</p>
        </figure>
      )}

      {!puzzle.story && <div className="result__foot">
        <button type="button" className="result__stats" onClick={onOpenStats}>
          <Flame aria-hidden="true" />
          <span>
            {isDaily ? (ca ? 'Ratxa diària' : 'Racha diaria') : t.currentStreak} <b>{isDaily ? streak : stats.currentStreak}</b>
          </span>
          <span className="result__dot" aria-hidden="true">
            ·
          </span>
          <span>{t.winRateLine(winRate)}</span>
          <span className="visually-hidden">— {t.seeStats}</span>
        </button>
        {isDaily && (
          <p className="result__countdown">
            {t.nextPuzzleIn} <b>{countdown}</b>
          </p>
        )}
      </div>}
      {archiveNext && <button className="result__archive-next" type="button" onClick={archiveNext.run}>
        <Library size={19} aria-hidden="true" />
        {archiveNext.label}
        <ArrowRight size={17} aria-hidden="true" />
      </button>}
    </section>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }
}

interface ResultActionsProps {
  specialAction?: { label: string; run: () => void; journey?: boolean };
  shareText: string;
  next: Puzzle | null;
  nextIsDaily: boolean;
  t: Translations;
  onNext: () => void;
  onArchive?: () => void;
  onCreate: () => void;
  onCopied: () => void;
}

export function ResultActions({
  shareText, next, nextIsDaily, t, onNext, onArchive, onCreate, onCopied, specialAction,
}: ResultActionsProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (await copyText(shareText)) {
      setCopied(true);
      onCopied();
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="actions">
      <button type="button" className="btn btn--whatsapp" onClick={handleWhatsApp} aria-label={t.shareWhatsAppAria}>
        <MessageCircle aria-hidden="true" />
        <span>{t.shareWhatsApp}</span>
      </button>
      <button
        type="button"
        className="btn btn--ghost btn--icon"
        onClick={handleCopy}
        aria-label={copied ? t.copied : t.copyResult}
        title={t.copyResult}
      >
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </button>
      {specialAction || next ? (
        <button type="button" className={'btn btn--primary btn--next' + (specialAction?.journey ? ' result__journey' : '')} onClick={specialAction?.run ?? onNext}>
          {specialAction?.journey && <Map size={19} aria-hidden="true" />}
          <span>{specialAction?.label ?? (nextIsDaily ? t.playToday : t.nextPuzzleNumber(next!.number))}</span>
          <ArrowRight aria-hidden="true" />
        </button>
      ) : onArchive ? (
        <button type="button" className="btn btn--primary btn--next" onClick={onArchive}>
          <span>{t.archiveTitle}</span>
          <ArrowRight aria-hidden="true" />
        </button>
      ) : (
        <button type="button" className="btn btn--primary btn--next" onClick={onCreate}>
          <PenLine aria-hidden="true" />
          <span>{t.navCreate}</span>
        </button>
      )}
    </div>
  );
}
