# Angular 14 → 18 upgrade: pre-migration baseline

This directory holds the work that has to exist **before** the first `ng update` runs:
a dependency audit that finds the dead ends, and functional plus visual coverage that
can prove the upgrade did not change behaviour.

## 1. Dependency audit

```bash
npm run upgrade:audit          # regenerates dependency-audit.md / .json
node tools/ng-upgrade-audit/audit.mjs --target 16   # any target major
```

Output: [`dependency-audit.md`](./dependency-audit.md) (review) and
`dependency-audit.json` (CI gate; the script exits non-zero when a hard blocker exists).

The audit does not trust declared metadata, because the two failure modes that matter
are both invisible to peer-range tooling:

- **Angular-aware without an Angular peer range.** A package can ship Angular
  decorators and NgModules while declaring no `@angular/*` peer at all, so
  peer-range checkers report it as unaffected by the upgrade. The audit therefore
  classifies the _installed artifact_: `.metadata.json` files (View Engine),
  `ɵɵngDeclare*` calls (partial Ivy), `ɵɵdefine*` calls (full Ivy).
- **ngcc hides the evidence.** On Angular ≤ 15 the `ngcc` postinstall step rewrites
  View Engine packages into Ivy _in place_ inside `node_modules`, so a scan of the
  installed files makes them look Ivy-compiled. ngcc stamps
  `__processed_by_ivy_ngcc__` into the package manifest, and the audit reads that
  stamp first — it is the only local evidence of what the vendor actually published.

Verdicts and what each one means for planning:

| Verdict                     | Remediation                                                                                                                                                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HARD BLOCKER`              | View Engine build. Angular 16 removed ngcc, so there is no flag or shim: recompile from source, drop the Angular wrapper, isolate the feature, or replace the dependency. Needs a decision in week one, not at the 16 boundary. |
| `View Engine, not imported` | View Engine build that no workspace code imports — only a stylesheet subpath, or nothing at all. Not on the compile path, so it does not gate the upgrade; pin it, and re-decide if the Angular entry point is ever adopted.    |
| `soft blocker`              | Ivy build whose published peer range excludes the target. Relax with npm `overrides` / `patch-package`, or fork. Hours, not quarters.                                                                                           |
| `check support matrix`      | Nx and similar tools version independently of Angular; read their own support matrix and migrate with `nx migrate`. Expect the `@nrwl/*` → `@nx/*` rename.                                                                      |
| `upgrade` / `tooling bump`  | A compatible version is published; bump it.                                                                                                                                                                                     |
| `Angular first-party`       | Moved by `ng update` in lockstep with the framework.                                                                                                                                                                            |

### The planted blocker

`ng-gapi@0.0.94` is a **deliberate demo fixture**, not a Covalent dependency. It stands
in for a vendor-supplied SSO SDK: consumed through a thin wrapper
(`apps/docs-app/src/app/services/enterprise-sso.service.ts`), no published Angular peer
range, last release predates Angular 9, and no newer version to upgrade to. It builds
fine on Angular 14 because ngcc recompiles it, and it is a wall at Angular 16 — which is
the point: the audit finds it on day one instead of the migration discovering it three
majors in. It duly failed the Angular 16 build (`NG6002`) and was resolved by deleting the
Angular wrapper — see [`15-to-16.md`](./15-to-16.md), which keeps the failure on record even
though the dependency is no longer in the tree.

## Stage logs

One document per major, with the breaking changes actually hit and the verification run:
[`14-to-15.md`](./14-to-15.md), [`15-to-16.md`](./15-to-16.md), [`16-to-17.md`](./16-to-17.md),
[`17-to-18.md`](./17-to-18.md).

## 2. Baseline coverage (`apps/docs-app-visual`)

```bash
npm run e2e:visual              # runs specs, serving docs-app automatically
npm run e2e:visual:update       # re-baseline screenshots after triaging diffs
DOCS_APP_URL=http://localhost:4200 npm run e2e:visual   # reuse a running server
```

18 Playwright tests: 11 full-page screenshot baselines over Material-heavy routes, and 7
behavioural flows (dialog lifecycle, reactive-form validation, debounced search, loading
overlay, navigation). Captured green on Angular 14 / Material 14 and re-run after every
major.

Why this shape:

- The Material 15 MDC rewrite keeps the Angular API but changes DOM, `.mat-*` class
  names, density and typography. A green build with a silently restyled UI is the
  expected outcome, so the screenshots — not the compiler — are the detector.
- Conversely the behavioural specs deliberately assert on framework state
  (`ng-invalid`) and rendered text rather than Material's internal classes, so they
  keep testing behaviour instead of failing on every Material rename.
- Third-party calls (the GitHub star widget) are stubbed in the fixture. Real
  migrations must stub SSO and market-data providers the same way, or baselines are
  noise.

Screenshots are rendered by Playwright's bundled Chromium on Linux; capture and compare
in the same image or every diff will be font hinting.
