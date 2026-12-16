import { existsSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

/**
 * Collect workspace package directories so every package/app under
 * `packages/*` and `apps/*` is a Vitest project without editing this file.
 */
function collectProjectDirs(parent: string): string[] {
  if (!existsSync(parent)) {
    return [];
  }

  return readdirSync(parent, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `${parent}/${entry.name}`)
    .sort();
}

const projectDirs = [...collectProjectDirs('packages'), ...collectProjectDirs('apps')];

/** Projects that render DOM components and therefore need a jsdom environment. */
const jsdomProjects = new Set(['apps/web']);

export default defineConfig({
  test: {
    environment: 'node',
    // Pin the test environment: React's DOM test utilities break when an ambient
    // `NODE_ENV=production` makes React resolve its production build.
    env: { NODE_ENV: 'test' },
    projects: projectDirs.map((dir) => ({
      test: {
        name: dir,
        root: dir,
        environment: jsdomProjects.has(dir) ? 'jsdom' : 'node',
      },
    })),
  },
});
