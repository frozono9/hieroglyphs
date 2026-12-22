import { getPuzzlesByLang } from './historical';

/** What the iPhone widget shows, in the order of the daily rotation. No answers. */
export const widgetData = () => getPuzzlesByLang('es').map(({ clue, scene, sceneDescription }) => ({
  clue, scene, alt: sceneDescription || scene.tokens.map(token => token.content).join(' '),
}));
