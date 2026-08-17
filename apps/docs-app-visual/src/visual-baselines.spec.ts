import { expect, test, VISUAL_ROUTES } from './support/app.fixture';

/**
 * Full-page screenshot baselines, captured on Angular 14 / Material 14 and re-run
 * after each major upgrade.
 *
 * These are the specs that catch the failure mode `ng update` cannot: Material's MDC
 * components keep the same Angular API, so the build stays green while padding,
 * density, typography and every `.mat-*` class name change underneath. A green build
 * plus a wall of diffs here is the expected outcome of the 14 -> 15 Material step;
 * each diff then has to be triaged as intended restyle or actual breakage.
 */
test.describe('visual baselines', () => {
  for (const { route, heading, name } of VISUAL_ROUTES) {
    test(`${name} renders as baselined`, async ({ app }) => {
      await app.goto(route, heading);
      await expect(app.page).toHaveScreenshot(`${name}.png`, {
        fullPage: true,
      });
    });
  }
});
