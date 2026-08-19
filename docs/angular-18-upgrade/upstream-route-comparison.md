# This migration vs. the route upstream actually took

Covalent upgraded itself through the same majors between April 2023 and January
2025, so every stage in this series can be diffed against a real-world answer to
the same problem. This document records where the two routes agree, where they
disagree, and what each disagreement says about the migration itself.

Upstream stages (`Teradata/covalent`, `main`):

| Stage    | Commit     | Date       | Non-lockfile diff        |
| -------- | ---------- | ---------- | ------------------------ |
| 14 -> 15 | `64ecb564` | 2023-04-14 | 103 files, +1788 / -2284 |
| 15 -> 16 | `8ea0563a` | 2023-08-24 | 59 files, +257 / -424    |
| 16 -> 17 | `c523137d` | 2024-01-03 | 58 files, +211 / -206    |
| 17 -> 18 | `90fe11cd` | 2025-01-10 | 226 files, +4718 / -3661 |

Two facts worth reading off that table before any code comparison. Upstream did
take every major in order, one commit each, with no skipped rung; and each
upgrade landed 6-14 months after the Angular release, which is the normal
industry lag rather than negligence. The cost is also not evenly spread: the
14 -> 15 and 17 -> 18 commits are an order of magnitude larger than the two in
between (17 -> 18 pulled a Storybook/Knapsack overhaul along with it).

## Disagreement 1: when the MDC conversion happens

Upstream converted to MDC **inside the 14 -> 15 commit**: `MatLegacy*` appears
nowhere in their history, and `64ecb564` already adds 169 lines using the MDC
list directives (`matListItemTitle` / `matListItemLine` / ...) and the four
`mat-tab-nav-panel` elements that MDC's tab-nav requires.

This series took the documented bridge instead: 14 -> 15 rewrites imports to the
legacy components (same DOM, same `.mat-*` class names, zero visual diff), and
the MDC conversion happens at 16 -> 17, where Material deletes the legacy
components and leaves no choice.

Neither is wrong, and the end state is the same. The trade is which failures
arrive together:

- **Upstream (big bang at 15):** one commit, but framework/tooling breakage and
  component-DOM breakage are interleaved. A styling regression found afterwards
  cannot be attributed to either cause without bisecting inside the commit.
- **Bridge (MDC at 17):** two extra stages that are each provably inert -- the
  Angular 14 screenshot baselines matched pixel-for-pixel through 15 and 16 --
  so when the baselines finally move at 17, every diff is attributable to MDC
  and nothing else. That attributability is the whole reason to pay for the
  extra stages, and it is worth more the larger the design system is.

The bridge also has a hard expiry: it only exists in Material 15 and 16, so a
project that stops mid-ladder has to finish the MDC work before 17 regardless.

## Disagreement 2: dead MDC-era markup left behind

The big-bang route left latent dead code that still compiles. Upstream's
`dynamic-slider.component.html` on `main` (Angular 20) still carries:

```html
<div
  class="td-dynamic-slider-wrapper mat-form-field mat-form-field-can-float mat-form-field-should-float"
>
  <span class="mat-form-field-label-wrapper">
    <label class="mat-form-field-label mat-primary td-slider-label">
      ...
      <mat-slider
        #slider
        class="td-dynamic-slider"
        thumbLabel
        tickInterval="auto"
        (blur)="_handleBlur()"
      ></mat-slider></label
  ></span>
</div>
```

Every one of those hooks is gone from the framework: `mat-form-field-*` are
Material 14 class names that MDC no longer emits (so the label styling they were
imitating is orphaned), and `thumbLabel` / `tickInterval` are not inputs of the
MDC `MatSlider` -- `grep` over `@angular/material/fesm2022/slider.mjs` at v20
finds only `discrete` and `showTickMarks`. Static attributes that match no input
are silently ignored, so none of this fails a build or a lint run.

This series replaced the borrowed form-field classes with a component-owned
label plus a `_focused` flag, and uses `discrete` with `<input matSliderThumb>`.
The general lesson is the demo-relevant one: **the MDC migration's residue is
invisible to the compiler.** Grepping for `mat-`-prefixed class names and removed
input names after the conversion is a cheap, high-yield cleanup pass, and one no
schematic performs.

