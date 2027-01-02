/**
 * F03 — Web app package, tsconfig and dependency contract (REQ-F03-1, DR-06,
 * DR-09, phase plan §Root scripts / §Web contract).
 *
 * Run: node --test --test-concurrency=1 tests/f03/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { readJson, readText, repoRoot, webDir } from './helpers.mjs';

const webPkg = readJson(path.join(webDir, 'package.json'));
const apiPkg = readJson(path.join(repoRoot, 'apps/api/package.json'));
const rootPkg = readJson(path.join(repoRoot, 'package.json'));

/**
 * Phase 06 QA-only re-pin (pre-authorized, DR-74 §A / DR-76 item 2, exact and
 * additive): the activity-import phase adds the two internal workspace links
 * and the two MIT parser libraries to `apps/web` runtime dependencies. Nothing
 * is removed, skipped or loosened — every name below is required, so the pin
 * is strictly stronger than the pre-Phase-06 allowlist.
 */
const DR74_RUNTIME = [
  '@coach/shared',
  '@coach/storage',
  'fast-xml-parser',
  'fit-file-parser',
  'motion',
  // Phase 09 F01 QA-only re-pin (DR-108 A / DR-111 C, pre-authorized, exact and
  // additive): the three Phase 09 workspace links are declared runtime
  // dependencies, each `workspace:*`, no external package.
  '@coach/fitness',
  '@coach/planner',
  '@coach/coach-engine',
];
/** DR-74 + Phase 09 links: the only entries allowed to use a local protocol. */
const DR74_WORKSPACE_LINKS = [
  '@coach/shared',
  '@coach/storage',
  '@coach/fitness',
  '@coach/planner',
  '@coach/coach-engine',
];

const REQUIRED_RUNTIME = ['react', 'react-dom', 'react-router-dom', ...DR74_RUNTIME];
/** DR-06 web allowlist plus DR-09 dev additions; `zod` arrives in F04. */
const ALLOWED_RUNTIME = [...REQUIRED_RUNTIME, 'zod'];
const REQUIRED_DEV = [
  '@tailwindcss/vite',
  '@testing-library/react',
  '@types/react',
  '@types/react-dom',
  '@vitejs/plugin-react',
  'jsdom',
  'tailwindcss',
  'vite',
  'vitest',
  'wrangler',
];
const ALLOWED_DEV = [...REQUIRED_DEV, 'vite-plugin-pwa'];
/** Explicitly not allowed by DR-09 for apps/web. */
const FORBIDDEN_ANY_SECTION = [
  'typescript',
  '@types/node',
  '@types/react-router-dom',
  '@types/jsdom',
  '@testing-library/jest-dom',
];
const ALLOWED_TYPE_PACKAGES = ['@types/react', '@types/react-dom'];

function installedVersion(packageName) {
  const manifest = readJson(path.join(webDir, 'node_modules', packageName, 'package.json'));
  return manifest.version;
}

function majorOf(version) {
  return Number(String(version).split('.')[0]);
}

describe('F03 apps/web package contract (REQ-F03-1)', () => {
  it('is the @coach/web private ESM package', () => {
    assert.equal(webPkg.name, '@coach/web');
    assert.equal(webPkg.private, true);
    assert.equal(webPkg.type, 'module');
  });

  it('defines the contract scripts', () => {
    assert.equal(webPkg.scripts?.dev, 'vite');
    assert.equal(webPkg.scripts?.build, 'vite build');
    assert.equal(webPkg.scripts?.preview, 'vite preview');
    assert.equal(webPkg.scripts?.typecheck, 'tsc --noEmit');
    assert.equal(webPkg.scripts?.deploy, 'wrangler pages deploy dist');
  });

  it('root deploy:web / build / test scripts stay as the plan wrote them', () => {
    assert.equal(rootPkg.scripts['deploy:web'], 'pnpm --filter @coach/web deploy');
    assert.equal(rootPkg.scripts.build, 'pnpm -r --if-present run build');
    assert.equal(rootPkg.scripts.test, 'vitest run');
    assert.equal(rootPkg.scripts.typecheck, 'pnpm -r run typecheck');
  });

  it('apps/web/tsconfig.json extends the base config with react-jsx and stays strict', () => {
    const tsconfig = readJson(path.join(webDir, 'tsconfig.json'));
    assert.equal(tsconfig.extends, '../../tsconfig.base.json');
    assert.equal(tsconfig.compilerOptions?.jsx, 'react-jsx');
    assert.notEqual(tsconfig.compilerOptions?.noEmit, false);
    const text = readText(path.join(webDir, 'tsconfig.json'));
    assert.equal(/"strict"\s*:\s*false/.test(text), false);
    assert.equal(
      /@types\/(node|react-router-dom|jsdom)/.test(text),
      false,
      'tsconfig must not reference forbidden @types packages',
    );
    const baseText = readText(path.join(repoRoot, 'tsconfig.base.json'));
    assert.match(baseText, /"strict"\s*:\s*true/);
  });
});

