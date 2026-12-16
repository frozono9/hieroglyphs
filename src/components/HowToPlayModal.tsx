import type { CSSProperties } from 'react';
import type { LetterStatus, RebusScene } from '../types/game';
import type { Translations } from '../data/i18n';
import { evaluateGuess, normalizeToInputLetters } from '../lib/gameEngine';
import { Plate, describeScene } from './RebusCard';
import { Sheet } from './Sheet';

interface HowToPlayModalProps {
  t: Translations;
  onClose: () => void;
}

/**
 * Demo scenes are invented for the tutorial. Do not reuse catalogue puzzles here:
 * the help sheet must never give a daily puzzle away.
 */
const CONVENTIONS: Array<{ key: keyof Translations['howToConventions']; scene: RebusScene }> = [
  // The mirrored word comes from the translations (SOL → LOS, ROC → COR).
  { key: 'flip', scene: { layout: 'row', tokens: [{ content: '', kind: 'text', flipX: true }] } },
  { key: 'strike', scene: { layout: 'row', tokens: [{ content: '☕', strike: true }] } },
  {
    key: 'inside',
    scene: { layout: 'inside', tokens: [{ content: '🫙' }], bottomTokens: [{ content: '🐟', size: 'sm' }] },
  },
  {
    key: 'overUnder',
    scene: {
      layout: 'over-under',
      divider: true,
      tokens: [{ content: 'A', kind: 'text', size: 'lg' }],
      bottomTokens: [{ content: 'B', kind: 'text', size: 'lg' }],
    },
  },
  { key: 'element', scene: { layout: 'row', tokens: [{ content: 'He', kind: 'element', atomicNumber: 2 }] } },
  { key: 'caption', scene: { layout: 'row', tokens: [{ content: '🐶', sub: 'TOBY' }] } },
];

const tileVars = (size: number) => ({ '--ts': `${size}px`, '--gap': '4px', '--wgap': '12px' }) as CSSProperties;

export function HowToPlayModal({ t, onClose }: HowToPlayModalProps) {
  const ca = t.locale === 'ca-ES';
  const example = t.howToExample;
  const exampleScene: RebusScene = { layout: 'row', tokens: example.pieces };
  const target = normalizeToInputLetters(example.answer);
  const feedback = evaluateGuess(example.guess, target);
  const legend: Array<{ status: LetterStatus; text: string; letter: string }> = [
    { status: 'correct', text: t.howToLegend.correct, letter: feedback.find((f) => f.status === 'correct')?.char ?? 'A' },
    { status: 'present', text: t.howToLegend.present, letter: feedback.find((f) => f.status === 'present')?.char ?? 'B' },
    { status: 'absent', text: t.howToLegend.absent, letter: feedback.find((f) => f.status === 'absent')?.char ?? 'C' },
  ];

  return (
    <Sheet
      title={t.howToPlayTitle}
      closeLabel={t.close}
      onClose={onClose}
      footer={
        <button type="button" className="btn btn--primary btn--block" onClick={onClose}>
          {t.howToStart}
        </button>
      }
    >
      <p className="lead">{t.howToIntro}</p>
      <div className="howto-modes">
        <p><b>{ca ? 'Repte diari' : 'Reto diario'}</b> {ca ? 'Tens sis intents. Guanya cada dia per mantenir la ratxa.' : 'Tienes seis intentos. Gana cada día para mantener la racha.'}</p>
        <p><b>{ca ? 'Mode història' : 'Modo historia'}</b> {ca
          ? 'Tria qualsevol repte. Pots passar i tornar-hi tants cops com vulguis. Amb quatre encerts en un nivell recuperes una pàgina. Tots els encerts compten per obrir nivells.'
          : 'Elige cualquier reto. Puedes pasar y volver a intentarlo sin límite. Con cuatro aciertos en un nivel recuperas una página. Todos los aciertos cuentan para abrir niveles.'}</p>
      </div>

      <figure className="demo">
        <figcaption className="section-label">{t.howToExampleLabel}</figcaption>
        <Plate variant="demo" scene={exampleScene} label={describeScene(exampleScene, t)} />
        <p className="demo__clue">{example.clue}</p>
        <p className="demo__reading">
          {example.reading} <span aria-hidden="true">→</span> <b>{example.answer}</b>
        </p>
      </figure>

      <p className="howto__step">{t.howToColoursTitle}</p>
      <div className="tiles demo__row" style={tileVars(34)} aria-hidden="true">
        <span className="tiles__word">
          {feedback.map((f, i) => (
            <span key={i} className={`tile tile--${f.status}`}>
              {f.char}
            </span>
          ))}
        </span>
      </div>
      <ul className="legend">
        {legend.map((item) => (
          <li key={item.status}>
            <span className={`tile tile--${item.status}`} style={tileVars(30)} aria-hidden="true">
              {item.letter}
            </span>
            <span>{item.text}</span>
          </li>
        ))}
      </ul>

      <h3 className="section-label">{t.howToConventionsTitle}</h3>
      <ul className="conventions">
        {CONVENTIONS.map(({ key, scene: base }) => {
          const scene: RebusScene =
            key === 'flip' ? { ...base, tokens: [{ ...base.tokens[0], content: t.howToFlipWord }] } : base;
          return (
            <li key={key}>
              <Plate variant="mini" scene={scene} label={describeScene(scene, t)} />
              <p>{t.howToConventions[key]}</p>
            </li>
          );
        })}
      </ul>

      <ul className="notes">
        {t.howToNotes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </Sheet>
  );
}
