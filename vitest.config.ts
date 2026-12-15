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

export default defineConfig({
  test: {
    environment: 'node',
    projects: projectDirs.map((dir) => ({
      test: {
        name: dir,
        root: dir,
        environment: 'node',
      },
    })),
  },
});
