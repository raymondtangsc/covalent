#!/usr/bin/env node
/**
 * Angular upgrade dependency audit.
 *
 * For every dependency of the workspace, answers the three questions that decide
 * whether an Angular major upgrade is feasible:
 *
 *   1. Is the package Angular-aware at all? (declares an @angular/* peer or dep)
 *   2. How was the installed build compiled — View Engine, partial Ivy, or full Ivy?
 *      View Engine packages are a hard wall: Angular 16 removed ngcc, so they cannot
 *      be consumed by Angular >= 16 at all.
 *   3. Does a published version exist whose @angular/core peer range admits the
 *      target Angular major? If not, the package needs a patch/fork/replacement.
 *
 * Usage: node tools/ng-upgrade-audit/audit.mjs [--target 18] [--json out.json] [--markdown out.md]
 */
import {
  readFileSync,
  writeFileSync,
  existsSync,
  readdirSync,
  statSync,
} from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';
import semver from 'semver';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REGISTRY = process.env.NPM_REGISTRY ?? 'https://registry.npmjs.org';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};

const targetMajor = Number(flag('target', '18'));
const jsonOut = flag('json', null);
const markdownOut = flag('markdown', null);
const concurrency = Number(flag('concurrency', '12'));

// A concrete version is needed to test peer ranges: ranges like ">=18.0.0-0" and
// "^18.0.0" must both be satisfied, so use a stable release of the target major.
const TARGET_VERSION = `${targetMajor}.0.0`;

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

const rootPkg = readJson(join(ROOT, 'package.json'));
const declared = { ...rootPkg.dependencies, ...rootPkg.devDependencies };

/** Angular packages themselves are upgraded by ng update, not audited as blockers. */
const isAngularOwn = (name) =>
  name.startsWith('@angular/') || name.startsWith('@angular-devkit/');

/**
 * Build-time tooling that tracks the Angular major but ships no Angular runtime
 * code, so it can never be a View Engine blocker — only a version bump.
 */
const TOOLING_PREFIXES = [
  '@angular-eslint/',
  '@schematics/',
  '@angular-builders/',
];
const isTooling = (name) =>
  TOOLING_PREFIXES.some((prefix) => name.startsWith(prefix)) ||
  name === 'ng-packagr';

/**
 * Nx versions independently of Angular and declares no @angular/* peer, so its support
 * for an Angular major has to be read from the Nx support matrix rather than inferred.
 */
const isIndependentTooling = (name) =>
  name.startsWith('@nrwl/') || name.startsWith('@nx/');

const ANGULAR_PEER_RE = /^@angular(-devkit|-eslint)?\//;

/**
 * Classify the compilation format of an installed package.
 * View Engine builds ship *.metadata.json next to their entry points; partial-Ivy
 * builds contain ɵɵngDeclare* calls; full-Ivy (or app-compiled) builds contain
 * ɵɵdefine* calls.
 *
 * Order matters: on Angular <= 15 the `ngcc` postinstall step rewrites View Engine
 * packages inside node_modules into Ivy in place, which makes them look full-Ivy.
 * ngcc stamps `__processed_by_ivy_ngcc__` into the package manifest, and that stamp is
 * the only reliable evidence of what the *published* artifact was — so it wins.
 */
function classifyCompilation(pkgDir) {
  if (!existsSync(pkgDir)) return 'not-installed';

  const manifestPath = join(pkgDir, 'package.json');
  if (existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
      if (manifest['__processed_by_ivy_ngcc__'])
        return 'view-engine-ngcc-processed';
    } catch {
      // Unparseable manifest: fall through to artifact inspection.
    }
  }

  let sawMetadata = false;
  let sawPartial = false;
  let sawFullIvy = false;
  let sawAngularImport = false;
  let inspected = 0;

  const walk = (dir, depth) => {
    if (depth > 4 || inspected > 400) return;
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name.startsWith('.'))
          continue;
        walk(path, depth + 1);
        continue;
      }
      if (entry.name.endsWith('.metadata.json')) {
        sawMetadata = true;
        continue;
      }
      if (!/\.(m?js)$/.test(entry.name)) continue;
      // Only bundles are worth scanning; skip anything huge.
      try {
        if (statSync(path).size > 8 * 1024 * 1024) continue;
      } catch {
        continue;
      }
      inspected += 1;
      const source = readFileSync(path, 'utf8');
      if (source.includes('ngDeclare')) sawPartial = true;
      if (/ɵɵdefine(Component|Directive|NgModule|Injectable|Pipe)/.test(source))
        sawFullIvy = true;
      if (/from ['"]@angular\/(core|common|router|forms)['"]/.test(source))
        sawAngularImport = true;
    }
  };

  walk(pkgDir, 0);

  if (sawPartial) return 'partial-ivy';
  if (sawFullIvy) return 'full-ivy';
  if (sawMetadata) return 'view-engine';
  if (sawAngularImport) return 'angular-source-no-compiled-output';
  return 'no-angular-output';
}

