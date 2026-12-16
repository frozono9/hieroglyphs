import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.pages.ts',
  workers: 2,
  reporter: 'list',
  use: {
    baseURL: process.env.PAGES_URL || 'https://pages.example.test/hieroglyphs/',
    viewport: { width: 390, height: 844 },
    isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid',
    screenshot: 'only-on-failure', reducedMotion: 'reduce', actionTimeout: 5500,
  },
  projects: [
    { name: 'chrome', use: { browserName: 'chromium', ...(existsSync('/Applications/Google Chrome.app') ? { channel: 'chrome' } : {}) } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
});
