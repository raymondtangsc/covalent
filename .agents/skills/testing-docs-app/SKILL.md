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

`libs/angular/side-sheet` has its own `CovalentSideSheetContainerComponent`. Historically it exposed only
`_ariaLabelledBy` and bound `@HostBinding('attr.aria-labelledby')` **once at construction** from
`_config.ariaLabelledBy`. `_containerInstance` is _declared_ as Material's `_MatDialogContainerBase` in
`side-sheet-ref.ts`, so directive code that touches Material private APIs (`_ariaLabelledBy`,
`_ariaLabelledByQueue`) type-checks but can be a runtime no-op: `td-side-sheet-title` gets an id, yet the
container's `aria-labelledby` stays `null` (observed broken through Angular 16). Once the container has a real
`_ariaLabelledByQueue` **and** a getter-based host binding, it resolves correctly (verified on Angular 17:
`td-side-sheet-title-0` on the first open, `-1` on the second). Because a broken fix is pixel-identical to a
working one, always **read the attribute value**, on the first _and_ second open — do not judge by screenshot.
Setting `ariaLabelledBy` in the open config is the path that always works. No docs-app demo uses
`td-side-sheet-title`, so to observe this you must temporarily add
`<h2 td-side-sheet-title>...</h2>` to a demo template — use
`apps/.../component-demos/side-sheet/sidesheet.component.html` (the **hero/Overview** demo, selector
`sidesheet-demo`); the files under `.../side-sheet/demos/side-sheet-demo-basic/` only render on the
**Examples** tab, so editing those and looking at Overview silently shows nothing. Revert the edit afterwards.

## MDC migration traps (Angular 17+, Material MDC DOM)

When legacy Material is gone and every component uses MDC DOM/classes, these are the high-yield manual checks;
none of them are covered by the Playwright screenshot suite:

- **Lists**: `matLine`/`matListAvatar`/`matListIcon` became
  `matListItemTitle`/`matListItemLine`/`matListItemAvatar`/`matListItemIcon`. A miss yields collapsed rows or a
  full-width avatar. Check `#/components/user-profile/examples` (the "With list items" menu),
  `#/layouts/{nav-list,card-over,manage-list}`, the `hide-gt-sm` mobile nav list on `#/` at a narrow window, and
  the Icon card on `#/components/loading/examples`. Correct markup shows `mdc-list-item--with-two-lines` and
  `.mdc-list-item__start` on the host. Note MDC secondary lines use `white-space: nowrap`, so a long value (e.g.
  the user-profile email) may legitimately ellipsize at narrower widths — measure `offsetWidth` vs `scrollWidth`
  before calling it a regression.