const SOURCE_DIRS = ['apps', 'libs', 'tools'];
const SOURCE_FILE_RE = /\.(m?[jt]sx?|html|s?css)$/;
const SPECIFIER_RE =
  /(?:from\s*|import\s*|require\(\s*|@use\s*|@import\s*)['"]([^'"]+)['"]/g;
const STYLE_SPECIFIER_RE = /\.(s?css|sass)$/;

/**
 * Every bare module specifier imported by workspace source, split by whether the import
 * pulls in code or only a stylesheet. A multi-framework package can ship a View Engine
 * Angular entry point while the workspace only ever consumes its CSS, in which case the
 * Angular build never sees it.
 */
function collectWorkspaceSpecifiers() {
  const code = new Set();
  const style = new Set();

  const walk = (dir) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name.startsWith('.'))
          continue;
        walk(path);
        continue;
      }
      if (!SOURCE_FILE_RE.test(entry.name)) continue;
      const source = readFileSync(path, 'utf8');
      for (const match of source.matchAll(SPECIFIER_RE)) {
        const specifier = match[1];
        if (specifier.startsWith('.') || specifier.startsWith('/')) continue;
        const bare = specifier.replace(/^~/, '');
        (STYLE_SPECIFIER_RE.test(bare) ? style : code).add(bare);
      }
    }
  };

  for (const dir of SOURCE_DIRS) walk(join(ROOT, dir));
  return { code, style };
}

const workspaceSpecifiers = collectWorkspaceSpecifiers();

const importsPackage = (set, name) => {
  for (const specifier of set) {
    if (specifier === name || specifier.startsWith(`${name}/`)) return true;
  }
  return false;
};

/**
 * How the workspace consumes the package: 'code' (imported by TS/JS, so the Angular
 * compiler sees it), 'style-only' (only a stylesheet subpath is imported) or 'unused'
 * (declared in package.json but imported nowhere in workspace source).
 */
function classifyUsage(name) {
  if (importsPackage(workspaceSpecifiers.code, name)) return 'code';
  if (importsPackage(workspaceSpecifiers.style, name)) return 'style-only';
  return 'unused';
}

/** True when the installed artifact contains Angular runtime code, whatever it declares. */
const ANGULAR_ARTIFACT = new Set([
  'partial-ivy',
  'full-ivy',
  'view-engine',
  'view-engine-ngcc-processed',
  'angular-source-no-compiled-output',
]);

async function fetchPackument(name) {
  const url = `${REGISTRY}/${name.replace('/', '%2F')}`;
  const res = await fetch(url, {
    headers: { accept: 'application/vnd.npm.install-v1+json' },
  });
  if (!res.ok) throw new Error(`registry ${res.status} for ${name}`);
  return res.json();
}

function angularPeerRange(versionManifest) {
  const peers = {
    ...versionManifest.peerDependencies,
    ...versionManifest.dependencies,
  };
  for (const [dep, range] of Object.entries(peers)) {
    if (dep === '@angular/core') return range;
  }
  for (const [dep, range] of Object.entries(peers)) {
    if (ANGULAR_PEER_RE.test(dep)) return range;
  }
  return null;
}

/** Placeholder ranges (Covalent stamps 0.0.0-NG at publish time) are not real ranges. */
const isPlaceholderRange = (range) => !!range && !semver.validRange(range);

function admitsTarget(range) {
  if (!range) return true;
  if (isPlaceholderRange(range)) return null;
  return semver.satisfies(TARGET_VERSION, range, { includePrerelease: true });
}

