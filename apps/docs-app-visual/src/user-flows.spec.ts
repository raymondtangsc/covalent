import { expect, test } from './support/app.fixture';

/**
 * Behavioural coverage for the interactions an upgrade is most likely to break
 * without breaking the build: overlay/dialog lifecycle, reactive form validation,
 * and debounced search input. Material rewired all three in the MDC migration
 * (overlay container markup, form-field error rendering, input host classes).
 */

test.describe('navigation', () => {
  test('reaches a component demo from the landing page', async ({ app }) => {
    await app.goto('', 'Enterprise UI Platform');

    await app.navLink(/components/i).click();
    await expect(
      app.page.getByRole('heading', { name: 'Components', exact: true }).first()
    ).toBeVisible();

    await app.page
      .getByRole('link', { name: /dialogs/i })
      .first()
      .click();
    await expect(
      app.page.getByRole('heading', { name: 'Dialogs', exact: true })
    ).toBeVisible();
    expect(app.page.url()).toContain('/components/dialogs');
  });
});

test.describe('dialog service', () => {
  test.beforeEach(async ({ app }) => {
    await app.goto('components/dialogs', 'Dialogs');
  });

  test('opens and dismisses an alert dialog', async ({ app }) => {
    await app.page
      .getByRole('button', { name: 'Open Alert', exact: true })
      .click();

    const dialog = app.page.locator('mat-dialog-container');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Alert' })).toBeVisible();
    await expect(app.page).toHaveScreenshot('dialog-alert.png');

    await dialog.getByRole('button', { name: 'CLOSE' }).click();
    await expect(dialog).toHaveCount(0);
  });

  test('confirm dialog reports the chosen answer', async ({ app }) => {
    await app.page
      .getByRole('button', { name: 'Open Confirm', exact: true })
      .click();

    const dialog = app.page.locator('mat-dialog-container');
    await expect(
      dialog.getByRole('button', { name: 'Agree', exact: true })
    ).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: 'Disagree', exact: true })
    ).toBeVisible();

    await dialog.getByRole('button', { name: 'Agree', exact: true }).click();
    await expect(dialog).toHaveCount(0);
  });

  test('prompt dialog accepts typed input', async ({ app }) => {
    await app.page
      .getByRole('button', { name: 'Open Prompt', exact: true })
      .click();

    const dialog = app.page.locator('mat-dialog-container');
    const input = dialog.locator('input');
    await input.fill('transfer-limit');
    await expect(input).toHaveValue('transfer-limit');

    await dialog.getByRole('button', { name: 'OK' }).click();
    await expect(dialog).toHaveCount(0);
  });
});

test.describe('dynamic forms', () => {
  test('validates a required field and accepts input', async ({ app }) => {
    await app.goto('components/dynamic-forms', 'Dynamic Forms');

    const field = app.page.locator(
      'mat-form-field:has(input[name="required-input"])'
    );
    const required = field.locator('input');

    await required.fill('Acme Trust Account');
    await required.fill('');
    await required.blur();

    // Material's own error/invalid host classes are renamed by the MDC migration, so
    // assert on Angular forms' `ng-invalid`, which is framework state rather than
    // Material internals. The visual side of the error is covered by the baselines.
    await expect(required).toHaveClass(/ng-invalid/);
    await expect(field.locator('mat-error')).toHaveCount(1);

    await required.fill('Acme Trust Account');
    await expect(required).toHaveValue('Acme Trust Account');
    await expect(required).toHaveClass(/ng-valid/);
  });
});

test.describe('search', () => {
  test('typing shows the clear affordance and clearing resets the box', async ({
    app,
  }) => {
    await app.goto('components/search', 'Search');

    const searchBox = app.page.locator('td-search-box').first();
    const input = searchBox.locator('input');
    await input.fill('savings');
    await expect(input).toHaveValue('savings');

    const clear = searchBox.locator('button:has(mat-icon:text-is("cancel"))');
    await expect(clear).toBeVisible();
    await clear.click();
    await expect(input).toHaveValue('');
  });
});

test.describe('loading overlay', () => {
  test('toggles a Material progress indicator', async ({ app }) => {
    await app.goto('components/loading', 'Loading');

    await app.page
      .getByRole('button', { name: /toggle loader/i })
      .first()
      .click();
    await expect(
      app.page
        .locator('td-loading mat-progress-spinner, td-loading mat-progress-bar')
        .first()
    ).toBeVisible();
  });
});
