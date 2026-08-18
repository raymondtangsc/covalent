---
name: testing-docs-app
description: How to run, browse and visually test the Covalent docs-app locally (Angular 14 baseline and later majors), including the Playwright visual/flow suite and the Angular upgrade dependency audit.
---

# Testing the Covalent docs app

## Bring the app up

```bash
source ~/.nvm/nvm.sh && nvm use 18          # repo needs Node 18
cd <repo> && npx nx serve docs-app --port=4200   # ~90s first compile
```

Gotchas:

- If a session/process restart killed a previous Nx daemon, `nx serve` may fail with
  `node_modules/.cache/nx/d/server-process.json: Unexpected end of JSON input`.
  Fix: `rm -f node_modules/.cache/nx/d/server-process.json` and re-run (no reinstall needed).
- `node_modules` and Playwright Chromium are usually already installed; do not reinstall blindly.

## Navigating the app

- The docs app uses **hash routing**: `http://localhost:4200/#/components/<name>`.
  A plain `http://localhost:4200/components/<name>` silently lands on the home page — this is
  upstream dev-server index fallback, not a routing regression. Hash deep links do survive F5.
- Routes redirect to `.../overview` (e.g. `#/components/dialogs` -> `#/components/dialogs/overview`).
- Useful demo routes: dialogs, dynamic-forms, file-input, message, loading, search, user-profile,
  breadcrumbs, side-sheet, plus `#/components` overview.

## Expected console noise (not bugs)

- `HttpErrorResponse ... api.github.com ... 403 API rate limit exceeded` — the toolbar star count.
  Playwright stubs this in `apps/docs-app-visual/src/support/app.fixture.ts`; in a manual browser
  it will always show up. Treat it as known-acceptable.
- Monaco editor font 403s.
- `The animation trigger "searchState" is attempting to animate ... display` warning on the search page.

## Playwright visual + flow suite

```bash
# against an already-running server (fastest; avoids the config's own webServer)
DOCS_APP_URL=http://localhost:4200 npx playwright test -c apps/docs-app-visual/playwright.config.ts
# or let it serve the app itself
npm run e2e:visual
npm run e2e:visual:update    # re-baseline screenshots
```

Baselines live in `apps/docs-app-visual/src/__screenshots__` and are Linux/bundled-Chromium
specific — run in the same image they were captured in or they diff on font hinting.
`maxDiffPixelRatio: 0.01` absorbs anti-aliasing noise.

Known coverage gaps worth checking by hand after an Angular/Material upgrade (nothing in the suite
would fail): dark theme, responsive/mobile widths, the API/Examples tabs of each demo page,
side-sheet overlay, user-profile menu overlay, Monaco code editor / markdown pages, ECharts pages,
and the _result values_ returned by confirm/prompt dialogs (specs only assert the dialog closes).

## Upgrade dependency audit

```bash
npm run upgrade:audit    # exits 1 while a hard blocker exists; prints "N hard blocker(s): ..."
```

It rewrites `docs/angular-18-upgrade/dependency-audit.{md,json}` through prettier, so a re-run on an
unchanged tree leaves no git diff — a dirty tree after running it means the findings actually
changed.

## Devin Secrets Needed

None. A GitHub token would only remove the api.github.com rate-limit console error; not required.