async function auditPackage(name, declaredRange) {
  const installedDir = join(ROOT, 'node_modules', ...name.split('/'));
  const installed = existsSync(join(installedDir, 'package.json'))
    ? readJson(join(installedDir, 'package.json'))
    : null;

  const installedAngularPeer = installed ? angularPeerRange(installed) : null;

  // Declared metadata is not trustworthy: packages exist that ship Angular runtime code
  // while declaring no @angular/* peer at all, so peer-range tools report them as safe.
  // Classify the installed artifact and let that override the declaration.
  const compilation = installed
    ? classifyCompilation(installedDir)
    : 'not-installed';

  const angularAware =
    Boolean(installedAngularPeer) ||
    ANGULAR_ARTIFACT.has(compilation) ||
    isAngularOwn(name) ||
    isTooling(name) ||
    isIndependentTooling(name);

  const record = {
    name,
    declaredRange,
    installedVersion: installed?.version ?? null,
    angularAware,
    angularPeerRange: installedAngularPeer,
    compilation,
    usage: classifyUsage(name),
    latestVersion: null,
    compatibleVersion: null,
    compatibleVersionPeerRange: null,
    verdict: null,
    notes: [],
  };

  if (!angularAware) {
    record.verdict = 'not-angular-aware';
    record.notes.push(
      'No @angular/* peer or runtime dependency; Angular major is irrelevant.'
    );
    return record;
  }

  if (
    !installedAngularPeer &&
    ANGULAR_ARTIFACT.has(compilation) &&
    !isAngularOwn(name)
  ) {
    record.notes.push(
      'Ships Angular runtime code but declares no @angular/* peer range, so peer-range tooling reports it as unaffected.'
    );
  }

  let packument;
  try {
    packument = await fetchPackument(name);
  } catch (error) {
    record.verdict = 'unknown';
    record.notes.push(`Could not reach registry: ${error.message}`);
    return record;
  }

  const versions = Object.keys(packument.versions ?? {})
    .filter((v) => semver.valid(v) && !semver.prerelease(v))
    .sort(semver.rcompare);

  record.latestVersion = versions[0] ?? null;

  if (isIndependentTooling(name)) {
    record.verdict = 'tooling-matrix';
    record.notes.push(
      `Nx majors track Angular loosely and declare no @angular/* peer: pick the Nx release supporting Angular ${targetMajor}, migrate with \`nx migrate\`, and expect the @nrwl/* -> @nx/* rename.`
    );
    return record;
  }

  // Angular's own packages and its build tooling are versioned in lockstep with the
  // framework, so the answer is simply "the newest release of the target major".
  const lockstep = isAngularOwn(name) || isTooling(name);

  if (lockstep) {
    // Peer ranges inside the framework are exact (@angular/common@18.2.14 peers on
    // @angular/core@18.2.14), so testing them against a synthetic target version is
    // meaningless: the newest release of the target major is the answer.
    const newestOfTarget =
      versions.find((v) => semver.major(v) === targetMajor) ?? null;
    record.compatibleVersion = newestOfTarget;
    record.compatibleVersionPeerRange = newestOfTarget
      ? angularPeerRange(packument.versions[newestOfTarget])
      : null;
  } else {
    for (const version of versions) {
      const range = angularPeerRange(packument.versions[version]);
      if (admitsTarget(range) === true) {
        record.compatibleVersion = version;
        record.compatibleVersionPeerRange = range;
        break;
      }
    }
  }

  if (isAngularOwn(name)) {
    record.verdict = record.compatibleVersion
      ? 'angular-first-party'
      : 'unknown';
    return record;
  }

  if (isTooling(name)) {
    record.verdict = record.compatibleVersion
      ? 'tooling-bump'
      : 'needs-manual-review';
    if (record.compatibleVersion) {
      record.notes.push(
        `Build-time tooling: bump to ${record.compatibleVersion} alongside the framework.`
      );
    } else {
      record.notes.push(
        `No ${targetMajor}.x release of this tooling package; find the release that supports Angular ${targetMajor} or replace it.`
      );
    }
    return record;
  }

  if (
    record.compilation === 'view-engine' ||
    record.compilation === 'view-engine-ngcc-processed'
  ) {
    record.verdict =
      record.usage === 'code' ? 'hard-blocker' : 'hard-blocker-dormant';
    // A View Engine package with no Angular peer range "admits" every version on paper;
    // the artifact format overrides that, so report no compatible version.
    record.compatibleVersion = null;
    record.compatibleVersionPeerRange = null;
    record.notes.push(
      record.compilation === 'view-engine-ngcc-processed'
        ? 'Published as View Engine and only usable here because ngcc recompiled it in node_modules (`__processed_by_ivy_ngcc__`). Angular 16 removed ngcc, so this cannot be consumed by Angular >= 16 without recompiling from source.'
        : 'Installed build is View Engine. Angular 16 removed ngcc, so this cannot be consumed by Angular >= 16 without recompiling from source.'
    );
    if (record.verdict === 'hard-blocker-dormant') {
      record.notes.push(
        record.usage === 'style-only'
          ? 'Workspace source only imports a stylesheet subpath of this package, never its Angular entry point, so the Angular compiler never sees the View Engine build: not a blocker while that stays true. Pin it, and fail the build if an Angular import is ever added.'
          : 'Declared in package.json but imported nowhere in workspace source, so the View Engine build is never compiled: remove the dependency rather than resolving it.'
      );
      return record;
    }
    record.notes.push(
      `Latest published version is ${record.latestVersion}; escalate to the vendor, check whether the Angular wrapper can be dropped for the plain JS core, fork/recompile if source rights exist, isolate the feature, or replace the dependency.`
    );
    return record;
  }

  if (record.compatibleVersion) {
    const needsBump =
      record.installedVersion &&
      semver.gt(record.compatibleVersion, record.installedVersion);
    record.verdict = needsBump ? 'upgrade' : 'compatible';
    if (needsBump) {
      record.notes.push(
        `Bump to ${record.compatibleVersion} (peer ${
          record.compatibleVersionPeerRange ?? 'unconstrained'
        }).`
      );
    }
    return record;
  }

  // No published version admits the target. Distinguish a stale peer range on an
  // Ivy build (soft — overrides/patch-package) from a genuine incompatibility.
  if (
    record.compilation === 'partial-ivy' ||
    record.compilation === 'full-ivy'
  ) {
    record.verdict = 'soft-blocker';
    record.notes.push(
      `Latest published version ${record.latestVersion} still declares an Angular peer range that excludes ${targetMajor}, but the build is Ivy-compatible: relax with npm overrides / patch-package, or fork.`
    );
    return record;
  }

  record.verdict = 'needs-manual-review';
  record.notes.push(
    `Compilation format could not be determined (${record.compilation}); inspect the published artifact directly.`
  );
  return record;
}