## Agreement: independent convergence on the list and tab-nav fixes

Both routes reached identical answers for MDC list content projection
(`matLine` -> `matListItemLine`, first line as `matListItemTitle`,
`matListAvatar` -> `matListItemAvatar`) and for the required
`[tabPanel]` / `<mat-tab-nav-panel>` pairing in the two `content-details`
templates. Where the framework's migration path is genuinely single-track, there
is nothing to decide -- which is a useful counterweight to the disagreements
above.

## Adopted from upstream: how to find the dialog element

MDC's dialog moved the container's DOM, so both routes needed a new way to reach
it. This series read it off the container instance
(`dialogRef._containerInstance._elementRef`), which is timing independent but
private API. Upstream uses `document.getElementById(dialogRef.id)`, which is
public and survives Material refactors, at the cost of only resolving once the
container's host binding has been applied.

Upstream's is better, so `dialog-element.ts` now prefers the `id` lookup and
keeps the container instance purely as a fallback (commit
`refactor(dialogs): resolve the dialog element by id first`). Diffing against a
real maintainer's solution is worth doing for exactly this: it is a correction
no test would ever have produced, because both versions pass.

## Where upstream corrects the dependency audit

The audit flags `skeleton-elements@3.5.0` as a View Engine build whose "newest
version admitting Angular 18" is **none**. Upstream's answer was simply to bump
it: `main` depends on `^4.0.1`, and that build ships partial-Ivy output with no
`.metadata.json` anywhere, so it is consumable on Angular 16+.

The audit's verdict was not wrong about the installed artifact, but its
"none" column is misleading here, and for an instructive reason: this package
declares **no `@angular/*` peer range at all**, so no published version can
satisfy a peer-range query for Angular 18, and "none" really means "this
question does not apply". For that class of package the only sound answer is to
classify the _newest_ version's compiled artifacts, not its peer metadata.
Worth fixing in `tools/ng-upgrade-audit/audit.mjs` before pointing it at a real
repository, since a false "hard dead end" is the most expensive kind of audit
error on a compliance clock.

## The resize-handle stacking defect does not reproduce upstream

The defect this series found by hand at 16 -> 17 -- resize corner handles that
keep their resize cursors but never receive `pointerdown`, because the overlay
pane is a flex container and MDC's dialog container participates in stacking --
was fixed here by stacking the handles one above the container's _computed_
`z-index`. Upstream's `_attachCorners()` on `main` still sets a literal
`z-index: 1`, the value verified insufficient here, so it looked like a live bug
in the shipped library.

It is not. Verified by hand against a clean worktree of `origin/main` (Angular
20.3, Material 20.2): all four corners resize on all three resizable surfaces.
The implementation is structurally identical to ours -- pane `display: flex`,
handles appended to `.cdk-overlay-pane` as siblings of the container, `id` on
`mat-dialog-container` -- and the only difference is the container's stacking
value:

```
Material 17: mat-dialog-container computed z-index = 7     -> handles at 1 are buried
Material 20: mat-dialog-container computed z-index = auto  -> handles at 1 are on top
```

Scanning every loaded stylesheet for a `z-index` declaration on `.mdc-dialog` /
`.mat-mdc-dialog-container` / `.cdk-dialog-container` at Material 20 returns
nothing: `.mdc-dialog { z-index: 7 }` is simply gone. Causation was confirmed
without touching upstream code by assigning `container.style.zIndex = '7'` on the
open upstream dialog -- all four corners went unreachable and a real drag
selected text instead of resizing, the exact original signature -- and clearing
the override restored them.

Two conclusions, both useful beyond this repo:

- The container `z-index` is a **Material-version-specific implementation
  detail**. A hardcoded handle literal is correct for at most one Material
  version by luck; deriving it from the container is correct at 17 and 20 and
  survives a future release reintroducing the rule. Anything reaching into
  another library's internals should be re-measured at _every_ stage of a
  multi-major upgrade, not once.
- No upstream issue is warranted, because nothing is broken at Material 20. The
  only defensible upstream contribution would be a hardening PR replacing the
  literal with the derived value.
