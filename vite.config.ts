/// <reference types="node" />
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Writes dist/sw.js from pwa/sw.js once the build is done, filling in every
 * built file (so the app works offline after the first visit) and a version
 * hashed from their contents (so a new build replaces the old cache).
 */
function serviceWorker(): Plugin {
  let outDir = '';
  return {
    name: 'smallpick-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const files = readdirSync(outDir, { recursive: true, encoding: 'utf8' })
        .map((path) => path.replaceAll('\\', '/'))
        .filter((path) => statSync(join(outDir, path)).isFile() && path !== 'sw.js' && !path.endsWith('.map'))
        .sort();
      const hash = createHash('sha256');
      for (const path of files) hash.update(path).update(readFileSync(join(outDir, path)));

      const sw = readFileSync(resolve(import.meta.dirname, 'pwa/sw.js'), 'utf8')
        .replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 12)))
        .replace('__FILES__', JSON.stringify(['./', ...files.map((path) => `./${path}`)], null, 2));
      writeFileSync(join(outDir, 'sw.js'), sw);
    },
  };
}

// Relative base, so the build works on GitHub Pages under /<repo>/
// as well as on any other static host.
export default defineConfig({
  base: './',
  plugins: [react(), serviceWorker()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