async function mapLimit(items, limit, fn) {
  const results = [];
  let cursor = 0;
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (cursor < items.length) {
        const index = cursor++;
        results[index] = await fn(items[index]);
      }
    }
  );
  await Promise.all(workers);
  return results;
}

const VERDICT_ORDER = [
  'hard-blocker',
  'hard-blocker-dormant',
  'soft-blocker',
  'needs-manual-review',
  'unknown',
  'tooling-matrix',
  'upgrade',
  'tooling-bump',
  'compatible',
  'angular-first-party',
  'not-angular-aware',
];

const VERDICT_LABEL = {
  'hard-blocker': 'HARD BLOCKER',
  'hard-blocker-dormant': 'View Engine, not imported',
  'soft-blocker': 'soft blocker',
  'needs-manual-review': 'manual review',
  unknown: 'unknown',
  'tooling-matrix': 'check support matrix',
  upgrade: 'upgrade',
  'tooling-bump': 'tooling bump',
  compatible: 'compatible',
  'angular-first-party': 'Angular first-party',
  'not-angular-aware': 'not Angular-aware',
};

function toMarkdown(records) {
  const angular = records.filter((r) => r.angularAware);
  const byVerdict = (verdict) => angular.filter((r) => r.verdict === verdict);
  const count = (verdict) => byVerdict(verdict).length;

  const lines = [];
  lines.push(`# Angular ${targetMajor} dependency audit`);
  lines.push('');
  lines.push(
    `Generated by \`tools/ng-upgrade-audit/audit.mjs\` against the installed dependency tree. ` +
      `Angular-aware packages: **${angular.length}** of ${records.length} declared dependencies.`
  );
  lines.push('');
  lines.push('| Verdict | Count | Meaning |');
  lines.push('| --- | --- | --- |');
  lines.push(
    `| HARD BLOCKER | ${count(
      'hard-blocker'
    )} | View Engine build; impossible on Angular >= 16 without source access |`
  );
  lines.push(
    `| View Engine, not imported | ${count(
      'hard-blocker-dormant'
    )} | View Engine build, but no workspace code imports it; blocked only if adopted |`
  );
  lines.push(
    `| soft blocker | ${count(
      'soft-blocker'
    )} | Ivy-compatible but peer range excludes target; needs overrides/patch/fork |`
  );
  lines.push(
    `| check support matrix | ${count(
      'tooling-matrix'
    )} | Versions independently of Angular; support must be read from its own matrix |`
  );
  lines.push(
    `| upgrade | ${count(
      'upgrade'
    )} | Compatible version published; bump required |`
  );
  lines.push(
    `| tooling bump | ${count(
      'tooling-bump'
    )} | Build-time tooling pinned to the Angular major; bump in lockstep |`
  );
  lines.push(
    `| compatible | ${count(
      'compatible'
    )} | Installed version already admits the target |`
  );
  lines.push(
    `| Angular first-party | ${count(
      'angular-first-party'
    )} | Moved by \`ng update\` as part of the framework |`
  );
  lines.push(
    `| manual review | ${count(
      'needs-manual-review'
    )} | Artifact format undetermined; inspect by hand |`
  );
  lines.push(`| unknown | ${count('unknown')} | Registry lookup failed |`);
  lines.push('');
  lines.push('## Angular-aware dependencies');
  lines.push('');
  lines.push(
    '| Package | Installed | Angular peer (installed) | Compilation | Newest version admitting Angular ' +
      targetMajor +
      ' | Verdict | Notes |'
  );
  lines.push('| --- | --- | --- | --- | --- | --- | --- |');

  const sorted = [...angular].sort(
    (a, b) =>
      VERDICT_ORDER.indexOf(a.verdict) - VERDICT_ORDER.indexOf(b.verdict) ||
      a.name.localeCompare(b.name)
  );

  for (const r of sorted) {
    lines.push(
      `| \`${r.name}\` | ${r.installedVersion ?? '—'} | ${
        r.angularPeerRange ? `\`${r.angularPeerRange}\`` : '—'
      } | ${
        r.verdict === 'tooling-bump' || r.verdict === 'tooling-matrix'
          ? 'n/a (build tooling)'
          : r.compilation ?? '—'
      } | ${r.compatibleVersion ?? '**none**'} | ${
        VERDICT_LABEL[r.verdict]
      } | ${r.notes.join(' ') || ''} |`
    );
  }

  lines.push('');
  lines.push('## Not Angular-aware');
  lines.push('');
  lines.push(
    'These declare no `@angular/*` peer or runtime dependency, so the Angular major does not constrain them ' +
      '(they may still need bumps for Node/TypeScript reasons):'
  );
  lines.push('');
  lines.push(
    records
      .filter((r) => !r.angularAware)
      .map((r) => `\`${r.name}\``)
      .join(', ')
  );
  lines.push('');
  return lines.join('\n');
}

const names = Object.keys(declared).sort();
const records = await mapLimit(names, concurrency, (name) =>
  auditPackage(name, declared[name])
);

/**
 * Write generated output through the workspace prettier config, so re-running the
 * audit produces a diff only when the findings changed rather than on whitespace.
 */
function writeFormatted(relativePath, contents) {
  const path = resolve(ROOT, relativePath);
  const options = prettier.resolveConfig.sync(path) ?? {};
  writeFileSync(
    path,
    prettier.format(contents, { ...options, filepath: path })
  );
  console.error(`wrote ${relativePath}`);
}

const markdown = toMarkdown(records);

if (markdownOut) {
  writeFormatted(markdownOut, markdown);
} else {
  console.log(markdown);
}

if (jsonOut) {
  writeFormatted(
    jsonOut,
    JSON.stringify({ targetMajor, generatedFrom: rootPkg.version, records })
  );
}

// Non-zero exit so CI can gate on "no dependency is a View Engine dead end".
const hard = records.filter((r) => r.verdict === 'hard-blocker');
if (hard.length) {
  console.error(
    `\n${hard.length} hard blocker(s): ${hard.map((r) => r.name).join(', ')}`
  );
  process.exitCode = 1;
}
