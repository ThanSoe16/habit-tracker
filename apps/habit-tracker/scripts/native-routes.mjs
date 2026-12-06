import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';

const routeFile = /^(page|layout|loading|error|not-found)\.tsx$/;

/** Generate route bridges only; pages, layouts and features remain owned by src/app. */
export async function prepareNativeRoutes(root, target) {
  const app = resolve(target, 'app');
  const generated = new Set();
  async function writeBridge(path, content) {
    generated.add(path);
    await mkdir(dirname(path), { recursive: true });
    // Keep an active preview mounted when another build prepares the same routes.
    const current = await readFile(path, 'utf8').catch((error) => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    if (current !== content) await writeFile(path, content);
  }
  async function routes(source, destination) {
    for (const entry of await readdir(source, { withFileTypes: true })) {
      const path = resolve(source, entry.name);
      if (entry.isDirectory()) {
        if (relative(root, path) === 'src/app/api') continue;
        if (relative(root, path) === 'src/app/(modules)/(habit)/managements/[id]') continue;
        if (entry.name.includes('[')) throw new Error(`Add a static native adapter for ${path}`);
        await routes(path, resolve(destination, entry.name));
      } else if (routeFile.test(entry.name)) {
        const output = resolve(destination, entry.name);
        const importPath = relative(dirname(output), path)
          .replaceAll('\\', '/')
          .replace(/\.tsx$/, '');
        const client = entry.name === 'error.tsx' ? "'use client';\n\n" : '';
        await writeBridge(
          output,
          `${client}export { default } from ${JSON.stringify(importPath)};\nexport * from ${JSON.stringify(importPath)};\n`,
        );
      }
    }
  }
  await routes(resolve(root, 'src/app'), app);
  for (const [name, component] of [
    ['detail', 'MobileHabitDetailRoute'],
    ['edit', 'MobileHabitEditRoute'],
  ]) {
    const destination = resolve(app, '(modules)/(habit)/managements', name, 'page.tsx');
    await writeBridge(
      destination,
      `export { ${component} as default } from '@/components/pages/mobile/habit-routes';\n`,
    );
  }
  async function removeStaleBridges(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = resolve(directory, entry.name);
      if (entry.isDirectory()) await removeStaleBridges(path);
      else if (!generated.has(path)) await rm(path);
    }
  }
  await removeStaleBridges(app);
  await mkdir(resolve(target, 'public'), { recursive: true });
  await cp(resolve(root, 'public'), resolve(target, 'public'), {
    recursive: true,
    filter: (path) => !['sw.js', 'sw.js.map'].includes(relative(resolve(root, 'public'), path)),
  });
}
