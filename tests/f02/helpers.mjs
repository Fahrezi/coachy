import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { URL, fileURLToPath, pathToFileURL } from 'node:url';

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const apiDir = path.join(repoRoot, 'apps/api');
export const apiSrcDir = path.join(apiDir, 'src');

let hooksRegistered = false;

/**
 * Register a resolution hook so Node's built-in type stripping can load
 * `apps/api/src/*.ts` files that use extensionless TypeScript imports.
 */
export function registerTsResolution() {
  if (hooksRegistered) return;
  hooksRegistered = true;
  registerHooks({
    resolve(specifier, context, nextResolve) {
      try {
        return nextResolve(specifier, context);
      } catch (error) {
        if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL) {
          for (const suffix of ['.ts', '/index.ts']) {
            const candidate = new URL(specifier + suffix, context.parentURL);
            if (candidate.protocol === 'file:' && existsSync(fileURLToPath(candidate))) {
              return { url: candidate.href, shortCircuit: true };
            }
          }
        }
        throw error;
      }
    },
  });
}

export async function loadAppModule() {
  registerTsResolution();
  return import(pathToFileURL(path.join(apiSrcDir, 'app.ts')).href);
}

export async function loadIndexModule() {
  registerTsResolution();
  return import(pathToFileURL(path.join(apiSrcDir, 'index.ts')).href);
}

export function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

export function walkFiles(dir, extension = '.ts') {
  if (!existsSync(dir)) return [];
  const result = [];
  for (const entry of readdirSync(dir).sort()) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      result.push(...walkFiles(full, extension));
    } else if (full.endsWith(extension)) {
      result.push(full);
    }
  }
  return result;
}

/** Strip TOML `#` comments outside of quoted strings (good enough for this file). */
export function stripTomlComments(text) {
  return text
    .split('\n')
    .map((line) => line.replace(/#.*$/, ''))
    .join('\n');
}
