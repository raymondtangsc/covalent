---
name: testing-docs-app
description: How to run, browse and visually test the Covalent docs-app locally (Angular 14 baseline through Angular 16+), including the Playwright visual/flow suite, the upgrade dependency audit, and the known traps when validating an Angular/Material major upgrade.
---

# Testing the Covalent docs-app

## Serve it

```bash
source ~/.nvm/nvm.sh && nvm use 18       # Node 18 is required
cd /home/ubuntu/demo/cov14
npm install --legacy-peer-deps            # only if node_modules is missing/stale
npx nx serve docs-app --port=4200         # ~90s to compile; watch the log
```

- If `nx serve` dies with `node_modules/.cache/nx/d/server-process.json: Unexpected end of JSON input`
  (typical after a machine/process restart), run `rm -f node_modules/.cache/nx/d/server-process.json` and retry.
- If it says `Port 4200 is already in use`, an older serve is probably still alive; check
  `ps aux | grep "nx serve"` and `curl -s -o /dev/null -w '%{http_code}' http://localhost:4200/` before killing
  anything — the already-running server is usually fine to reuse.
- `Nx Cloud ... Invalid Credentials (CI Access Token)` in the serve log is harmless locally.

## Routing

The app uses **hash routing**: `http://localhost:4200/#/components/<name>`, `#/echarts/<name>`.
Plain `/components/x` silently falls back to home — that is upstream behaviour, not a regression.
Demo tabs are separate routes: `#/components/<name>/overview | /api | /examples`.

## Expected console noise (do NOT report as failures)

- `api.github.com ... 403 API rate limit exceeded` (toolbar star count; a GitHub token would silence it).
- Monaco editor font 403.
- `Warning: The animation trigger "searchState" ... display`.
- Angular HTML sanitizer warnings on markdown pages.
- `highlight.js` 10.7 deprecation, `[ECharts] DEPRECATED ...` (ECharts 4).
- Angular 16+ only: `NG0912: Component ID generation collision detected` for the two
  `MarkdownNavigatorDemoFooter*ExampleComponent`s. Dev-mode warning, benign.
- `[webpack-dev-server] Event` errors appear whenever the dev server restarts/recompiles.

Real failures to watch for: `NullInjectorError`, `R3InjectorError`, `NG6002`, template stack traces,
`gapi is not defined`.

## Playwright visual/flow suite

```bash
DOCS_APP_URL=http://localhost:4200 npx playwright test -c apps/docs-app-visual/playwright.config.ts
# or npm run e2e:visual (starts its own server)
```

11 full-page screenshot baselines + 7 behavioural flows = **18 tests**. Chromium/Linux full-page shots at
`maxDiffPixelRatio: 0.01`; they depend on the fixture's `api.github.com` stub and a `document.fonts.ready` +
500ms settle. Stable across repeated runs in this environment. The baselines were generated on Angular 14 and
still match pixel-for-pixel on Material 15 and 16 **legacy** bridges — that makes them the single best
objective check that a Material major upgrade did not silently unstyle the UI.

## Upgrade dependency audit

```bash
npm run upgrade:audit    # writes docs/angular-18-upgrade/dependency-audit.{md,json}
```

- Exits **1** while a hard blocker exists. On Angular 14/15 that was `ng-gapi` (planted View Engine SDK).
- On Angular 16 `ng-gapi` is gone, so it exits **0** with `0` hard blockers and `1` "View Engine, not imported"
  (`skeleton-elements@3.5.0`).
- It rewrites tracked files, and the counts change per Angular version, so `git checkout -- docs/` after running
  it unless you intend to commit the regenerated report.

## Theming checks (the "green build, unthemed UI" trap)

Correct theming looks like: slate/grey toolbar, orange hero artwork, Covalent teal accents
(`rgb(0,178,177)` computed on primary buttons/spinners), Roboto typography. Default indigo/pink or
unstyled Material means the Sass theme layer did not resolve.

- Theme variants are only reachable via `localStorage.setItem('theme','theme-dark'|'theme-alt'|'theme-docs')`
  - reload — the toolbar Dark/Light buttons are commented out upstream.
- Known, accepted docs-app dark-theme defects (do not report as upgrade regressions): content pane keeps
  `bgc-white-4` white while the dark theme makes the `<h1>` white (invisible heading), and CDK overlays stay
  light because the theme class sits on `td-layout` rather than `body`.
- Compiling the prebuilt themes with the raw sass CLI needs the nested Material path:
  ```bash
  npx sass --no-source-map \
    --load-path=node_modules/@angular/material/node_modules --load-path=node_modules \
    libs/angular/theming/prebuilt/indigo-pink.scss /tmp/out.css
  ```
  (hoisted `node_modules/@material/*` may be a stale major). `nx run angular:build-scss` fails on Nx 15+
  because that target in `libs/angular/project.json` still uses the legacy `"builder"` key, so nothing in the
  repo actually compiles those files — verify them manually on every Material bump.

## Surfaces worth exercising manually (not covered by the suite)

API/Examples tabs, side-sheet overlay (incl. the Multi example which stacks two containers), user-profile menu
overlay, Monaco code editor (`#/components/code-editor` — typing propagates to the "Editor Output" pane),
markdown / flavored-markdown, ECharts `#/echarts/bar` (change the Chart Theme select and watch the restyle),
`#/echarts/treemap` (click a box to drill down), `#/echarts/wordcloud`, mobile viewport, theme variants.

Dialog **return values** (confirm/prompt) are not rendered anywhere by the demos, so they cannot be verified
by eye — say so rather than implying they were checked. The dynamic-forms invalid state renders `mat-error`
with **no visible message text** (red label/underline only) — also upstream, not a regression.

## Side-sheet accessible name

`libs/angular/side-sheet` has its own `CovalentSideSheetContainerComponent` which exposes only
`_ariaLabelledBy` and binds `@HostBinding('attr.aria-labelledby')` **once at construction** from
`_config.ariaLabelledBy`. `_containerInstance` is _declared_ as Material's `_MatDialogContainerBase` in
`side-sheet-ref.ts`, so directive code that touches Material private APIs (`_ariaLabelledBy`,
`_ariaLabelledByQueue`) type-checks but is a runtime no-op: `td-side-sheet-title` gets an id, yet the
container's `aria-labelledby` stays `null`. Setting `ariaLabelledBy` in the open config is the path that
actually works. No docs-app demo uses `td-side-sheet-title`, so to observe this you must temporarily add
`<h2 td-side-sheet-title>...</h2>` to a demo template — use
`apps/.../component-demos/side-sheet/sidesheet.component.html` (the **hero/Overview** demo, selector
`sidesheet-demo`); the files under `.../side-sheet/demos/side-sheet-demo-basic/` only render on the
**Examples** tab, so editing those and looking at Overview silently shows nothing. Revert the edit afterwards.

## ECharts input-binding checks

`libs/angular-echarts/{treemap,wordcloud}` use `declare data?: ...` for inherited `@Input()`s under TS 5.1.
`declare` keeps the base class's input registration, but a mistake there silently drops bindings, so always
confirm visually that treemap boxes carry labels from the bound data and the wordcloud renders words —
a blank chart host is the failure signature.

## Devin Secrets Needed

None. A GitHub token is optional, only to suppress the expected `api.github.com` rate-limit console error.
