import { useState } from 'react';
import { ArrowLeftRight, Check, Copy, Link2, MessageCircle, Play, Plus, Strikethrough, Trash2, X } from 'lucide-react';
import type { Language, Puzzle, PuzzleCategory, RebusScene, RebusToken } from '../types/game';
import type { Translations } from '../data/i18n';
import { challengeUrl } from '../lib/challenge';
import { normalizeToInputLetters } from '../lib/gameEngine';
import { Plate, describeScene } from './RebusCard';
import { Sheet } from './Sheet';
import { cx } from './cx';

interface CreatorModalProps {
  lang: Language;
  t: Translations;
  onPlayCustom: (puzzle: Puzzle) => void;
  onClose: () => void;
}

const QUICK_EMOJIS = [
  '☀️', '🌙', '⭐', '🌊', '🔥', '💧', '⚡', '🌈',
  '👑', '🦁', '🐊', '🐦', '🐟', '🐎', '🐈', '🐕',
  '🌹', '🌳', '🍊', '🥔', '🍞', '🍅', '🍯', '☕',
  '🏠', '🚪', '🚗', '🚢', '⛪', '🎬', '📖', '🎵',
  '👁️', '🦷', '🤚', '🦶', '❤️', '😢', '😀', '🤖',
  '🎲', '🔑', '✉️', '📅', '🕰️', '🎁', '🛑', '🔄',
];

const QUICK_SIGNS = ['+', '−', '=', '→', '×'];

const CATEGORIES: PuzzleCategory[] = ['phrase', 'word', 'movie', 'person', 'place', 'culture'];

