import { useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';
import type { RebusScene, RebusToken } from '../types/game';
export { describeScene } from '../lib/describeScene';
import { cx } from './cx';

type TokenSize = NonNullable<RebusToken['size']>;
type Variant = 'main' | 'mini' | 'demo';

const SIZE_SCALE: Record<TokenSize, number> = { xxl: 1.45, xl: 1, lg: 0.8, md: 0.62, sm: 0.46 };

/** The outer piece of an `inside` scene is drawn this much bigger than a normal piece. */
const CONTAINER_SCALE = 2.15;

const OPERATOR_GLYPHS: Record<string, string> = {
  '-': '−',
  '*': '×',
  x: '×',
  X: '×',
  '/': '÷',
  '->': '→',
  '<-': '←',
};

/** Max/min pixel size of an `xl` emoji, and how much of the frame the scene may fill. */
const FIT: Record<Variant, { max: number; min: number; fill: number }> = {
  main: { max: 132, min: 16, fill: 0.9 },
  mini: { max: 44, min: 7, fill: 0.88 },
  demo: { max: 58, min: 10, fill: 0.9 },
};

interface Lanes {
  top: boolean;
  bottom: boolean;
}

const NO_LANES: Lanes = { top: false, bottom: false };

function kindOf(token: RebusToken) {
  return token.kind ?? 'emoji';
}

function hasCaption(token: RebusToken) {
  return Boolean(token.sub) && kindOf(token) !== 'element';
}

function lanesFor(tokens: RebusToken[]): Lanes {
  return {
    top: tokens.some((t) => t.flipX),
    bottom: tokens.some(hasCaption),
  };
}

const PICTOGRAPHIC = /\p{Extended_Pictographic}/u;

function FlipArrow() {
  return (
    <svg className="tok__flip" viewBox="0 0 120 34" preserveAspectRatio="none" aria-hidden="true">
      <path d="M113 19 C 90 13, 60 22, 12 17" />
      <path d="M31 5 L 10 17 L 32 29" />
    </svg>
  );
}

function StrikeMark() {
  return (
    <svg className="tok__strike" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M5 86 C 28 70, 60 40, 95 12" />
    </svg>
  );
}

/** Playing-card suits keep their colours inside a card-like badge. */
function withSuits(text: string): ReactNode {
  if (!/[♥♦♡♢]/.test(text)) return text;
  return Array.from(text).map((ch, i) =>
    /[♥♦♡♢]/.test(ch) ? (
      <span key={i} className="suit-red">
        {ch}
      </span>
    ) : (
      ch
    )
  );
}

function Token({ token, lanes, container }: { token: RebusToken; lanes: Lanes; container?: boolean }) {
  const kind = kindOf(token);
  const scale = SIZE_SCALE[token.size ?? 'xl'] * (container ? CONTAINER_SCALE : 1);

  const transforms: string[] = [];
  if (token.flipX) transforms.push('scaleX(-1)');
  if (token.rotate) transforms.push(`rotate(${token.rotate}deg)`);
  const glyphStyle: CSSProperties | undefined = transforms.length
    ? { transform: transforms.join(' ') }
    : undefined;

  let glyph: ReactNode = token.content;
  if (kind === 'operator') {
    const raw = token.content.trim();
    glyph = OPERATOR_GLYPHS[raw] ?? raw;
  } else if (kind === 'badge') {
    glyph = withSuits(token.content);
  } else if (kind === 'element') {
    glyph = (
      <>
        <span className="el__num">{token.atomicNumber ?? ''}</span>
        <span className="el__sym">{token.content}</span>
        <span className="el__mass">{token.sub ?? ''}</span>
      </>
    );
  }

  return (
    <span
      className={cx(
        'tok',
        `tok--${kind}`,
        (token.content === '🎵' || token.content === '🎶') && 'tok--notes',
        token.accent && 'tok--accent',
        token.tint === 'violet' && 'tok--violet',
        token.strike && 'tok--struck',
        container && 'tok--container'
      )}
      style={{ '--s': scale } as CSSProperties}
    >
      {lanes.top && <span className="tok__lane tok__lane--top">{token.flipX && <FlipArrow />}</span>}
      <span className="tok__body">
        <span className="tok__glyph" style={glyphStyle}>
          {glyph}
        </span>
        {token.inset && <span className="tok__inset">{token.inset}</span>}
        {token.strike && <StrikeMark />}
      </span>
      {lanes.bottom && (
        <span className="tok__lane tok__lane--bottom">
          {hasCaption(token) && (
            <span className={cx('tok__sub', PICTOGRAPHIC.test(token.sub ?? '') && 'tok__sub--pict')}>
              {token.sub}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

function Row({ tokens }: { tokens: RebusToken[] }) {
  const lanes = lanesFor(tokens);
  return (
    <div className="scene__row">
      {tokens.map((token, i) => (
        <Token key={i} token={token} lanes={lanes} />
      ))}
    </div>
  );
}

function Inside({ scene }: { scene: RebusScene }) {
  const index = scene.containerIndex ?? 0;
  const outer = scene.tokens[index];
  const inner = scene.bottomTokens ?? [];
  // Keep the outside word legible even when the inserted piece covers several glyphs.
  const word = outer && kindOf(outer) === 'text' && /^\p{L}{2,}$/u.test(outer.content)
    && !outer.strike && !outer.rotate && !outer.flipX;
  const middle = word ? Math.floor(outer.content.length / 2) : 0;
  const framed = (
    <div className={cx('scene__inside', outer && kindOf(outer) === 'text' && 'scene__inside--letter',
      word && 'scene__inside--word')}>
      {outer && <Token token={word ? { ...outer, content: outer.content.slice(0, middle) } : outer}
        lanes={NO_LANES} container />}
      <div className="scene__inner">
        {inner.map((token, i) => (
          <Token key={i} token={{ size: 'md', ...token }} lanes={NO_LANES} />
        ))}
      </div>
      {word && <Token token={{ ...outer, content: outer.content.slice(middle) }} lanes={NO_LANES} container />}
    </div>
  );
  if (scene.tokens.length === 1) return framed;
  return (
    <div className="scene__row">
      {scene.tokens.map((token, i) => i === index
        ? <div key={i}>{framed}</div>
        : <Token key={i} token={token} lanes={lanesFor(scene.tokens)} />
      )}
    </div>
  );
}

function Layout({ scene }: { scene: RebusScene }) {
  const layout = scene.layout ?? 'row';
  const bottom = scene.bottomTokens ?? [];

  if (layout === 'inside') return <Inside scene={scene} />;

  if (layout === 'stack' || layout === 'over-under') {
    const rule = layout === 'over-under' ? scene.divider !== false : Boolean(scene.divider);
    return (
      <div className={cx('scene__stack', rule && 'scene__stack--ruled')}>
        <Row tokens={scene.tokens} />
        {rule && <span className="scene__rule" />}
        {bottom.length > 0 && <Row tokens={bottom} />}
      </div>
    );
  }

  if (layout === 'split') {
    const rule = scene.divider !== false;
    return (
      <div className="scene__split">
        <Row tokens={scene.tokens} />
        {rule && <span className="scene__vrule" />}
        {bottom.length > 0 && <Row tokens={bottom} />}
      </div>
    );
  }

  return <Row tokens={scene.tokens} />;
}

/**
 * Scales the whole scene (every size is in `em`) so it fills its frame
 * without overflowing, whatever the number of pieces or the screen size.
 */
function useSceneFit(
  boxRef: RefObject<HTMLDivElement | null>,
  innerRef: RefObject<HTMLDivElement | null>,
  variant: Variant,
  scene: RebusScene
) {
  useLayoutEffect(() => {
    const box = boxRef.current;
    const inner = innerRef.current;
    if (!box || !inner) return;
    const { max, min, fill } = FIT[variant];
    let frame = 0;
    let alive = true;

    const fit = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (!w || !h) return;
      inner.style.fontSize = '100px';
      const naturalW = inner.offsetWidth;
      const naturalH = inner.offsetHeight;
      if (!naturalW || !naturalH) return;
      const size = Math.min(max, ((w * fill) / naturalW) * 100, ((h * fill) / naturalH) * 100);
      inner.style.fontSize = `${Math.max(min, Math.floor(size * 10) / 10)}px`;
      // Captions have a pixel floor. A thumbnail with several of them can end
      // up wider than the estimate in em units, especially on 320px screens.
      if (variant === 'mini') {
        const fitScale = Math.min(1, w / inner.offsetWidth, h / inner.offsetHeight);
        inner.style.scale = fitScale < 1 ? String(fitScale) : '';
      }
      inner.dataset.fitted = 'true';
    };

    fit();
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    });
    observer.observe(box);
    document.fonts?.ready.then(() => {
      if (alive) fit();
    });
    return () => {
      alive = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [boxRef, innerRef, variant, scene]);
}

export function RebusSceneView({ scene, variant = 'main' }: { scene: RebusScene; variant?: Variant }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  useSceneFit(boxRef, innerRef, variant, scene);
  return (
    <div className="scene-box" ref={boxRef}>
      <div className="scene" ref={innerRef}>
        <Layout scene={scene} />
      </div>
    </div>
  );
}

export interface StampInfo {
  main: string;
  sub: string;
  animate: boolean;
}

interface PlateProps {
  scene: RebusScene;
  /** Text alternative for the drawing (sceneDescription or a generated one). */
  label: string;
  variant?: Variant;
  folioStart?: ReactNode;
  folioEnd?: ReactNode;
  stamp?: StampInfo | null;
  className?: string;
}

export function Plate({ scene, label, variant = 'main', folioStart, folioEnd, stamp, className }: PlateProps) {
  return (
    <div className={cx('plate', `plate--${variant}`, stamp?.animate && 'plate--thud', className)}>
      {(folioStart || folioEnd) && (
        <div className="plate__folio">
          <span className="plate__folio-start">{folioStart}</span>
          <span className="plate__folio-end">{folioEnd}</span>
        </div>
      )}
      <div className="plate__stage" role="img" aria-label={label}>
        <RebusSceneView scene={scene} variant={variant} />
      </div>
      {stamp && (
        <div className={cx('stamp', stamp.animate && 'stamp--animate')} aria-hidden="true">
          <span className="stamp__main">{stamp.main}</span>
          <span className="stamp__sub">{stamp.sub}</span>
        </div>
      )}
    </div>
  );
}
