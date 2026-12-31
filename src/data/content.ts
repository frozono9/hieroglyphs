import version from './version.json' with { type: 'json' };
import blancoYNegro, { opening } from './anthology/blanco-y-negro';
import revista, { marzal } from './anthology/revista';
import diluvio from './anthology/diluvio';
import prensa from './anthology/prensa';
import prensa1872 from './anthology/prensa-1872';
import museo from './anthology/museo';
import sigloXIX from './anthology/siglo-xix';
import revista1893 from './anthology/revista-1893';
import comprimidos from './anthology/comprimidos';
import primeros from './anthology/primeros';
import propios from './anthology/propios';
import { longerYear, standIns } from './calendar';
import { drawings } from './drawings';
import hints from './hints.json' with { type: 'json' };
import { easiest, firstPress, ladder, openingMix, openingNow, ours, replaced, starters, waves } from './ladder';
import { pack } from './pack';
import pieces from './pieces.json' with { type: 'json' };
import { dropped, retired } from './retired';
import why from './why.json' with { type: 'json' };

/**
 * Everything the puzzles are made of, as plain data. The web is always up to date, but the apps
 * carry a copy and download this from the web, so a correction does not need a new version.
 * scripts/content.mjs publishes it in retos/<FORMAT>/ and design/sms/src/updates.js fetches it.
 *
 * Only data travels, never code. An app understands one format: when a change needs new code in
 * the app (another sign in notation.ts, another field here), raise FORMAT. The apps already out
 * stay with the last content of theirs, so keep publishing that folder if they still matter.
 */
export const FORMAT = 1;
export const bundled = {
  format: FORMAT as number,
  /** When the content last changed. Written by scripts/content.mjs, never by hand. */
  revision: version.revision,
  lines: { blancoYNegro, opening, revista, marzal, diluvio, prensa, prensa1872, museo, sigloXIX, revista1893, comprimidos, primeros, propios },
  dropped: [...dropped], retired: [...retired],
  longerYear, standIns,
  starters, openingNow, easiest, openingMix, firstPress, ours, ladder, waves, replaced,
  hints: hints as Record<string, string[]>,
  why: why as Record<string, string>,
  pieces: pieces as Record<string, string>,
  drawings,
  pack,
};
export type Content = typeof bundled;

const SAVED = 'jeroglificos-retos', STARTING = SAVED + '-arranque', REJECTED = SAVED + '-malo';
type Host = { webkit?: { messageHandlers?: { bridge?: unknown } }; androidBridge?: unknown; localStorage?: Storage; location?: Location };
const host = globalThis as unknown as Host;
/** The web never needs it: its page already has the latest. Capacitor knows its apps by these
 *  two as well, and they are there before any of its own code runs. */
export const updatesContent = () => Boolean(host.webkit?.messageHandlers?.bridge ?? host.androidBridge);

/** The drawings go into the page as they are, so nothing but shapes and text may come in. */
export function isPlainDrawing(svg: unknown) {
  return typeof svg === 'string' && /^<svg [^]*<\/svg>$/.test(svg) &&
    [...svg.matchAll(/<\/?([a-z]+)/gi)].every(([, tag]) => ['svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'text'].includes(tag)) &&
    !/[\s"'/]on[a-z]+\s*=|href|url\(|javascript:|<!/i.test(svg);
}

/** Same shape as the copy inside the app, all the way to the kind of each list. */
export function isContent(value: unknown): value is Content {
  const like = (a: unknown, b: unknown): boolean => {
    if (Array.isArray(a)) return Array.isArray(b) && (!a.length || b.every(x => a.some(y => like(y, x))));
    if (a && typeof a === 'object') return Boolean(b) && typeof b === 'object' && !Array.isArray(b);
    return typeof a === typeof b;
  };
  if (!like(bundled, value)) return false;
  const it = value as Content;
  return it.format === FORMAT && Object.entries(bundled).every(([key, part]) => like(part, it[key as keyof Content])) &&
    Object.keys(bundled.lines).every(key => typeof it.lines[key as keyof Content['lines']] === 'string') &&
    Object.entries(pack).every(([key, part]) => like(part, it.pack[key as keyof typeof pack])) &&
    Object.values(it.hints).every(list => Array.isArray(list) && list.every(hint => typeof hint === 'string')) &&
    [it.why, it.pieces].every(texts => Object.values(texts).every(text => typeof text === 'string')) &&
    Object.values(it.drawings).every(d => d && typeof d.es === 'string' && typeof d.plain === 'string' && isPlainDrawing(d.svg));
}

/** Set aside a content that does not work, and never fetch that one again. */
function reject(revision: number) {
  host.localStorage!.removeItem(SAVED);
  host.localStorage!.removeItem(STARTING);
  host.localStorage!.setItem(REJECTED, String(revision));
}
let failed: (() => void) | undefined;
function downloaded(): Content | undefined {
  if (!updatesContent()) return;
  try {
    const store = host.localStorage!, text = store.getItem(SAVED);
    if (!text) return;
    const saved: unknown = JSON.parse(text);
    // An update of the app can bring something newer than what was downloaded.
    if (!isContent(saved) || saved.revision <= bundled.revision) { store.removeItem(SAVED); return; }
    // Twice without getting to the first screen: go back to the copy in the app.
    const starts = Number(store.getItem(STARTING) ?? 0);
    if (starts >= 2) { reject(saved.revision); return; }
    store.setItem(STARTING, String(starts + 1));
    failed = () => { contentWorks(); reject(saved.revision); host.location!.reload(); };
    addEventListener('error', failed);
    addEventListener('unhandledrejection', failed);
    return saved;
  } catch { return; }
}
/** The first screen is there, so what was downloaded is good. */
export function contentWorks() {
  if (!failed) return;
  removeEventListener('error', failed);
  removeEventListener('unhandledrejection', failed);
  failed = undefined;
  host.localStorage!.removeItem(STARTING);
}

/** Keep it for the next time the game starts, so nothing changes in the middle of a puzzle. */
export function keepContent(next: unknown) {
  if (!isContent(next) || !isNewer(next.revision)) return false;
  host.localStorage!.setItem(SAVED, JSON.stringify(next));
  host.localStorage!.removeItem(STARTING);
  return true;
}
export const isNewer = (revision: unknown) => typeof revision === 'number' && revision > content.revision &&
  String(revision) !== host.localStorage?.getItem(REJECTED);

export const content: Content = downloaded() ?? bundled;
