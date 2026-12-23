import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { widgetData } from '../src/data/widget';

test('El widget de iOS lleva los mismos retos y en el mismo orden que la app', () => {
  // Update it with: node scripts/widget-data.mjs
  const file = 'ios/App/DailyWidget/daily.json';
  const bundled = JSON.parse(readFileSync(file, 'utf8'));
  expect(readFileSync('android/app/src/main/assets/daily.json', 'utf8')).toBe(readFileSync(file, 'utf8'));
  expect(bundled).toEqual(JSON.parse(JSON.stringify(widgetData())));
  expect(Object.keys(bundled[0]).sort()).toEqual(['alt', 'clue', 'scene']);
});
