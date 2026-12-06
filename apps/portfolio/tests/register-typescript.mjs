import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const source = fileURLToPath(new URL('../src/', import.meta.url));
registerHooks({
  resolve(specifier, context, nextResolve) {
    const local = specifier.startsWith('@/')
      ? resolve(source, specifier.slice(2))
      : specifier.startsWith('.') && context.parentURL
        ? fileURLToPath(new URL(specifier, context.parentURL))
        : null;
    if (local) {
      for (const candidate of [local + '.ts', local + '/index.ts']) {
        if (existsSync(candidate)) return nextResolve(pathToFileURL(candidate).href, context);
      }
    }
    return nextResolve(specifier, context);
  },
});
