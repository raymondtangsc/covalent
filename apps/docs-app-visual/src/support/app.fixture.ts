import { expect, Page, test as base } from '@playwright/test';

/**
 * The docs app uses hash routing, so every route is addressed as `#/<path>`.
 */
export const routeUrl = (route: string): string =>
  `/#/${route.replace(/^\/+/, '')}`;

/**
 * Routes that must render identically before and after an Angular major upgrade.
 * Chosen for Material surface area rather than page count: form fields, dialogs,
 * buttons, chips, lists, progress indicators and toolbars are the components the
 * MDC rewrite in Material 15 changed the DOM and CSS class names of.
 */
export const VISUAL_ROUTES: { route: string; heading: string; name: string }[] =
  [
    { route: '', heading: 'Enterprise UI Platform', name: 'home' },
    { route: 'components', heading: 'Components', name: 'components-overview' },
    { route: 'components/dialogs', heading: 'Dialogs', name: 'dialogs' },
    {
      route: 'components/dynamic-forms',
      heading: 'Dynamic Forms',
      name: 'dynamic-forms',
    },
    {
      route: 'components/file-input',
      heading: 'File Input',
      name: 'file-input',
    },
    { route: 'components/message', heading: 'Message', name: 'message' },
    { route: 'components/loading', heading: 'Loading', name: 'loading' },
    { route: 'components/search', heading: 'Search', name: 'search' },
    {
      route: 'components/user-profile',
      heading: 'User Profile',
      name: 'user-profile',
    },
    {
      route: 'components/breadcrumbs',
      heading: 'Breadcrumbs',
      name: 'breadcrumbs',
    },
    {
      route: 'components/side-sheet',
      heading: 'Side Sheet',
      name: 'side-sheet',
    },
  ];

/**
 * Third-party calls the app makes on load. Left live they make screenshots
 * non-deterministic (and rate-limited): the GitHub star count renders into the
 * toolbar. Stubbing them is the same thing a real migration has to do for its
 * SSO and market-data providers before visual baselines mean anything.
 */
async function stubExternalServices(page: Page): Promise<void> {
  await page.route('**://api.github.com/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        total_count: 1,
        items: [{ stargazers_count: 1234 }],
        stargazers_count: 1234,
      }),
    })
  );
}

export const test = base.extend<{ app: AppPage }>({
  app: async ({ page }, use) => {
    await stubExternalServices(page);
    await use(new AppPage(page));
  },
});

export class AppPage {
  constructor(readonly page: Page) {}

  /** Navigates to a hash route and waits until its demo content is rendered. */
  async goto(route: string, heading?: string): Promise<void> {
    await this.page.goto(routeUrl(route));
    if (heading) {
      await expect(
        this.page.getByRole('heading', { name: heading, exact: true }).first()
      ).toBeVisible({ timeout: 30_000 });
    }
    await this.settle();
  }

  /**
   * Waits for lazy chunks, fonts and Material ripples to finish so a screenshot
   * of the same commit is byte-stable across runs.
   */
  async settle(): Promise<void> {
    // Some demos (code editor, markdown navigator) keep long-lived requests open, so
    // network idle is best-effort rather than a precondition.
    await this.page
      .waitForLoadState('networkidle', { timeout: 10_000 })
      .catch(() => undefined);
    await this.page.evaluate(() => document.fonts.ready);
    await this.page.waitForTimeout(500);
  }

  /** The docs app's left navigation drawer. */
  navLink(name: string | RegExp) {
    return this.page.getByRole('link', { name }).first();
  }
}

export { expect };
