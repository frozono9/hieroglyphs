import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { widgetData } from '../src/data/widget';

test('El widget de iOS lleva los mismos retos y en el mismo orden que la app', () => {
  // Update it with: node scripts/widget-data.mjs
  const bundled = JSON.parse(readFileSync('ios/App/DailyWidget/daily.json', 'utf8'));
  expect(bundled).toEqual(JSON.parse(JSON.stringify(widgetData())));
  expect(Object.keys(bundled[0]).sort()).toEqual(['alt', 'clue', 'scene']);
});
