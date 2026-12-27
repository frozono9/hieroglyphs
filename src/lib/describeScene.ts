import type { RebusScene, RebusToken } from '../types/game';
import type { Translations } from '../data/i18n';

function operatorWord(content: string, s: Translations['scene']): string {
  switch (content.trim()) {
    case '+':
      return s.plus;
    case '-':
    case '−':
      return s.minus;
    case '=':
      return s.equals;
    case '×':
    case 'x':
    case 'X':
    case '*':
      return s.times;
    case '÷':
    case '/':
      return s.divided;
    case '→':
    case '←':
    case '->':
    case '<-':
      return s.arrow;
    default:
      return content.trim();
  }
}

/** Fallback text alternative when a puzzle has no sceneDescription (e.g. custom ones). */
export function describeScene(scene: RebusScene, t: Translations, includeLabel = true): string {
  const s = t.scene;
  const one = (token: RebusToken): string => {
    const kind = token.kind ?? 'emoji';
    let base: string;
    if (kind === 'operator') base = operatorWord(token.content, s);
    else if (kind === 'element') base = s.element(token.content, token.atomicNumber);
    else if (kind === 'drawing') base = s.drawing(token.content);
    else if (kind === 'text' || kind === 'badge') base = s.letters(token.content.trim());
    else base = token.content;

    if (token.inset) base = s.inside(base, s.letters(token.inset));
    const mods: string[] = [];
    if (token.flipX) mods.push(s.reversed);
    if (token.strike) mods.push(s.struck);
    if (token.rotate) mods.push(Math.abs(token.rotate) === 180 ? s.upsideDown : s.rotated(token.rotate));
    if (token.crop) mods.push(token.crop[0] ? s.onlyEnd : s.onlyStart);
    if (token.size === 'xxl') mods.push(s.huge);
    if (token.accent) mods.push(s.emphasised);
    if (token.sub && kind !== "element") mods.push(s.caption(token.sub ?? ''));
    return mods.length ? `${base} (${mods.join(', ')})` : base;
  };
  const list = (tokens: RebusToken[] = []) => tokens.map(one).join(', ');

  const layout = scene.layout ?? 'row';
  const prefix = includeLabel ? `${t.sceneLabel}: ` : "";
  if (layout === 'inside') {
    return prefix + scene.tokens.map((token, i) =>
      i === (scene.containerIndex ?? 0) ? s.inside(one(token), list(scene.bottomTokens)) : one(token)
    ).join(', ');
  }
  if (layout === 'stack' || layout === 'over-under') {
    const ruled = layout === 'over-under' ? scene.divider !== false : Boolean(scene.divider);
    return prefix + (ruled ? s.over : s.stacked)(list(scene.tokens), list(scene.bottomTokens));
  }
  if (layout === 'split') return prefix + s.split(list(scene.tokens), list(scene.bottomTokens));
  return prefix + list(scene.tokens);
}
