import { defineConfig, devices } from '@playwright/test';

/**
 * Visual regression + user flow coverage for the docs app.
 *
 * These specs exist to make an Angular major upgrade reviewable: they are captured
 * against Angular 14 and re-run after every major so that Material's MDC rewrite shows
 * up as pixel diffs instead of a silently restyled UI.
 *
 * Screenshots are rendered by the bundled Chromium on Linux; run them in the same
 * container/CI image the baselines were captured in or they will diff on font hinting.
 */
const PORT = Number(process.env.DOCS_APP_PORT ?? 4200);
const baseURL = process.env.DOCS_APP_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './src',
  outputDir: '../../dist/playwright/docs-app-visual',
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [
        ['github'],
        [
          'html',
          { outputFolder: '../../dist/playwright/report', open: 'never' },
        ],
      ]
    : [
        ['list'],
        [
          'html',
          { outputFolder: '../../dist/playwright/report', open: 'never' },
        ],
      ],
  timeout: 60_000,
  expect: {
    // Anti-aliasing differs slightly between runs; a real MDC restyle moves far more
    // than 1% of the pixels, so this threshold separates noise from regressions.
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.01,
      animations: 'disabled',
      scale: 'css',
    },
  },
  use: {
    baseURL,
    viewport: { width: 1280, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.DOCS_APP_URL
    ? undefined
    : {
        command: `npx nx serve docs-app --port=${PORT}`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 300_000,
      },
});