function classifyToken(raw: string): RebusToken {
  const trimmed = raw.trim();
  if (['+', '-', '−', '=', '→', '×', '÷'].includes(trimmed)) {
    return { content: trimmed === '-' ? '−' : trimmed, kind: 'operator' };
  }
  // Letters and numbers read better as printed type than as emoji.
  if (/^[\p{L}\p{N}'’·.,½¼¾ -]{1,12}$/u.test(trimmed) && !/\p{Extended_Pictographic}/u.test(trimmed)) {
    return { content: trimmed.toUpperCase(), kind: 'text' };
  }
  return { content: trimmed, kind: 'emoji' };
}

export function CreatorModal({ lang, t, onPlayCustom, onClose }: CreatorModalProps) {
  const [clue, setClue] = useState('');
  const [answer, setAnswer] = useState('');
  const [category, setCategory] = useState<PuzzleCategory>('phrase');
  const [explanation, setExplanation] = useState('');
  const [author, setAuthor] = useState('');
  const [tokens, setTokens] = useState<RebusToken[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [tokenInput, setTokenInput] = useState('');
  const [error, setError] = useState('');
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const invalidate = () => setShareUrl('');

  const addToken = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setTokens((prev) => [...prev, classifyToken(trimmed)]);
    setTokenInput('');
    setError('');
    invalidate();
  };

  const updateSelected = (patch: (token: RebusToken) => RebusToken | null) => {
    if (selected === null) return;
    setTokens((prev) => {
      const next = [...prev];
      const changed = patch(next[selected]);
      if (changed) next[selected] = changed;
      else next.splice(selected, 1);
      return next;
    });
    invalidate();
  };

  const scene: RebusScene = { layout: 'row', tokens };

  const buildCustomPuzzle = (): Puzzle | null => {
    if (!clue.trim() || !normalizeToInputLetters(answer) || tokens.length === 0) {
      setError(t.creatorFillRequired);
      return null;
    }
    return {
      id: `custom-preview-${Date.now()}`,
      number: 0,
      lang,
      category,
      clue: clue.trim(),
      answer: answer.trim(),
      explanation: explanation.trim() || t.creatorDefaultExplanation,
      extraHint: t.creatorDefaultHint,
      scene,
      difficulty: 2,
      author: author.trim() || undefined,
      isCustom: true,
    };
  };

  const handleGenerate = () => {
    const p = buildCustomPuzzle();
    if (!p) return;
    setShareUrl(challengeUrl(p, window.location.href));
    setError('');
  };

  const handleCopyUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked; the link stays visible to copy by hand.
    }
  };

  const handleWhatsApp = () => {
    if (!shareUrl) return;
    const msg = t.creatorShareMessage(clue.trim(), shareUrl);
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const playButton = (
    <button
      type="button"
      className="btn btn--ghost"
      onClick={() => {
        const puzzle = buildCustomPuzzle();
        if (!puzzle) return;
        onPlayCustom(puzzle);
        onClose();
      }}
    >
      <Play aria-hidden="true" />
      {t.creatorPlayPreview}
    </button>
  );

  const previewScene: RebusScene = tokens.length > 0 ? scene : { layout: 'row', tokens: [{ content: '❔' }] };
  const current = selected !== null ? tokens[selected] : undefined;

  return (
    <Sheet title={t.creatorTitle} subtitle={t.creatorSubtitle} closeLabel={t.close} onClose={onClose} size="lg">
      <div className="creator">
        <section className="creator__preview" aria-label={t.creatorPreview}>
          <Plate variant="main" scene={previewScene} label={describeScene(previewScene, t)} className="plate--creator" />
          <p className={cx('creator__clue', !clue.trim() && 'is-placeholder')}>{clue.trim() || t.creatorCluePlaceholder}</p>
        </section>

        <section className="field">
          <div className="field__head">
            <span className="field__label">{t.creatorEmojisLabel}</span>
            {tokens.length > 0 && (
              <button
                type="button"
                className="text-btn"
                onClick={() => {
                  setTokens([]);
                  setSelected(null);
                  invalidate();
                }}
              >
                <Trash2 aria-hidden="true" />
                {t.creatorClear}
              </button>
            )}
          </div>

          {tokens.length > 0 && (
            <>
              <div className="pieces" role="listbox" aria-label={t.creatorEmojisLabel}>
                {tokens.map((tok, i) => (
                  <button
                    key={i}
                    type="button"
                    role="option"
                    aria-selected={selected === i}
                    className={cx('piece', `piece--${tok.kind ?? 'emoji'}`, tok.strike && 'is-struck', tok.flipX && 'is-flipped')}
                    onClick={() => setSelected((s) => (s === i ? null : i))}
                  >
                    {tok.content}
                  </button>
                ))}
              </div>
              {current ? (
                <div className="piece-tools">
                  <button
                    type="button"
                    className="chip-btn"
                    aria-pressed={Boolean(current.flipX)}
                    onClick={() => updateSelected((tok) => ({ ...tok, flipX: !tok.flipX }))}
                    disabled={current.kind === 'operator'}
                  >
                    <ArrowLeftRight aria-hidden="true" /> {t.creatorFlip}
                  </button>
                  <button
                    type="button"
                    className="chip-btn"
                    aria-pressed={Boolean(current.strike)}
                    onClick={() => updateSelected((tok) => ({ ...tok, strike: !tok.strike }))}
                    disabled={current.kind === 'operator'}
                  >
                    <Strikethrough aria-hidden="true" /> {t.creatorStrike}
                  </button>
                  <button
                    type="button"
                    className="chip-btn chip-btn--danger"
                    onClick={() => {
                      updateSelected(() => null);
                      setSelected(null);
                    }}
                  >
                    <X aria-hidden="true" /> {t.creatorRemove}
                  </button>
                </div>
              ) : (
                <p className="field__hint">{t.creatorEmojisHint}</p>
              )}
            </>
          )}

          <div className="field__inline">
            <input
              type="text"
              className="input"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addToken(tokenInput);
                }
              }}
              placeholder={t.creatorAddTextPlaceholder}
              aria-label={t.creatorAddTextPlaceholder}
            />
            <button type="button" className="btn btn--ink btn--small" onClick={() => addToken(tokenInput)}>
              <Plus aria-hidden="true" />
              {t.creatorAddButton}
            </button>
          </div>

          <div className="palette" aria-label={t.creatorQuickPick}>
            {QUICK_SIGNS.map((sign) => (
              <button key={sign} type="button" className="palette__key palette__key--sign" onClick={() => addToken(sign)}>
                {sign}
              </button>
            ))}
            {QUICK_EMOJIS.map((em) => (
              <button key={em} type="button" className="palette__key" onClick={() => addToken(em)}>
                {em}
              </button>
            ))}
          </div>
        </section>

        <div className="field-grid">
          <label className="field">
            <span className="field__label">{t.creatorClueLabel}</span>
            <input
              type="text"
              className="input"
              value={clue}
              onChange={(e) => {
                setClue(e.target.value);
                invalidate();
              }}
              placeholder={t.creatorCluePlaceholder}
            />
          </label>
          <label className="field">
            <span className="field__label">{t.creatorAnswerLabel}</span>
            <input
              type="text"
              className="input"
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                invalidate();
              }}
              placeholder={t.creatorAnswerPlaceholder}
              autoCapitalize="characters"
            />
          </label>
          <label className="field">
            <span className="field__label">{t.creatorCategoryLabel}</span>
            <select
              className="input"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as PuzzleCategory);
                invalidate();
              }}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {t.categories[cat]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">{t.creatorAuthorLabel}</span>
            <input
              type="text"
              className="input"
              value={author}
              onChange={(e) => {
                setAuthor(e.target.value);
                invalidate();
              }}
              placeholder={t.creatorAuthorPlaceholder}
            />
          </label>
        </div>
        <label className="field">
          <span className="field__label">{t.creatorExplanationLabel}</span>
          <input
            type="text"
            className="input"
            value={explanation}
            onChange={(e) => {
              setExplanation(e.target.value);
              invalidate();
            }}
            placeholder={t.creatorExplanationPlaceholder}
          />
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        {!shareUrl ? (
          <div className="creator__actions">
            <button type="button" className="btn btn--primary" onClick={handleGenerate}>
              <Link2 aria-hidden="true" />
              {t.creatorGenerateLink}
            </button>
            {playButton}
          </div>
        ) : (
          <div className="creator__ready" role="status">
            <p>{t.creatorLinkReady}</p>
            <input className="input input--mono" readOnly value={shareUrl} onFocus={(e) => e.currentTarget.select()} aria-label={t.creatorCopyLink} />
            <button type="button" className="btn btn--whatsapp btn--block" onClick={handleWhatsApp}>
              <MessageCircle aria-hidden="true" />
              {t.creatorSendWhatsApp}
            </button>
            <div className="creator__actions">
              <button type="button" className="btn btn--ghost" onClick={handleCopyUrl}>
                {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                {copied ? t.copied : t.creatorCopyLink}
              </button>
              {playButton}
            </div>
          </div>
        )}
      </div>
    </Sheet>
  );
}
