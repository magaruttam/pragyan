import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/visual',
  snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{arg}{ext}',
  fullyParallel: true,
  // Chromium occasionally rasterizes a few glyph-edge pixels differently.
  // Keep a fixed allowance so longer full-page images get no extra tolerance.
  expect: { toHaveScreenshot: { maxDiffPixels: 128 } },
  workers: 3,
  use: {
    baseURL: 'http://127.0.0.1:4317',
    reducedMotion: 'reduce',
    locale: 'en-US',
    timezoneId: 'Asia/Kathmandu',
  },
  projects: [
    { name: 'mobile', use: { viewport: { width: 390, height: 844 } } },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: 'npm start -- --host 127.0.0.1 --port 4317 --no-hmr --no-live-reload',
    url: 'http://127.0.0.1:4317',
    timeout: 120_000,
  },
});