- **Dialog drag/resize is the most likely real breakage.** `libs/angular/dialogs/.../resizable-draggable-dialog.ts`
  appends four absolutely-positioned 16px corner handles to the overlay pane as **siblings of**
  `mat-dialog-container`. Symptom: toolbar dragging works, corner resizing does nothing (and selects text
  instead). Root cause is stacking, not the resize math.
  - The overlay pane computes to `display: flex`, and **flex items participate in z-index stacking even when
    `position: static`**. Material's `.mdc-dialog` rule sets `z-index: 7` on the dialog container, so the
    container paints above any handle with a _lower_ z-index. A handle `z-index` of `1` is therefore **not
    enough** — it must exceed the container's effective value (7 at Material 17). Verify the number empirically
    rather than assuming: `getComputedStyle(pane.querySelector('mat-dialog-container')).zIndex`.
  - **This container z-index is Material-version-specific, so re-measure it at every upgrade stage.** At Material
    17 the container computes to `7` and buries `z-index: 1` handles; from Material **18** onwards (measured at 18
    and at 20) Angular Material emits no
    `z-index` rule for the dialog container at all, so it computes to `auto` and the upstream `z-index: 1` handles
    work fine (verified on Covalent `main` / Material 20.2.14 — all four corners resize on all three surfaces).
    Consequence: a fix that _derives_ the handle z-index from the container (container + 1) is correct at every
    version, whereas a hardcoded literal is only right for one. Note the reading is ambiguous on its own: handles at
    `1` is both the original defect's signature _and_ the correct `NaN` fallback when the container is `auto`, so
    always read the container value alongside the handles before concluding anything. To scan for the rule instead
    of guessing:
    ```js
    [...document.styleSheets]
      .flatMap((s) => {
        try {
          return [...s.cssRules];
        } catch {
          return [];
        }
      })
      .filter(
        (r) =>
          r.selectorText &&
          /mdc-dialog|mat-mdc-dialog-container/.test(r.selectorText) &&
          r.style.getPropertyValue('z-index')
      );
    ```
    A decisive A/B experiment that needs no code change: with a dialog open, set
    `container.style.zIndex = '7'` to emulate Material 17 — the handles flip to BLOCKED and a corner drag selects
    text — then clear it and watch them become REACHABLE again.
  - Hit-test each corner, and beware a false negative: the bottom-right handle contains an
    `<i class="material-icons">` child, so compare against descendants, not just the handle itself:
    ```js
    const top = document.elementsFromPoint(cx, cy)[0];
    const reachable = top === handle || handle.contains(top);
    ```
    Temporarily setting the handles' `z-index` above the container in the console makes the identical gesture
    resize correctly — a clean way to prove the rest of the implementation is fine.
  - **Verifying a change to how the dialog element is _resolved_** (e.g. moving from
    `dialogRef._containerInstance._elementRef.nativeElement` to `document.getElementById(dialogRef.id)`): with a
    dialog open, assert the two are identity-equal —
    `document.getElementById(dialogRef.id) === dialogRef._containerInstance._elementRef.nativeElement` — which
    distinguishes "the public path works" from "it silently fell back". The derived handle z-index is a free tell
    for _which_ element got resolved: `container + 1` (8 at Material 17) means the container; `1` means
    `parseInt('auto')` → `NaN` fallback; `1001` means the overlay pane was resolved instead. Handles must be
    parented to `.cdk-overlay-pane`, never `.cdk-overlay-container`.
  - Assert the clamps too: `_handleMouseDown()` enforces a **200x200 minimum** and a viewport maximum, and pins
    the opposite edge for topRight/bottomLeft/topLeft, so a big shrink drag should land exactly on `200x200` and
    the rect should stay within `[0, innerWidth] x [0, innerHeight]`.
  - **Raising the handles has a regression risk in the other direction:** `.td-window-dialog-close` sits at the
    far right of the window-dialog toolbar and overlaps the `topRight` handle box by roughly 8x12px. The close
    button's centre stays clickable, but check the button still closes the dialog after any z-index change.
    Test all of: "Draggable resizable window dialog" and "Draggable And Resizable" on
    `#/components/dialogs/examples`, plus the markdown-navigator window (`#/components/markdown-navigator/examples`
    → scroll to the **Service** demo → `Open`), which reuses the same class and fails/passes identically.
- **`mat-tab-nav-bar` now requires `[tabPanel]`** plus a `<mat-tab-nav-panel #tabPanel>`; a missing panel is a
  _runtime_ error, not a compile error, so click Overview/API/Examples on at least two component pages.
- **Form fields**: legacy/standard appearances and `floatLabel="never"` are gone; the search input defaults to
  MDC `fill`. Verify the grey filled background plus that the clear (`cancel`) suffix icon appears on input and
  both empties the field and hides itself.
- **Slider** is now `<mat-slider discrete><input matSliderThumb>`. Drag with `left_mouse_down` → move → screenshot
  _while still held_ to catch the value bubble, then release; also click the thumb and press `Right`. The focus
  highlight moved off Material's `.mat-focused` onto the app's own `.td-dynamic-slider-focused`.
- **Trailing icons** use `<mat-icon iconPositionEnd>`; zoom in to confirm the icon renders _after_ the label
  (toolbar version selector, home "Get Started").

## ECharts input-binding checks

`libs/angular-echarts/{treemap,wordcloud}` use `declare data?: ...` for inherited `@Input()`s under TS 5.1.
`declare` keeps the base class's input registration, but a mistake there silently drops bindings, so always
confirm visually that treemap boxes carry labels from the bound data and the wordcloud renders words —
a blank chart host is the failure signature.

## Devin Secrets Needed

None. A GitHub token is optional, only to suppress the expected `api.github.com` rate-limit console error.