describe('F03 dependency contract — DR-06 + DR-09', () => {
  const runtimeDeps = Object.keys(webPkg.dependencies ?? {}).sort();
  const devDeps = Object.keys(webPkg.devDependencies ?? {}).sort();

  it('runtime dependencies are the DR-06 web runtime allowlist', () => {
    for (const required of REQUIRED_RUNTIME) {
      assert.ok(runtimeDeps.includes(required), `missing runtime dependency ${required}`);
    }
    for (const dependency of runtimeDeps) {
      assert.ok(
        ALLOWED_RUNTIME.includes(dependency),
        `runtime dependency "${dependency}" is outside the DR-06/DR-09 allowlist`,
      );
    }
  });

  it('dev dependencies are inside the DR-06 + DR-09 dev allowlist and include required tooling', () => {
    for (const required of REQUIRED_DEV) {
      assert.ok(devDeps.includes(required), `missing devDependency ${required}`);
    }
    for (const dependency of devDeps) {
      assert.ok(
        ALLOWED_DEV.includes(dependency),
        `devDependency "${dependency}" is outside the DR-06/DR-09 allowlist`,
      );
    }
  });

  it('DR-09: no typescript, @types/node, @types/react-router-dom, @types/jsdom or jest-dom', () => {
    const all = [
      ...Object.keys(webPkg.dependencies ?? {}),
      ...Object.keys(webPkg.devDependencies ?? {}),
    ];
    for (const dependency of FORBIDDEN_ANY_SECTION) {
      assert.equal(all.includes(dependency), false, `DR-09 forbids "${dependency}" in apps/web`);
    }
    const typePackages = all.filter((dependency) => dependency.startsWith('@types/'));
    for (const typePackage of typePackages) {
      assert.ok(
        ALLOWED_TYPE_PACKAGES.includes(typePackage),
        `DR-09 approves only @types/react and @types/react-dom, found "${typePackage}"`,
      );
    }
  });

  it('DR-09: @types/react and @types/react-dom use major 19 matching react 19.x', () => {
    const reactMajor = majorOf(installedVersion('react'));
    assert.equal(reactMajor, 19, 'react must stay on major 19');
    for (const typePackage of ALLOWED_TYPE_PACKAGES) {
      const range = webPkg.devDependencies?.[typePackage] ?? '';
      assert.match(range, /^\^19\./, `${typePackage} range must be ^19.x, got "${range}"`);
      assert.equal(
        majorOf(installedVersion(typePackage)),
        19,
        `installed ${typePackage} must be major 19`,
      );
    }
  });

  it('DR-09: wrangler is a devDependency with the same ^4.173.1 range as apps/api', () => {
    assert.equal(webPkg.devDependencies?.wrangler, '^4.173.1');
    assert.equal(
      webPkg.devDependencies?.wrangler,
      apiPkg.devDependencies?.wrangler,
      'apps/web and apps/api must pin the same wrangler range',
    );
    assert.equal(webPkg.dependencies?.wrangler, undefined, 'wrangler must not be a runtime dep');
  });

  it('DR-09: pnpm-lock.yaml resolves a single wrangler version', () => {
    const lock = readText(path.join(repoRoot, 'pnpm-lock.yaml'));
    const packagesSection = lock.slice(lock.indexOf('\npackages:\n'));
    const resolved = [
      ...new Set(
        [...packagesSection.matchAll(/^\s{2}'?wrangler@([^:'\s(]+)'?:/gm)].map((match) => match[1]),
      ),
    ];
    assert.equal(
      resolved.length,
      1,
      `lockfile must resolve exactly one wrangler version, got ${resolved.join(', ')}`,
    );
    const webImporter = lock.slice(
      lock.indexOf('\n  apps/web:\n'),
      lock.indexOf('\n  packages/agent:'),
    );
    assert.match(webImporter, /wrangler:\s*\n\s*specifier: \^4\.173\.1/);
  });

  it('only the two DR-74 workspace links use a local protocol in apps/web', () => {
    const entries = [
      ...Object.entries(webPkg.dependencies ?? {}),
      ...Object.entries(webPkg.devDependencies ?? {}),
    ];
    const localProtocol = entries
      .filter(([, range]) => /^(workspace|link|file):/.test(String(range)))
      .map(([name, range]) => `${name}=${range}`)
      .sort();
    // QA re-pin (DR-74 §A item 3, DR-76 item 2): the pre-Phase-06 assertion was
    // "no local protocol at all". DR-74 sanctions exactly two `workspace:*`
    // links, so the guard is now an exact set (stricter: the specifiers are
    // pinned too, and `link:`/`file:` stay forbidden for every entry).
    assert.deepEqual(
      localProtocol,
      [
        '@coach/coach-engine=workspace:*',
        '@coach/fitness=workspace:*',
        '@coach/planner=workspace:*',
        '@coach/shared=workspace:*',
        '@coach/storage=workspace:*',
      ],
      `apps/web may only link the five DR-74 + Phase 09 packages, got ${localProtocol.join(', ')}`,
    );
    for (const [name, range] of entries) {
      assert.equal(
        /^(link|file):/.test(String(range)),
        false,
        `${name} uses a forbidden local protocol (${range})`,
      );
      if (!DR74_WORKSPACE_LINKS.includes(name)) {
        assert.equal(
          /^workspace:/.test(String(range)),
          false,
          `${name} is not a DR-74 workspace link (${range})`,
        );
      }
    }
  });

  it('DR-09: installed tool versions satisfy the contract ranges', () => {
    const expectations = {
      vite: 7,
      'react-router-dom': 7,
      react: 19,
      'react-dom': 19,
      tailwindcss: 4,
      '@tailwindcss/vite': 4,
      '@vitejs/plugin-react': 5,
      '@testing-library/react': 16,
      jsdom: 31,
      wrangler: 4,
      vitest: 3,
    };
    for (const [name, major] of Object.entries(expectations)) {
      assert.equal(
        majorOf(installedVersion(name)),
        major,
        `${name} installed version ${installedVersion(name)} does not match contract`,
      );
    }
  });

  it('F05 PWA module and icons are the only additions; the F06 demo stub stays scoped', () => {
    // QA adaptation (F05 verification): F05 legitimately creates
    // `apps/web/public/icons` and `apps/web/src/pwa` (card Scope In /
    // REQ-F05-4). The two "must not exist" assertions are replaced — not
    // dropped — by positive existence checks plus scope pins on the directory
    // contents; the F06 guard (`src/dev`) is unchanged.
    assert.equal(
      existsSync(path.join(webDir, 'public')),
      true,
      'apps/web/public is introduced by F05 (PWA icons)',
    );
    assert.deepEqual(
      readdirSync(path.join(webDir, 'public/icons')).sort(),
      ['icon-192.png', 'icon-512.png'],
      'apps/web/public/icons must hold exactly the two contract icons',
    );
    assert.equal(
      existsSync(path.join(webDir, 'src/pwa')),
      true,
      'apps/web/src/pwa is introduced by F05 (PWA options module)',
    );
    assert.equal(
      existsSync(path.join(webDir, 'src/pwa/pwaConfig.ts')),
      true,
      'apps/web/src/pwa/pwaConfig.ts is the F05 options module',
    );
    const pwaFiles = readdirSync(path.join(webDir, 'src/pwa')).sort();
    for (const file of pwaFiles) {
      assert.match(
        file,
        /^(pwaConfig\.ts|.+\.test\.tsx?)$/,
        `apps/web/src/pwa/${file} is outside the F05 PWA options scope`,
      );
    }
    // QA adaptation (F06 verification): F06 legitimately creates
    // `apps/web/src/dev/LoadDemoProfileStub.tsx` (card Scope In / REQ-F06-1).
    // The F03 "src/dev must not exist" point-in-time guard is replaced — not
    // dropped — by positive existence checks plus a scope pin on the directory
    // contents, matching the F04/F05 adaptation pattern above.
    assert.equal(
      existsSync(path.join(webDir, 'src/dev')),
      true,
      'apps/web/src/dev is introduced by F06 (dev-only demo stub)',
    );
    assert.equal(
      existsSync(path.join(webDir, 'src/dev/LoadDemoProfileStub.tsx')),
      true,
      'apps/web/src/dev/LoadDemoProfileStub.tsx is the F06 dev-only stub',
    );
    const devFiles = readdirSync(path.join(webDir, 'src/dev')).sort();
    for (const file of devFiles) {
      assert.match(
        file,
        /^(LoadDemoProfileStub(?:\.test)?\.tsx)$/,
        `apps/web/src/dev/${file} is outside the F06 dev stub scope`,
      );
    }
    // QA adaptation (F04 verification): the F03 guard `apps/web/src/api must
    // not exist` is retired because F04 legitimately creates that module
    // (`apps/web/src/api/health.ts`, card Scope In / REQ-F04-1). The guard is
    // replaced by the positive assertions below, not removed: the module must
    // hold the health client plus its colocated tests and nothing else.
    assert.equal(
      existsSync(path.join(webDir, 'src/api')),
      true,
      'apps/web/src/api is introduced by F04 (health client)',
    );
    assert.equal(
      existsSync(path.join(webDir, 'src/api/health.ts')),
      true,
      'apps/web/src/api/health.ts is the F04 health client',
    );
    const apiFiles = readdirSync(path.join(webDir, 'src/api')).sort();
    for (const file of apiFiles) {
      assert.match(
        file,
        /^(health\.ts|.+\.test\.ts)$/,
        `apps/web/src/api/${file} is outside the F04 health client scope`,
      );
    }
  });
});
