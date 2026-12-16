// @vitest-environment node
// Node environment: importing `vite` pulls in esbuild, whose realm check fails
// under the jsdom environment used by the rest of the `apps/web` project.
import { describe, expect, it } from 'vitest';

import viteConfig from '../../vite.config';

describe('vite dev proxy (REQ-F04-6, AC-F04-9)', () => {
  it('proxies /api to http://127.0.0.1:8787 without changing the origin', () => {
    expect(viteConfig.server?.proxy?.['/api']).toStrictEqual({
      target: 'http://127.0.0.1:8787',
      changeOrigin: false,
    });
  });
});
